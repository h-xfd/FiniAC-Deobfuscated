/**
 * weaponDamageEvent handling:
 *  1. event-flood protection (drops the sender),
 *  2. "DamageAI": a rule pipeline over a normalised damage context
 *     (signatures, rate budgets, flag sanity, held-weapon checks, ...),
 *  3. legacy checks (damage rate limit, kill distance, taze distance,
 *     blacklisted weapons, spoofed damage, godmode v2/v3).
 */
const Config = require("../config/Config").default;
const Players = require("../player/Players").default;
// NOTE: FiniACModule, ServerChecksModule are part of a require cycle with this module; `.default` is read lazily at call time.
const FiniACModule = require("../index");
const Logger = require("../util/Logger").default;
const Utils = require("../util/Utils").default;
const RollingCounter = require("../util/CounterIndex").default;
const Framework = require("../framework/FrameworkManager").default;
const { Entities } = require("../entities/Entities");
const { weaponLogName, toSignedHash, weaponByHash } = require("../data/Weapons");
const { WeaponList, PaintballCoords } = require("../data/GameData");
const ServerChecksModule = require("../core/ServerChecks");
const { Profiler } = require("../util/Profiler");

exports.onWeaponDamage = function (source, data) {
  if (checkEventFlood(String(source), data)) {
    CancelEvent();
    return;
  }
  runDamageAi(source, data);
  runLegacyChecks(Number(source), data);
};

/** Default per-bucket client-tick budgets for the event-rate rule. */
let RATE_BUDGETS = {
  bullet: {
    perSec: 25,
    per10Sec: 100
  },
  heavy: {
    perSec: 60,
    per10Sec: 250
  },
  explosion: {
    perSec: 40,
    per10Sec: 150
  }
};

const strikeCounter = new RollingCounter(10000);
const eventRateReported = new RollingCounter(30000);
const unknownParentCounter = new RollingCounter(60000);
const recentlyFlagged = new RollingCounter(120000);
/** "src:weaponHash" -> { windowStart, flags:Set } */
const flagsByWeapon = new Map();
/** shooter -> number of DamageAI detections sent */
const reportsPerShooter = new WeakMap();
/** "src:weaponHash" -> last explosive-no-projectile time */
const explosiveNoProjectileAt = new Map();
/** "src:bucket" -> [{ dt, victim, wall }] (player victims) */
const playerHitHistory = new Map();
/** "src:bucket" -> { sec, victims:Set } (ped victims) */
const pedHitsPerSecond = new Map();
/** unknown weaponHash -> Map(src -> peak ticks/s), used to learn budgets */
const learnedTickRates = new Map();
/** held (unknown) weapon hash -> Set of damage weapon hashes it is known to produce */
const weaponAliases = new Map();
/** "held:damage" -> Set of player ids that observed the pairing */
const weaponAliasCandidates = new Map();
let weaponAliasesDirty = false;

// Load persisted weapon aliases.
(function () {
  try {
    const resourceKvpString = GetResourceKvpString("FiniAC_damageWeaponAliases");
    if (!resourceKvpString) {
      return;
    }
    const stored = JSON.parse(resourceKvpString);
    for (const [held, hashes] of Object.entries(stored.aliases ?? {})) {
      weaponAliases.set(Number(held), new Set(hashes));
    }
    for (const [key, ids] of Object.entries(stored.candidates ?? {})) {
      weaponAliasCandidates.set(key, new Set(ids));
    }
    Logger.debug(`[DamageAI] loaded ${weaponAliases.size} weapon aliases`);
  } catch (err) {
    Logger.debug("[DamageAI] weapon alias load failed", err?.message ?? err);
  }
})();

// Persist weapon aliases every 10 minutes when changed.
setInterval(function () {
  if (!weaponAliasesDirty) {
    return;
  }
  weaponAliasesDirty = false;
  const aliases = {};
  for (const [held, hashes] of weaponAliases) {
    aliases[held] = Array.from(hashes);
  }
  const candidates = {};
  for (const [key, ids] of weaponAliasCandidates) {
    candidates[key] = Array.from(ids);
  }
  SetResourceKvp("FiniAC_damageWeaponAliases", JSON.stringify({
    aliases,
    candidates
  }));
}, 600000);

/** src -> { start, count } for the flood window */
const floodWindows = new Map();
/** sources currently being dropped for flooding */
const floodBlocked = new Set();
const WEAPON_UNARMED = GetHashKey("weapon_unarmed");
const WEAPON_FLAREGUN = GetHashKey("weapon_flaregun");
// NOTE: unused set left over in the original bundle (stungun hashes).
new Set([GetHashKey("weapon_stungun"), GetHashKey("weapon_stungun_mp")]);
const ANIMAL_WEAPONS = new Set([GetHashKey("weapon_animal"), GetHashKey("weapon_cougar")]);
const PLACED_EXPLOSIVES = new Set([GetHashKey("WEAPON_STICKYBOMB"), GetHashKey("WEAPON_PROXMINE")]);
const isWeapon = (data, hash) => (0 | data.weaponType) === hash;
const WEAPON_KNIFE = GetHashKey("weapon_knife");
const WEAPON_TRANQUILIZER = GetHashKey("weapon_tranquilizer");

