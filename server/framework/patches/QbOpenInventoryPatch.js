/**
 * QBCore patch: validates distance when a player opens a vehicle
 * (glovebox/trunk) or another player's inventory.
 */
// NOTE: PlayersModule, FiniACModule, EventsModule are part of a require cycle with this module; `.default` is read lazily at call time.
const PlayersModule = require("../../player/Players");
const FiniACModule = require("../../index");
const Utils = require("../../util/Utils").default;
const FrameworkPatch = require("../FrameworkPatch").default;
const Logger = require("../../util/Logger").default;
const Config = require("../../config/Config").default;
const EventsModule = require("../../events/Events");
const { Entities } = require("../../entities/Entities");

class OpenInventoryPatch extends FrameworkPatch {
  constructor() {
    super();
  }

  set(core) {
    EventsModule.default.onNet("inventory:server:OpenInventory", (inventoryType, id, other) => {
      try {
        const source = globalThis.source?.toString();
        if (!source) {
          return;
        }
        if (typeof inventoryType != "string" || typeof id != "string") {
          return;
        }
        this.openInventory(source, inventoryType, id, other);
      } catch (err) {
        Logger.debug("QbFramework: openInventory", err);
      }
    });
    Logger.debug("QbFramework: OpenInventoryPatch applied");
  }

  openInventory(source, inventoryType, id, other) {
    Logger.debug("QbFramework: openInventory", source, inventoryType, id, other);
    if (inventoryType != "otherplayer") {
      if (Config.get("FrameworkCarInvOpenDistanceCheck", false) && (inventoryType == "glovebox" || inventoryType == "trunk")) {
        this.openCarInventory(source, inventoryType, id, other);
      }
    } else {
      this.openPlayerInventory(source, inventoryType, id);
    }
  }

  openCarInventory(source, inventoryType, id, other) {
    const plate = id;
    const vehicle = Entities.getByPlate(plate);
    if (!vehicle) {
      Logger.debug("QbFramework: openCarInventory", "no vehicle found for plate", plate);
      return;
    }
    Logger.debug("QbFramework: openCarInventory", source, inventoryType, id, other, vehicle.entityId);
    const player = PlayersModule.default.get(source);
    if (!player) {
      Logger.debug("QbFramework: openCarInventory", "no player found");
      return;
    }
    if (!vehicle.exists()) {
      return;
    }
    const playerPed = GetPlayerPed(source);
    if (!playerPed) {
      return;
    }
    const entityCoords = GetEntityCoords(playerPed);
    if (!player?.Position) {
      return;
    }
    const position = player.Position;
    const vehiclePos = vehicle.position();
    if (!vehiclePos) {
      return;
    }
    const distance = Utils.getDistance(...entityCoords, ...vehiclePos);
    const maxDistance = Config.get("FrameworkInvOpenMaxDistance", 20);
    if (distance > maxDistance) {
      if (Utils.getDistance(...position, ...vehiclePos) > maxDistance) {
        FiniACModule.default.addClientDetection(source, {
          type: 52,
          data: [`${inventoryType}_far_away`, `distance(${distance.toFixed(1)}m)`, `plate(${plate})`],
          secret: true
        });
      }
    }
  }

  openPlayerInventory(source, inventoryType, targetId) {
    if (!Config.get("FrameworkInvOpenDistanceCheck", false)) {
      return;
    }
    const player = PlayersModule.default.get(source);
    const target = PlayersModule.default.get(targetId);
    if (!player || !target) {
      return;
    }
    if (player.isAdmin()) {
      return;
    }
    if (!targetId || isNaN(parseInt(targetId))) {
      return;
    }
    const distance = Utils.getPlayersDistance(player, target, false);
    if (distance > Config.get("FrameworkInvOpenMaxDistance", 20)) {
      FiniACModule.default.addClientDetection(source, {
        type: 52,
        data: ["player_too_far", `inventoryType(${inventoryType})`, `targetPlayer(${target.toString()})`, `distance(${distance.toFixed(1)}m)`]
      });
    }
  }
}

// NOTE: the bundle exported an undeclared identifier `t` here (obfuscator renamed only the
// class declaration); the class is clearly what was meant to be exported.
exports.default = OpenInventoryPatch;
