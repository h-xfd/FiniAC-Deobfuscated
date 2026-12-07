"use strict";

const path = require("path");
const Config = require("../config/Config").default;
const RollingCounter = require("../util/CounterIndex").default;
const Utils = require("../util/Utils").default;
const { LargeEntities, SusVehicles } = require("../data/GameData");
const FileLogger = require("../util/FileLogger").default;
const Playtime = require("../player/Playtime").default;
// Circular dependencies: referenced through their module objects and resolved lazily.
const EntitiesModule = require("./Entities");
const PlayersModule = require("../player/Players");
const ServerACModule = require("../index");
const ServerChecksModule = require("../core/ServerChecks");
const RemoteStateModule = require("../state/RemoteState");
const EntityResolution = require("./EntityResolution");
const AmbientEntityRatelimit = require("./AmbientEntityRatelimit");

const DEFAULT_ENTITY_CONFIG = {
  defaultAction: "allow",
  rules: [],
  ratelimits: []
};
const susVehicleCounter = new RollingCounter(10000);
const vehicleThrowingCounter = new RollingCounter(10000);
/** Prop ratelimit state per player id: { times: number[], start: number } */
const propRatelimitState = {};
/** Population types the prop checks apply to. */
const PROP_CHECK_POP_TYPES = new Set([0, 7, 8, 9]);
/** Models that may be attached to other players' entities. */
const ATTACH_WHITELIST_MODELS = new Set(["prop_amb_phone", "prop_npc_phone_02", "hei_prop_heist_cash_pile", "prop_anim_cash_pile_01", "bkr_prop_cutter_moneypage", "p_cash_envelope_01_s"].map(model => GetHashKey(model)));
let entityBlockLogger = null;
/** Per-license spawn-block log throttling windows. */
const entityBlockWindows = new Map();
/** Model / population type combinations that are never valid. */
const INVALID_MODEL_POPTYPES = [{
  model: GetHashKey("player_one"),
  popType: 5
}];
const UNARMED_WEAPONS = new Set([GetHashKey("WEAPON_UNARMED"), GetHashKey("WEAPON_ANIMAL")]);

/** Holds the entity-creating event for remote event logging. */
function logEntityCreating(entity) {
  if (!Config.get("EnableRemoteEventLogging", false)) {
    return;
  }
  const player = PlayersModule.default.get(entity.playerId);
  const isMissionOrRandom = 0 === entity.popType || 7 === entity.popType;
  ServerChecksModule.default.handleEventLog({
    type: "entityCreating",
    player: player,
    owner: entity.playerId,
    pos: entity.position(),
    data: {
      entityId: entity.entityId,
      netId: entity.networkId(),
      model: entity.model,
      entityPopType: entity.popType,
      entityType: entity.type,
      vehicleType: entity.vehicleType,
      script: entity.resource,
      driver: isMissionOrRandom ? entity.driver() : 0,
      velocity: isMissionOrRandom ? entity.velocity() : null
    }
  }, {
    holdMs: EntitiesModule.ENTITY_LOG_HOLD_MS,
    holder: entity
  });
}

/** Queues model name resolution for models not yet known (GTA V only). */
function queueNameResolution(entity) {
  if ("gta5" !== Config.get("Game")) {
    return;
  }
  try {
    const entityNames = RemoteStateModule.default.getCached("entityNames") ?? {};
    if (entity.model in entityNames) {
      return;
    }
    EntityResolution.queueEntityResolution(entity);
  } catch {}
}

/** Blocks known oversized/crash models. @returns {boolean} true if removed */
function checkLargeEntity(entity) {
  if (!Config.get("EntityValidation", true)) {
    return false;
  }
  const largeEntityName = LargeEntities[entity.model];
  if (!largeEntityName) {
    return false;
  }
  const whitelist = Config.get("EntityValidationWhitelist", {});
  if (entity.model in whitelist) {
    return false;
  }
  ServerACModule.default.addClientDetection(entity.playerId, {
    type: 54,
    data: [`owner(${entity.playerId})`, `hash(${entity.model})`, `name(${largeEntityName})`]
  });
  entity.remove("entity-validation", {
    detail: largeEntityName,
    detected: true
  });
  return true;
}