/** Known exploit damage-packet signatures. */
const DAMAGE_SIGNATURES = [{
  name: "tz-fists",
  match: data => isWeapon(data, WEAPON_UNARMED) && data.damageFlags === 454 && data.weaponDamage === 0 && data.hitComponent === 0 && data.actionResultId === 0
}, {
  name: "accurate-melee",
  match: data => data.damageFlags === 3
}, {
  name: "stealth-kill",
  match: data => isWeapon(data, WEAPON_UNARMED) && data.damageFlags === 454 && data.weaponDamage === 0 && data.hitComponent === 20 && data.overrideDefaultDamage
}, {
  name: "punch-exploit",
  match: data => isWeapon(data, WEAPON_UNARMED) && data.damageFlags === 198 && data.weaponDamage === 1
}, {
  name: "slap-exploit",
  match: data => isWeapon(data, WEAPON_UNARMED) && data.damageFlags === 524810 && data.weaponDamage === 0
}, {
  name: "silenced-fists",
  match: data => isWeapon(data, WEAPON_UNARMED) && data.silenced && data.weaponDamage === 0
}, {
  name: "stab-exploit",
  match: data => isWeapon(data, WEAPON_KNIFE) && data.damageFlags === 454 && data.weaponDamage === 512 && data.actionResultName === 32904
}, {
  name: "tranquilizer",
  match: data => isWeapon(data, WEAPON_TRANQUILIZER) && data.silenced && data.weaponDamage === 0 && (data.damageFlags === 513 || data.damageFlags === 1)
}];

/** Computes the (possibly learned) tick budget for an event-rate bucket. */
function getRateBudget(ctx, bucket, ticksPerSec) {
  const base = RATE_BUDGETS[bucket];
  if (ctx.weapon !== null || bucket !== "bullet") {
    return {
      ...base,
      learned: false
    };
  }
  let perShooter = learnedTickRates.get(ctx.weaponHash);
  if (!perShooter) {
    perShooter = new Map();
    learnedTickRates.set(ctx.weaponHash, perShooter);
    if (learnedTickRates.size > 256) {
      learnedTickRates.delete(learnedTickRates.keys().next().value);
    }
  }
  perShooter.set(ctx.src, Math.max(perShooter.get(ctx.src) ?? 0, ticksPerSec));
  if (perShooter.size > 64) {
    const oldest = perShooter.keys().next().value;
    if (oldest !== ctx.src) {
      perShooter.delete(oldest);
    }
  }
  const others = Array.from(perShooter.entries())
    .filter(([src]) => src !== ctx.src)
    .map(([, rate]) => rate)
    .sort((a, b) => a - b);
  if (others.length < 10) {
    return {
      ...base,
      learned: false
    };
  }
  const p90 = others[Math.min(others.length - 1, Math.floor(0.9 * others.length))];
  const perSec = Math.min(100, Math.max(base.perSec, Math.round(p90 * 1.5)));
  return {
    perSec,
    per10Sec: Math.round(base.per10Sec * perSec / base.perSec),
    learned: true
  };
}

/** Records that a held unknown weapon produced damage with `damageHash`; confirms an alias after 3 players. */
function learnWeaponAlias(heldHash, damageHash, playerKey) {
  const key = `${heldHash}:${damageHash}`;
  let observers = weaponAliasCandidates.get(key);
  if (!observers) {
    observers = new Set();
    weaponAliasCandidates.set(key, observers);
    if (weaponAliasCandidates.size > 512) {
      weaponAliasCandidates.delete(weaponAliasCandidates.keys().next().value);
    }
  }
  if (!observers.has(playerKey)) {
    observers.add(playerKey);
    weaponAliasesDirty = true;
    if (observers.size >= 3) {
      let aliases = weaponAliases.get(heldHash);
      if (!aliases) {
        aliases = new Set();
        weaponAliases.set(heldHash, aliases);
      }
      aliases.add(damageHash);
      Logger.debug(`[DamageAI] weapon alias confirmed ${heldHash} -> ${weaponLogName(damageHash)}`);
    }
  }
}

/**
 * DamageAI rules. Each takes the damage context and returns null or
 * `{ reason, strikes?, debug? }`. The first matching rule wins.
 */
