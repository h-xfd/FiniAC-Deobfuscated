"use strict";

/**
 * Thin wrapper around the FiveM profiler natives. Scopes are only entered/exited
 * while the profiler is actually recording (polled once per second).
 */
class Profiler {
  static init() {
    setInterval(() => {
      Profiler.isProfiling = ProfilerIsRecording();
    }, 1000);
  }

  static enter(scopeName) {
    if (Profiler.isProfiling) {
      ProfilerEnterScope(scopeName);
    }
  }

  static exit() {
    if (Profiler.isProfiling) {
      ProfilerExitScope();
    }
  }
}

exports.Profiler = Profiler;
Profiler.isProfiling = false;