/** Blocks invalid model/popType combinations. @returns {boolean} true if removed */
function checkInvalidPopType(entity) {
  if (!Config.get("EntityValidation", true)) {
    return false;
  }
  if (!INVALID_MODEL_POPTYPES.some(combo => combo.model === entity.model && combo.popType === entity.popType)) {
    return false;
  }
  ServerACModule.default.addClientDetection(entity.playerId, {
    type: 54,
    data: [`owner(${entity.playerId})`, `hash(${entity.model})`, `popType(${entity.popType})`]
  });
  entity.remove("entity-validation", {
    detected: true
  });
  return true;
}

function checkSusVehicle(entity) {
  if (!Config.get("SusVehicleLimiter", false)) {
    return;
  }
  if (!(entity.model in SusVehicles)) {
    return;
  }
  susVehicleCounter.increment(entity.playerId);
  if (susVehicleCounter.isExceeded(entity.playerId, 10)) {
    ServerACModule.default.addClientDetection(entity.playerId, {
      type: 70,
      data: [`hash(${SusVehicles[entity.model]})`],
      debugData: [`vehicleType(${entity.vehicleType})`],
      secret: true
    });
  }
}

/** Writes a (throttled) line to entityblock.log for a playtime-gated spawn. */
function logBlockedSpawn(entity, license, playerName, playtime, minPlaytime) {
  if (!entityBlockLogger) {
    entityBlockLogger = new FileLogger(path.join(GetResourcePath(GetCurrentResourceName()), "entityblock.log"));
  }
  const now = Date.now();
  let window = entityBlockWindows.get(license);
  if (!window || now - window.windowStart > 1000) {
    if (window && window.suppressed > 0) {
      entityBlockLogger.write(`license(${license}) player(${playerName}) suppressed(${window.suppressed}) additional blocked spawns`);
    }
    window = {
      windowStart: now,
      count: 0,
      suppressed: 0
    };
    entityBlockWindows.set(license, window);
    if (entityBlockWindows.size > 512) {
      for (const [key, value] of entityBlockWindows) {
        if (now - value.windowStart > 10000) {
          entityBlockWindows.delete(key);
        }
      }
    }
  }
  window.count++;
  if (window.count > 5) {
    window.suppressed++;
    return;
  }
  entityBlockLogger.write(`license(${license}) player(${playerName}) id(${entity.playerId}) playtime(${playtime}/${minPlaytime}min) hash(${entity.model}) entType(${entity.type}) popType(${entity.popType})`);
}

/** Blocks spawns from players below the minimum playtime. @returns {boolean} true if removed */
function checkMinPlaytime(entity) {
  const minPlaytime = Config.get("EntitySpawnMinPlaytime", 0);
  if (minPlaytime <= 0) {
    return false;
  }
  if (entity.model in Config.get("EntitySpawnMinPlaytimeWhitelist", {})) {
    return false;
  }
  const player = PlayersModule.default.get(entity.playerId);
  const playtime = Playtime.getEffectivePlaytime(player);
  if (null === playtime || playtime >= minPlaytime) {
    return false;
  }
  const license = player.Identifiers?.license ?? entity.playerId;
  logBlockedSpawn(entity, license, player.Identifiers?.name ?? "unknown", playtime, minPlaytime);
  entity.remove("playtime-gate", {
    detail: `${playtime}/${minPlaytime}min`,
    detected: false
  });
  return true;
}

/** Detects locally spawned (popType 5) vehicles right next to the player. */
function checkLocalVehicleSpawner(entity) {
  if (!Config.get("LocalVehicleSpawnerCheck", false)) {
    return;
  }
  if (5 !== entity.popType) {
    return;
  }
  if (2 !== entity.type) {
    return;
  }
  const player = PlayersModule.default.get(entity.playerId);
  if (!player) {
    return;
  }
  const entityPos = entity.position();
  if (!entityPos) {
    return;
  }
  const playerPed = GetPlayerPed(entity.playerId);
  const playerPos = player.Position ?? GetEntityCoords(playerPed);
  const pedCoords = GetEntityCoords(playerPed);
  const distance1 = Utils.getDistance(...playerPos, ...entityPos, false);
  const distance2 = Utils.getDistance(...pedCoords, ...entityPos, false);
  const driver = entity.driver();
  if (distance1 < 8 && distance2 < 8 && [0, playerPed].includes(driver) && "train" !== entity.vehicleType) {
    const velocity = GetEntityVelocity(entity.entityId);
    ServerACModule.default.addClientDetection(entity.playerId, {
      type: 69,
      data: ["local-vehicle", `distance(${distance1.toFixed(1)}m)`, `hash(${entity.model})`, `type(${entity.type})`],
      debugData: [`distance1(${distance1.toFixed(1)}m)`, `distance2(${distance2.toFixed(1)}m)`, `playerPos1(${playerPos.map(v => v.toFixed(1)).join(", ")})`, `playerPos2(${pedCoords.map(v => v.toFixed(1)).join(", ")})`, `entityPos(${entityPos.map(v => v.toFixed(1)).join(", ")})`, `vehicleType(${entity.vehicleType})`, `resource(${entity.resource})`, `driver(${driver})`, `velocity(${velocity.map(v => v.toFixed(1)).join(", ")})`]
    });
  }
}

