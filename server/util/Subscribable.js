"use strict";

/** Equality used for change detection: shallow element compare for arrays, `===` otherwise. */
function isSameValue(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) {
      return false;
    }
    if (a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        return false;
      }
    }
    return true;
  }
  return a === b;
}

/**
 * Wraps an initial state object in a Proxy that notifies subscribers on change.
 * The proxy exposes `subscribe(key, cb)`, `unsubscribe(key, cb)`,
 * `subscribeAll(cb)`, `unsubscribeAll(cb)` and `update(partial)`.
 */
exports.createSubscribable = function (initialState) {
  const keyListeners = new Map();
  const allListeners = new Set();
  const state = {
    ...initialState
  };

  const notifyKey = (key, oldValue, newValue) => {
    const listeners = keyListeners.get(key);
    if (listeners) {
      listeners.forEach(listener => {
        try {
          listener(oldValue, newValue);
        } catch (err) {
          console.error("[state] subscriber error", err?.message ?? err);
        }
      });
    }
  };

  const subscribe = (key, listener) => {
    if (!keyListeners.has(key)) {
      keyListeners.set(key, new Set());
    }
    const listeners = keyListeners.get(key);
    if (listeners) {
      listeners.add(listener);
    }
  };

  const unsubscribe = (key, listener) => {
    const listeners = keyListeners.get(key);
    if (listeners) {
      listeners.delete(listener);
    }
  };

  const subscribeAll = listener => {
    allListeners.add(listener);
  };

  const unsubscribeAll = listener => {
    allListeners.delete(listener);
  };

  const update = partial => {
    const changed = {};
    for (const key in partial) {
      if (Object.prototype.hasOwnProperty.call(partial, key)) {
        const oldValue = state[key];
        const newValue = partial[key];
        if (!(undefined === newValue || isSameValue(oldValue, newValue))) {
          state[key] = newValue;
          notifyKey(key, oldValue, newValue);
          changed[key] = newValue;
        }
      }
    }
    if (Object.keys(changed).length > 0) {
      allListeners.forEach(listener => listener(changed));
    }
  };

  return new Proxy(state, {
    get: (target, prop) => {
      if ("subscribe" === prop) return subscribe;
      if ("subscribeAll" === prop) return subscribeAll;
      if ("unsubscribe" === prop) return unsubscribe;
      if ("unsubscribeAll" === prop) return unsubscribeAll;
      if ("update" === prop) return update;
      return target[prop];
    },
    set: (target, prop, value) => {
      const oldValue = target[prop];
      if (!isSameValue(oldValue, value)) {
        target[prop] = value;
        notifyKey(prop, oldValue, value);
        if (allListeners.size > 0) {
          allListeners.forEach(listener => listener({
            [prop]: value
          }));
        }
      }
      return true;
    }
  });
};
