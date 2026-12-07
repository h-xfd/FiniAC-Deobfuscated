"use strict";

const path = require("path");
const fetch = require("node-fetch");
const Config = require("../config/Config").default;
const Logger = require("../util/Logger").default;
const Utils = require("../util/Utils").default;
const { Profiler } = require("../util/Profiler");
const FileLogger = require("../util/FileLogger").default;
const { WeaponList, LargeEntities } = require("../data/GameData");
const RollingCounter = require("../util/CounterIndex").default;
const BiMap = require("../util/BiMap").default;
// Circular dependencies: referenced through their module objects and resolved lazily.
const ServerACModule = require("../index");
const PlayersModule = require("../player/Players");
const FrameworksModule = require("../framework/FrameworkManager");
const EventsModule = require("../events/Events");
const HeartbeatWatchdogModule = require("../comms/HeartbeatWatchdog");
const EntitiesModule = require("../entities/Entities");
const ExplosionChecks = require("../checks/ExplosionAI");
const EntityHandler = require("../entities/EntityHandler");
const ScriptedTaskEvent = require("../events/ScriptedTaskEvent");
const WeaponDamageCheck = require("../checks/WeaponDamage");
const FireCheck = require("../checks/FireAI");

/**
 * Server-side game event checks (explosions, weapons, particles, statebags, ...),
 * the 1s main loop / 10s slow loop, and remote/file event logging.
 */
class ServerChecks {
  /**
   * Builds the flat log record for a game event and, when remote event logging
   * is enabled, buffers it (optionally held for `options.holdMs`).
   * @returns {object} the record without identifier blobs
   */
  static handleEventLog(event, options) {
    const player = event.player;
    const senderIdentifiers = player?.IdentifiersRef ?? {};
    const target = event?.target ?? null;
    let targetIdentifiers = null;
    if (target) {
      targetIdentifiers = target?.IdentifiersRef ?? {};
    }
    const rest = {};
    for (const key in event) {
      if ("player" !== key && "target" !== key) {
        rest[key] = event[key];
      }
    }
    const record = {
      player_name: player?.getNameString(),
      player_id: player?.Id,
      target_name: target?.getNameString() ?? undefined,
      target_id: target?.Id ?? undefined,
      ...rest
    };
    if (Config.get("EnableRemoteEventLogging", false)) {
      const logRecord = {
        event_time: Date.now(),
        server_id: Config.get("ServerId", "unknown"),
        sender_identifiers: senderIdentifiers,
        target_identifiers: targetIdentifiers,
        ...record
      };
      if (options?.holdMs) {
        ServerChecks.pendingHeldEvents.push({
          item: logRecord,
          at: Date.now(),
          holder: options.holder
        });
        if (options.holder) {
          options.holder.logRecord = logRecord;
        }
      } else {
        ServerChecks.bufferedEvents.push(logRecord);
      }
    }
    return record;
  }

  static isGameEventLoggingOn() {
    return Config.get("EnableRemoteEventLogging", false) || "file" === Config.get("EventLogs", "none");
  }

  static logGameEvent(event) {
    if (!ServerChecks.isGameEventLoggingOn()) {
      return;
    }
    const record = ServerChecks.handleEventLog(event);
    if ("file" === Config.get("EventLogs", "none")) {
      ServerChecks.EventLogger.write(record);
    }
  }

  /** Moves held events older than `holdMs` into the send buffer. */
  static drainHeldEvents(holdMs) {
    const pendingHeldEvents = ServerChecks.pendingHeldEvents;
    if (0 === pendingHeldEvents.length) {
      return;
    }
    const cutoff = Date.now() - holdMs;
    let index = 0;
    while (index < pendingHeldEvents.length && pendingHeldEvents[index].at <= cutoff) {
      ServerChecks.bufferedEvents.push(pendingHeldEvents[index].item);
      if (pendingHeldEvents[index].holder) {
        pendingHeldEvents[index].holder.logRecord = null;
      }
      index++;
    }
    if (index > 0) {
      pendingHeldEvents.splice(0, index);
    }
  }

