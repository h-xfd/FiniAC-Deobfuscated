/**
 * ox_inventory patch: validates openInventory requests for other players'
 * inventories and vehicle trunks/gloveboxes (distance, plate spoofing,
 * duplicate plates, plate enumeration).
 */
// NOTE: FiniACModule, PlayersModule, EventsModule are part of a require cycle with this module; `.default` is read lazily at call time.
const FiniACModule = require("../../index");
const FrameworkPatch = require("../FrameworkPatch").default;
const Config = require("../../config/Config").default;
const PlayersModule = require("../../player/Players");
const Utils = require("../../util/Utils").default;
const Logger = require("../../util/Logger").default;
const EventsModule = require("../../events/Events");
const { Entities } = require("../../entities/Entities");
const RollingCounter = require("../../util/CounterIndex").default;

/** Entity pop types considered "owned/mission" for duplicate plate checks. */
const TRACKED_POP_TYPES = [0, 7];

class OxOpenInventoryPatch extends FrameworkPatch {
  constructor() {
    super();
    this.distinctPlates = new RollingCounter(60000);
    this.plateSeen = new RollingCounter(60000);
  }

  set(oxInventory) {
    if (OxOpenInventoryPatch.listenerRegistered) {
      Logger.debug("OxInventoryExtension: OpenInventoryPatch already registered");
      return;
    }
    OxOpenInventoryPatch.listenerRegistered = true;
    EventsModule.default.onNet("__ox_cb_ox_inventory:openInventory", (key, cbId, inventoryType, data) => {
      try {
        if (typeof inventoryType != "string") {
          return;
        }
        const source = globalThis.source?.toString();
        if (!source) {
          return;
        }
        if (["trunk", "glovebox"].includes(inventoryType)) {
          this.checkVehicleInventory(source, inventoryType, data);
        }
        if (inventoryType == "otherplayer") {
          this.antiPlayerInventory(source, inventoryType, data);
        }
      } catch (err) {
        Logger.debug("OxInventoryExtension: openInventory", err);
      }
    });
    Logger.debug("OxInventoryExtension: OpenInventoryPatch applied");
  }

  antiPlayerInventory(source, inventoryType, targetId) {
    const player = PlayersModule.default.get(source);
    const target = PlayersModule.default.get(targetId);
    if (!player || !target) {
      return;
    }
    if (player.isAdmin()) {
      return;
    }
    const distance = Utils.getPlayersDistance(player, target, false);
    if (distance > Config.get("FrameworkInvOpenMaxDistance", 30)) {
      FiniACModule.default.addClientDetection(source, {
        type: 52,
        data: ["player_too_far", `inventoryType(${inventoryType})`, `targetPlayer(${target.toString()})`, `distance(${distance.toFixed(1)}m)`],
        secret: false
      });
    }
  }

  normalizePlate(plate) {
    return plate.replace(new RegExp("\\s+", "g"), "").toUpperCase();
  }

