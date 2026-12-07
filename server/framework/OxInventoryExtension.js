"use strict";

const Logger = require("../util/Logger").default;
const FrameworkExtensionBase = require("./BaseExtension").default;
// Circular dependencies: referenced through their module objects and resolved lazily.
const OxOpenInventoryPatchModule = require("./patches/OxOpenInventoryPatch");
const OxWeaponPatchModule = require("./patches/OxInventoryWeaponPatch");
const OxSwapItemsPatchModule = require("./patches/OxSwapItemsPatch");

/** ox_inventory integration: detection, patches and weapon inventory lookup. */
class OxInventoryExtension extends FrameworkExtensionBase {
  constructor() {
    super();
    this.name = "OxInventory";
    this.patches = [];
    this.coreObjectCacheTime = 0;
    this.patches.push(new OxOpenInventoryPatchModule.default());
    this.patches.push(new OxWeaponPatchModule.default());
    this.patches.push(new OxSwapItemsPatchModule.default());
  }

  detectVersion() {
    try {
      global.exports.ox_inventory?.GetInventory("example_stash", false);
      return true;
    } catch (err) {
      return false;
    }
  }

  applyPatches() {
    try {
      const oxInventory = global.exports.ox_inventory;
      if (!oxInventory) {
        Logger.error("OxExtension: Could not get core object");
        return;
      }
      for (const patch of this.patches) {
        patch.set(oxInventory);
      }
    } catch (err) {
      Logger.warn("OxExtension: Could not apply patches", err);
    }
  }

  /** @returns {boolean|null} null when the inventory could not be read. */
  hasWeaponInInventory(source, weaponHash) {
    try {
      const oxInventory = global.exports.ox_inventory;
      if (!oxInventory) {
        return null;
      }
      const inventory = oxInventory.GetInventory(source.toString(), false);
      const items = inventory?.items;
      return items && Array.isArray(items) ? items.some(item => item?.name && GetHashKey(item.name) == weaponHash) : null;
    } catch {
      return null;
    }
  }
}

exports.OxInventoryExtension = OxInventoryExtension;