  constructor() {
    this.clientRatelimitEntities = {};
    this.clientAttaches = {};
    this.clientExplosions = {};
    this.clientParticles = {};
    this.playerPedDetections = new Set();
    this.entityAttachWhitelistSet = new Set(["prop_amb_phone"].map(model => GetHashKey(model)));
    EntityHandler.initEntityHandler();
    setInterval(this.mainloop.bind(this), 1000);
    setInterval(this.slowloop.bind(this), 10000);
    try {
      const framework = FrameworksModule.default.detect();
      if (framework) {
        framework.applyPatches();
      }
    } catch (err) {
      Logger.debug("Failed to apply framework patches", err);
    }

    EventsModule.default.on("QBCore:Server:PlayerLoaded", qbPlayer => {
      const playerSource = qbPlayer?.PlayerData?.source;
      if (!playerSource) {
        return;
      }
      const player = PlayersModule.default.get(playerSource);
      if (player) {
        player.State.update({
          qbLoaded: true,
          qbLoadedAt: Date.now()
        });
      }
    });
    EventsModule.default.on("esx:playerLoaded", playerSource => {
      const player = PlayersModule.default.get(playerSource);
      if (player) {
        player.State.update({
          esxLoaded: true,
          esxLoadedAt: Date.now()
        });
      }
    });
    EventsModule.default.on("ox:playerLoaded", playerSource => {
      const player = PlayersModule.default.get(playerSource);
      if (player) {
        player.State.update({
          oxLoaded: true,
          oxLoadedAt: Date.now()
        });
      }
    });

    /** Explosion types exempt from modifier and ratelimit checks. */
    const EXEMPT_EXPLOSION_TYPES = [61];
    EventsModule.default.on("explosionEvent", ExplosionChecks.onExplosion);
    EventsModule.default.on("explosionEvent", (sender, explosion) => {
      const explosionType = explosion.explosionType;
      const explosionList = Config.get("ExplosionList", {});
      const explosionLabel = `explosionType(${explosionList[explosionType] ?? explosionType})`;
      const sourceId = sender?.toString();
      const pos = [explosion.posX, explosion.posY, explosion.posZ];
      const player = PlayersModule.default.get(sourceId);
      if (!player) {
        Logger.warn(`Player ${sender} sent an explosion but could not be found`);
        CancelEvent();
        return;
      }
      const playerName = player.getNameString();
      const eventLogs = Config.get("EventLogs", "none");
      if (["light", "full"].includes(eventLogs)) {
        Logger.info(`explosion created, from(${playerName}) ${explosionLabel}`);
      }
      const logEvent = {
        type: "explosionEvent",
        player: player,
        pos: pos,
        data: {
          explosionType: explosionType,
          ...explosion
        }
      };
      const logRecord = ServerChecks.handleEventLog(logEvent);
      if ("file" == eventLogs) {
        ServerChecks.EventLogger.write(logRecord);
      }
      if (this.isPosInWhitelistZone(pos, "Explosion")) {
        return;
      }
      if ("whitelist" == Config.get("ExplosionListType", "Blacklist").toLowerCase()) {
        if (!explosionList[explosionType]) {
          ServerACModule.default.addClientDetection(sourceId, {
            type: 25,
            data: [explosionLabel]
          });
          CancelEvent();
        }
      } else if (explosionList[explosionType]) {
        ServerACModule.default.addClientDetection(sourceId, {
          type: 25,
          data: [explosionLabel]
        });
        CancelEvent();
      }
      if (Config.get("BlockExplosionModifiers") && !EXEMPT_EXPLOSION_TYPES.includes(explosionType)) {
        if (!(explosionType in Config.get("ExplosionModifierWhitelist", {}))) {
          const { isInvisible, isAudible, damageScale } = explosion;
          if (isInvisible) {
            ServerACModule.default.addClientDetection(sourceId, {
              type: 26,
              data: [explosionLabel, "invisible"]
            });
            CancelEvent();
          }
          if (!isAudible) {
            ServerACModule.default.addClientDetection(sourceId, {
              type: 26,
              data: [explosionLabel, "not audible"]
            });
            CancelEvent();
          }
          if (damageScale > 1) {
            ServerACModule.default.addClientDetection(sourceId, {
              type: 26,
              data: [explosionLabel, "damageScale", damageScale]
            });
            CancelEvent();
          }
        }
      }
      const ratelimitMax = Config.get("ExplosionRatelimitMax", 10);
      const ratelimitWindowMs = 1000 * Config.get("ExplosionRatelimitTimer", 10);
      if (!(explosionType in Config.get("ExplosionRatelimitWhitelist", {})) && ratelimitMax > 0 && !EXEMPT_EXPLOSION_TYPES.includes(explosionType)) {
        if (!this.clientExplosions[sourceId]) {
          this.clientExplosions[sourceId] = [];
        }
        const now = new Date().getTime();
        const recent = this.clientExplosions[sourceId].filter(time => time > now - ratelimitWindowMs);
        if (recent.length >= ratelimitMax) {
          ServerACModule.default.addClientDetection(sourceId, {
            type: 38,
            data: [explosionLabel, `explosionCount(${recent.length})`]
          });
          CancelEvent();
        } else {
          this.clientExplosions[sourceId] = [...recent, now];
        }
      }
      if (Config.get("ExplosionAI", false)) {
        const explosionPos = [explosion.posX, explosion.posY, explosion.posZ];
        GetEntitiesInRadius(...explosionPos, 10, 0, true);
        GetEntitiesInRadius(...explosionPos, 10, 1, true);
        const nearbyVehicles = GetEntitiesInRadius(...explosionPos, 10, 2, true);
        GetEntitiesInRadius(...explosionPos, 10, 3, true);
        let entityHandle = null;
        if (7 === explosionType) {
          // NOTE: `explosion.cv` kept as in the original.
          entityHandle = NetworkGetEntityFromNetworkId(explosion.cv);
        } else if (nearbyVehicles.length > 0) {
          entityHandle = nearbyVehicles[0];
        }
        const entity = EntitiesModule.Entities.getById(entityHandle);
        const entityAge = Date.now() - (entity?.timeCreated ?? 0);
        Logger.debug("explosionAI", `explosionType(${explosionType})`, `pos(${explosionPos.join(", ")})`, `entityAge(${entityAge}ms)`, `popType(${entity?.popType})`, `resource(${entity?.resource})`, `model(${entity?.model})`);
      }
      if (Config.get("EnterpriseExplosionBlocking", false)) {
        if (![2, 11, 30, 12, 13, 3, 20, 21, 22].includes(explosionType)) {
          ServerACModule.default.addClientDetection(sourceId, {
            type: 81,
            data: [explosionLabel]
          });
          CancelEvent();
        }
      }
    });

    /** Resolves a ped network id to existence/owner/target-player info. */
    const resolvePedTarget = pedNetId => {
      const entity = NetworkGetEntityFromNetworkId(pedNetId);
      const exists = DoesEntityExist(entity);
      const isPlayer = exists && IsPedAPlayer(entity);
      const owner = exists ? NetworkGetEntityOwner(entity)?.toString() : undefined;
      return {
        exists: exists,
        isPlayer: isPlayer,
        owner: owner,
        target: isPlayer && owner ? PlayersModule.default.get(owner) : undefined,
        pos: exists ? GetEntityCoords(entity) : undefined
      };
    };

    EventsModule.default.on("clearPedTasksEvent", (sender, data) => {
      if (!ServerChecks.isGameEventLoggingOn()) {
        return;
      }
      const target = resolvePedTarget(data.pedId);
      ServerChecks.logGameEvent({
        type: "clearPedTasksEvent",
        player: PlayersModule.default.get(sender),
        target: target.target,
        pos: target.pos,
        data: {
          pedId: data.pedId,
          immediately: data.immediately,
          targetExists: target.exists,
          targetIsPlayer: target.isPlayer,
          targetOwner: target.owner
        }
      });
    });
    EventsModule.default.on("removeAllWeaponsEvent", (sender, data) => {
      if (!ServerChecks.isGameEventLoggingOn()) {
        return;
      }
      const target = resolvePedTarget(data.pedId);
      ServerChecks.logGameEvent({
        type: "removeAllWeaponsEvent",
        player: PlayersModule.default.get(sender),
        target: target.target,
        pos: target.pos,
        data: {
          pedId: data.pedId,
          targetExists: target.exists,
          targetIsPlayer: target.isPlayer,
          targetOwner: target.owner
        }
      });
    });
    EventsModule.default.on("startNetworkSyncedSceneEvent", (sender, data) => {
      ServerChecks.logGameEvent({
        type: "startNetworkSyncedSceneEvent",
        player: PlayersModule.default.get(sender),
        pos: [data.scenePosX, data.scenePosY, data.scenePosZ],
        data: data
      });
    });

    const removeWeaponCounter = new RollingCounter(1000);
    EventsModule.default.on("removeWeaponEvent", (sender, data) => {
      const target = resolvePedTarget(data.pedId);
      ServerChecks.logGameEvent({
        type: "removeWeaponEvent",
        player: PlayersModule.default.get(sender),
        target: target.target,
        pos: target.pos,
        data: {
          pedId: data.pedId,
          weaponType: data.weaponType,
          targetExists: target.exists,
          targetIsPlayer: target.isPlayer,
          targetOwner: target.owner
        }
      });
      if (!Config.get("AntiRemoveWeapon", false)) {
        return;
      }
      if (!target.exists || !target.isPlayer) {
        return;
      }
      const owner = target.owner;
      if (owner && owner !== sender) {
        const player = PlayersModule.default.get(sender);
        if (!player) {
          return;
        }
        const targetPlayer = PlayersModule.default.get(owner);
        if (!targetPlayer) {
          return;
        }
        const distance = Utils.getDistance(...player.Position, ...targetPlayer.Position, false);
        CancelEvent();
        removeWeaponCounter.increment(sender);
        if (removeWeaponCounter.isExceeded(sender, 3)) {
          return;
        }
        ServerACModule.default.addClientDetection(sender, {
          type: 77,
          data: [`weaponHash(${WeaponList[data.weaponType] || data.weaponType})`, `target(${targetPlayer})`, `distance(${distance.toFixed(2)}m)`]
        });
      }
    });

    EventsModule.default.on("fireEvent", (sender, data) => {
      const player = PlayersModule.default.get(sender);
      if (!player) {
        return;
      }
      FireCheck.onFire(sender, data);
      const logEvent = {
        type: "fireEvent",
        player: player,
        data: data
      };
      const logRecord = ServerChecks.handleEventLog(logEvent);
      if ("file" === Config.get("EventLogs", "none")) {
        ServerChecks.EventLogger.write(logRecord);
      }
    });

    EventsModule.default.on("givePedScriptedTaskEvent", (sender, data) => ScriptedTaskEvent.onScriptedTask(sender, data));

    EventsModule.default.on("giveWeaponEvent", (sender, data) => {
      if (!sender) {
        return;
      }
      const weaponType = data.weaponType;
      const target = resolvePedTarget(data.pedId);
      ServerChecks.logGameEvent({
        type: "giveWeaponEvent",
        player: PlayersModule.default.get(sender),
        target: target.target,
        pos: target.pos,
        data: {
          pedId: data.pedId,
          weaponType: weaponType,
          ammo: data.ammo,
          givenAsPickup: data.givenAsPickup,
          targetExists: target.exists,
          targetIsPlayer: target.isPlayer,
          targetOwner: target.owner
        }
      });
      const blacklistedWeapons = Config.get("blacklistedWeapons", {});
      if (weaponType in blacklistedWeapons) {
        ServerACModule.default.addClientDetection(sender, {
          type: 44,
          data: [`weaponHash(${blacklistedWeapons[weaponType]})`, "blacklisted_weapon"]
        });
        CancelEvent();
        return;
      }
      if (Config.get("AntiGiveWeapon", false)) {
        if (data.givenAsPickup) {
          return;
        }
        if (!target.exists) {
          CancelEvent();
          return;
        }
        if (!target.isPlayer) {
          return;
        }
        ServerACModule.default.addClientDetection(sender, {
          type: 44,
          data: [`weaponHash(${weaponType})`, "no_pickup"]
        });
        CancelEvent();
      }
    });

    EventsModule.default.on("weaponDamageEvent", WeaponDamageCheck.onWeaponDamage);

    EventsModule.default.on("ptFxEvent", (sender, data) => {
      const sourceId = sender.toString();
      const player = PlayersModule.default.get(sourceId);
      if (!player) {
        return;
      }
      if (player.isAdmin()) {
        return;
      }
      const { assetHash, effectHash, entityNetId, scale } = data;
      const logEvent = {
        type: "ptFxEvent",
        player: player,
        data: data
      };
      const logRecord = ServerChecks.handleEventLog(logEvent);
      if ("file" == Config.get("EventLogs", "none")) {
        ServerChecks.EventLogger.write(logRecord);
      }
      const entity = NetworkGetEntityFromNetworkId(entityNetId);
      const entityOwner = NetworkGetEntityOwner(entity);
      if (Config.get("PtFxBlockRemoteParticles", false) && entityOwner > 0 && entityOwner.toString() != sourceId) {
        const ownerName = PlayersModule.default.get(entityOwner.toString())?.getNameString() ?? entityOwner.toString();
        ServerACModule.default.addClientDetection(sourceId, {
          type: 65,
          data: ["particle_on_remote_entity", `sender(${player})`, `entityOwner(${ownerName})`, `assetHash(${assetHash})`, `effectHash(${effectHash})`, `scale(${scale})`]
        });
        CancelEvent();
      }
      const ptFxWhitelist = Config.get("PtFxWhitelist", {});
      if (Object.keys(ptFxWhitelist).length > 0 && !(ptFxWhitelist[assetHash] || ptFxWhitelist[effectHash])) {
        ServerACModule.default.addClientDetection(sourceId, {
          type: 65,
          data: ["particle_not_whitelisted", `sender(${player})`, `assetHash(${assetHash})`, `effectHash(${effectHash})`, `scale(${scale})`]
        });
        CancelEvent();
      }
      const maxScale = Config.get("ptFxMaxScale", 0);
      if (maxScale > 0 && scale > maxScale) {
        ServerACModule.default.addClientDetection(sourceId, {
          type: 65,
          data: ["particle_scale_too_large", `sender(${player})`, `scale(${scale})`]
        });
        CancelEvent();
      }
    });

    EventsModule.default.on("startProjectileEvent", (sender, data) => {
      const player = PlayersModule.default.get(sender?.toString());
      if (!player) {
        return;
      }
      const firePos = [data.firePositionX, data.firePositionY, data.firePositionZ];
      player.recordShot(firePos, 0 | data.weaponHash, "projectile");
      ServerChecks.logGameEvent({
        type: "startProjectileEvent",
        player: player,
        pos: firePos,
        data: data
      });
      ExplosionChecks.onProjectileLaunch(sender, data);
    });

    EventsModule.default.on("serverEntityCreated", entity => {
      setTimeout(() => {
        try {
          if (!DoesEntityExist(entity)) {
            return;
          }
          if (Config.get("EntityValidation", true)) {
            const model = GetEntityModel(entity);
            const largeEntityName = LargeEntities[model];
            if (largeEntityName) {
              if (!(model in Config.get("EntityValidationWhitelist", {}))) {
                Logger.warn(`EntityValidation triggered for server created entity with model ${largeEntityName}`);
                if (Config.get("EntityValidationServerDelete", true)) {
                  DeleteEntity(entity);
                }
              }
            }
          }
          const popType = GetEntityPopulationType(entity);
          if (![0, 6, 7, 8, 9].includes(popType)) {
            return;
          }
          const plate = GetVehicleNumberPlateText(entity);
          if (plate) {
            ServerChecks.VehiclePlates.set(entity, plate);
          }
        } catch (err) {
          Logger.debug("serverEntityCreated error", err.message ?? err);
        }
      }, 1000);
    });

    const statebagCounter = new RollingCounter(3000);
    const statebagDetected = new Set();
    // NOTE: "5p}$" looks like an obfuscation artefact but is kept verbatim.
    const ignoredStatebagKeys = new Set(["direction", "laserAimPitch", "5p}$", "damages", "emoteHeading", "player_height", "kq_powerwashing_waterTint", "radioChannel", "ishandsup", "rpemotes:props", "keysList", "currentEmote"]);
    AddStateBagChangeHandler(null, null, (bagName, key, value, reserved, replicated) => {
      const playerHandle = GetPlayerFromStateBagName(bagName);
      const player = PlayersModule.default.get(playerHandle?.toString());
      if (Config.get("LogStatebags", false)) {
        ServerChecks.StatebagLogger.write({
          bagName: bagName,
          key: key,
          value: value,
          reserved: reserved,
          replicated: replicated,
          netId: playerHandle || null,
          player: player ? player.toString() : null
        });
      }
      if (!player) {
        return;
      }
      if (ignoredStatebagKeys.has(key)) {
        return;
      }
      const counterKey = `${key}:${player.Id}`;
      statebagCounter.increment(counterKey);
      if (statebagCounter.isExceeded(counterKey, 70) && !statebagDetected.has(counterKey)) {
        statebagDetected.add(counterKey);
        ServerACModule.default.addClientDetection(player.Id, {
          type: 86,
          debugData: [`bagName(${bagName})`, `key(${key})`, `value(${JSON.stringify(value)})`, `reserved(${reserved})`, `replicated(${replicated})`]
        });
      }
    });
  }

