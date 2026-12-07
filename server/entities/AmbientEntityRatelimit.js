/**
 * Crash protection: rate limits ambient entity creation per player/type and
 * per player/model, removing entities that exceed the configured limits.
 */
const RollingCounter = require("../util/CounterIndex").default;
// NOTE: FiniACModule is part of a require cycle with this module; `.default` is read lazily at call time.
const FiniACModule = require("../index");
const Config = require("../config/Config").default;

/** Returns true at most once per minute per player (used to throttle detections). */
function shouldReport(lastReported, playerId) {
  const now = Date.now();
  const last = lastReported.get(playerId);
  if (last !== undefined && now - last < 60000) {
    return false;
  }
  lastReported.set(playerId, now);
  if (lastReported.size > 256) {
    for (const [key, time] of lastReported) {
      if (now - time > 60000) {
        lastReported.delete(key);
      }
    }
  }
  return true;
}

const ambientCounter = new RollingCounter(60000);
const ambientLastReported = new Map();
const repeatCounter = new RollingCounter(15000);
const repeatLastReported = new Map();

exports.ambientEntityRatelimit = function (entity) {
  if (!Config.get("CrashFixAmbientEntitiesV1", false)) {
    return;
  }
  const playerId = entity.playerId;
  const key = `${playerId}:${entity.type}`;
  ambientCounter.increment(key);
  const limit = Config.get("CrashFixAmbientEntityLimit", 1000);
  if (ambientCounter.isExceeded(key, limit)) {
    const detected = shouldReport(ambientLastReported, playerId);
    if (detected) {
      FiniACModule.default.addClientDetection(playerId, {
        type: 61,
        data: ["ambient-ratelimit", `key(${key})`]
      });
    }
    entity.remove("crash-ambient-ratelimit", {
      detail: `key(${key})`,
      detected
    });
  }
  repeatEntityRatelimit(entity);
};

function repeatEntityRatelimit(entity) {
  if (!Config.get("CrashFixAmbientEntitiesV1", false)) {
    return;
  }
  const playerId = entity.playerId;
  const key = `${playerId}:${entity.model}`;
  repeatCounter.increment(key);
  const limit = Config.get("CrashFixRepeatEntityLimit", 30);
  if (repeatCounter.isExceeded(key, limit)) {
    const detected = shouldReport(repeatLastReported, playerId);
    if (detected) {
      FiniACModule.default.addClientDetection(playerId, {
        type: 61,
        data: ["repeat-ambient-ratelimit", `key(${key})`]
      });
    }
    entity.remove("crash-repeat-ratelimit", {
      detail: `key(${key})`,
      detected
    });
  }
}
exports.repeatEntityRatelimit = repeatEntityRatelimit;