/** Samples a new driverless vehicle's velocity a few times to detect thrown vehicles. */
function checkVehicleThrowing(entity) {
  if (!Config.get("AntiVehicleThrowing", false)) {
    return;
  }
  if (2 !== entity.type) {
    return;
  }
  if (0 !== entity.driver()) {
    return;
  }
  if (["plane", "heli", "train"].includes(entity.vehicleType ?? "")) {
    return;
  }
  const player = PlayersModule.default.get(entity.playerId);
  if (!player) {
    return;
  }
  const entityPos = entity.position();
  if (!entityPos) {
    return;
  }
  const startedAt = Date.now();
  let samples = 0;
  let interval = null;
  const sample = () => {
    const velocity = entity.velocity();
    const speed = velocity ? Math.hypot(velocity[0], velocity[1], velocity[2]) : 0;
    const legacyVelocity = velocity ? velocity[0] + velocity[1] + velocity[2] : 0;
    const maxVelocity = Config.get("AntiVehicleThrowingVelocity", 55);
    if (speed > maxVelocity) {
      vehicleThrowingCounter.increment(entity.playerId);
      const hardLimit = 2 * maxVelocity;
      const detected = vehicleThrowingCounter.isExceeded(entity.playerId, 5) || speed > hardLimit;
      if (detected) {
        const position = player.Position;
        const distance = Utils.getDistance(...position, ...entityPos, false);
        const popType = entity.popType;
        ServerACModule.default.addClientDetection(entity.playerId, {
          type: 78,
          data: [`hash(${entity.model})`],
          debugData: [`distance(${distance.toFixed(1)}m)`, `velocity(${speed.toFixed(2)}m/s)`, `legacyVelocity(${legacyVelocity.toFixed(2)})`, `hash(${entity.model})`, `type(${entity.type})`, `popType(${popType})`, `vehicleType(${entity.vehicleType})`, `time(${Date.now() - startedAt}ms)`],
          secret: true
        });
      }
      if (legacyVelocity > maxVelocity) {
        entity.remove("vehicle-throwing", {
          detail: `velocity(${speed.toFixed(1)})`,
          detected: detected
        });
      }
      if (interval) {
        clearInterval(interval);
      }
    }
    if (samples >= 3 && interval) {
      clearInterval(interval);
    }
    samples++;
  };
  sample();
  interval = setInterval(sample, 100);
}

/** RedM: invisible mp_male ambient peds used as cage props. */
function checkRdrCageProp(entity) {
  if ("rdr3" !== Config.get("Game")) {
    return;
  }
  if (entity.model === GetHashKey("mp_male") && 8 == entity.popType && !entity.isVisible()) {
    const entityPos = entity.position();
    const player = PlayersModule.default.get(entity.playerId);
    const playerPos = player?.Position;
    const distance = Utils.getDistance(...playerPos, ...entityPos, true);
    ServerACModule.default.addClientDetection(entity.playerId, {
      type: 75,
      data: ["cageprop", `entityId(${entity.entityId})`, `entityModel(${entity.model})`, `dist(${distance.toFixed(1)}m)`],
      secret: true
    });
  }
}

/** Tracks the entity as recently spawned (and for spawn recording). */
function trackRecentEntity(entity) {
  ServerChecksModule.default.RecentEntityIds.add(entity.entityId);
  entity.plate();
  if (ServerChecksModule.default.EntityRecordingStarted > 0) {
    let key = entity.model.toString();
    if (entity.resource) {
      key = `${entity.resource}:${entity.model}`;
    }
    ServerChecksModule.default.SpawnedEntities.add(key);
  }
}