  /** Applies convar side effects of config values. */
  static configChanges() {
    const disableNetworkSounds = Config.get("DisableNetworkSounds", false);
    if (disableNetworkSounds != ServerChecks.DisableNetworkSounds) {
      ExecuteCommand(`set sv_enableNetworkedSounds ${(!disableNetworkSounds).toString()}`);
      ServerChecks.DisableNetworkSounds = disableNetworkSounds;
    }
    const antiRequestControl = Config.get("AntiRequestControl", "None").toLowerCase();
    if ("light" == antiRequestControl) {
      ExecuteCommand("set sv_filterRequestControl 3");
      if (ServerChecks.EntityControlModified) {
        ExecuteCommand("set sv_enableNetworkedScriptEntityStates true");
      }
    } else if ("full" == antiRequestControl) {
      ExecuteCommand("set sv_filterRequestControl 4");
      ExecuteCommand("set sv_enableNetworkedScriptEntityStates false");
    } else if (ServerChecks.EntityControlModified) {
      ExecuteCommand("set sv_filterRequestControl -1");
      ExecuteCommand("set sv_enableNetworkedScriptEntityStates true");
    }
    ServerChecks.EntityControlModified = "none" != antiRequestControl;
    if (Config.get("AntiRagdoll", false)) {
      ExecuteCommand("setr game_sanitizeRagdollEvents true");
      ServerChecks.AntiRagdollModified = true;
    } else if (ServerChecks.AntiRagdollModified) {
      ExecuteCommand("setr game_sanitizeRagdollEvents false");
    }
  }

