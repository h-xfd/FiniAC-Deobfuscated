/**
 * QBCore patch: periodically checks that the weapon each player holds is
 * present in their framework inventory.
 */
const FrameworkPatch = require("../FrameworkPatch").default;
// NOTE: FiniACModule, PlayersModule are part of a require cycle with this module; `.default` is read lazily at call time.
const FiniACModule = require("../../index");
const Config = require("../../config/Config").default;
const Logger = require("../../util/Logger").default;
const { Profiler } = require("../../util/Profiler");
const Utils = require("../../util/Utils").default;
const PlayersModule = require("../../player/Players");
const { OxInventoryExtension } = require("../OxInventoryExtension");

class InventoryWeaponPatch extends FrameworkPatch {
  constructor() {
    super(...arguments);
    this.unarmed = GetHashKey("WEAPON_UNARMED");
    this.object = GetHashKey("OBJECT");
    this.snowball = GetHashKey("WEAPON_SNOWBALL");
  }

  set(core) {
    if (new OxInventoryExtension().detectVersion()) {
      Logger.debug("QbFramework InventoryWeaponPatch: ox_inventory detected");
    } else {
      setInterval(() => this.checkPlayers(core), 2000);
      Logger.debug("QbFramework: InventoryWeaponPatch applied");
    }
  }

  checkPlayers(core) {
    if (!Config.get("FrameworkInvWeaponCheck", false)) {
      return;
    }
    Profiler.enter("qbFramework:inventoryWeapon");
    const players = getPlayers();
    for (const playerId of players) {
      const player = PlayersModule.default.get(playerId);
      if (player && !player.isAdmin() && this.checkWeapon(core, playerId)) {
        const playerPed = GetPlayerPed(playerId);
        const selectedPedWeapon = GetSelectedPedWeapon(playerPed);
        FiniACModule.default.addClientDetection(playerId.toString(), {
          type: 56,
          data: [`weaponInHand(${selectedPedWeapon})`, "not_in_inventory", "qbcore"],
          debugData: [`inv_busy(${player?.Statebag?.inv_busy})`, `invbusy(${player?.Statebag?.invbusy})`, `paintball(${player?.State?.paintball})`]
        });
        RemoveWeaponFromPed(playerPed, selectedPedWeapon);
      }
    }
    Profiler.exit();
  }

  /** Returns true when the player holds a weapon that is not in their inventory. */
  checkWeapon(core, playerId) {
    const playerPed = GetPlayerPed(playerId);
    if (!core) {
      return false;
    }
    if (!DoesEntityExist(playerPed)) {
      return false;
    }
    if (GetVehiclePedIsIn(playerPed, false)) {
      return false;
    }
    const selectedPedWeapon = GetSelectedPedWeapon(playerPed);
    if (selectedPedWeapon == this.unarmed || selectedPedWeapon == this.object || selectedPedWeapon == this.snowball || selectedPedWeapon == 0) {
      return false;
    }
    const whitelist = Config.get("FrameworkInvWeaponWhitelist", {});
    if (selectedPedWeapon in whitelist) {
      return false;
    }
    const player = PlayersModule.default.get(playerId);
    try {
      if (!player) {
        return false;
      }
      if (Utils.isPosInWhitelistZone(GetEntityCoords(playerPed), "InvalidWeapon") || Utils.isPosInWhitelistZone(player?.Position, "InvalidWeapon")) {
        return false;
      }
      if (player?.Statebag?.inv_busy || player?.Statebag?.invbusy || player?.State?.paintball) {
        return false;
      }
      const qbPlayer = core?.Functions?.GetPlayer(Number(playerId));
      const items = qbPlayer?.PlayerData?.items;
      if (!items || !Array.isArray(items)) {
        return false;
      }
      if (items.some(item => GetHashKey(item.name) == selectedPedWeapon)) {
        return false;
      }
    } catch (err) {
      Logger.warn(`QbFramework: Unable to check inventory data for ${player}: ${err.message ?? err}`);
    }
    return true;
  }
}

// NOTE: the bundle exported an undeclared identifier `t` here (obfuscator renamed only the
// class declaration); the class is clearly what was meant to be exported.
exports.default = InventoryWeaponPatch;