  checkVehicleInventory(source, inventoryType, data) {
    const inventoryId = typeof data?.id == "string" ? data.id : null;
    const claimedPlate = inventoryId && inventoryId.length > 5 ? inventoryId.substring(5) : null;
    const detect = (reason, extra = []) => {
      FiniACModule.default.addClientDetection(source, {
        type: 52,
        data: [reason, `inventoryType(${inventoryType})`, ...extra],
        secret: false
      });
    };
    const netId = data?.netid;
    if (!netId || typeof netId != "number") {
      if (claimedPlate) {
        detect("missing_vehicle_id", [`targetPlate(${claimedPlate})`]);
      }
      return;
    }
    const vehicle = NetworkGetEntityFromNetworkId(netId);
    if (!vehicle || !DoesEntityExist(vehicle)) {
      if (claimedPlate) {
        detect("vehicle_does_not_exist", [`targetPlate(${claimedPlate})`, `netId(${netId})`]);
      }
      return;
    }
    const player = PlayersModule.default.get(source);
    if (!player) {
      return;
    }
    if (player.isAdmin()) {
      return;
    }
    const realPlate = GetVehicleNumberPlateText(vehicle);
    const entity = Entities.getById(vehicle);
    if (!entity) {
      return;
    }
    const ignoredResources = ["lc_truck_logistics"];
    if (entity.resource && ignoredResources.includes(entity.resource)) {
      return;
    }
    const details = [
      `netId(${netId})`,
      `realPlate(${realPlate ?? "n/a"})`,
      `claimedPlate(${claimedPlate ?? "none"})`,
      `entityType(${GetEntityType(vehicle)})`,
      `popType(${entity.popType})`,
      `age(${Math.round(entity.age / 1000)}s)`,
      `serverCreated(${entity.serverCreated})`,
      `resource(${entity.resource ?? "unknown"})`,
      `owner(${NetworkGetEntityOwner(vehicle)})`,
      `firstOwner(${entity.firstPlayerId ?? "unknown"})`
    ];
    if (GetEntityType(vehicle) !== 2) {
      detect("not_a_vehicle", details);
      return;
    }
    const playerPed = GetPlayerPed(source);
    if (!playerPed) {
      return;
    }
    const playerPos = player.Position ?? [0, 0, 0];
    const pedCoords = GetEntityCoords(playerPed);
    const vehicleCoords = GetEntityCoords(vehicle);
    const distance = Math.min(Utils.getDistance(...playerPos, ...vehicleCoords, false), Utils.getDistance(...pedCoords, ...vehicleCoords, false));
    details.push(`distance(${distance.toFixed(1)}m)`);
    if (distance > Config.get("FrameworkAntiPlateChangeDistance", 30)) {
      detect("vehicle_too_far", details);
      return;
    }
    if (!realPlate) {
      return;
    }
    const plate = this.normalizePlate(realPlate);
    if (claimedPlate && this.normalizePlate(claimedPlate) !== plate) {
      detect("plate_mismatch", details);
      return;
    }
    const other = Entities.getByPlate(plate);
    if (other && other.entityId !== vehicle && other.exists() && (TRACKED_POP_TYPES.includes(entity.popType) || TRACKED_POP_TYPES.includes(other.popType)) && (!other.resource || !ignoredResources.includes(other.resource))) {
      const otherPlateText = GetVehicleNumberPlateText(other.entityId);
      const sameFirstOwner = entity.firstPlayerId != null && entity.firstPlayerId === (other.firstPlayerId ?? other.playerId);
      if (!sameFirstOwner && otherPlateText && this.normalizePlate(otherPlateText) === plate) {
        const otherPos = other.position();
        const otherDistance = otherPos ? Utils.getDistance(...vehicleCoords, ...otherPos, false) : null;
        detect("duplicate_plate", [
          ...details,
          `openerIsFirstOwner(${entity.firstPlayerId === source})`,
          `health(${GetEntityHealth(vehicle)})`,
          `otherEntity(${other.entityId})`,
          `otherOwner(${other.playerId ?? "none"})`,
          `otherFirstOwner(${other.firstPlayerId ?? "unknown"})`,
          `otherPopType(${other.popType})`,
          `otherResource(${other.resource ?? "unknown"})`,
          `otherAge(${Math.round(other.age / 1000)}s)`,
          `otherDistance(${otherDistance === null ? "n/a" : `${otherDistance.toFixed(1)}m`})`,
          `otherHealth(${other.health() ?? "n/a"})`
        ]);
        return;
      }
    }
    entity.plate();
    this.checkPlateRate(source, plate, details);
  }

  checkPlateRate(source, plate, details) {
    const limit = Config.get("FrameworkInvDistinctPlateLimit", 0);
    if (limit <= 0) {
      return;
    }
    const key = `${source}:${plate}`;
    if (!this.plateSeen.isExceeded(key, 1)) {
      this.distinctPlates.increment(source);
    }
    this.plateSeen.increment(key);
    const total = this.distinctPlates.getTotal(source);
    if (total > limit) {
      this.distinctPlates.reset(source);
      FiniACModule.default.addClientDetection(source, {
        type: 52,
        data: ["plate_enumeration", `distinctPlates(${total} in 60s)`, ...details],
        secret: false
      });
    }
  }
}
OxOpenInventoryPatch.listenerRegistered = false;

// NOTE: the bundle referenced an undeclared identifier `v` for the class here (obfuscator renamed
// only the class declaration); the class is clearly what was meant.
exports.default = OxOpenInventoryPatch;