function isInWhitelistZone(pos, category) {
  if (!pos) {
    return false;
  }
  try {
    return Config.get("DetectionWhitelistSettings", []).some(zone => {
      if (!zone.whitelist.includes(category)) {
        return false;
      }
      return Utils.getDistance(pos[0], pos[1], pos[2], zone.position[0], zone.position[1], zone.position[2], true) < zone.radius;
    });
  } catch {
    return false;
  }
}

/** Removes script-less mission entities (popType 0) not on the whitelist. */
function checkEntityProtection(entity) {
  if (!Config.get("EntityProtection", false)) {
    return;
  }
  if (entity.resource || 0 !== entity.popType) {
    return;
  }
  const whitelist = Config.get("EntityProtectionWhitelist", {});
  if (entity.model in whitelist) {
    return;
  }
  ServerACModule.default.addClientDetection(entity.playerId, {
    type: 51,
    data: ["unknown-entity", `popType(${entity.popType})`, `entType(${entity.type})`, `owner(${entity.playerId})`, `hash(${entity.model})`, `resource(${entity.resource})`]
  });
  entity.remove("entity-protection", {
    detected: true
  });
}

/** Applies the configurable entity firewall rules (first matching rule wins). */
function checkEntityFirewall(entity) {
  const entityConfig = Config.get("EntityConfig", DEFAULT_ENTITY_CONFIG);
  if (0 === entityConfig.rules.length) {
    return;
  }
  const { rules } = entityConfig;
  if (Config.get("PropResourceWhitelist", []).includes(entity.resource ?? "")) {
    return;
  }
  for (const [index, rule] of rules.entries()) {
    const { models, action } = rule;
    const entityTypes = rule.entityTypes || [];
    const popTypes = rule.popTypes || [];
    const typeMatches = 0 === entityTypes.length || entityTypes.includes(entity.type);
    const popTypeMatches = 0 === popTypes.length || popTypes.includes(entity.popType);
    if (!typeMatches || !popTypeMatches) {
      continue;
    }
    let matched = "*" in models;
    let modelKey = entity.model.toString();
    if (!matched) {
      matched = modelKey in models;
      if (!matched && entity.resource) {
        modelKey = `${entity.resource}:${entity.model}`;
        matched = modelKey in rule.models;
      }
    }
    if (!matched) {
      continue;
    }
    if ("allow" === action) {
      return;
    }
    const modelLabel = rule.models[modelKey] ?? modelKey;
    ServerACModule.default.addClientDetection(entity.playerId, {
      type: 87,
      data: [`rule(#${index + 1})`, `action(${action})`, `popType(${entity.popType})`, `entType(${entity.type})`, `owner(${entity.playerId})`, `resource(${entity.resource})`, `hash(${modelLabel})`]
    });
    if (Config.get("EntityFirewallDelete", true)) {
      entity.remove("entity-firewall", {
        detail: `rule#${index + 1}:${modelLabel}`,
        detected: true
      });
    }
    return;
  }
  if ("deny" === entityConfig.defaultAction) {
    ServerACModule.default.addClientDetection(entity.playerId, {
      type: 87,
      data: ["rule(default)", "action(deny)", `popType(${entity.popType})`, `entType(${entity.type})`, `owner(${entity.playerId})`, `resource(${entity.resource})`, `hash(${entity.model})`]
    });
    if (Config.get("EntityFirewallDelete", true)) {
      entity.remove("entity-firewall", {
        detail: "rule:default",
        detected: true
      });
    }
  }
}

/** 100ms after creation, detects entities attached to another player's entity. */
function checkEntityAttach(entity) {
  if (!Config.get("EnableEntityAttachWhitelist", false)) {
    return;
  }
  setTimeout(() => {
    if ("trailer" === entity.vehicleType || "removed" === entity.status) {
      return;
    }
    if (!entity.exists()) {
      return;
    }
    if (ATTACH_WHITELIST_MODELS.has(entity.model)) {
      return;
    }
    const hostHandle = GetEntityAttachedTo(entity.entityId);
    if (!hostHandle) {
      return;
    }
    const host = EntitiesModule.Entities.getById(hostHandle);
    if (!host) {
      return;
    }
    const attachWhitelist = Config.get("EntityAttachWhitelist", []);
    if (attachWhitelist.includes(entity.model.toString()) || attachWhitelist.includes(entity.resource ?? "")) {
      return;
    }
    if (host.playerId === entity.playerId) {
      return;
    }
    if (IsPedAPlayer(hostHandle) && IsPedAPlayer(entity.entityId)) {
      return;
    }
    const attachedOwner = PlayersModule.default.get(entity.playerId);
    const hostOwner = PlayersModule.default.get(host.playerId);
    if (attachedOwner) {
      ServerACModule.default.addClientDetection(attachedOwner.Id, {
        type: 82,
        data: [`attachedOwner(${attachedOwner})`, `attachHostOwner(${hostOwner})`, `attachedModel(${entity.model})`, `attachedResource(${entity.resource})`],
        debugData: ["entityHandler", `attachedId(${entity.entityId})`, `attachedType(${entity.type})`, `attachedPopType(${entity.popType})`, `attachedResource(${entity.resource})`, `attachedAge(${entity.age}ms)`, `attachHostModel(${host.model})`, `attachHostType(${host.type})`, `attachHostPopType(${host.popType})`, `attachHostResource(${host.resource})`, `attachHostAge(${host.age}ms)`]
      });
    }
  }, 100);
}

