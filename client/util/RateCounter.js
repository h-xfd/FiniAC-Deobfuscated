"use strict";

/**
 * Sliding-window counter: per-key sums of values recorded within the last
 * `interval` milliseconds.
 */
class RateCounter {
  constructor(interval) {
    this.interval = interval;
    this.counter = {};
  }

  increment(key) {
    this.incrementBy(key, 1);
  }

  incrementBy(key, value) {
    if (!this.counter[key]) {
      this.counter[key] = [];
    }
    this.counter[key].push({ timestamp: Date.now(), value });
    this.cleanup(key);
  }

  getTotal(key) {
    this.cleanup(key);
    return this.counter[key]?.reduce((sum, entry) => sum + entry.value, 0) ?? 0;
  }

  getValues() {
    return this.counter;
  }

  isExceeded(key, limit) {
    return this.getTotal(key) >= limit;
  }

  reset(key) {
    this.counter[key] = [];
  }

  setInterval(interval) {
    this.interval = interval;
  }

  /** Drop entries older than the window. */
  cleanup(key) {
    const now = Date.now();
    this.counter[key] = this.counter[key]?.filter((entry) => entry.timestamp > now - this.interval) ?? [];
  }
}

exports.default = RateCounter;
