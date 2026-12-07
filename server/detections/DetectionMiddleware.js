"use strict";

const { LogTypeServer } = require("../logs/LogTypeServer");
const Logger = require("../util/Logger").default;

exports.BYPASS_ACE_ROOT = "finiac";

/** Names (not numeric reverse-mapping keys) of every server log type. */
const DETECTION_NAMES = Object.keys(LogTypeServer).filter(key => isNaN(Number(key)));

/**
 * Computes the set of detection types a player bypasses via ACE
 * (`finiac.<detectionname>`, also trying the name without a trailing `vN`).
 * @param {number|string} source
 * @returns {Set<number>}
 */
exports.computeBypassedDetections = function (source) {
  const bypassed = new Set();
  const aceCache = new Map();
  const isAllowed = name => {
    let allowed = aceCache.get(name);
    if (undefined === allowed) {
      try {
        allowed = IsPlayerAceAllowed(source, `${exports.BYPASS_ACE_ROOT}.${name}`);
      } catch {
        allowed = false;
      }
      aceCache.set(name, allowed);
    }
    return allowed;
  };
  for (const name of DETECTION_NAMES) {
    const type = LogTypeServer[name];
    if (type === LogTypeServer.InvalidNatives) {
      continue;
    }
    const lowerName = name.toLowerCase();
    if (isAllowed(lowerName) || isAllowed(lowerName.replace(new RegExp("v\\d+$", ""), ""))) {
      bypassed.add(type);
    }
  }
  return bypassed;
};

/** Registers an external (third-party resource) detection hook. */
exports.addExternalHook = function (hook) {
  if ("function" != typeof hook) {
    Logger.error("AddDetectionHook called without a function");
    return;
  }
  externalHooks.push(hook);
};

/**
 * Chain of detection middlewares. Each middleware receives (player, detection)
 * and may return null (drop), a replacement detection, or a falsy non-null value (keep as is).
 */
class DetectionMiddleware {
  static addMiddleware(middleware) {
    this.middlewares.push(middleware);
  }

  static run(player, detection) {
    let current = detection;
    for (const middleware of this.middlewares) {
      const result = middleware(player, current);
      if (null === result) {
        return null;
      }
      if (result) {
        current = result;
      }
    }
    return current;
  }
}

DetectionMiddleware.middlewares = [];
exports.default = DetectionMiddleware;

/** Drops detections the player has an ACE bypass for. */
exports.aceBypassMiddleware = (player, detection) => {
  return player.getBypassedDetections().has(detection.type) ? null : detection;
};

const externalHooks = [];

/** Validates a detection object returned by an external hook. */
function isValidHookDetection(value) {
  if (!value || "object" != typeof value) {
    return false;
  }
  const { type, data } = value;
  return "string" == typeof type && isNaN(Number(type)) && type in LogTypeServer && Array.isArray(data) && data.every(item => "string" == typeof item || "number" == typeof item);
}

/**
 * Runs external hooks for non-secret detections. A hook may return `false`
 * (drop), a replacement `{type, data}` (by type name), or null/undefined (keep).
 */
exports.externalHooksMiddleware = (player, detection) => {
  if (detection.secret || 0 === externalHooks.length) {
    return detection;
  }
  const playerInfo = {
    source: Number(player.Id),
    name: player.IdentifiersRef.name ?? "",
    identifiers: player.Identifiers
  };
  for (const hook of externalHooks) {
    let result;
    try {
      result = hook(playerInfo, {
        type: LogTypeServer[detection.type],
        data: detection.data ? [...detection.data] : []
      });
    } catch (err) {
      Logger.error("Custom detection hook threw an error, processing the detection as is:", err);
      continue;
    }
    if (false === result) {
      return null;
    }
    if (null != result) {
      if (isValidHookDetection(result)) {
        detection.type = LogTypeServer[result.type];
        detection.typeName = result.type;
        detection.data = result.data;
      } else {
        Logger.error("Custom detection hook returned an invalid detection, processing the detection as is:", result);
      }
    }
  }
  return detection;
};
