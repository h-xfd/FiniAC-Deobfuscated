"use strict";

/**
 * Static, case-insensitive key/value store for the anti-cheat configuration
 * received from the server. Supports value hooks applied on bulk `set` and
 * named client hooks with dependency lists.
 *
 * NOTE: in the obfuscated bundle the class was declared under one name while
 * every reference (statics, `exports.default`) used another, unbound name.
 * Here both are unified as `Config`, which is the evident intent.
 */
class Config {
  static get(key, defaultValue = undefined) {
    let value = Config.configData[key.toLowerCase()];
    if (value == null) {
      value = defaultValue;
    }
    return value;
  }

  static setHook(name, hook) {
    Config.hooks[name] = hook;
  }

  static setClientHook(name, hook, deps) {
    Config.clientHooks[name] = {
      name,
      hook,
      deps,
      depsLower: deps ? deps.map((dep) => dep.toLowerCase()) : [],
    };
  }

  static iterClientHooks() {
    return Object.values(Config.clientHooks);
  }

  static set ServerOnlyConfig(keys) {
    Config.serverOnlyKeys = new Set(keys.map((key) => key.toLowerCase()));
  }

  static isServerOnly(key) {
    return Config.serverOnlyKeys.has(key.toLowerCase());
  }

  static stripServerOnly(data) {
    const result = {};
    for (const key of Object.keys(data)) {
      if (!Config.serverOnlyKeys.has(key)) {
        result[key] = data[key];
      }
    }
    return result;
  }

  static getConfigData() {
    return Config.configData;
  }

  /**
   * Set a single key (string form) or merge an object of values.
   * For objects, every registered hook may transform each value; only values
   * that actually changed are applied and returned.
   */
  static set(keyOrValues, value) {
    if (typeof keyOrValues === "string") {
      Config.configData[keyOrValues.toLowerCase()] = value;
      return undefined;
    }
    if (!keyOrValues || typeof keyOrValues !== "object") {
      return {};
    }
    const changed = {};
    for (const key of Object.keys(keyOrValues)) {
      const lowerKey = key.toLowerCase();
      let newValue = keyOrValues[key];
      for (const hook of Object.values(Config.hooks)) {
        const hooked = hook({ name: key, value: newValue }, changed);
        if (hooked !== undefined) {
          newValue = hooked;
        }
      }
      if (!isEqual(Config.configData[lowerKey], newValue)) {
        changed[lowerKey] = newValue;
      }
    }
    Object.assign(Config.configData, changed);
    return changed;
  }

  static getAllValues() {
    return JSON.stringify(Config.configData);
  }
}

/** Shallow identity check, falling back to JSON comparison for objects. */
function isEqual(a, b) {
  if (a === b) {
    return true;
  }
  if (a === null || b === null || a === undefined || b === undefined) {
    return false;
  }
  if (typeof a !== "object" || typeof b !== "object") {
    return false;
  }
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch (err) {
    return false;
  }
}

Config.configData = {};
Config.serverOnlyKeys = new Set();
Config.hooks = {};
Config.clientHooks = {};

exports.default = Config;
