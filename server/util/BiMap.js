"use strict";

/**
 * Bidirectional map: every key maps to a value and every value maps back to its key.
 * `get`/`has`/`delete` accept either side.
 */
class BiMap {
  constructor() {
    this.map1 = new Map();
    this.map2 = new Map();
  }

  set(key, value) {
    if (this.map1.has(key)) {
      const oldValue = this.map1.get(key);
      this.map2.delete(oldValue);
    }
    if (this.map2.has(value)) {
      const oldKey = this.map2.get(value);
      this.map1.delete(oldKey);
    }
    this.map1.set(key, value);
    this.map2.set(value, key);
  }

  get(keyOrValue) {
    if (this.map1.has(keyOrValue)) {
      return this.map1.get(keyOrValue);
    }
    if (this.map2.has(keyOrValue)) {
      return this.map2.get(keyOrValue);
    }
    return null;
  }

  has(keyOrValue) {
    return this.map1.has(keyOrValue) || this.map2.has(keyOrValue);
  }

  delete(keyOrValue) {
    let deleted = false;
    if (this.map1.has(keyOrValue)) {
      const value = this.map1.get(keyOrValue);
      this.map2.delete(value);
      this.map1.delete(keyOrValue);
      deleted = true;
    }
    if (this.map2.has(keyOrValue)) {
      const key = this.map2.get(keyOrValue);
      this.map1.delete(key);
      this.map2.delete(keyOrValue);
      deleted = true;
    }
    return deleted;
  }

  get size() {
    return this.map1.size;
  }

  clear() {
    this.map1.clear();
    this.map2.clear();
  }

  entries() {
    return this.map1.entries();
  }
}

exports.default = BiMap;
