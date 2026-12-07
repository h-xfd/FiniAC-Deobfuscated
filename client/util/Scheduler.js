"use strict";

/**
 * Groups callbacks by interval and runs each group from a single setInterval.
 * Wraps callbacks in profiler scopes when the FiveM profiler is recording.
 *
 * NOTE: in the obfuscated bundle the static field initialisers and
 * `exports.default` referenced an unbound name instead of the class; unified
 * here as `Scheduler`.
 */
class Scheduler {
  /**
   * @param {string} name profiler scope name
   * @param {Function} callback
   * @param {number} interval interval in ms (also the group key)
   * @param {number} [duration] optional lifetime in ms
   */
  static schedule(name, callback, interval, duration) {
    const endTime = typeof duration === "number" ? Date.now() + duration : undefined;
    if (!this.timers[interval]) {
      this.timers[interval] = [];
    }
    this.timers[interval].push({ name, callback, endTime });
    if (!this.intervalHandles[interval]) {
      this.intervalHandles[interval] = setInterval(() => {
        this.runInterval(interval);
      }, interval);
    }
  }

  static runInterval(interval) {
    const timers = this.timers[interval];
    if (!timers || timers.length === 0) {
      return;
    }
    const now = Date.now();
    if (now - this.profilerCheckedAt > 1000) {
      this.profilerCheckedAt = now;
      this.profilerActive = ProfilerIsRecording();
    }
    const profilerActive = this.profilerActive;
    const remaining = [];
    for (const timer of timers) {
      if (timer.endTime && now >= timer.endTime) {
        continue;
      }
      if (profilerActive) {
        ProfilerEnterScope(timer.name);
      }
      try {
        timer.callback();
      } catch (err) {
        console.error(err);
      } finally {
        if (profilerActive) {
          ProfilerExitScope();
        }
      }
      remaining.push(timer);
    }
    if (remaining.length === 0) {
      clearInterval(this.intervalHandles[interval]);
      delete this.intervalHandles[interval];
      delete this.timers[interval];
      return;
    }
    this.timers[interval] = remaining;
  }
}

Scheduler.timers = {};
Scheduler.intervalHandles = {};
Scheduler.profilerActive = false;
Scheduler.profilerCheckedAt = 0;

exports.default = Scheduler;
