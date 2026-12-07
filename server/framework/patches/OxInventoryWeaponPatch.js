"use strict";

/**
 * ox_inventory patch: flags players holding a weapon that is not in their ox inventory.
 */
const Patch = require("../FrameworkPatch").default;
const FiniACModule = require("../../index");
const Config = require("../../config/Config").default;
const Logger = require("../../util/Logger").default;
const { Profiler } = require("../../util/Profiler");
const Utils = require("../../util/Utils").default;
const PlayersModule = require("../../player/Players");

// NOTE: the original bundle exported an undefined identifier (`s`) while the class was
// declared as `t` (obfuscator artefact); the class itself is exported here.
class OxInventoryWeaponPatch extends Patch {
  constructor() {
    super(...arguments);
    this.unarmed = GetHashKey("WEAPON_UNARMED");
    this.object = GetHashKey("OBJECT");
    this.snowball = GetHashKey("WEAPON_SNOWBALL");
  }

  set(oxInventory) {
    setInterval(() => this.checkPlayers(oxInventory), 2000);
    Logger.debug("OxInventoryExtension: InventoryWeaponPatch applied");
  }

  checkPlayers(oxInventory) {
    if (!Config.get("FrameworkInvWeaponCheck", false)) {
      return;
    }
    Profiler.enter("oxInventoryExtension:inventoryWeapon");
    const players = getPlayers();
    for (const source of players) {
      const player = PlayersModule.default.get(source);
      if (player && !player.isAdmin() && this.checkWeapon(oxInventory, source)) {
        const playerPed = GetPlayerPed(source);
        const selectedWeapon = GetSelectedPedWeapon(playerPed);
        FiniACModule.default.addClientDetection(source.toString(), {
          type: 56,
          data: [`weaponInHand(${selectedWeapon})`, "not_in_inventory", "ox_inventory"],
          debugData: [
            `inv_busy(${player?.Statebag?.inv_busy})`,
            `invbusy(${player?.Statebag?.invbusy})`,
            `paintball(${player?.State?.paintball})`
          ]
        });
        RemoveWeaponFromPed(playerPed, selectedWeapon);
      }
    }
    Profiler.exit();
  }

  /**
   * Returns true when the player holds a weapon that is not in their inventory.
   */
  checkWeapon(oxInventory, source) {
    const playerPed = GetPlayerPed(source);
    if (!oxInventory) {
      return false;
    }
    if (!DoesEntityExist(playerPed)) {
      return false;
    }
    if (GetVehiclePedIsIn(playerPed, false)) {
      return false;
    }
    const selectedWeapon = GetSelectedPedWeapon(playerPed);
    if (selectedWeapon == this.unarmed || selectedWeapon == this.object || selectedWeapon == this.snowball || selectedWeapon == 0) {
      return false;
    }
    const whitelist = Config.get("FrameworkInvWeaponWhitelist", {});
    if (selectedWeapon in whitelist) {
      return false;
    }
    const player = PlayersModule.default.get(source);
    try {
      if (Utils.isPosInWhitelistZone(GetEntityCoords(playerPed), "InvalidWeapon") || Utils.isPosInWhitelistZone(player?.Position, "InvalidWeapon")) {
        return false;
      }
      if (player?.Statebag?.inv_busy || player?.Statebag?.invbusy || player?.State?.paintball) {
        return false;
      }
      const inventory = oxInventory?.GetInventory(source.toString(), false);
      if (!inventory) {
        return false;
      }
      const items = inventory.items;
      if (!items || !Array.isArray(items)) {
        return false;
      }
      if (items.find((item) => GetHashKey(item.name) == selectedWeapon)) {
        return false;
      }
    } catch (error) {
      Logger.debug(`OxInventoryExtension: Unable to check inventory data for ${source}: ${error.message ?? error}`);
    }
    return true;
  }
}

exports.default = OxInventoryWeaponPatch;