  mainloop() {
    Profiler.enter("serverac");
    Profiler.enter("handlekicks");
    PlayersModule.default.handleKicks();
    Profiler.exit();
    const players = getPlayers();
    const antiSuperJump = Config.get("AntiSuperJumpServer", true);
    const playerZeroHash = GetHashKey("player_zero");
    const pedList = Config.get("PlayerPedList", {});
    const pedListType = Config.get("PlayerPedListType", "blacklist").toLowerCase();
    const pedListSize = Object.keys(pedList).length;
    Profiler.enter("checkplayers");
    for (const playerId of players) {
      if (antiSuperJump && IsPlayerUsingSuperJump(playerId)) {
        ServerACModule.default.addClientDetection(playerId, {
          type: 19,
          data: ["IsPlayerUsingSuperJump"]
        });
      }
      if (pedListSize > 0) {
        const ped = GetPlayerPed(playerId);
        if (DoesEntityExist(ped)) {
          const model = GetEntityModel(ped);
          let flagged = false;
          if ("blacklist" == pedListType && model in pedList) {
            flagged = true;
          } else if ("whitelist" == pedListType && !(model in pedList)) {
            flagged = true;
          }
          if (flagged && 0 != model && model != playerZeroHash) {
            const detectionKey = `${playerId}-${model}`;
            if (!this.playerPedDetections.has(detectionKey)) {
              ServerACModule.default.addClientDetection(playerId, {
                type: 66,
                data: [`listType(${pedListType})`, `ped(${model})`]
              });
              this.playerPedDetections.add(detectionKey);
            }
          }
        }
      }
    }
    Profiler.exit();

    if (Config.get("AntiDuplicateLicenses", false)) {
      Profiler.enter("checkduplicatelicenses");
      const playerLicenses = players.map(playerId => [playerId, PlayersModule.default.get(playerId)?.Identifiers?.license]);
      const licenses = playerLicenses.map(([, license]) => license);
      if (playerLicenses.length !== new Set(licenses).size) {
        for (const [playerId, license] of playerLicenses) {
          if (playerLicenses.filter(([, other]) => other == license).length > 1) {
            Logger.warn(`Two players with the same license connected: ${license}`);
            PlayersModule.default.kick(playerId, `Duplicate licenses detected: ${license}`);
            break;
          }
        }
      }
      Profiler.exit();
    }

    if (Config.get("EnableEntityAttachWhitelist", false)) {
      Profiler.enter(`entityattach (${ServerChecks.RecentEntityIds.size} recent)`);
      const attachWhitelist = Config.get("EntityAttachWhitelist", []);
      if (attachWhitelist.length > 0) {
        const attachWhitelistSet = new Set(attachWhitelist);
        const cutoff = Date.now() - 15000;
        for (const entityId of ServerChecks.RecentEntityIds) {
          const attached = EntitiesModule.Entities.getById(entityId);
          if (!attached || attached.timeCreated < cutoff || "removed" === attached.status || "trailer" === attached.vehicleType) {
            ServerChecks.RecentEntityIds.delete(entityId);
            continue;
          }
          if (attachWhitelistSet.has(attached.model?.toString()) || attachWhitelistSet.has(attached.resource) || this.entityAttachWhitelistSet.has(attached.model)) {
            continue;
          }
          if (!DoesEntityExist(entityId)) {
            ServerChecks.RecentEntityIds.delete(entityId);
            continue;
          }
          const hostHandle = GetEntityAttachedTo(entityId);
          if (!hostHandle || !DoesEntityExist(hostHandle)) {
            continue;
          }
          const host = EntitiesModule.Entities.getById(hostHandle);
          if (!host) {
            continue;
          }
          if (host.playerId === attached.playerId) {
            continue;
          }
          if ("trailer" === host.vehicleType) {
            continue;
          }
          if (IsPedAPlayer(hostHandle) && IsPedAPlayer(entityId)) {
            continue;
          }
          const attachedOwner = PlayersModule.default.get(attached.playerId);
          const hostOwner = PlayersModule.default.get(host.playerId);
          ServerChecks.RecentEntityIds.delete(entityId);
          if (attachedOwner) {
            ServerACModule.default.addClientDetection(attachedOwner.Id, {
              type: 82,
              data: [`attachedOwner(${attachedOwner})`, `attachHostOwner(${hostOwner})`, `attachedModel(${attached.model})`, `attachedResource(${attached.resource})`],
              debugData: ["mainloop", `attachedId(${entityId})`, `attachedType(${attached.type})`, `attachedPopType(${attached.popType})`, `attachedResource(${attached.resource})`, `attachedAge(${attached.age}ms)`, `attachHostModel(${host.model})`, `attachHostType(${host.type})`, `attachHostPopType(${host.popType})`, `attachHostResource(${host.resource})`, `attachHostAge(${host.age}ms)`]
            });
          }
        }
      }
      Profiler.exit();
    }

    if (Config.get("EnableRemoteEventLogging", false)) {
      ServerChecks.drainHeldEvents(EntitiesModule.ENTITY_LOG_HOLD_MS);
      if (ServerChecks.bufferedEvents.length >= 1000 || Date.now() - ServerChecks.lastEventFlush >= 10000) {
        ServerChecks.flushEventBufferToClickhouse();
      }
    }
    Profiler.exit();
  }

