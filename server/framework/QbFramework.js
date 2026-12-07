"use strict";

const Logger = require("../util/Logger").default;
const FrameworkBase = require("./BaseFramework").default;
const { Profiler } = require("../util/Profiler");
// Circular dependencies: referenced through their module objects and resolved lazily.
const QbOpenInventoryPatchModule = require("./patches/QbOpenInventoryPatch");
const QbWeaponPatchModule = require("./patches/QbInventoryWeaponPatch");

/** QBCore framework integration (death state, money, inventory weapons). */
class QbFramework extends FrameworkBase {
  constructor() {
    super();
    this.name = "Qb";
    this.patches = [];
    this.coreObjectCacheTime = 0;
    this.patches.push(new QbOpenInventoryPatchModule.default());
    this.patches.push(new QbWeaponPatchModule.default());
  }

  detectVersion() {
    try {
      global.exports["qb-core"]?.GetCoreObject();
      return true;
    } catch {
      return false;
    }
  }

  applyPatches() {
    try {
      const core = global.exports["qb-core"]?.GetCoreObject();
      if (!core) {
        Logger.error("QbFramework: Could not get core object");
        return;
      }
      for (const patch of this.patches) {
        patch.set(core);
      }
    } catch (err) {
      Logger.warn("QbFramework: Could not apply patches", err);
    }
  }

  isDead(source) {
    try {
      const core = this.getCoreObject();
      if (!core) {
        return false;
      }
      const player = core.Functions.GetPlayer(Number(source));
      const playerData = player?.PlayerData;
      return !!playerData && ((playerData.metadata?.isdead || playerData.metadata?.inlaststand) ?? false);
    } catch {
      return false;
    }
  }

  getMoney(source) {
    try {
      let core = null;
      try {
        Profiler.enter("getMoney getCoreObject");
        core = this.getCoreObject();
      } catch (err) {
        Logger.debug("getMoney getCoreObject failed", err);
      } finally {
        Profiler.exit();
      }
      if (!core) {
        return {
          cash: 0,
          bank: 0
        };
      }
      let player = null;
      try {
        Profiler.enter("getMoney getPlayer");
        player = core.Functions.GetPlayer(Number(source));
      } finally {
        Profiler.exit();
      }
      if (!player) {
        return {
          cash: 0,
          bank: 0
        };
      }
      let money = null;
      try {
        Profiler.enter("getMoney getPlayerData");
        money = player?.PlayerData?.money;
      } finally {
        Profiler.exit();
      }
      if (!money) {
        return {
          cash: 0,
          bank: 0
        };
      }
      return {
        cash: isNaN(parseInt(money.cash)) ? 0 : parseInt(money.cash),
        bank: isNaN(parseInt(money.bank)) ? 0 : parseInt(money.bank)
      };
    } catch {
      return {
        cash: 0,
        bank: 0
      };
    }
  }

  /** @returns {boolean|null} null when the inventory could not be read. */
  hasWeaponInInventory(source, weaponHash) {
    try {
      const core = this.getCoreObject();
      if (!core) {
        return null;
      }
      const player = core.Functions?.GetPlayer(Number(source));
      const items = player?.PlayerData?.items;
      return items && Array.isArray(items) ? items.some(item => item?.name && GetHashKey(item.name) == weaponHash) : null;
    } catch {
      return null;
    }
  }

  /** qb-core core object, cached for 5 minutes. */
  getCoreObject() {
    const now = Date.now();
    if (!(now - this.coreObjectCacheTime < 300000)) {
      this.coreObject = global.exports["qb-core"]?.GetCoreObject();
      this.coreObjectCacheTime = now;
    }
    return this.coreObject;
  }
}

exports.QbFramework = QbFramework;
