"use strict";

/**
 * ESX patch: flags players holding a weapon that is not in their ESX inventory.
 * Disabled when ox_inventory is present (it has its own patch).
 */
const Patch = require("../FrameworkPatch").default;
const FiniACModule = require("../../index");
const Config = require("../../config/Config").default;
const { OxInventoryExtension } = require("../OxInventoryExtension");
const Logger = require("../../util/Logger").default;
const PlayersModule = require("../../player/Players");

// NOTE: the original bundle exported an undefined identifier (`r`) while the class was
// declared as `s` (obfuscator artefact); the class itself is exported here.
class EsxInventoryWeaponPatch extends Patch {
  set(esx) {
    if (new OxInventoryExtension().detectVersion()) {
      Logger.debug("Esx InventoryWeaponPatch: ox_inventory detected");
    } else {
      setInterval(() => this.checkPlayers(esx), 2000);
    }
  }

  checkPlayers(esx) {
    if (!Config.get("FrameworkInvWeaponCheck", false)) {
      return;
    }
    const unarmedHash = GetHashKey("WEAPON_UNARMED");
    const snowballHash = GetHashKey("WEAPON_SNOWBALL");
    const objectHash = GetHashKey("OBJECT");
    const players = getPlayers();
    for (const source of players) {
      const player = PlayersModule.default.get(source);
      if (!player) {
        continue;
      }
      if (player.isAdmin()) {
        continue;
      }
      const playerPed = GetPlayerPed(source);
      if (!DoesEntityExist(playerPed)) {
        continue;
      }
      const selectedWeapon = GetSelectedPedWeapon(playerPed);
      if (selectedWeapon == unarmedHash || selectedWeapon == objectHash || selectedWeapon == snowballHash) {
        continue;
      }
      if (player?.Statebag?.inv_busy || player?.Statebag?.invbusy || player?.State?.paintball) {
        continue;
      }
      if (!esx) {
        continue;
      }
      const xPlayer = esx.GetPlayerFromId(Number(source));
      if (!xPlayer) {
        continue;
      }
      const inventory = xPlayer.getInventory(true);
      if (!inventory || typeof inventory != "object") {
        continue;
      }
      if (Object.keys(inventory).map((itemName) => GetHashKey(itemName)).includes(selectedWeapon)) {
        continue;
      }
      if (!(selectedWeapon in Config.get("FrameworkInvWeaponWhitelist", {}))) {
        FiniACModule.default.addClientDetection(source.toString(), {
          type: 56,
          debugData: [
            `inv_busy(${player?.Statebag?.inv_busy})`,
            `invbusy(${player?.Statebag?.invbusy})`,
            `paintball(${player?.State?.paintball})`
          ]
        });
        RemoveWeaponFromPed(playerPed, selectedWeapon);
      }
    }
  }
}

exports.default = EsxInventoryWeaponPatch;