const DAMAGE_RULES = [
  // local-only weapons should never produce network damage
  ctx => ctx.weapon?.localOnly ? {
    reason: "local-only-weapon"
  } : null,

  ctx => {
    for (const signature of DAMAGE_SIGNATURES) {
      if (signature.match(ctx.data)) {
        return {
          reason: "signature",
          strikes: signature.strikes,
          debug: [`signature(${signature.name})`]
        };
      }
    }
    return null;
  },

  ctx => {
    if (ctx.data.damageType !== 2 || ctx.data.weaponDamage !== 0 || ctx.data.isNetTargetPos || (ctx.weapon !== null && ctx.data.weaponType !== 0)) {
      return null;
    }
    return {
      reason: "damage-spam",
      debug: [`weaponType(${ctx.data.weaponType})`, `hitComponent(${ctx.data.hitComponent})`]
    };
  },

  ctx => {
    if (ctx.weaponHash !== WEAPON_UNARMED || !ctx.isPlayerVictim) {
      return null;
    }
    if (!ctx.isMelee && ctx.data.weaponDamage > 0) {
      return {
        reason: !!(524288 & ctx.flags) && !!(1024 & ctx.flags) ? "unarmed-explosive" : "unarmed-bullet"
      };
    }
    return ctx.data.overrideDefaultDamage && ctx.data.weaponDamage > 300 ? {
      reason: "unarmed-damage-cap"
    } : null;
  },

  ctx => {
    if (!ctx.isPlayerVictim) {
      return null;
    }
    const { flags } = ctx;
    if (32 & flags) {
      return {
        reason: "force-instant-kill"
      };
    }
    if (256 & flags && !ctx.isMelee) {
      return {
        reason: "fatal-melee-no-melee"
      };
    }
    if (32768 & flags && ctx.data.weaponDamage > 0) {
      return {
        reason: "ptfx-only-with-damage"
      };
    }
    if (8 & flags && !ctx.isMelee) {
      return {
        reason: "force-melee-no-melee",
        strikes: 2
      };
    }
    if (4 & flags && !ctx.isMelee && ctx.target && ctx.target.Id !== ctx.src && (ctx.weaponHash !== WEAPON_FLAREGUN || ctx.data.weaponDamage !== 0)) {
      return {
        reason: "self-damage-other-victim",
        strikes: 2
      };
    }
    return null;
  },

  ctx => {
    if (ctx.weapon?.class !== "melee" || ctx.isMelee || !ctx.isPlayerVictim || ctx.weaponHash === WEAPON_UNARMED) {
      return null;
    }
    return {
      reason: "melee-weapon-no-melee-flag"
    };
  },

  // event-rate: too many distinct client ticks / victims per second
  ctx => {
    const bucket = getRateBucket(ctx);
    if (!bucket) {
      return null;
    }
    const key = `${ctx.src}:${bucket}`;
    let debug;
    if (ctx.isPlayerVictim) {
      const damageTime = ctx.data.damageTime;
      const ticks1s = new Set();
      const ticks10s = new Set();
      const victims = new Set();
      let events = 0;
      for (const hit of playerHitHistory.get(key) ?? []) {
        if (hit.dt > damageTime - 10000) {
          ticks10s.add(hit.dt);
        }
        if (hit.dt > damageTime - 1000) {
          ticks1s.add(hit.dt);
          victims.add(hit.victim);
          events++;
        }
      }
      const budget = getRateBudget(ctx, bucket, ticks1s.size);
      if (ticks1s.size <= budget.perSec && ticks10s.size <= budget.per10Sec) {
        return null;
      }
      debug = [`bucket(${bucket})`, `clientTicks(${ticks1s.size}/s)`, `clientTicks10(${ticks10s.size}/10s)`, `events(${events}/s)`, `victims(${victims.size}/s)`, `budget(${budget.perSec}/${budget.per10Sec})`, `learned(${budget.learned})`];
    } else {
      const victimCount = pedHitsPerSecond.get(key)?.victims.size ?? 0;
      if (victimCount < 5) {
        return null;
      }
      debug = [`bucket(${bucket})`, "pedTyped(true)", `victims(${victimCount}/s)`];
    }
    if (eventRateReported.isExceeded(ctx.src, 1)) {
      return null;
    }
    eventRateReported.increment(ctx.src);
    return {
      reason: "event-rate",
      debug: [...debug, `knownWeapon(${ctx.weapon !== null})`]
    };
  },

  // flags-churn: many distinct flag combinations for the same weapon within a minute
  ctx => {
    if (!ctx.weapon || ctx.shooter.isInPaintball()) {
      return null;
    }
    const key = `${ctx.src}:${ctx.weaponHash}`;
    const entry = flagsByWeapon.get(key);
    if (entry && entry.flags.size >= 6) {
      flagsByWeapon.delete(key);
      return {
        reason: "flags-churn",
        debug: [`distinctFlags(${Array.from(entry.flags).join(", ")})`]
      };
    }
    return null;
  },

  // melee-distance
  ctx => {
    if (!ctx.isMelee || !ctx.isPlayerVictim || ctx.claimedDist === null) {
      return null;
    }
    if (1048576 & ctx.flags) {
      return null;
    }
    if (ctx.weapon && ctx.weapon.class !== "melee") {
      return null;
    }
    if (ANIMAL_WEAPONS.has(ctx.weaponHash)) {
      return null;
    }
    const maxDist = ctx.weaponHash === WEAPON_UNARMED ? 10 : 15;
    const position = ctx.shooter.Position;
    const targetPosition = ctx.target?.Position;
    const heartbeatDist = position && targetPosition ? Utils.getDistance(...position, ...targetPosition, false) : null;
    let blatant = false;
    if (ctx.claimedDist <= maxDist) {
      blatant = ctx.serverDist !== null && ctx.serverDist > 50 && heartbeatDist !== null && heartbeatDist > 50;
      if (!blatant) {
        return null;
      }
    }
    if (!blatant && heartbeatDist !== null && heartbeatDist <= maxDist + 5) {
      return null;
    }
    return {
      reason: "melee-distance",
      strikes: 2,
      debug: [`paintball(${ctx.shooter.isInPaintball()})`, `blatant(${blatant})`, `heartbeatDist(${heartbeatDist === null ? "null" : heartbeatDist.toFixed(1)})`]
    };
  },

  // kill-distance (non-sniper bullet kills claimed from > 250m)
  ctx => {
    if (!(ctx.data.willKill && ctx.claimedDist !== null && ctx.weapon?.class === "bullet")) {
      return null;
    }
    if (ctx.weapon.group === "GROUP_SNIPER") {
      return null;
    }
    return ctx.claimedDist > 250 ? {
      reason: "kill-distance",
      strikes: 2
    } : null;
  },

  // parent entity checks (damage attributed to a non-player parent entity)
  ctx => {
    if (!ctx.data.parentGlobalId) {
      return null;
    }
    if (ctx.weapon && ["environmental", "vehicle"].includes(ctx.weapon.class)) {
      return null;
    }
    if (ctx.parentIsPlayer) {
      return null;
    }
    if (ctx.parentEntityId !== 0 && DoesEntityExist(ctx.parentEntityId) && GetEntityType(ctx.parentEntityId) === 2) {
      return null;
    }
    if (!ctx.parentEntity || ctx.parentEntity.age < 1000) {
      CancelEvent();
      unknownParentCounter.increment(ctx.src);
      if (!unknownParentCounter.isExceeded(ctx.src, 5)) {
        return null;
      }
      unknownParentCounter.reset(ctx.src);
      return {
        reason: "parent-entity-unknown",
        debug: [`parentEntityId(${ctx.parentEntityId})`, `parentAge(${ctx.parentEntity?.age})`, `parentModel(${ctx.parentEntity?.model})`, `parentExists(${ctx.parentEntity?.exists() ?? DoesEntityExist(ctx.parentEntityId)})`, "dropsInLastMinute(5)"]
      };
    }
    if (ctx.parentEntity.type === 1 && ctx.parentEntity.exists() && ctx.weapon?.class === "bullet") {
      const selectedPedWeapon = GetSelectedPedWeapon(ctx.parentEntityId);
      if (selectedPedWeapon !== ctx.weaponHash) {
        return {
          reason: "parent-ped-weapon-mismatch",
          strikes: 3,
          debug: [`pedWeapon(${weaponLogName(selectedPedWeapon)})`, `parentModel(${ctx.parentEntity.model})`, `parentResource(${ctx.parentEntity.resource})`]
        };
      }
    }
    return null;
  },

  // weapon-not-held / vehicle-weapon-on-foot
  ctx => {
    if (ctx.data.parentGlobalId || !ctx.weapon) {
      return null;
    }
    if (ctx.weapon.class === "vehicle") {
      return DoesEntityExist(ctx.shooterPed) && GetVehiclePedIsIn(ctx.shooterPed, false) === 0 ? {
        reason: "vehicle-weapon-on-foot",
        strikes: 2
      } : null;
    }
    const isHeavyExplosive = ctx.weapon.class === "explosive" && ctx.weapon.group === "GROUP_HEAVY";
    if (!["bullet", "electric", "fire"].includes(ctx.weapon.class) && !isHeavyExplosive) {
      return null;
    }
    const held = new Set([...ctx.shooter.getRecentHeldWeapons(), DoesEntityExist(ctx.shooterPed) ? GetSelectedPedWeapon(ctx.shooterPed) : 0, ctx.shooter.ClientWeapon]);
    if (held.has(ctx.weaponHash)) {
      return null;
    }
    const unknownHeld = Array.from(held).filter(hash => hash !== 0 && weaponByHash(hash) === null);
    if (unknownHeld.length > 0) {
      if (unknownHeld.some(hash => weaponAliases.get(hash)?.has(ctx.weaponHash))) {
        return null;
      }
      const since = Date.now() - 1000;
      const recentShot = ctx.shooter.getRecentShots("damage").find(shot => shot.time >= since && unknownHeld.includes(shot.weapon));
      if (recentShot) {
        learnWeaponAlias(recentShot.weapon, ctx.weaponHash, ctx.shooter.Identifiers?.license ?? ctx.src);
      }
    }
    if (ctx.shooter.isInPaintball() || Utils.isPosInWhitelistZone(ctx.shooter.Position, "SpoofedDamage")) {
      return null;
    }
    return {
      reason: "weapon-not-held",
      strikes: 2,
      debug: [`held(${Array.from(held).map(hash => weaponLogName(hash)).join(", ")})`]
    };
  },

  // weapon-not-in-inventory (framework inventory check)
  ctx => {
    if (ctx.data.parentGlobalId || ctx.weapon?.class !== "bullet" || !Config.get("FrameworkInvWeaponCheck", false)) {
      return null;
    }
    const whitelist = Config.get("FrameworkInvWeaponWhitelist", {});
    if (ctx.weaponHash in whitelist) {
      return null;
    }
    if (ctx.shooter.isInPaintball()) {
      return null;
    }
    if (Utils.isPosInWhitelistZone(ctx.shooter.Position, "InvalidWeapon")) {
      return null;
    }
    const hasWeapon = Framework.hasWeaponInInventory(ctx.src, ctx.weaponHash);
    return hasWeapon === null || hasWeapon ? null : {
      reason: "weapon-not-in-inventory",
      strikes: 2
    };
  },

  // explosive-no-projectile: projectile weapon damage without a recent projectile launch
  ctx => {
    if (!ctx.weapon?.projectile || ctx.data.parentGlobalId) {
      return null;
    }
    if (!["explosive", "fire"].includes(ctx.weapon.class)) {
      return null;
    }
    if (PLACED_EXPLOSIVES.has(ctx.weaponHash)) {
      return null;
    }
    const since = Date.now() - 15000;
    if (ctx.shooter.getRecentShots("projectile").some(shot => shot.time >= since && shot.weapon === ctx.weaponHash)) {
      return null;
    }
    const result = {
      reason: "explosive-no-projectile",
      strikes: 2
    };
    const key = `${ctx.src}:${ctx.weaponHash}`;
    const now = Date.now();
    const last = explosiveNoProjectileAt.get(key);
    if (last !== undefined && now - last < 1500) {
      return recentlyFlagged.isExceeded(`${ctx.src}:${result.reason}`, 1) ? result : null;
    }
    explosiveNoProjectileAt.set(key, now);
    if (explosiveNoProjectileAt.size > 1024) {
      for (const [k, time] of explosiveNoProjectileAt) {
        if (now - time > 1500) {
          explosiveNoProjectileAt.delete(k);
        }
      }
    }
    return result;
  },

  ctx => ctx.data.hitComponent > 21 ? {
    reason: "bad-hit-component",
    strikes: 2
  } : null
];