/** Prop black/whitelist (model or `resource:model` hash). */
function checkPropList(entity) {
  const listType = Config.get("PropListType", "blacklist").toLowerCase();
  const propList = Config.get("PropList", {});
  let listed = entity.model in propList;
  if (!listed && entity.resource) {
    listed = GetHashKey(`${entity.resource}:${entity.model}`) in propList;
  }
  let blocked = false;
  if ("whitelist" === listType && !listed) {
    blocked = true;
  }
  if ("blacklist" === listType && listed) {
    blocked = true;
  }
  if (Config.get("PropResourceWhitelist", []).includes(entity.resource ?? "")) {
    blocked = false;
  }
  if (!blocked) {
    return;
  }
  const modelLabel = listed ? propList[entity.model] : entity.model.toString();
  ServerACModule.default.addClientDetection(entity.playerId, {
    type: 29,
    data: [`popType(${entity.popType})`, `entType(${entity.type})`, `owner(${entity.playerId})`, `listType(${listType})`, `resource(${entity.resource})`, `hash(${modelLabel})`]
  });
  entity.remove("prop-list", {
    detail: `${listType}:${modelLabel}`,
    detected: true
  });
}

/** Flags entities claiming to be created by the FiniAC resource itself. */
function checkSpoofedResource(entity) {
  if (!Config.get("EntityValidation", true)) {
    return;
  }
  if (!entity.resource || !["FiniAC"].includes(entity.resource)) {
    return;
  }
  ServerACModule.default.addClientDetection(entity.playerId, {
    type: 54,
    data: [`resource(${entity.resource})`, `hash(${entity.model})`]
  });
}

function checkArmedPed(entity) {
  if (!Config.get("AntiArmedPeds", false)) {
    return;
  }
  if (1 !== entity.type) {
    return;
  }
  if (!entity.exists() || IsPedAPlayer(entity.entityId)) {
    return;
  }
  const weapon = GetSelectedPedWeapon(entity.entityId);
  if (0 === weapon || UNARMED_WEAPONS.has(weapon)) {
    return;
  }
  const whitelist = Config.get("ArmedPedWhitelist", {});
  const resourceWhitelisted = Config.get("PropResourceWhitelist", []).includes(entity.resource ?? "");
  if (resourceWhitelisted || entity.model in whitelist || weapon in whitelist) {
    return;
  }
  ServerACModule.default.addClientDetection(entity.playerId, {
    type: 46,
    data: [`popType(${entity.popType})`, `owner(${entity.playerId})`, `resource(${entity.resource})`, `pedHash(${entity.model})`, `weaponHash(${weapon})`]
  });
  entity.remove("armed-ped", {
    detail: `weapon(${weapon})`,
    detected: true
  });
}

