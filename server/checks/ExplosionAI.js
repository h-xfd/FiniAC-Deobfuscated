"use strict";

/**
 * "Explosion AI": validates explosion events against a plausible cause
 * (projectile launches, mines, held weapons, nearby/attached entities, explosion chains)
 * and blocks / flags explosions that have none.
 *
 * NOTE: the explosion event payload fields `cu`, `cv`, `cw`, `cx`, `cy`, `cz`, `da` look like
 * obfuscator-renamed property names (the debug output labels some of them: cz = f242,
 * cu = f243, da = f240, cy = f191). They are preserved as-is.
 */
const Config = require("../config/Config").default;
const Players = require("../player/Players").default;
const Logger = require("../util/Logger").default;
const FiniACModule = require("../index");
const { Entities } = require("../entities/Entities");
const Counter = require("../util/CounterIndex").default;

const Settings = {
  Block: true,
  ProjectileTypes: new Set([0, 1, 2, 3, 4, 19, 22, 32, 38, 39]),
  VehicleTypes: new Set([6, 7, 8, 10, 15, 17, 26, 29, 31, 37]),
  ObjectTypes: new Set([9, 14, 23, 27, 28, 34]),
  HarmlessTypes: new Set([11, 12, 13, 20, 21, 24, 30, 35]),
  LaunchWindowMs: 10000,
  MaxLaunchRecords: 64,
  MineWindowMs: 1800000,
  MaxMineRecords: 12,
  SameTypeChainMs: 1500,
  WeaponFallbackRadius: 75,
  MinEntityAgeMs: 5000,
  TooYoungScoreAtZeroAge: 5,
  TooYoungScoreThreshold: 12,
  TooYoungScoreWindowMs: 30000,
  MaxSenderDistance: 500,
  VehicleRadius: 12,
  ObjectRadius: 10,
  VehicleRadiusByType: new Map([[7, 18], [8, 40], [17, 25], [31, 60]]),
  ObjectRadiusByType: new Map([[9, 25]]),
  AmbientPopTypes: new Set([1, 2, 3, 4, 5, 6]),
  RemovedEntityWindowMs: 5000,
  EntityChainWindowMs: 1500,
  EntityChainRadius: 25,
  ExplosionChain: new Map([[31, {
    FromTypes: new Set([30]),
    WindowMs: 1500,
    Radius: 90
  }]]),
  OriginEpsilon: 5,
  DispersionMinDist: 150,
  DispersionPairWindowMs: 5000,
  DispersionThreshold: 4
};

const ENTITY_TYPE_VEHICLE = 2;
const ENTITY_TYPE_OBJECT = 3;

/** sender -> [{ weapon, time }] of recent projectile launches. */
const launchRecords = new Map();
/** sender -> [{ weapon, time }] of recently placed mines / sticky bombs. */
const mineRecords = new Map();
/** sender -> { expType, time } of the last allowed explosion. */
const lastAllowedBySender = new Map();
/** sender -> { pos, time } of the last harmless explosion (dispersion check). */
const lastHarmlessBySender = new Map();
/** Ring buffer (max 512) of recent explosions: { time, pos, expType, sender }. */
const recentExplosions = [];
const blockCounter = new Counter(3600000);
const dispersionCounter = new Counter(600000);
const tooYoungScores = new Counter(Settings.TooYoungScoreWindowMs);
const WEAPON_EXPLOSION_HASH = GetHashKey("WEAPON_EXPLOSION") >>> 0;
const MINE_WEAPON_HASHES = new Set([GetHashKey("WEAPON_STICKYBOMB") >>> 0, GetHashKey("WEAPON_PROXMINE") >>> 0]);

/** Drops records older than `minTime` from a sender -> records map. */
function pruneRecords(recordMap, minTime) {
  for (const [sender, records] of recordMap) {
    const kept = records.filter((record) => record.time >= minTime);
    if (kept.length === 0) {
      recordMap.delete(sender);
    } else if (kept.length !== records.length) {
      recordMap.set(sender, kept);
    }
  }
}

/**
 * Consumes (removes) the newest record within the window, preferring one with a matching weapon.
 * @returns {boolean} whether a record was consumed
 */