/** Rate bucket for the event-rate rule: "heavy" | "explosion" | "bullet" | null. */
function getRateBucket(ctx) {
  if (ctx.weapon?.class === "environmental") {
    return null;
  }
  if (ctx.weapon?.class === "vehicle" || ctx.weapon?.group === "GROUP_HEAVY") {
    return "heavy";
  }
  if ((!!(524288 & ctx.flags) && !!(1024 & ctx.flags)) || ctx.weapon?.class === "explosive") {
    return "explosion";
  }
  return ctx.isMelee ? null : "bullet";
}

function isBlockingEnabled() {
  return !!Config.get("AntiBadDamage", false);
}

function blockDamage(ctx, reason) {
  if (isBlockingEnabled()) {
    CancelEvent();
    Logger.debug(`[DamageAI] blocked ${reason} from ${ctx.src}`);
  }
}

/** Sends a DamageAI detection (at most 5 per shooter). */
function reportDamage(ctx, result) {
  const reportCount = reportsPerShooter.get(ctx.shooter) ?? 0;
  if (reportCount >= 5) {
    return;
  }
  reportsPerShooter.set(ctx.shooter, reportCount + 1);
  const debugData = [
    `reason(${result.reason})`,
    `weapon(${weaponLogName(ctx.weaponHash)})`,
    `weaponClass(${ctx.weapon?.class ?? "unknown"})`,
    `flags(${ctx.flags})`,
    `damage(${ctx.data.weaponDamage})`,
    `damageType(${ctx.data.damageType})`,
    `melee(${ctx.isMelee})`,
    `willKill(${ctx.data.willKill})`,
    `claimedDist(${ctx.claimedDist})`,
    `serverDist(${ctx.serverDist})`,
    `selectedWeapon(${weaponLogName(DoesEntityExist(ctx.shooterPed) ? GetSelectedPedWeapon(ctx.shooterPed) : 0)})`,
    `clientWeapon(${weaponLogName(ctx.shooter.ClientWeapon)})`,
    `recentHeld(${ctx.shooter.getRecentHeldWeapons().map(hash => weaponLogName(hash)).join(", ")})`,
    `target(${ctx.target ?? "unknown"})`,
    ...(result.debug ?? []).map(String),
    `data(${JSON.stringify(ctx.data)})`
  ];
  Logger.debug(`[DamageAI] ${result.reason} from ${ctx.shooter.getNameString()}`);
  FiniACModule.default.addClientDetection(ctx.src, {
    type: 97,
    data: [],
    debugData,
    secret: !isBlockingEnabled()
  });
}

