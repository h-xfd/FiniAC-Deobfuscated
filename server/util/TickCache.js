"use strict";

/**
 * Per-tick memoisation helpers. The "tick stamp" increments once per microtask
 * flush after it has been read, so values cached with `tickCached` are recomputed
 * at most once per synchronous tick.
 */

let currentStamp = 0;
let bumpScheduled = false;

/**
 * Returns the current tick stamp and schedules it to be bumped on the next microtask.
 * @returns {number}
 */
function tickStamp() {
  if (!bumpScheduled) {
    bumpScheduled = true;
    queueMicrotask(() => {
      currentStamp++;
      bumpScheduled = false;
    });
  }
  return currentStamp;
}

exports.tickStamp = tickStamp;

/**
 * Method decorator: caches the method's result per instance for the current tick.
 */
exports.tickCached = function (target, propertyKey, descriptor) {
  const originalMethod = descriptor.value;
  const cacheByInstance = new WeakMap();
  descriptor.value = function () {
    const stamp = tickStamp();
    let entry = cacheByInstance.get(this);
    if (!entry) {
      cacheByInstance.set(this, entry = {
        stamp: -1,
        value: undefined
      });
    }
    if (entry.stamp !== stamp) {
      entry.value = originalMethod.call(this);
      entry.stamp = stamp;
    }
    return entry.value;
  };
  return descriptor;
};