  slowloop() {
    Profiler.enter("slowloop");
    HeartbeatWatchdogModule.default.tick();
    PlayersModule.default.checkDisconnects();
    Profiler.exit();
  }

  /** True if `pos` lies in a configured whitelist zone covering `category`. */
  isPosInWhitelistZone(pos, category) {
    try {
      return Config.get("DetectionWhitelistSettings", []).some(zone => {
        if (!zone.whitelist.includes(category)) {
          return false;
        }
        const position = zone.position;
        return Utils.getDistance(...pos, ...position, true) < zone.radius;
      });
    } catch (err) {
      Logger.warn("Couldn't check whitelist zone (2)", category, err);
      return false;
    }
  }

  static async flushEventBufferToClickhouse() {
    if (0 === ServerChecks.bufferedEvents.length) {
      return;
    }
    const events = ServerChecks.bufferedEvents.splice(0, ServerChecks.bufferedEvents.length);
    ServerChecks.lastEventFlush = Date.now();
    const endpoint = Config.get("EventsIngestEndpoint", "");
    if (endpoint) {
      for (const event of events) {
        if ("number" == typeof event.event_time) {
          event.event_time = new Date(event.event_time).toISOString();
        }
      }
      try {
        await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-fini-token": ServerACModule.default.EventToken || ""
          },
          body: JSON.stringify(events)
        });
      } catch (err) {
        Logger.debug("Failed to flush events to Clickhouse", err);
      }
    }
  }
}

ServerChecks.VehiclePlates = new BiMap();
ServerChecks.EntityRecordingStarted = 0;
ServerChecks.SpawnedEntities = new Set();
ServerChecks.RecentEntityIds = new Set();
ServerChecks.EntityControlModified = false;
ServerChecks.AntiRagdollModified = false;
ServerChecks.DisableNetworkSounds = false;
ServerChecks.bufferedEvents = [];
ServerChecks.lastEventFlush = 0;
ServerChecks.pendingHeldEvents = [];
ServerChecks.EventLogger = new FileLogger(path.join(GetResourcePath(GetCurrentResourceName()), "server-events.log"));
ServerChecks.TriggerLogger = new FileLogger(path.join(GetResourcePath(GetCurrentResourceName()), "server-triggers.log"));
ServerChecks.StatebagLogger = new FileLogger(path.join(GetResourcePath(GetCurrentResourceName()), "server-statebags.log"));
exports.default = ServerChecks;