function consumeRecord(recordMap, sender, weapon, windowMs) {
  const records = recordMap.get(sender);
  if (!records || records.length === 0) {
    return false;
  }
  const minTime = Date.now() - windowMs;
  let index = -1;
  if (weapon != null) {
    for (let i = records.length - 1; i >= 0; i--) {
      if (records[i].time >= minTime && records[i].weapon === weapon) {
        index = i;
        break;
      }
    }
  }
  if (index === -1) {
    for (let i = records.length - 1; i >= 0; i--) {
      if (records[i].time >= minTime) {
        index = i;
        break;
      }
    }
  }
  if (index === -1) {
    return false;
  }
  records.splice(index, 1);
  return true;
}

/** Returns true if a recently removed entity of `entityType` is a plausible explosion source. */
function hasPlausibleRemovedEntity(entityType) {
  for (const removed of Entities.getRemovedEntities(Settings.RemovedEntityWindowMs)) {
    if (removed.type !== entityType) {
      continue;
    }
    const isAmbient = removed.popType != null && Settings.AmbientPopTypes.has(removed.popType);
    const age = (removed.timeRemoved ?? Date.now()) - removed.timeCreated;
    if (isAmbient || age >= Settings.MinEntityAgeMs) {
      return true;
    }
  }
  return false;
}

/**
 * Validates a vehicle / object explosion.
 * @param ctx explosion context
 * @param entityType 2 (vehicle) or 3 (object)
 */
function checkEntityExplosion(ctx, entityType) {
  if (ctx.data.cz) {
    return allowExplosion(ctx, "map-dummy");
  }
  let tooYoung = false;
  let youngestAgeMs = null;
  const trackYoungest = (ageMs) => {
    if (ageMs != null && (youngestAgeMs == null || ageMs < youngestAgeMs)) {
      youngestAgeMs = ageMs;
    }
  };
  if (ctx.attachEntity) {
    const attachType = GetEntityType(ctx.attachEntity);
    if (attachType === entityType || entityType === ENTITY_TYPE_OBJECT && attachType === ENTITY_TYPE_VEHICLE) {
      const { verdict, ageMs } = getEntityAgeVerdict(ctx.attachEntity, ctx.attachTracked);
      if (verdict === "ok") {
        return allowExplosion(ctx, "attach-entity");
      }
      if (verdict === "too-young") {
        tooYoung = true;
        trackYoungest(ageMs);
      }
    }
  } else if (ctx.relative && hasPlausibleRemovedEntity(entityType)) {
    return allowExplosion(ctx, "removed-entity");
  }
  if (ctx.pos) {
    const radius = (entityType === ENTITY_TYPE_VEHICLE ? Settings.VehicleRadiusByType : Settings.ObjectRadiusByType).get(ctx.expType) ??
      (entityType === ENTITY_TYPE_VEHICLE ? Settings.VehicleRadius : Settings.ObjectRadius);
    const nearby = findNearbyEntity(ctx, radius, entityType);
    if (nearby.found) {
      return allowExplosion(ctx, "nearby-entity");
    }
    tooYoung = tooYoung || nearby.tooYoung;
    trackYoungest(nearby.youngestAgeMs);
    if (entityType === ENTITY_TYPE_OBJECT) {
      const nearbyVehicle = findNearbyEntity(ctx, Settings.VehicleRadiusByType.get(ctx.expType) ?? Settings.VehicleRadius, ENTITY_TYPE_VEHICLE);
      if (nearbyVehicle.found) {
        return allowExplosion(ctx, "nearby-vehicle");
      }
      tooYoung = tooYoung || nearbyVehicle.tooYoung;
      trackYoungest(nearbyVehicle.youngestAgeMs);
    }
    const chain = Settings.ExplosionChain.get(ctx.expType);
    if (chain && hasRecentExplosionOfTypes(chain.FromTypes, ctx.pos, chain.WindowMs, chain.Radius)) {
      return allowExplosion(ctx, "chain");
    }
    if (hasRecentExplosionOfTypes(new Set([ctx.expType]), ctx.pos, Settings.EntityChainWindowMs, Settings.EntityChainRadius)) {
      return allowExplosion(ctx, "chain");
    }
  }
  if (tooYoung) {
    const ageSeconds = (youngestAgeMs ?? 0) / 1000;
    const score = Math.max(0, Settings.TooYoungScoreAtZeroAge - ageSeconds);
    tooYoungScores.incrementBy(ctx.sender, score);
    return !!tooYoungScores.isExceeded(ctx.sender, Settings.TooYoungScoreThreshold) &&
      blockExplosion(ctx, entityType === ENTITY_TYPE_VEHICLE ? "vehicle-too-young" : "entity-too-young", [
        `entityAge(${youngestAgeMs ?? "unknown"}ms)`,
        `score(${score.toFixed(2)})`,
        `scoreTotal(${tooYoungScores.getTotal(ctx.sender).toFixed(2)})`
      ]);
  }
  if (!ctx.pos) {
    return blockExplosion(ctx, "unresolved-pos");
  }
  const position = ctx.player.Position;
  if (position) {
    if (distance3d(position, ctx.pos) > Settings.MaxSenderDistance) {
      return allowExplosion(ctx, "outside-sender-bubble");
    }
  }
  return blockExplosion(ctx, entityType === ENTITY_TYPE_VEHICLE ? "no-vehicle-nearby" : "no-entity-nearby");
}

