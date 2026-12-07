"use strict";

/**
 * Detects the running roleplay framework (QBCore / ESX) and inventory extensions,
 * and proxies inventory / player-state queries to them.
 */
const Logger = require("../util/Logger").default;
const { QbFramework } = require("./QbFramework");
const { OxInventoryExtension } = require("./OxInventoryExtension");
const { EsxFramework } = require("./EsxFramework");

// NOTE: in the original bundle the static assignments below referenced an undefined
// identifier (`p`) while the class was declared as `q` (obfuscator artefact). They are
// written here against the class itself, which is clearly the intent.
class FrameworkManager {
  /**
   * Detects the active framework and applies patches for detected extensions.
   * @returns the detected framework or null
   */
  static detect() {
    for (const framework of this.frameworks) {
      if (framework.detectVersion()) {
        Logger.debug(`Detected framework: ${framework.name}`);
        this.framework = framework;
      }
    }
    if (!this.framework) {
      Logger.debug("No framework detected");
      return null;
    }
    const detectedExtensions = [];
    for (const extension of this.extensions) {
      if (extension.detectVersion()) {
        extension.applyPatches();
        detectedExtensions.push(extension);
        if (extension instanceof OxInventoryExtension) {
          this.oxInventory = extension;
        }
      }
    }
    Logger.debug(`Detected extensions: ${detectedExtensions.length ? detectedExtensions.map((ext) => ext.name).join(", ") : "None"}`);
    return this.framework;
  }

  /**
   * Returns whether the player has the weapon in their inventory (cached for a short time).
   * @returns {boolean|null} null if no inventory provider is available
   */
  static hasWeaponInInventory(source, weapon) {
    const provider = this.oxInventory ?? this.framework;
    if (!provider) {
      return null;
    }
    const cacheKey = `${source}:${weapon}`;
    const now = Date.now();
    const cached = this.inventoryCache.get(cacheKey);
    if (cached && now - cached.time < this.INVENTORY_CACHE_TTL_MS) {
      return cached.result;
    }
    const result = provider.hasWeaponInInventory(source, weapon);
    this.inventoryCache.set(cacheKey, {
      time: now,
      result: result
    });
    if (this.inventoryCache.size > 2048) {
      for (const [key, entry] of this.inventoryCache) {
        if (now - entry.time >= this.INVENTORY_CACHE_TTL_MS) {
          this.inventoryCache.delete(key);
        }
      }
    }
    return result;
  }

  static isDead(source) {
    return !!this.framework && this.framework.isDead(source);
  }

  static getMoney(source) {
    return this.framework ? this.framework.getMoney(source) : {
      cash: 0,
      bank: 0
    };
  }
}
FrameworkManager.frameworks = [new QbFramework(), new EsxFramework()];
FrameworkManager.extensions = [new OxInventoryExtension()];
FrameworkManager.oxInventory = null;
FrameworkManager.INVENTORY_CACHE_TTL_MS = 2000;
FrameworkManager.inventoryCache = new Map();

exports.default = FrameworkManager;
