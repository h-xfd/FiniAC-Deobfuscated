"use strict";

const Config = require("../config/Config").default;

/**
 * Console logger with FiveM colour codes. Error messages are also forwarded
 * to callbacks registered via `Logger.on("error", cb)`.
 */
class Logger {
  static debug(...args) {
    let debugEnabled = false;
    if (Config && Config.get) {
      debugEnabled = Config.get("DebugLogs", false);
    }
    if (debugEnabled) {
      console.log("^5[FAC] [DEBUG]", ...args, "^0");
    }
  }

  static info(...args) {
    console.log("^0[FAC] [INFO]", ...args, "^0");
  }

  static warn(...args) {
    console.log("^3[FAC] [WARN]", ...args, "^0");
  }

  static error(...args) {
    console.log("^1[FAC] [ERROR]", ...args, "^0");
    try {
      if (this.callbacks.error) {
        for (const callback of this.callbacks.error) {
          callback(`[FAC] [ERROR] ${args.join(" ")}`);
        }
      }
    } catch {}
  }

  static on(eventName, callback) {
    if (!this.callbacks[eventName]) {
      this.callbacks[eventName] = [];
    }
    this.callbacks[eventName].push(callback);
  }
}

Logger.callbacks = {};
exports.default = Logger;