/**
 * Classifies an entity as a plausible explosion source by age / population type.
 * @returns {{verdict: "invalid"|"ok"|"too-young", ageMs: number|null}}
 */
function getEntityAgeVerdict(entity, tracked) {
  if (!DoesEntityExist(entity)) {
    return {
      verdict: "invalid",
      ageMs: null
    };
  }
  if (!tracked) {
    return {
      verdict: "ok",
      ageMs: null
    };
  }
  if (tracked.popType != null && Settings.AmbientPopTypes.has(tracked.popType)) {
    return {
      verdict: "ok",
      ageMs: null
    };
  }
  const ageMs = Date.now() - tracked.timeCreated;
  return {
    verdict: ageMs >= Settings.MinEntityAgeMs ? "ok" : "too-young",
    ageMs: ageMs
  };
}

/**
 * Looks for a plausible source entity of `entityType` within `radius` of the explosion,
 * including recently removed entities.
 */
function findNearbyEntity(ctx, radius, entityType) {
  const pos = ctx.pos;
  let tooYoung = false;
  let youngestAgeMs = null;
  const trackYoungest = (ageMs) => {
    if (ageMs != null && (youngestAgeMs == null || ageMs < youngestAgeMs)) {
      youngestAgeMs = ageMs;
    }
  };
  const candidates = [];
  if (ctx.attachEntity) {
    candidates.push(ctx.attachEntity);
  }
  if (ctx.ownerEntity) {
    candidates.push(ctx.ownerEntity);
  }
  candidates.push(...GetEntitiesInRadius(...pos, radius, entityType, true));
  for (const entity of candidates) {
    if (!DoesEntityExist(entity)) {
      continue;
    }
    if (GetEntityType(entity) !== entityType) {
      continue;
    }
    if (distance3d(pos, GetEntityCoords(entity)) > radius) {
      continue;
    }
    const { verdict, ageMs } = getEntityAgeVerdict(entity, Entities.getById(entity));
    if (verdict === "ok") {
      return {
        found: true,
        tooYoung: false,
        youngestAgeMs: null
      };
    }
    if (verdict === "too-young") {
      tooYoung = true;
      trackYoungest(ageMs);
    }
  }
  for (const removed of Entities.getRemovedEntities(Settings.RemovedEntityWindowMs)) {
    if (removed.type !== entityType) {
      continue;
    }
    if (!removed.posRemoved) {
      continue;
    }
    if (distance3d(pos, removed.posRemoved) > radius) {
      continue;
    }
    const isAmbient = removed.popType != null && Settings.AmbientPopTypes.has(removed.popType);
    const age = (removed.timeRemoved ?? Date.now()) - removed.timeCreated;
    if (isAmbient || age >= Settings.MinEntityAgeMs) {
      return {
        found: true,
        tooYoung: false,
        youngestAgeMs: null
      };
    }
    tooYoung = true;
    trackYoungest(age);
  }
  return {
    found: false,
    tooYoung: tooYoung,
    youngestAgeMs: youngestAgeMs
  };
}

/** Marks an explosion as allowed. Always returns false (not blocked). */
function allowExplosion(ctx, via) {
  Logger.debug(`explosion allowed src=${ctx.sender} type=${ctx.expType} via=${via}`);
  if (via !== "same-type-chain") {
    lastAllowedBySender.set(ctx.sender, {
      expType: ctx.expType,
      time: Date.now()
    });
  }
  if (ctx.pos && (ctx.posSource === "payload" || ctx.posSource === "attach")) {
    recordExplosion(ctx.expType, ctx.pos, ctx.sender);
  }
  return false;
}