/** Returns true (and drops the player) when a source sends more than 1000 events in 5 s. */
function checkEventFlood(src, data) {
  if (floodBlocked.has(src)) {
    return true;
  }
  const now = Date.now();
  const floodWindow = floodWindows.get(src);
  if (!floodWindow || now - floodWindow.start >= 5000) {
    floodWindows.set(src, {
      start: now,
      count: 1
    });
    if (floodWindows.size > 2048) {
      floodWindows.clear();
    }
    return false;
  }
  floodWindow.count++;
  if (floodWindow.count <= 1000) {
    return false;
  }
  floodWindows.delete(src);
  floodBlocked.add(src);
  setTimeout(() => floodBlocked.delete(src), 60000);
  FiniACModule.default.addClientDetection(src, {
    type: 97,
    data: ["event-flood", "events(1000/5s)"],
    debugData: ["reason(event-flood)", `weapon(${weaponLogName(toSignedHash(data.weaponType))})`, `flags(${data.damageFlags})`, `data(${JSON.stringify(data)})`]
  }, false);
  DropPlayer(src, "Network message overflow");
  return true;
}

/** Builds the DamageAI context for player-on-player damage, or null if not applicable. */
function buildDamageContext(source, data) {
  const src = source?.toString();
  const shooter = Players.get(src);
  if (!shooter) {
    return null;
  }
  const victimEntity = NetworkGetEntityFromNetworkId(data.hitGlobalId);
  if (!DoesEntityExist(victimEntity) || !IsPedAPlayer(victimEntity)) {
    return null;
  }
  const shooterPed = GetPlayerPed(src);
  const shooterPedExists = DoesEntityExist(shooterPed);
  const victimOwner = NetworkGetEntityOwner(victimEntity);
  const target = Players.get(victimOwner?.toString());
  if (shooterPedExists && NetworkGetEntityOwner(shooterPed) == victimOwner) {
    return null;
  }
  const weaponHash = toSignedHash(data.weaponType);
  const isPlayerVictim = data.damageType === 3;
  let serverDist = null;
  if (shooterPedExists) {
    serverDist = Math.floor(Utils.getDistance(...GetEntityCoords(shooterPed), ...GetEntityCoords(victimEntity), false));
  }
  const parentEntityId = data.parentGlobalId ? NetworkGetEntityFromNetworkId(data.parentGlobalId) : 0;
  const parentIsPlayer = parentEntityId !== 0 && DoesEntityExist(parentEntityId) && IsPedAPlayer(parentEntityId);
  return {
    src,
    shooter,
    shooterPed,
    target,
    victimEntity,
    data,
    weaponHash,
    weapon: weaponByHash(weaponHash),
    flags: data.damageFlags,
    isMelee: !!(2 & data.damageFlags),
    isPlayerVictim,
    claimedDist: isPlayerVictim ? data.f112_1 : null,
    serverDist,
    parentEntityId,
    parentEntity: parentEntityId ? Entities.getById(parentEntityId) : null,
    parentIsPlayer
  };
}

