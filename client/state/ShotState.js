"use strict";

const { clientState } = require("./ClientState");
const Natives = require("../natives/Natives");
const ShotEvents = require("../events/ShotEvents");
const { GetDistance } = require("../util/Utils");

/**
 * Correlates `playerShot`, `playerBulletImpact` and `playerHitPlayer` events
 * into a single consolidated `clientState.shot` record per shot.
 */

/** Pending shots awaiting their impact / hit (max 8). */
const pendingShots = [];
/** victim -> time of last hit attributed to a shot */
const lastHitTimeByVictim = new Map();
/** victim -> health seen on last hit */
const lastHealthByVictim = new Map();

/** Map#set with a 64-entry cap (evicts the oldest key). */
const setCapped = (map, key, value) => {
  if (map.size >= 64 && !map.has(key)) {
    map.delete(map.keys().next().value);
  }
  map.set(key, value);
};

/** True if this hit is a duplicate (recent hit on same victim, or health did not drop). */
const isDuplicateHit = (hit) => {
  const lastHitTime = lastHitTimeByVictim.get(hit.victim);
  if (lastHitTime !== undefined && hit.time - lastHitTime < 500) {
    return true;
  }
  const lastHealth = lastHealthByVictim.get(hit.victim);
  return lastHealth !== undefined && hit.victimHealth >= lastHealth;
};

/** Publish a pending shot as `clientState.shot` and drop it from the queue. */
const publishShot = (entry) => {
  entry.published = true;
  const index = pendingShots.indexOf(entry);
  if (index !== -1) {
    pendingShots.splice(index, 1);
  }
  const impactCoord = entry.impact?.impactCoord ?? null;
  const shot = {
    time: entry.shot.time,
    frame: entry.shot.frame,
    weapon: entry.shot.weapon,
    weaponGroup: entry.shot.weaponGroup,
    shooterPos: entry.shot.shooterPos,
    camCoord: entry.shot.camCoord,
    camRot: entry.shot.camRot,
    impactCoord,
    crosshairDist: entry.impact?.crosshairDist ?? null,
    onScreen: entry.impact?.onScreen ?? false,
    hitDist: impactCoord ? GetDistance(...impactCoord, ...entry.shot.shooterPos, true) : null,
    impactAvailableAtShot: entry.shot.impactAvailableAtShot,
    eventsSuppressed: entry.suppressed,
    hitPlayer: entry.hit !== null,
    victim: entry.hit?.victim ?? null,
    victimServerId: entry.hit?.victimServerId ?? null,
    victimPos: entry.hit?.victimPos ?? null,
    bone: entry.hit?.bone ?? null,
    baseDamage: entry.hit?.baseDamage ?? null,
  };
  clientState.update({ shot });
};

/**
 * Housekeeping: drop published entries, publish entries resolved more than
 * 50 ms ago, and expire (or publish, if hit) entries older than 400 ms.
 */
const flushPending = (now) => {
  for (let i = pendingShots.length - 1; i >= 0; i--) {
    const entry = pendingShots[i];
    if (entry.published) {
      pendingShots.splice(i, 1);
    } else if (entry.resolved && now - entry.resolvedAt > 50) {
      publishShot(entry);
    } else if (now - entry.shot.time > 400) {
      if (entry.hit) {
        publishShot(entry);
      } else {
        pendingShots.splice(i, 1);
      }
    }
  }
};

exports.initShotState = function () {
  clientState.subscribe("playerShot", (previous, shot) => {
    if (shot) {
      flushPending(shot.time);
      if (pendingShots.length >= 8) {
        pendingShots.shift();
      }
      pendingShots.push({
        shot,
        suppressed: false,
        resolved: false,
        resolvedAt: 0,
        published: false,
        impact: null,
        hit: null,
      });
    }
  });

  clientState.subscribe("playerBulletImpact", (previous, impact) => {
    if (!impact) {
      return;
    }
    const resolvedAt = Date.now();
    flushPending(resolvedAt);

    // Prefer the newest unresolved shot on the same frame, else the oldest earlier one.
    let entry = null;
    for (let i = pendingShots.length - 1; i >= 0; i--) {
      const candidate = pendingShots[i];
      if (!candidate.resolved && !candidate.published && candidate.shot.frame === impact.frame) {
        entry = candidate;
        break;
      }
    }
    if (!entry) {
      entry = pendingShots.find((s) => !s.resolved && !s.published && s.shot.frame < impact.frame) ?? null;
    }
    if (!entry) {
      return;
    }
    entry.impact = impact;
    entry.resolved = true;
    entry.resolvedAt = resolvedAt;
    if (entry.hit) {
      publishShot(entry);
      return;
    }
    const resolvedEntry = entry;
    setTimeout(() => {
      if (!resolvedEntry.published) {
        publishShot(resolvedEntry);
      }
    }, 50);
  });

  clientState.subscribe("playerHitPlayer", (previous, hit) => {
    if (!hit) {
      return;
    }
    flushPending(hit.time);
    const duplicate = isDuplicateHit(hit);
    setCapped(lastHealthByVictim, hit.victim, hit.victimHealth);

    const isCandidate = (s) => !s.published && !s.hit && s.shot.weapon === hit.weapon;
    const entry =
      pendingShots.find((s) => isCandidate(s) && s.shot.frame === hit.frame) ??
      pendingShots.find((s) => isCandidate(s) && !s.resolved && s.shot.frame < hit.frame) ??
      pendingShots.find(
        (s) => isCandidate(s) && s.resolved && hit.frame - s.shot.frame <= 2 && hit.frame > s.shot.frame
      ) ??
      null;

    if (entry) {
      entry.hit = hit;
      setCapped(lastHitTimeByVictim, hit.victim, hit.time);
      if (entry.resolved) {
        publishShot(entry);
        return;
      }
      setTimeout(() => {
        if (!entry.published) {
          publishShot(entry);
        }
      }, 100);
      return;
    }
    if (duplicate) {
      return;
    }

    // No matching shot event: synthesise one from the hit.
    const syntheticShot = {
      time: hit.time,
      frame: hit.frame,
      weapon: hit.weapon,
      weaponGroup: hit.weaponGroup,
      shooterPos: hit.shooterPos,
      camCoord: Natives._GetGameplayCamCoord(),
      camRot: Natives._GetGameplayCamRot(2),
      impactAvailableAtShot: false,
    };
    if (hit.impactCoordAtDamage && hit.isPedShootingAtDamage) {
      const impactCoordAtDamage = hit.impactCoordAtDamage;
      setCapped(lastHitTimeByVictim, hit.victim, hit.time);
      ShotEvents.nextFrame().then(() => {
        publishShot({
          shot: syntheticShot,
          suppressed: true,
          resolved: true,
          resolvedAt: hit.time,
          published: false,
          impact: Object.assign(
            {
              time: hit.time,
              frame: hit.frame,
              impactCoord: impactCoordAtDamage,
            },
            ShotEvents.projectImpact(impactCoordAtDamage)
          ),
          hit,
        });
      });
      return;
    }
    publishShot({
      shot: syntheticShot,
      suppressed: false,
      resolved: true,
      resolvedAt: hit.time,
      published: false,
      impact: null,
      hit,
    });
  });
};
