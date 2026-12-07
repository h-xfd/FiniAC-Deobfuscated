"use strict";

/**
 * "Fire AI" (SmartFire): validates fire events against a plausible cause (parent fires,
 * recent shots, explosions, vehicles, weapon signatures) and blocks / flags the rest.
 *
 * NOTE: fire entry fields `db`, `dc`, `dd`, `de`, `df` look like obfuscator-renamed property
 * names (the debug output labels them: db = fireType, dc = scripted, dd = burnTime,
 * de = culprit, df = alternative weapon hash). They are preserved as-is.
 */
const Players = require("../player/Players").default;
const Logger = require("../util/Logger").default;
const FiniACModule = require("../index");
const Counter = require("../util/CounterIndex").default;
const Config = require("../config/Config").default;
const { weaponLogName, weaponByHash } = require("../data/Weapons");
const { hasRecentExplosionBySender } = require("./ExplosionAI");

/** Weapons whose recent use can legitimately cause world fires. */
let FIRE_WEAPONS = new Set([
  GetHashKey("WEAPON_MOLOTOV"),
  GetHashKey("WEAPON_PETROLCAN"),
  GetHashKey("WEAPON_FLAREGUN"),
  GetHashKey("WEAPON_FIREWORK"),
  GetHashKey("WEAPON_COMPACTLAUNCHER"),
  GetHashKey("WEAPON_HOMINGLAUNCHER"),
  GetHashKey("WEAPON_GRENADELAUNCHER"),
  GetHashKey("WEAPON_RPG"),
  GetHashKey("WEAPON_STICKYBOMB"),
  GetHashKey("WEAPON_FLARE"),
  GetHashKey("WEAPON_GRENADE"),
  GetHashKey("WEAPON_PROXMINE"),
  GetHashKey("WEAPON_PIPEBOMB"),
  539292904
]);
/** Weapon classes that cannot start fires (fire with such a weapon hash is suspicious). */
const NON_FIRE_WEAPON_CLASSES = new Set(["melee", "electric"]);
const worldFireBurstCounter = new Counter(5000);
const remoteEntityStrikes = new Counter(60000);
/** `${src}:${entityGlobalId}` -> last strike time. */
const remoteEntityStrikeTimes = new Map();
/** player id -> last time they were set on fire by someone else. */
const recentVictims = new Map();
/** Fires that may spawn child fires: { pos, expiresAt, bucket, weapon, culprit, generations, blocked }. */
const activeFires = [];
/** license (or id) -> number of detections sent. */
const flagCounts = new Map();

function isFireAIEnabled() {
  return !!Config.get("FireAI", false);
}

/** Returns true for a non-projectile melee/electric weapon hash. */
function isNonFireWeapon(weaponHash) {
  if (!weaponHash) {
    return false;
  }
  const weapon = weaponByHash(weaponHash);
  if (!weapon || weapon.projectile) {
    return false;
  }
  return NON_FIRE_WEAPON_CLASSES.has(weapon.class);
}

/** Removes entries older than `maxAgeMs` from a key -> timestamp map (only when it's large). */
function pruneTimestampMap(map, maxAgeMs) {
  if (map.size < 256) {
    return;
  }
  const minTime = Date.now() - maxAgeMs;
  for (const [key, time] of map) {
    if (time < minTime) {
      map.delete(key);
    }
  }
}

function allow(entry) {
  return {
    blocked: false,
    reason: "",
    shouldFlag: false,
    entry: entry,
    details: {}
  };
}

function block(reason, entry, details) {
  return {
    blocked: true,
    reason: reason,
    shouldFlag: true,
    entry: entry,
    details: details
  };
}

function isNearOrigin(pos) {
  return Math.abs(pos[0]) <= 2 && Math.abs(pos[1]) <= 2 && Math.abs(pos[2]) <= 2;
}

function distance3d(a, b) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function formatXYZ(x, y, z) {
  return x == null || y == null || z == null ? "null" : `${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`;
}

function toSignedHash(hash) {
  return 0 | hash;
}

function formatValue(value) {
  if (value == null) {
    return "null";
  }
  if (Array.isArray(value)) {
    return `${value[0]?.toFixed?.(1) ?? value[0]},${value[1]?.toFixed?.(1) ?? value[1]},${value[2]?.toFixed?.(1) ?? value[2]}`;
  }
  return String(value);
}

function isVehicleDamaged(vehicle) {
  return GetEntityHealth(vehicle) <= 300;
}

function allFinite(values) {
  return values.every((value) => Number.isFinite(value));
}

function readPos(entry) {
  const pos = [entry.posX, entry.posY, entry.posZ];
  return allFinite(pos) ? pos : null;
}