/** Records hit history used by the event-rate rule. */
function trackHitRate(ctx) {
  const bucket = getRateBucket(ctx);
  if (!bucket) {
    return;
  }
  const key = `${ctx.src}:${bucket}`;
  const now = Date.now();
  const victim = ctx.data.hitGlobalId || ctx.data.hitGlobalIds?.[0] || 0;
  if (ctx.isPlayerVictim) {
    const damageTime = ctx.data.damageTime;
    const history = playerHitHistory.get(key) ?? [];
    history.push({
      dt: damageTime,
      victim,
      wall: now
    });
    const trimmed = history.filter(hit => hit.wall >= now - 15000 && hit.dt >= damageTime - 10000 && hit.dt <= damageTime + 1000).slice(-400);
    playerHitHistory.set(key, trimmed);
    if (playerHitHistory.size > 2048) {
      for (const [k, hits] of playerHitHistory) {
        const last = hits[hits.length - 1];
        if (!last || last.wall < now - 15000) {
          playerHitHistory.delete(k);
        }
      }
    }
  } else {
    const sec = Math.floor(now / 1000);
    let entry = pedHitsPerSecond.get(key);
    if (!(entry && entry.sec === sec)) {
      entry = {
        sec,
        victims: new Set()
      };
      pedHitsPerSecond.set(key, entry);
    }
    entry.victims.add(victim);
    if (pedHitsPerSecond.size > 2048) {
      for (const [k, value] of pedHitsPerSecond) {
        if (value.sec < sec - 5) {
          pedHitsPerSecond.delete(k);
        }
      }
    }
  }
}

/** Records distinct damage flag combinations per weapon (for the flags-churn rule). */
function trackFlags(ctx) {
  if (!ctx.weapon || ctx.shooter.isInPaintball()) {
    return;
  }
  const now = Date.now();
  const key = `${ctx.src}:${ctx.weaponHash}`;
  let entry = flagsByWeapon.get(key);
  if (!entry || now - entry.windowStart > 60000) {
    entry = {
      windowStart: now,
      flags: new Set()
    };
    flagsByWeapon.set(key, entry);
  }
  entry.flags.add(ctx.flags & -8389122);
  if (flagsByWeapon.size > 4096) {
    for (const [k, value] of flagsByWeapon) {
      if (now - value.windowStart > 60000) {
        flagsByWeapon.delete(k);
      }
    }
  }
}

function runDamageAi(source, data) {
  if (Config.get("Game", "gta5") !== "gta5") {
    return;
  }
  if (Players.list()[String(source)]?.isAdminFrozen()) {
    CancelEvent();
    return;
  }
  try {
    const ctx = buildDamageContext(source, data);
    if (!ctx) {
      return;
    }
    if (ctx.flags >= 33554432) {
      return;
    }
    trackHitRate(ctx);
    trackFlags(ctx);
    for (const rule of DAMAGE_RULES) {
      const result = rule(ctx);
      if (!result) {
        continue;
      }
      const strikes = result.strikes ?? 0;
      const key = `${ctx.src}:${result.reason}`;
      if (strikes > 1) {
        strikeCounter.increment(key);
        if (!strikeCounter.isExceeded(key, strikes)) {
          // Not enough strikes yet; still block if this reason was flagged recently.
          if (recentlyFlagged.isExceeded(key, 1)) {
            blockDamage(ctx, result.reason);
          }
          return;
        }
        strikeCounter.reset(key);
        recentlyFlagged.increment(key);
      }
      blockDamage(ctx, result.reason);
      reportDamage(ctx, result);
      return;
    }
  } catch (err) {
    Logger.debug("DamageAI error", err?.message ?? err);
  }
}

const godmodeHealthCounter = new RollingCounter(15000);
const godmodeArmourCounter = new RollingCounter(15000);
const godmodeV3Counter = new RollingCounter(30000);
const spoofedDamageCounter = new RollingCounter(10000);
const damageRatelimit = new RollingCounter(3000);
const selfDamageFlagReported = new RollingCounter(2000);
/** src -> Map(targetId -> time the target was counted as "hit") */
const recentDamageTargets = {};

