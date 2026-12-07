/** ESX (es_extended) framework integration. */
const Logger = require("../util/Logger").default;
const BaseFramework = require("./BaseFramework").default;
const EsxPatch = require("./patches/EsxInventoryWeaponPatch").default;
const { Profiler } = require("../util/Profiler");

const NO_MONEY = () => ({
  cash: 0,
  bank: 0
});

class EsxFramework extends BaseFramework {
  constructor() {
    super();
    this.name = "Esx";
    this.patches = [];
    this.xPlayerCache = {};
    this.patches.push(new EsxPatch());
  }

  detectVersion() {
    try {
      return !!global.exports.es_extended?.getSharedObject();
    } catch {
      return false;
    }
  }

  applyPatches() {
    try {
      const shared = global.exports.es_extended?.getSharedObject();
      if (!shared) {
        Logger.error("EsxFramework: Could not get shared object");
        return;
      }
      for (const patch of this.patches) {
        patch.set(shared);
      }
    } catch (err) {
      Logger.warn("EsxFramework: Could not apply patches", err);
    }
  }

  isDead(playerId) {
    return false;
  }

  hasWeaponInInventory(playerId, weaponHash) {
    try {
      const shared = global.exports.es_extended?.getSharedObject();
      if (!shared) {
        return null;
      }
      const playerFromId = shared.GetPlayerFromId(Number(playerId));
      if (!playerFromId) {
        return null;
      }
      const inventory = playerFromId.getInventory(true);
      return inventory && typeof inventory == "object" ? Object.keys(inventory).some(name => GetHashKey(name) == weaponHash) : null;
    } catch {
      return null;
    }
  }

  getMoney(playerId, isRetry = false) {
    try {
      let xPlayer = null;
      if (this.xPlayerCache[playerId]) {
        xPlayer = this.xPlayerCache[playerId];
      } else {
        const shared = global.exports.es_extended?.getSharedObject();
        if (!shared) {
          return NO_MONEY();
        }
        Profiler.enter("EsxFramework: getPlayerFromId");
        try {
          xPlayer = shared.GetPlayerFromId(Number(playerId));
        } catch {}
        Profiler.exit();
        if (!xPlayer) {
          return NO_MONEY();
        }
        this.xPlayerCache[playerId] = xPlayer;
      }
      let accounts = null;
      Profiler.enter("EsxFramework: getAccounts");
      try {
        accounts = xPlayer.getAccounts();
        Profiler.exit();
      } catch {
        Profiler.exit();
        delete this.xPlayerCache[playerId];
        return isRetry ? NO_MONEY() : this.getMoney(playerId, true);
      }
      const bank = accounts?.find(account => account?.name === "bank")?.money ?? 0;
      const cash = accounts?.find(account => account?.name === "money")?.money ?? 0;
      if (typeof cash != "number" || typeof bank != "number") {
        return NO_MONEY();
      }
      return {
        cash,
        bank
      };
    } catch (err) {
      Logger.debug("EsxFramework: Could not get money", err);
      return NO_MONEY();
    }
  }
}

// NOTE: the bundle exported an undeclared identifier `esxFramework` (the class was declared as
// `esxFramework2`; obfuscator artefact); the class is clearly what was meant.
exports.EsxFramework = EsxFramework;
