/**
 * AntiCrash: correlates "Game crashed:" drops. When several players crash
 * from the same crash region close together in time and space, the players
 * that were nearby but survived are reported as likely crashers.
 */
const Config = require("../config/Config").default;
// NOTE: PlayersModule, FiniACModule are part of a require cycle with this module; `.default` is read lazily at call time.
const PlayersModule = require("../player/Players");
const FiniACModule = require("../index");

function distance(a, b) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function roundPos(pos) {
  return [Math.round(pos[0]), Math.round(pos[1]), Math.round(pos[2])];
}

/** Joins the first `max` items and appends ", +N more" for the rest. */
function joinLimited(items, max) {
  const shown = items.slice(0, max).join(", ");
  const remaining = items.length - max;
  return remaining > 0 ? `${shown}, +${remaining} more` : shown;
}

/** Derives a crash "region" key from a crash reason, or null if unrecognised. */
function getCrashRegion(reason) {
  if (new RegExp("attachmentextension pool full", "i").test(reason)) {
    return "attachment";
  }
  if (new RegExp("rage error", "i").test(reason)) {
    return "rage";
  }
  const moduleMatch = reason.match(new RegExp("([\\w.-]+)\\+([0-9a-fA-F]+)", ""));
  if (moduleMatch) {
    const offset = parseInt(moduleMatch[2], 16);
    if (!isNaN(offset)) {
      return `${moduleMatch[1]}:${Math.floor(offset / 1048576)}`;
    }
  }
  const rawMatch = reason.match(new RegExp("0x([0-9a-fA-F]+)", ""));
  if (rawMatch) {
    const address = parseInt(rawMatch[1], 16);
    if (!isNaN(address)) {
      return `raw:${Math.floor(address / 1048576)}`;
    }
  }
  return null;
}

class AntiCrash {
  static onDropped(player, reason) {
    if (!reason.includes("Game crashed:")) {
      return;
    }
    const region = getCrashRegion(reason);
    if (!region) {
      return;
    }
    const position = player.Position;
    if (!position) {
      return;
    }
    const eventStartedAt = Date.now();
    AntiCrash.ledger.push({
      time: eventStartedAt,
      player,
      pos: position,
      bucket: player.getRoutingBucket(),
      region,
      rawReason: reason,
      nearby: AntiCrash.snapshotNearby(player, position),
      handled: false
    });
    AntiCrash.expire(eventStartedAt);
    if (AntiCrash.eventStartedAt === 0) {
      AntiCrash.eventStartedAt = eventStartedAt;
    }
    AntiCrash.arm(eventStartedAt);
  }

  static snapshotNearby(crashedPlayer, pos) {
    const nearby = [];
    for (const player of Object.values(PlayersModule.default.list())) {
      if (player === crashedPlayer) {
        continue;
      }
      const position = player.Position;
      if (!position) {
        continue;
      }
      const dist = distance(position, pos);
      if (!(dist > 200)) {
        nearby.push({
          player,
          pos: position,
          bucket: player.getRoutingBucket(),
          dist
        });
      }
    }
    return nearby;
  }

  static expire(now) {
    const cutoff = now - 1800000;
    AntiCrash.ledger = AntiCrash.ledger.filter(entry => entry.time >= cutoff);
  }

  static arm(now) {
    if (AntiCrash.settleTimer) {
      clearTimeout(AntiCrash.settleTimer);
    }
    const remaining = 15000 - (now - AntiCrash.eventStartedAt);
    const delay = Math.max(0, Math.min(5000, remaining));
    AntiCrash.settleTimer = setTimeout(() => AntiCrash.evaluate(), delay);
  }

  static evaluate() {
    AntiCrash.settleTimer = null;
    AntiCrash.eventStartedAt = 0;
    const now = Date.now();
    AntiCrash.expire(now);
    const byRegion = new Map();
    for (const entry of AntiCrash.ledger) {
      if (entry.handled) {
        continue;
      }
      const list = byRegion.get(entry.region);
      if (list) {
        list.push(entry);
      } else {
        byRegion.set(entry.region, [entry]);
      }
    }
    for (const entries of byRegion.values()) {
      for (const event of AntiCrash.buildEvents(entries)) {
        AntiCrash.evaluateEvent(event);
      }
    }
  }

