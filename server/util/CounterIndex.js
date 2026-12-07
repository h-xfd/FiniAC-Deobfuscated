"use strict";

/**
 * Re-exports the time-window counter class as `default`.
 */
Object.defineProperty(exports, "default", {
  enumerable: true,
  get: function () {
    return require("./RollingCounter").default;
  }
});