/** Builds the debug data attached to an Explosion AI detection. */
function buildBlockDebugData(ctx, reason) {
  const data = ctx.data;
  const debugData = [
    `reason(${reason})`,
    `type(${ctx.expType})`,
    `pos(${ctx.pos ? formatPos(ctx.pos) : "none"})`,
    `posSource(${ctx.posSource})`,
    `relative(${ctx.relative})`,
    `attachNetId(${ctx.attachNetId})`,
    `ownerNetId(${data.ownerNetId || data.cw || 0})`,
    `f242(${data.cz})`,
    `f243(${data.cu})`,
    `f240(${data.da})`,
    `f191(${data.cy})`
  ];
  if (ctx.attachEntity) {
    const attachAge = ctx.attachTracked ? Date.now() - ctx.attachTracked.timeCreated : null;
    debugData.push(
      `attachModel(${GetEntityModel(ctx.attachEntity)})`,
      `attachType(${GetEntityType(ctx.attachEntity)})`,
      `attachPopType(${GetEntityPopulationType(ctx.attachEntity)})`,
      `attachAge(${attachAge != null ? `${attachAge}ms` : "untracked"})`,
      `attachResource(${ctx.attachTracked?.resource ?? "unknown"})`
    );
  }
  if (ctx.category === "projectile") {
    const payloadWeapon = data.cx ? data.cx >>> 0 : null;
    const launches = launchRecords.get(ctx.sender) ?? [];
    const mines = mineRecords.get(ctx.sender) ?? [];
    debugData.push(
      `payloadWeapon(${payloadWeapon})`,
      `launches(${launches.length})`,
      `launchWeapons(${[...new Set(launches.map((launch) => launch.weapon))].join(",") || "none"})`,
      `mines(${mines.length})`,
      `heldWeapons(${ctx.player.getRecentHeldWeapons().join(",") || "none"})`
    );
  }
  if ((ctx.category === "vehicle" || ctx.category === "object") && ctx.pos) {
    const nearbyVehicles = GetEntitiesInRadius(...ctx.pos, 15, 2, true);
    const nearbyObjects = GetEntitiesInRadius(...ctx.pos, 15, 3, true);
    debugData.push(`nearbyVehicles(${nearbyVehicles.length})`, `nearbyObjects(${nearbyObjects.length})`);
    const sameCategory = ctx.category === "vehicle" ? nearbyVehicles : nearbyObjects;
    if (sameCategory.length > 0) {
      const closest = sameCategory[0];
      const tracked = Entities.getById(closest);
      const closestAge = tracked ? Date.now() - tracked.timeCreated : null;
      debugData.push(
        `closestModel(${GetEntityModel(closest)})`,
        `closestAge(${closestAge != null ? `${closestAge}ms` : "untracked"})`,
        `closestPopType(${GetEntityPopulationType(closest)})`,
        `closestDist(${distance3d(ctx.pos, GetEntityCoords(closest)).toFixed(1)}m)`
      );
    }
  }
  const position = ctx.player.Position;
  if (position && ctx.pos) {
    debugData.push(`playerDist(${distance3d(ctx.pos, position).toFixed(1)}m)`);
  }
  return debugData;
}

/**
 * Blocks an explosion (cancels the event when blocking is on) and flags the sender
 * after repeated blocks.
 * @returns {boolean} Settings.Block
 */
function blockExplosion(ctx, reason, extraDebug) {
  Logger.debug(`[ExplosionAI] Blocked (${reason}) type=${ctx.expType} src=${ctx.sender} (${ctx.player.getNameString()})`);
  if (Settings.Block) {
    blockCounter.increment(ctx.sender);
    if (blockCounter.isExceeded(ctx.sender, 2)) {
      const debugData = buildBlockDebugData(ctx, reason);
      if (extraDebug) {
        debugData.push(...extraDebug);
      }
      debugData.push(`count(${blockCounter.getTotal(ctx.sender)})`);
      FiniACModule.default.addClientDetection(ctx.sender, {
        type: 84,
        debugData: debugData,
        secret: false
      });
    }
    CancelEvent();
  }
  return Settings.Block;
}

function distance3d(a, b) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function formatPos(pos) {
  return `${pos[0].toFixed(1)},${pos[1].toFixed(1)},${pos[2].toFixed(1)}`;
}

function recordExplosion(expType, pos, sender) {
  recentExplosions.push({
    time: Date.now(),
    pos: pos,
    expType: expType,
    sender: sender
  });
  if (recentExplosions.length > 512) {
    recentExplosions.shift();
  }
}