/** Picks the best position for an entity fire from pos / v5 (preferring non-origin values). */
function resolveEntityFirePos(entry) {
  const pos = entry.posX != null && entry.posY != null && entry.posZ != null ? [entry.posX, entry.posY, entry.posZ] : null;
  const v5 = entry.v5X != null && entry.v5Y != null && entry.v5Z != null ? [entry.v5X, entry.v5Y, entry.v5Z] : null;
  if (pos && !isNearOrigin(pos)) {
    return pos;
  }
  if (v5 && !isNearOrigin(v5)) {
    return v5;
  }
  return pos != null ? pos : v5;
}

/** Resolves the burning entity, its owner and position. */
function resolveFireEntity(entry) {
  const info = {
    entity: null,
    owner: null,
    isPlayerPed: false,
    pos: null
  };
  const entityGlobalId = entry.entityGlobalId;
  if (!entityGlobalId) {
    return info;
  }
  const entity = NetworkGetEntityFromNetworkId(entityGlobalId);
  if (!entity || !DoesEntityExist(entity)) {
    return info;
  }
  const owner = NetworkGetEntityOwner(entity);
  return {
    entity: entity,
    owner: owner > 0 ? owner.toString() : null,
    isPlayerPed: IsPedAPlayer(entity),
    pos: GetEntityCoords(entity)
  };
}

/** Returns the owner (player id string) of a networked entity, or null. */
function getNetEntityOwner(netId) {
  if (!netId) {
    return null;
  }
  const entity = NetworkGetEntityFromNetworkId(netId);
  if (!entity || !DoesEntityExist(entity)) {
    return null;
  }
  const owner = NetworkGetEntityOwner(entity);
  return owner > 0 ? owner.toString() : null;
}

/**
 * Finds the parent fire this entry spread from (matching bucket, weapon, culprit,
 * generation and origin). Returns null when none or when matches disagree on blocked state.
 */
function findParentFire(player, entry, firePos, pendingFires) {
  const origin = [entry.v5X, entry.v5Y, entry.v5Z];
  if (!firePos || !allFinite(firePos) || !allFinite(origin) || isNearOrigin(origin) || distance3d(firePos, origin) > 20) {
    return null;
  }
  const bucket = player.getRoutingBucket();
  const weapon = toSignedHash(entry.weaponHash || entry.df);
  let match = null;
  for (const list of [activeFires, pendingFires]) {
    for (const fire of list) {
      if (fire.bucket !== bucket || fire.weapon !== weapon || fire.culprit !== entry.de || Math.max(0, fire.generations - 1) !== entry.maxChildren || distance3d(fire.pos, origin) > 0.25) {
        continue;
      }
      if (match && match.blocked !== fire.blocked) {
        return null;
      }
      match = fire;
    }
  }
  return match;
}

/** Validates a fire on an entity. */
function checkEntityFire(player, entry, worldPos, weapon, entityInfo, hasParent) {
  const isPedFire = entry.db === 3;
  const resolvedPos = entityInfo.pos ?? (worldPos && !isNearOrigin(worldPos) ? worldPos : null);
  const details = {
    weapon: weapon,
    weaponName: weaponLogName(entry.weaponHash),
    fireType: entry.db,
    scripted: entry.dc,
    burnTime: entry.dd,
    culprit: entry.de,
    entityGlobalId: entry.entityGlobalId,
    entityResolved: entityInfo.entity !== null,
    entityOwner: entityInfo.owner,
    entityIsPlayerPed: entityInfo.isPlayerPed,
    worldPos: resolvedPos
  };
  if (isPedFire && entry.dd > 12) {
    if (entityInfo.isPlayerPed && entityInfo.owner !== null && entityInfo.owner !== player.Id) {
      recentVictims.set(entityInfo.owner, Date.now());
    }
    return block("ped-burn-time-invariant", entry, details);
  }
  if (entry.db >= 3 && entry.db <= 8 && entityInfo.entity !== null && entityInfo.owner !== null && entityInfo.owner !== player.Id) {
    if (entityInfo.isPlayerPed) {
      recentVictims.set(entityInfo.owner, Date.now());
      return block("fire-on-remote-player", entry, details);
    }
    const src = player.Id;
    const strikeKey = `${src}:${entry.entityGlobalId}`;
    const now = Date.now();
    if (now - (remoteEntityStrikeTimes.get(strikeKey) ?? 0) > 60000) {
      remoteEntityStrikeTimes.set(strikeKey, now);
      remoteEntityStrikes.increment(src);
    }
    details.strikes = remoteEntityStrikes.getTotal(src);
    if (remoteEntityStrikes.isExceeded(src, 3)) {
      remoteEntityStrikes.reset(src);
      return block("fire-on-remote-entity", entry, details);
    }
    // NOTE: the odd separator string below looks like an obfuscation artefact; preserved as-is.
    Logger.debug(`fire on remote entity src=${player.Id}&H}$\t${entry.entityGlobalId} strike=${details.strikes}`);
    return allow(entry);
  }
  if (hasParent) {
    return allow(entry);
  }
  if (isPedFire && !entry.dc && isNonFireWeapon(entry.weaponHash)) {
    const culpritOwner = getNetEntityOwner(entry.de);
    details.culpritOwner = culpritOwner;
    const selfCulprit = entry.de === 0 || culpritOwner === player.Id;
    const lastVictimAt = recentVictims.get(player.Id) ?? 0;
    const recentVictim = Date.now() - lastVictimAt <= 300000;
    details.recentVictim = recentVictim;
    if (selfCulprit && !recentVictim) {
      return block("ped-fire-weapon-signature", entry, details);
    }
  }
  return allow(entry);
}