  /** Clusters crashes that are within 200 units and 5 s of any crash in a cluster. */
  static buildEvents(entries) {
    const sorted = entries.slice().sort((a, b) => a.time - b.time);
    const clusters = [];
    for (const entry of sorted) {
      let added = false;
      for (const cluster of clusters) {
        if (cluster.some(other => distance(other.pos, entry.pos) <= 200 && Math.abs(other.time - entry.time) <= 5000)) {
          cluster.push(entry);
          added = true;
          break;
        }
      }
      if (!added) {
        clusters.push([entry]);
      }
    }
    return clusters;
  }

  static evaluateEvent(event) {
    const crashedPlayers = new Set(event.map(entry => entry.player));
    const size = crashedPlayers.size;
    if (size < 3) {
      return;
    }
    const victimBucket = AntiCrash.modalBucket(event);
    const agg = new Map();
    for (const entry of event) {
      const seen = new Set();
      for (const near of entry.nearby) {
        if (crashedPlayers.has(near.player) || seen.has(near.player)) {
          continue;
        }
        seen.add(near.player);
        const existing = agg.get(near.player);
        if (existing) {
          existing.present += 1;
          existing.bucket = near.bucket;
          existing.pos = near.pos;
          existing.dist = Math.min(existing.dist, near.dist);
        } else {
          agg.set(near.player, {
            player: near.player,
            present: 1,
            bucket: near.bucket,
            pos: near.pos,
            dist: near.dist
          });
        }
      }
    }
    const inBucket = [...agg.values()].filter(survivor => survivor.bucket === victimBucket);
    const survivorCount = inBucket.length;
    const killRatio = size / (size + survivorCount);
    const countGate = size >= 5;
    const ratioGate = killRatio >= 0.7;
    if (countGate || ratioGate) {
      AntiCrash.report(event, {
        crashedCount: size,
        victimBucket,
        survivorCount,
        killRatio,
        agg,
        inBucket,
        gate: countGate && ratioGate ? "both" : countGate ? "count" : "ratio"
      });
      for (const entry of event) {
        entry.handled = true;
      }
    }
  }

  static modalBucket(event) {
    const counts = new Map();
    for (const entry of event) {
      counts.set(entry.bucket, (counts.get(entry.bucket) ?? 0) + 1);
    }
    let bucket = 0;
    let best = -1;
    for (const [candidate, count] of counts) {
      if (count > best) {
        best = count;
        bucket = candidate;
      }
    }
    return bucket;
  }

