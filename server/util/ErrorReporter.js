"use strict";

/**
 * Collects client error reports and server-side uncaught errors and forwards
 * them (rate limited) to the backend.
 */
const NetEvents = require("../events/Events").default;
const Players = require("../player/Players").default;
const FiniACModule = require("../index");
const Counter = require("./CounterIndex").default;
const Logger = require("./Logger").default;

const MAX_BODY_LENGTH = 16384;

// NOTE: in the original bundle the class was declared as `r` but referenced and exported
// as `q` (obfuscator artefact); a single class name is used here.
class ErrorReporter {
  static init() {
    if (this.initialised) {
      return;
    }
    this.initialised = true;
    NetEvents.onNet("FiniAC:ErrReport", (rawSource, rawBody) => {
      const source = global.source;
      if (!source || source <= 0) {
        return;
      }
      const src = String(source);
      if (this.counter.isExceeded(src, 30)) {
        return;
      }
      const errorSource = this.coerceString(rawSource, 64);
      const body = this.coerceString(rawBody, MAX_BODY_LENGTH);
      if (!errorSource) {
        return;
      }
      this.counter.increment(src);
      Logger.debug(`ErrReport: ${errorSource} ${body}`);
      const envelope = this.buildClientEnvelope(src, errorSource, body);
      this.forward(envelope);
    });
    process.on("uncaughtException", (error) => {
      this.reportServer("uncaught", error);
    });
    process.on("unhandledRejection", (reason) => {
      this.reportServer("unhandled", reason);
    });
    Logger.debug("ErrorReporter initialised");
  }

  static reportServer(rawSource, error) {
    if (!this.initialised) {
      return;
    }
    if (this.counter.isExceeded("server", 100)) {
      return;
    }
    const errorSource = this.coerceString(rawSource, 64);
    if (!errorSource) {
      return;
    }
    this.counter.increment("server");
    const envelope = {
      side: "server",
      ts: Date.now(),
      source: errorSource,
      body: this.stackOf(error),
      serverContext: {
        initialised: globalThis.FiniACServerInited === true
      }
    };
    this.forward(envelope);
  }

  static buildClientEnvelope(src, errorSource, body) {
    const envelope = {
      side: "client",
      ts: Date.now(),
      source: errorSource,
      body: body,
      serverContext: {
        initialised: globalThis.FiniACServerInited === true
      }
    };
    try {
      const player = Players.get(src);
      if (player) {
        const identifiers = player.Identifiers || {};
        envelope.player = {
          src: src,
          license: identifiers.license,
          discord: identifiers.discord,
          fivem: identifiers.fivem,
          name: player.getNameString()
        };
      } else {
        envelope.player = {
          src: src,
          name: `Unknown/${src}`
        };
      }
    } catch {
      envelope.player = {
        src: src,
        name: `Unknown/${src}`
      };
    }
    return envelope;
  }

  static forward(envelope) {
    try {
      FiniACModule.default.socketSend("errors:report", envelope);
    } catch {}
  }

  /** Returns the value truncated to `maxLength`, or "" if it is not a string. */
  static coerceString(value, maxLength) {
    if (typeof value != "string") {
      return "";
    }
    return value.length > maxLength ? value.slice(0, maxLength) : value;
  }

  /** Returns a (truncated) stack trace / message / string form of an error. */
  static stackOf(error) {
    try {
      if (error && typeof error == "object") {
        const errorObject = error;
        if (typeof errorObject.stack == "string" && errorObject.stack.length) {
          return errorObject.stack.length > MAX_BODY_LENGTH ? errorObject.stack.slice(0, MAX_BODY_LENGTH) : errorObject.stack;
        }
        if (typeof errorObject.message == "string" && errorObject.message.length) {
          return errorObject.message;
        }
      }
      const text = String(error);
      return text.length > MAX_BODY_LENGTH ? text.slice(0, MAX_BODY_LENGTH) : text;
    } catch {
      return "";
    }
  }
}
ErrorReporter.initialised = false;
ErrorReporter.counter = new Counter(60000);

exports.default = ErrorReporter;