/** Entities created too far from the owner (re-checked after 3s). */
function checkMaxCreateDistance(entity) {
  const maxDistance = Config.get("MaxEntityCreateDistance", 75);
  if (maxDistance <= 0) {
    return;
  }
  if (Config.get("PropResourceWhitelist", []).includes(entity.resource ?? "")) {
    return;
  }
  if (Config.get("MaxEntityCreateDistanceWhitelist", []).includes(entity.model)) {
    return;
  }
  const entityPos = entity.position();
  if (!entityPos) {
    return;
  }
  const playerPed = GetPlayerPed(entity.playerId);
  const playerPos = GetEntityCoords(playerPed);
  const distance = Utils.getDistance(...playerPos, ...entityPos, false);
  if (distance <= maxDistance) {
    return;
  }
  setTimeout(() => {
    if (!DoesEntityExist(entity.entityId)) {
      return;
    }
    if (Utils.getDistance(...GetEntityCoords(playerPed), ...GetEntityCoords(entity.entityId), true) < maxDistance) {
      return;
    }
    ServerACModule.default.addClientDetection(entity.playerId, {
      type: 42,
      data: [`distance(${Math.round(distance)}m)`, `playerPos(${playerPos.join(", ")})`, `entityPos(${entityPos.join(", ")})`, `popType(${entity.popType})`, `entType(${entity.type})`, `owner(${entity.playerId})`, `hash(${entity.model})`]
    });
    entity.remove("max-distance", {
      detail: `${Math.round(distance)}m`,
      detected: true
    });
  }, 3000);
}

/** Sliding-window prop spawn ratelimit per player. */
function checkPropRatelimit(entity) {
  const maxCount = Config.get("PropRatelimitMax", 10);
  if (0 === maxCount) {
    return;
  }
  const whitelist = Config.get("PropRatelimitWhitelist", {});
  if (entity.model in whitelist) {
    return;
  }
  if (Config.get("PropResourceWhitelist", []).includes(entity.resource ?? "")) {
    return;
  }
  const playerId = entity.playerId;
  if ("0" === playerId) {
    return;
  }
  const windowMs = 1000 * Config.get("PropRatelimitTimer", 20);
  let state = propRatelimitState[playerId];
  if (!state) {
    state = propRatelimitState[playerId] = {
      times: [],
      start: 0
    };
  }
  const now = Date.now();
  const cutoff = now - windowMs;
  const times = state.times;
  while (state.start < times.length && times[state.start] <= cutoff) {
    state.start++;
  }
  if (state.start > 64 && 2 * state.start >= times.length) {
    times.splice(0, state.start);
    state.start = 0;
  }
  const count = times.length - state.start;
  if (count >= maxCount) {
    ServerACModule.default.addClientDetection(playerId, {
      type: 30,
      data: [`entityCount(${count})`, `popType(${entity.popType})`, `entType(${entity.type})`, `owner(${playerId})`, `resource(${entity.resource})`, `hash(${entity.model})`]
    });
    entity.remove("prop-ratelimit", {
      detail: `count(${count})`,
      detected: true
    });
    return;
  }
  times.push(now);
}

/** Checks that need the entity's resource to be resolved. */
function onEntityResourceResolved(entity) {
  if (entity.logRecord && entity.resource) {
    const data = entity.logRecord.data;
    if (data) {
      data.script = entity.resource;
    }
  }
  if (!entity.exists()) {
    return;
  }
  if (PlayersModule.default.get(entity.playerId)?.isAdmin()) {
    return;
  }
  trackRecentEntity(entity);
  if (isInWhitelistZone(entity.position(), "Entities")) {
    return;
  }
  checkEntityProtection(entity);
  checkEntityFirewall(entity);
  checkEntityAttach(entity);
  if (PROP_CHECK_POP_TYPES.has(entity.popType)) {
    checkPropList(entity);
    checkSpoofedResource(entity);
    checkArmedPed(entity);
    checkMaxCreateDistance(entity);
    checkPropRatelimit(entity);
  }
}

/** Handles a newly creating entity (runs before the resource is known). */
function onEntityCreating(entity) {
  if (!entity.model) {
    return;
  }
  logEntityCreating(entity);
  queueNameResolution(entity);
  if (entity.playerId && PlayersModule.default.list()[entity.playerId]?.isAdminFrozen()) {
    entity.remove("admin-frozen", {
      detail: "frozen by admin"
    });
    return;
  }
  if (checkLargeEntity(entity) || checkInvalidPopType(entity)) {
    return;
  }
  checkSusVehicle(entity);
  AmbientEntityRatelimit.ambientEntityRatelimit(entity);
  if (PlayersModule.default.get(entity.playerId)?.isAdmin() || checkMinPlaytime(entity)) {
    return;
  }
  checkLocalVehicleSpawner(entity);
  checkVehicleThrowing(entity);
  checkRdrCageProp(entity);
  entity.onResolved(["resource"], onEntityResourceResolved);
}

/** Initialises entity tracking and registers all entity creation checks. */
exports.initEntityHandler = function () {
  EntitiesModule.Entities.init();
  EntitiesModule.Entities.onCreating(onEntityCreating);
};