  static report(event, stats) {
    const sorted = event.slice().sort((a, b) => a.time - b.time);
    const firstTime = sorted[0].time;
    const lastTime = sorted[sorted.length - 1].time;
    const avgPos = [0, 0, 0];
    for (const entry of event) {
      avgPos[0] += entry.pos[0];
      avgPos[1] += entry.pos[1];
      avgPos[2] += entry.pos[2];
    }
    avgPos[0] /= event.length;
    avgPos[1] /= event.length;
    avgPos[2] /= event.length;

    let prevTime = firstTime;
    const crashed = sorted.map(entry => {
      const identifiers = entry.player.Identifiers;
      const row = {
        id: entry.player.Id,
        name: identifiers?.name ?? entry.player.Id,
        license: identifiers?.license ?? null,
        pos: roundPos(entry.pos),
        bucket: entry.bucket,
        region: entry.region,
        reason: entry.rawReason,
        msSinceFirst: entry.time - firstTime,
        msSincePrev: entry.time - prevTime
      };
      prevTime = entry.time;
      return row;
    });

    const suspects = stats.inBucket
      .filter(survivor => survivor.present / event.length >= 0.6)
      .map(survivor => ({
        agg: survivor,
        row: AntiCrash.describeSurvivor(survivor, event.length, avgPos)
      }))
      .sort((a, b) => b.row.coverage - a.row.coverage || a.row.trustScoreNumber - b.row.trustScoreNumber || (a.row.playtimeMs ?? Infinity) - (b.row.playtimeMs ?? Infinity));
    const suspectRows = suspects.map(suspect => suspect.row);
    const suspectLicenses = new Set(suspectRows.map(row => row.license));
    const excluded = [...stats.agg.values()]
      .filter(survivor => survivor.bucket !== stats.victimBucket || survivor.present / event.length < 0.6)
      .map(survivor => ({
        ...AntiCrash.describeSurvivor(survivor, event.length, avgPos),
        reason: survivor.bucket !== stats.victimBucket ? "wrong-bucket" : "low-coverage"
      }))
      .filter(row => !suspectLicenses.has(row.license));

    const target = stats.inBucket.find(survivor => survivor.player.Id === suspectRows[0]?.id)
      ?? [...stats.inBucket].sort((a, b) => a.dist - b.dist)[0]
      ?? [...stats.agg.values()].sort((a, b) => a.dist - b.dist)[0];
    if (!target) {
      return;
    }

    const summary = {
      region: event[0].region,
      gate: stats.gate,
      crashCount: stats.crashedCount,
      crashObservations: event.length,
      survivorCount: stats.survivorCount,
      killRatio: Number(stats.killRatio.toFixed(3)),
      victimBucket: stats.victimBucket,
      bucketDist: AntiCrash.bucketDistribution(event),
      firstCrash: firstTime,
      lastCrash: lastTime,
      durationMs: lastTime - firstTime,
      avgPos: roundPos(avgPos),
      spread: AntiCrash.spread(event, avgPos)
    };
    const tuning = {
      CRASH_WINDOW_MS: 5000,
      MAX_EVENT_MS: 15000,
      CRASH_RADIUS: 200,
      MIN_CRASHES: 5,
      KILL_RATIO: 0.7,
      COVERAGE_MIN: 0.6,
      REGION_DIVISOR: 1048576
    };
    const crashedUnique = [...new Set(sorted.map(entry => entry.player))];
    const crashReason = sorted[0].rawReason.replace(new RegExp("^Game crashed:\\s*", "i"), "").slice(0, 120);
    const durationSec = Math.max(1, Math.round((lastTime - firstTime) / 1000));
    const lines = [`${crashedUnique.length} players crashed within ${durationSec} s`, `Crash: ${crashReason}`];
    if (suspects.length) {
      lines.push(`Most likely: ${joinLimited(suspects.map(suspect => `${suspect.agg.player} (near ${suspect.agg.present} of ${event.length} crashes)`), 5)}`);
    }
    lines.push(`Crashed: ${joinLimited(crashedUnique.map(player => `${player}`), 15)}`);
    const enforce = Config.get("AntiCrash", false) && suspects.length > 0;
    FiniACModule.default.addClientDetection(target.player.Id, {
      type: 61,
      data: lines,
      // NOTE: the "?Y41\"]" prefix looks like an obfuscation artefact (probably "event("); kept verbatim.
      debugData: ["?Y41\"]" + JSON.stringify(summary) + ")", `crashed(${JSON.stringify(crashed)})`, `suspects(${JSON.stringify(suspectRows)})`, `excluded(${JSON.stringify(excluded)})`, `tuning(${JSON.stringify(tuning)})`],
      secret: !enforce
    }, enforce);
  }

  static describeSurvivor(survivor, crashCount, avgPos) {
    const identifiers = survivor.player.Identifiers;
    const playtimeMs = survivor.player.TimeInitialised ? Date.now() - survivor.player.TimeInitialised : null;
    return {
      id: survivor.player.Id,
      name: identifiers?.name ?? survivor.player.Id,
      license: identifiers?.license ?? null,
      coverage: Number((survivor.present / crashCount).toFixed(3)),
      crashesNearCount: survivor.present,
      trustScore: survivor.player.State.trustScore ?? "unknown",
      trustScoreNumber: survivor.player.State.trustScoreNumber ?? -1,
      playtimeMs,
      bucket: survivor.bucket,
      pos: roundPos(survivor.pos),
      distToAvg: Math.round(distance(survivor.pos, avgPos)),
      isAdmin: survivor.player.isAdmin()
    };
  }

  static bucketDistribution(event) {
    const dist = {};
    for (const entry of event) {
      dist[entry.bucket] = (dist[entry.bucket] ?? 0) + 1;
    }
    return dist;
  }

  static spread(event, avgPos) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let sumSq = 0;
    for (const entry of event) {
      minX = Math.min(minX, entry.pos[0]);
      minY = Math.min(minY, entry.pos[1]);
      maxX = Math.max(maxX, entry.pos[0]);
      maxY = Math.max(maxY, entry.pos[1]);
      const d = distance(entry.pos, avgPos);
      sumSq += d * d;
    }
    return {
      bbox: [Math.round(minX), Math.round(minY), Math.round(maxX), Math.round(maxY)],
      radialStdDev: Math.round(Math.sqrt(sumSq / event.length))
    };
  }
}

// NOTE: the bundle exported an undeclared identifier `antiCrash` (class declared as `antiCrash2`;
// obfuscator artefact); the class is clearly what was meant.
exports.AntiCrash = AntiCrash;
AntiCrash.ledger = [];
AntiCrash.settleTimer = null;
AntiCrash.eventStartedAt = 0;