function hasRecentShotNear(player, pos, radius) {
  if (!pos) {
    return false;
  }
  const shots = player.getRecentShots();
  const minTime = Date.now() - 15000;
  return shots.some((shot) => shot.time >= minTime && distance3d(shot.pos, pos) <= radius);
}

function hasRecentShotWithWeapon(player, weaponHash) {
  const weapon = toSignedHash(weaponHash);
  const minTime = Date.now() - 15000;
  return player.getRecentShots().some((shot) => shot.time >= minTime && toSignedHash(shot.weapon) === weapon);
}

function hasRecentFireWeaponShot(player) {
  const shots = player.getRecentShots();
  const minTime = Date.now() - 15000;
  return shots.some((shot) => shot.time >= minTime && FIRE_WEAPONS.has(toSignedHash(shot.weapon)));
}

/** Returns true if a damaged vehicle is within `radius` of `pos`. */
function hasDamagedVehicleNear(pos, radius) {
  if (!pos) {
    return false;
  }
  const allVehicles = GetAllVehicles();
  for (const vehicle of allVehicles) {
    if (!vehicle || vehicle === 0 || !DoesEntityExist(vehicle)) {
      continue;
    }
    if (!(distance3d(GetEntityCoords(vehicle), pos) > radius) && isVehicleDamaged(vehicle)) {
      return true;
    }
  }
  return false;
}

/** Validates a world (non-entity) fire. */
function checkWorldFire(player, entry, firePos, weapon, hasParent) {
  if (!firePos) {
    return {
      blocked: true,
      reason: "world-fire-no-pos",
      shouldFlag: true,
      entry: entry,
      details: {
        weapon: weapon
      }
    };
  }
  if (isNearOrigin(firePos)) {
    Logger.debug(`fire unpositioned world fire src=${player.Id} fireId=${entry.fireId}`);
    return allow(entry);
  }
  if (hasParent) {
    return allow(entry);
  }
  worldFireBurstCounter.increment(player.Id);
  if (worldFireBurstCounter.isExceeded(player.Id, 200)) {
    return {
      blocked: true,
      reason: "world-fire-burst-limit",
      shouldFlag: true,
      entry: entry,
      details: {
        weapon: weapon
      }
    };
  }
  if (weapon == null || weapon === 0 || weapon === 539292904) {
    return allow(entry);
  }
  const details = {
    weapon: weapon,
    weaponName: weaponLogName(entry.weaponHash),
    fireType: entry.db,
    burnTime: entry.dd,
    firePos: firePos
  };
  if (isNonFireWeapon(entry.weaponHash)) {
    return block("world-fire-weapon-signature", entry, details);
  }
  if (hasRecentExplosionBySender(player.Id, firePos, 60, 120000)) {
    return allow(entry);
  }
  if (hasRecentShotNear(player, firePos, 45)) {
    return allow(entry);
  }
  if (hasRecentShotWithWeapon(player, entry.weaponHash)) {
    return allow(entry);
  }
  if (hasRecentFireWeaponShot(player)) {
    return allow(entry);
  }
  const hasVehicleContext = hasDamagedVehicleNear(firePos, 35);
  details.hasVehicleContext = hasVehicleContext;
  if (hasVehicleContext) {
    Logger.debug(`fire world vehicle-context pass-through src=${player.Id}`);
    return allow(entry);
  }
  return block("world-fire-no-recent-shot", entry, details);
}

/**
 * Evaluates a single fire entry. Fires that may spawn children are added to `pendingFires`.
 */