function runLegacyChecks(source, data) {
  const victimEntity = NetworkGetEntityFromNetworkId(data.hitGlobalId);
  const src = source.toString();
  const victimExists = DoesEntityExist(victimEntity);
  const victimIsPlayer = victimExists && IsPedAPlayer(victimEntity);
  const victimOwner = victimExists ? NetworkGetEntityOwner(victimEntity)?.toString() : "";
  const shooter = Players.get(src);
  if (shooter && victimExists) {
    shooter.recordShot(GetEntityCoords(victimEntity), 0 | data.weaponType);
  }
  const weaponHash = 0 | data.weaponType;
  const target = victimIsPlayer ? Players.get(victimOwner) : undefined;
  if (shooter) {
    Profiler.enter("weaponDamageEvent:log");
    ServerChecksModule.default.logGameEvent({
      type: "weaponDamage",
      player: shooter,
      target,
      data: {
        weaponType: weaponHash,
        ...data,
        targetExists: victimExists,
        targetIsPlayer: victimIsPlayer,
        targetType: victimExists ? GetEntityType(victimEntity) : 0,
        targetModel: victimExists && !victimIsPlayer ? GetEntityModel(victimEntity) : 0,
        targetOwner: victimOwner
      }
    });
    Profiler.exit();
  }
  if (!victimIsPlayer) {
    return;
  }
  Profiler.enter("weaponDamageEvent:init");
  const targetId = victimOwner;
  const eventLogs = Config.get("EventLogs", "none");
  if (!shooter || !target) {
    Profiler.exit();
    return;
  }
  const shooterName = shooter.getNameString();
  const targetName = target.getNameString();
  if (eventLogs == "full") {
    Logger.info(`weapon damage, from(${shooterName}) target(${targetName}) weapon(${weaponHash})`);
  }

  // Damage rate limit: too many distinct targets damaged within the timer.
  const ratelimitTimer = Config.get("DamageRatelimitTimer", 3000);
  const ratelimitMax = Config.get("DamageRatelimitMax", 5);
  const damageThreshold = Config.get("DamageRatelimitDamageThreshold", 300);
  damageRatelimit.setInterval(ratelimitTimer);
  recentDamageTargets[src] = recentDamageTargets[src] || new Map();
  const targets = recentDamageTargets[src];
  const now = Date.now();
  const damageKey = `${src}:${targetId}`;
  for (const [id, time] of targets) {
    if (now - time >= ratelimitTimer) {
      targets.delete(id);
    }
  }
  const damage = 0 | data?.weaponDamage;
  if (damage > 0 && !targets.has(targetId)) {
    damageRatelimit.incrementBy(damageKey, damage);
    if (damageThreshold > 0 && damageRatelimit.isExceeded(damageKey, damageThreshold)) {
      targets.set(targetId, now);
      damageRatelimit.reset(damageKey);
    }
  }
  if (data?.willKill) {
    targets.set(targetId, now);
    damageRatelimit.reset(damageKey);
  }
  if (targets.size >= ratelimitMax) {
    const targetNames = Array.from(targets.keys()).map(id => Players.get(id)?.getNameString());
    FiniACModule.default.addClientDetection(src, {
      type: 64,
      data: [`targets(${targetNames.join(", ")})`]
    });
    CancelEvent();
  }

  const playerPed = GetPlayerPed(src);
  if (DoesEntityExist(playerPed) && NetworkGetEntityOwner(playerPed) == NetworkGetEntityOwner(victimEntity)) {
    Profiler.exit();
    return;
  }
  const distance = Math.floor(Utils.getDistance(...GetEntityCoords(playerPed), ...GetEntityCoords(victimEntity), false));
  Profiler.exit();

  // Kill distance
  const maxKillDistance = Config.get("MaxKillDistance", 500);
  if (maxKillDistance > 0 && data?.willKill) {
    Profiler.enter("weaponDamageEvent:checkDistance");
    if (distance > maxKillDistance) {
      const targetPosition = target.Position;
      const shooterPosition = shooter.Position;
      if (targetPosition && shooterPosition) {
        if (Utils.getDistance(...targetPosition, ...shooterPosition, false) > maxKillDistance) {
          FiniACModule.default.addClientDetection(src, {
            type: 47,
            data: [`distance(${distance}m)`, `weaponHash(${weaponHash})`]
          });
          CancelEvent();
        }
      }
    }
    Profiler.exit();
  }

  // Anti taze
  if (Config.get("AntiTaze", false)) {
    const maxTazeDistance = Config.get("AntiTazeMaxDistance", 8);
    if (weaponHash == GetHashKey("WEAPON_STUNGUN") && distance > maxTazeDistance) {
      FiniACModule.default.addClientDetection(src, {
        type: 27,
        data: [`distance(${distance}m)`]
      });
      CancelEvent();
    }
  }

  // Blacklisted weapons
  const blacklistedWeapons = Config.get("blacklistedWeapons", {});
  Profiler.enter("weaponDamageEvent:blacklistedWeapon");
  if (weaponHash in blacklistedWeapons && !Utils.isPosInWhitelistZone(Players.get(src)?.Position ?? GetEntityCoords(playerPed), "BlacklistedWeapon")) {
    FiniACModule.default.addClientDetection(src, {
      type: 20,
      data: ["weapon_damage", `weaponHash(${blacklistedWeapons[weaponHash]})`, `distance(${distance}m)`]
    });
    CancelEvent();
    Profiler.exit();
    return;
  }
  Profiler.exit();

  // Damage event mismatch (spoofed damage)
  if (Config.get("AntiDamageEventMismatch", false)) {
    Profiler.enter("weaponDamageEvent:damageEvCheck");
    if (data.parentGlobalId) {
      const parentEntityId = NetworkGetEntityFromNetworkId(data.parentGlobalId);
      const parentEntity = Entities.getById(parentEntityId);
      if (!parentEntity || parentEntity.age < 1000) {
        spoofedDamageCounter.increment(src);
        if (spoofedDamageCounter.isExceeded(src, 5)) {
          FiniACModule.default.addClientDetection(src, {
            type: 75,
            data: [],
            debugData: ["SpoffedDmg ent check", `weaponType(${WeaponList[weaponHash] ?? weaponHash})`, `entityId(${parentEntityId})`, `entityAge(${parentEntity?.age})`, `entityModel(${parentEntity?.model})`, `entityExists(${DoesEntityExist(parentEntityId)})`, `data(${JSON.stringify(data)})`],
            secret: true
          });
          CancelEvent();
          spoofedDamageCounter.reset(src);
        }
      }
    } else {
      try {
        const heldWeapons = new Set([...shooter.getRecentHeldWeapons(), GetSelectedPedWeapon(playerPed)]);
        if (weaponHash in WeaponList && !heldWeapons.has(weaponHash)) {
          const exemptZones = [];
          if (GetResourceState("pug-paintball") == "started") {
            exemptZones.push(...PaintballCoords);
          }
          const position = shooter.Position;
          const exempt = !position || exemptZones.some(zone => Utils.getDistance(...zone, ...position, false) < 150) || Utils.isPosInWhitelistZone(position, "SpoofedDamage");
          if (!exempt) {
            spoofedDamageCounter.increment(src);
            if (spoofedDamageCounter.isExceeded(src, 2)) {
              FiniACModule.default.addClientDetection(src, {
                type: 50,
                data: [`weaponType(${WeaponList[weaponHash]})`, `shooterWeapons(${Array.from(heldWeapons).map(hash => WeaponList[hash] || hash).map(name => -1569615261 == name ? "weapon_unarmed" : name).join(", ")})`]
              });
              CancelEvent();
              spoofedDamageCounter.reset(src);
            }
          }
        }
      } catch (err) {
        Logger.warn("Error checking for SpoofedDamage", err.message || err);
      }
    }
    Profiler.exit();
  }

  // Self-damage flag used against another player
  if (Config.get("AntiSpoofedDamage", false) && Config.get("Game") === "gta5") {
    const damageFlags = data.damageFlags;
    if (4 & damageFlags && weaponHash in WeaponList && !data.willKill) {
      if (distance > 5 && !selfDamageFlagReported.isExceeded(src, 1)) {
        FiniACModule.default.addClientDetection(src, {
          type: 50,
          data: [],
          debugData: [`weaponType(${WeaponList[weaponHash]})`, `damageFlags(${damageFlags})`, `target(${target})`, `distance(${distance}m)`]
        });
        selfDamageFlagReported.increment(src);
      }
      CancelEvent();
    }
  }

  // Godmode v3: victim flagged invincible
  const playerInvincible = GetPlayerInvincible(target.Id);
  if (Config.get("AntiGodmode3", false) && playerInvincible) {
    Profiler.enter("weaponDamageEvent:gm3");
    const targetPed = GetPlayerPed(target.Id);
    const exempt = Framework.isDead(target.Id) || Utils.isPosInWhitelistZone(target.Position, "GodModeV3") || IsPedRagdoll(targetPed) || target.State?.activeTasks?.some(task => task == 97 || task == 134);
    if (!exempt) {
      godmodeV3Counter.increment(target.Id);
      if (godmodeV3Counter.isExceeded(target.Id, 4)) {
        FiniACModule.default.addClientDetection(target.Id, {
          type: 58,
          data: ["PlayerInvincible"],
          debugData: [`activeTasks(${JSON.stringify(target.State?.activeTasks)})`]
        });
        godmodeV3Counter.reset(target.Id);
      }
    }
    Profiler.exit();
  }

  // Godmode v2: victim health/armour still full 750ms after damage
  if (Config.get("AntiGodmode2", false)) {
    Profiler.enter("weaponDamageEvent:gm2");
    const { weaponDamage, damageFlags } = data;
    if (data.overrideDefaultDamage && weaponDamage > 0 && !(2 & damageFlags) && !data.willKill && !playerInvincible && !Framework.isDead(target.Id) && !Utils.isPosInWhitelistZone(target.Position, "GodModeV2") && !target.State?.activeTasks?.some(task => task == 97 || task == 134)) {
      const healthAtDamage = GetEntityHealth(victimEntity);
      const armourAtDamage = GetPedArmour(victimEntity);
      const buildDebugData = () => {
        let debug = [];
        try {
          debug = [`shooter(${shooter})`, `distance(${distance.toFixed(2)}m)`, `activeTasks(${JSON.stringify(target.State?.activeTasks)})`, `damageFlags(${data.damageFlags})`, `damageType(${data.damageType})`, `health(${GetEntityHealth(victimEntity)})`, `armour(${GetPedArmour(victimEntity)})`, `healthAtDamage(${healthAtDamage})`, `armourAtDamage(${armourAtDamage})`, `packetLoss(${GetPlayerPeerStatistics(target.Id, 0)})`, `packetLossEpoch(${GetPlayerPeerStatistics(target.Id, 2)})`, `rtt(${GetPlayerPeerStatistics(target.Id, 3)})`, `rttVariance(${GetPlayerPeerStatistics(target.Id, 4)})`];
        } catch {}
        return debug;
      };
      setTimeout(() => {
        const armour = GetPedArmour(victimEntity);
        if (armour > 0) {
          const playerMaxArmour = GetPlayerMaxArmour(target.Id);
          if (armour >= playerMaxArmour && !(64 & damageFlags)) {
            godmodeArmourCounter.increment(src);
            if (godmodeArmourCounter.isExceeded(src, 5)) {
              FiniACModule.default.addClientDetection(target.Id, {
                type: 57,
                data: [`damage(${weaponDamage})`, `weaponHash(${weaponHash})`, `armour(${armour})`, `maxArmour(${playerMaxArmour})`],
                debugData: buildDebugData()
              });
              godmodeArmourCounter.reset(src);
            }
          }
        } else {
          const health = GetEntityHealth(victimEntity);
          const entityMaxHealth = GetEntityMaxHealth(victimEntity);
          if (health > 0 && health >= entityMaxHealth) {
            godmodeHealthCounter.increment(src);
            if (godmodeHealthCounter.isExceeded(src, 5)) {
              FiniACModule.default.addClientDetection(target.Id, {
                type: 57,
                data: [`damage(${weaponDamage})`, `weaponHash(${weaponHash})`, `health(${health})`, `maxHealth(${entityMaxHealth})`],
                debugData: buildDebugData()
              });
              godmodeHealthCounter.reset(src);
            }
          }
        }
      }, 750);
    }
    Profiler.exit();
  }
}