function hasRecentExplosionOfTypes(types, pos, windowMs, radius) {
  const minTime = Date.now() - windowMs;
  return recentExplosions.some((explosion) => explosion.time >= minTime && types.has(explosion.expType) && distance3d(pos, explosion.pos) <= radius);
}

/**
 * Builds the explosion context, resolving the explosion position from the attached
 * entity, the payload, the owner entity or the sender's ped (in that order).
 */
function buildContext(sender, player, data, expType, category) {
  const attachNetId = data.cu && data.cv ? data.cv : 0;
  const relative = attachNetId !== 0;
  let attachEntity = null;
  if (attachNetId) {
    const entity = NetworkGetEntityFromNetworkId(attachNetId);
    if (entity && entity !== 0 && DoesEntityExist(entity)) {
      attachEntity = entity;
    }
  }
  const ownerNetId = (data.ownerNetId && data.ownerNetId !== 0 ? data.ownerNetId : 0) || (data.cw && data.cw !== 0 ? data.cw : 0);
  let ownerEntity = null;
  if (ownerNetId) {
    const entity = NetworkGetEntityFromNetworkId(ownerNetId);
    if (entity && entity !== 0 && DoesEntityExist(entity)) {
      ownerEntity = entity;
    }
  }
  let pos = null;
  let posSource = "none";
  const payloadPos = data.posX != null && data.posY != null && data.posZ != null ? [data.posX, data.posY, data.posZ] : null;
  if (relative) {
    if (attachEntity) {
      pos = GetEntityCoords(attachEntity);
      posSource = "attach";
    }
  } else if (payloadPos) {
    const nearOrigin = Math.abs(payloadPos[0]) < Settings.OriginEpsilon && Math.abs(payloadPos[1]) < Settings.OriginEpsilon && Math.abs(payloadPos[2]) < Settings.OriginEpsilon;
    if (!nearOrigin) {
      pos = payloadPos;
      posSource = "payload";
    }
  }
  if (!pos) {
    if (ownerEntity) {
      pos = GetEntityCoords(ownerEntity);
      posSource = "owner";
    } else {
      const playerPed = GetPlayerPed(sender);
      if (playerPed && DoesEntityExist(playerPed)) {
        pos = GetEntityCoords(playerPed);
        posSource = "ped";
      }
    }
  }
  return {
    sender: sender,
    player: player,
    data: data,
    expType: expType,
    category: category,
    pos: pos,
    posSource: posSource,
    relative: relative,
    attachNetId: attachNetId,
    attachEntity: attachEntity,
    attachTracked: attachEntity ? Entities.getById(attachEntity) : null,
    ownerEntity: ownerEntity
  };
}

/** Harmless explosions: only checks for dispersed (teleporting) explosion spam. */
function checkHarmlessExplosion(ctx) {
  if (ctx.pos && (ctx.posSource === "payload" || ctx.posSource === "attach")) {
    recordExplosion(ctx.expType, ctx.pos, ctx.sender);
    const last = lastHarmlessBySender.get(ctx.sender);
    const now = Date.now();
    if (last && now - last.time <= Settings.DispersionPairWindowMs && distance3d(last.pos, ctx.pos) >= Settings.DispersionMinDist) {
      dispersionCounter.increment(ctx.sender);
      if (dispersionCounter.isExceeded(ctx.sender, Settings.DispersionThreshold)) {
        dispersionCounter.reset(ctx.sender);
        FiniACModule.default.addClientDetection(ctx.sender, {
          type: 84,
          debugData: [
            "reason(dispersion)",
            `type(${ctx.expType})`,
            `dist(${distance3d(last.pos, ctx.pos).toFixed(1)}m)`,
            `dt(${now - last.time}ms)`
          ],
          secret: true
        });
      }
    }
    lastHarmlessBySender.set(ctx.sender, {
      pos: ctx.pos,
      time: now
    });
  }
}

function isSameTypeChain(ctx) {
  const last = lastAllowedBySender.get(ctx.sender);
  return !!last && last.expType === ctx.expType && Date.now() - last.time <= Settings.SameTypeChainMs;
}