function evaluateFireEntry(player, entry, pendingFires) {
  const worldPos = entry.isEntity ? resolveEntityFirePos(entry) : readPos(entry);
  const weapon = toSignedHash(entry.weaponHash || entry.df);
  const entityInfo = entry.isEntity ? resolveFireEntity(entry) : null;
  const firePos = entityInfo ? entityInfo.pos : readPos(entry);
  const parent = findParentFire(player, entry, firePos, pendingFires);
  let result;
  if (parent?.blocked) {
    result = {
      ...block("parent-fire-blocked", entry, {}),
      shouldFlag: false
    };
  } else if (entityInfo) {
    result = checkEntityFire(player, entry, worldPos, weapon, entityInfo, parent !== null);
  } else {
    result = checkWorldFire(player, entry, worldPos, weapon, parent !== null);
  }
  const rawPos = [entry.posX, entry.posY, entry.posZ];
  if (firePos && allFinite(firePos) && (!entityInfo || allFinite(rawPos) && distance3d(rawPos, [0, 0, 0]) < 0.01)) {
    pendingFires.push({
      pos: firePos,
      expiresAt: Date.now() + 1000 * Math.min(90, Math.max(15, entry.dd || 0)) + 5000,
      bucket: player.getRoutingBucket(),
      weapon: weapon,
      culprit: entry.de,
      generations: entry.maxChildren,
      blocked: result.blocked
    });
  }
  return result;
}

/** Sends a Fire AI detection (max 10 per player license). */
function flagFire(player, result) {
  const { entry, reason, details } = result;
  const key = player.Identifiers?.license ?? player.Id;
  const count = flagCounts.get(key) ?? 0;
  if (count >= 10) {
    return;
  }
  flagCounts.set(key, count + 1);
  const debugData = [
    `reason(${reason})`,
    `isEntity(${entry.isEntity})`,
    `fireId(${entry.fireId})`,
    `weaponHash(${entry.weaponHash})`,
    `weapon(${weaponLogName(entry.weaponHash)})`,
    `fireType(${entry.db})`,
    `scripted(${entry.dc})`,
    `burnTime(${entry.dd?.toFixed?.(2)})`,
    `culprit(${entry.de})`,
    `entityGlobalId(${entry.entityGlobalId})`,
    `pos(${formatXYZ(entry.posX, entry.posY, entry.posZ)})`,
    `v5(${formatXYZ(entry.v5X, entry.v5Y, entry.v5Z)})`
  ];
  const position = player.Position;
  if (position) {
    debugData.push(`playerPos(${formatXYZ(...position)})`);
  }
  const recentShots = player.getRecentShots();
  debugData.push(`recentShots(${recentShots.length})`);
  if (recentShots.length > 0) {
    const heldWeapons = player.getRecentHeldWeapons();
    debugData.push(`heldWeapons(${heldWeapons.join(",") || "none"})`);
  }
  for (const [name, value] of Object.entries(details)) {
    if (value != null && !debugData.some((line) => line.startsWith(`${name}(`))) {
      debugData.push(`${name}(${formatValue(value)})`);
    }
  }
  Logger.debug(`[SmartFire] Blocked (${reason}) src=${player.Id} (${player.getNameString()}) fireId=${entry.fireId}`);
  FiniACModule.default.addClientDetection(player.Id, {
    type: 85,
    debugData: debugData,
    secret: !isFireAIEnabled()
  });
}

/** Removes expired active fires and prunes the timestamp maps. */
function pruneState() {
  pruneTimestampMap(remoteEntityStrikeTimes, 60000);
  pruneTimestampMap(recentVictims, 300000);
  const now = Date.now();
  let kept = 0;
  for (const fire of activeFires) {
    if (fire.expiresAt > now) {
      activeFires[kept++] = fire;
    }
  }
  activeFires.length = kept;
}

/** Fire event handler (`fireEvent`). */
exports.onFire = function (sender, fireData) {
  if (Config.get("Game", "gta5") !== "gta5") {
    return;
  }
  const src = sender?.toString();
  const player = Players.get(src);
  if (!player) {
    Logger.debug(`Player ${sender} sent a fireEvent but could not be found`);
    CancelEvent();
    return;
  }
  if (player.isAdminFrozen()) {
    CancelEvent();
    return;
  }
  const entries = [].concat(...fireData);
  if (entries.length === 0) {
    return;
  }
  pruneState();
  const pendingFires = [];
  const results = [];
  for (const entry of entries) {
    const result = evaluateFireEntry(player, entry, pendingFires);
    results.push(result);
  }
  const blocked = results.some((result) => result.blocked);
  for (const fire of pendingFires) {
    fire.blocked = blocked;
    activeFires.push(fire);
  }
  if (activeFires.length > 4096) {
    activeFires.splice(0, activeFires.length - 4096);
  }
  if (blocked) {
    const toFlag = results.find((result) => result.shouldFlag);
    if (toFlag) {
      flagFire(player, toFlag);
    }
    if (isFireAIEnabled()) {
      CancelEvent();
    }
    return;
  }
  Logger.debug(`fire allowed src=${player.Id} entries=${entries.length}`);
};
