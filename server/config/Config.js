"use strict";

/**
 * Deep-ish equality used to skip unchanged config values: identity, then
 * JSON comparison for objects.
 */
function isConfigValueEqual(a, b) {
  if (a === b) {
    return true;
  }
  if (null === a || null === b || undefined === a || undefined === b) {
    return false;
  }
  if ("object" != typeof a || "object" != typeof b) {
    return false;
  }
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

/**
 * Global server-side configuration store. Keys are stored lower-cased.
 * Value hooks (`setHook`) transform values when set; client hooks
 * (`setClientHook`) contribute per-player values to the client config payload.
 */
class Config {
  static get(key, defaultValue = undefined) {
    let value = Config.configData[key.toLowerCase()];
    if (null == value) {
      value = defaultValue;
    }
    return value;
  }

  static setHook(name, hook) {
    Config.hooks[name] = hook;
  }

  static setClientHook(name, hook, deps) {
    Config.clientHooks[name] = {
      name: name,
      hook: hook,
      deps: deps,
      depsLower: deps ? deps.map(dep => dep.toLowerCase()) : []
    };
  }

  static iterClientHooks() {
    return Object.values(Config.clientHooks);
  }

  static set ServerOnlyConfig(keys) {
    Config.serverOnlyKeys = new Set(keys.map(key => key.toLowerCase()));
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
   * Sets a single key (string form) or merges an object of values, running
   * every value hook. Returns the object of keys that actually changed.
   */
  static set(keyOrValues, value) {
    if ("string" == typeof keyOrValues) {
      Config.configData[keyOrValues.toLowerCase()] = value;
      return;
    }
    if (!keyOrValues || "object" != typeof keyOrValues) {
      return {};
    }
    const changed = {};
    for (const key of Object.keys(keyOrValues)) {
      const lowerKey = key.toLowerCase();
      let newValue = keyOrValues[key];
      for (const hook of Object.values(Config.hooks)) {
        const hooked = hook({
          name: key,
          value: newValue
        }, changed);
        if (undefined !== hooked) {
          newValue = hooked;
        }
      }
      if (!isConfigValueEqual(Config.configData[lowerKey], newValue)) {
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

Config.configData = {};
Config.serverOnlyKeys = new Set();
Config.hooks = {};
Config.clientHooks = {};
exports.default = Config;