/** Projectile explosions: must match a launch, mine, chain or held weapon. */
function checkProjectileExplosion(ctx) {
  const payloadWeapon = ctx.data.cx ? ctx.data.cx >>> 0 : null;
  if (payloadWeapon === WEAPON_EXPLOSION_HASH) {
    return allowExplosion(ctx, "weapon-explosion");
  }
  if (ctx.data.cy) {
    return allowExplosion(ctx, "other-player-explosive");
  }
  if (isSameTypeChain(ctx)) {
    return allowExplosion(ctx, "same-type-chain");
  }
  if (ctx.expType === 2 && consumeRecord(mineRecords, ctx.sender, payloadWeapon, Settings.MineWindowMs)) {
    return allowExplosion(ctx, "mine-consumed");
  }
  if (consumeRecord(launchRecords, ctx.sender, payloadWeapon, Settings.LaunchWindowMs)) {
    return allowExplosion(ctx, "launch-consumed");
  }
  if (ctx.pos && (ctx.posSource === "payload" || ctx.posSource === "attach")) {
    const position = ctx.player.Position;
    if (position && distance3d(position, ctx.pos) <= Settings.WeaponFallbackRadius) {
      const heldWeapons = ctx.player.getRecentHeldWeapons();
      if (payloadWeapon == null || heldWeapons.some((weapon) => weapon >>> 0 === payloadWeapon)) {
        return allowExplosion(ctx, "held-weapon-nearby");
      }
    }
  }
  blockExplosion(ctx, "no-projectile-launch");
}

/** Records a projectile launch (and mine placements) for later explosion matching. */
exports.onProjectileLaunch = function (sender, data) {
  const src = sender?.toString();
  if (!src) {
    return;
  }
  const weapon = (data?.weaponHash ?? 0) >>> 0;
  const now = Date.now();
  const launches = launchRecords.get(src) ?? [];
  launches.push({
    weapon: weapon,
    time: now
  });
  const launchMinTime = now - Settings.LaunchWindowMs;
  launchRecords.set(src, launches.filter((record) => record.time >= launchMinTime).slice(-Settings.MaxLaunchRecords));
  if (MINE_WEAPON_HASHES.has(weapon)) {
    const mines = mineRecords.get(src) ?? [];
    mines.push({
      weapon: weapon,
      time: now
    });
    const mineMinTime = now - Settings.MineWindowMs;
    mineRecords.set(src, mines.filter((record) => record.time >= mineMinTime).slice(-Settings.MaxMineRecords));
  }
};

/** Explosion event handler. */
exports.onExplosion = function (sender, data) {
  const src = sender?.toString();
  const player = Players.get(src);
  if (!player) {
    Logger.debug(`Player ${sender} sent an explosion but could not be found`);
    CancelEvent();
    return;
  }
  if (player.isAdminFrozen()) {
    CancelEvent();
    return;
  }
  if (!Config.get("ExplosionAI", false)) {
    return;
  }
  const explosionType = data.explosionType;
  const category = Settings.ProjectileTypes.has(explosionType) ? "projectile" :
    Settings.VehicleTypes.has(explosionType) ? "vehicle" :
    Settings.ObjectTypes.has(explosionType) ? "object" :
    Settings.HarmlessTypes.has(explosionType) ? "harmless" : null;
  if (!category) {
    return;
  }
  const ctx = buildContext(src, player, data, explosionType, category);
  Logger.debug(`explosion src=${src} type=${explosionType} cat=${category} pos=${ctx.pos ? formatPos(ctx.pos) : "none"} (${ctx.posSource}) attach=${ctx.attachNetId}`);
  switch (category) {
    case "harmless":
      checkHarmlessExplosion(ctx);
      return;
    case "projectile":
      checkProjectileExplosion(ctx);
      return;
    case "vehicle":
      checkEntityExplosion(ctx, ENTITY_TYPE_VEHICLE);
      return;
    case "object":
      checkEntityExplosion(ctx, ENTITY_TYPE_OBJECT);
      return;
  }
};

/** Returns whether `sender` caused an explosion within `radius` of `pos` in the last `windowMs`. */
exports.hasRecentExplosionBySender = function (sender, pos, radius, windowMs) {
  const minTime = Date.now() - windowMs;
  return recentExplosions.some((explosion) => explosion.sender === sender && explosion.time >= minTime && distance3d(pos, explosion.pos) <= radius);
};

setInterval(() => {
  const now = Date.now();
  pruneRecords(launchRecords, now - Settings.LaunchWindowMs);
  pruneRecords(mineRecords, now - Settings.MineWindowMs);
  for (const [sender, entry] of lastAllowedBySender) {
    if (now - entry.time > 60000) {
      lastAllowedBySender.delete(sender);
    }
  }
  for (const [sender, entry] of lastHarmlessBySender) {
    if (now - entry.time > 60000) {
      lastHarmlessBySender.delete(sender);
    }
  }
}, 60000);
