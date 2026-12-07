"use strict";

const Config = require("../config/Config").default;
const Logger = require("../util/Logger").default;
const fetch = require("node-fetch");
const { Profiler } = require("../util/Profiler");
// Circular dependencies: referenced through their module objects and resolved lazily.
const PlayersModule = require("../player/Players");

/**
 * Central event dispatcher built on a single raw event handler. Payloads are
 * unpacked lazily and dispatched to local / net / internal-net handlers.
 * Also collects logged events and periodically uploads diagnostics.
 */
class Events {
  static init() {
    globalThis.addRawEventHandler((eventName, payload, eventSource) => {
      let kind = "local";
      if (eventSource.startsWith("internal-net:")) {
        kind = "internal-net";
      } else if (eventSource.startsWith("net:")) {
        kind = "net";
      }
      Profiler.enter(`event:${kind}:${eventName}`);
      let unpacked = null;
      const getArgs = () => {
        if (!unpacked) {
          Profiler.enter("unserialize:internal");
          const result = globalThis.msgpack_unpack(payload);
          Profiler.exit();
          unpacked = result;
        }
        return unpacked;
      };
      let handlers = [];
      if ("local" === kind) {
        handlers = this.localEventHandlers[eventName];
      } else if ("net" === kind) {
        handlers = this.netEventHandlers[eventName];
      } else if ("internal-net" === kind) {
        handlers = this.internalEventHandlers[eventName];
      }
      if ("net" === kind && this.allNetEventHandlers?.length && payload.length < 2048) {
        Profiler.enter("getPayload:1");
        const args = getArgs();
        Profiler.exit();
        if (!Array.isArray(args)) {
          Profiler.exit();
          return;
        }
        Profiler.enter(`event:${eventName}:allHandlers`);
        for (const handler of this.allNetEventHandlers) {
          try {
            handler(eventSource.substr(4), eventName, args);
          } catch (err) {
            Logger.error("Error in net event handler", eventName, err);
          }
        }
        Profiler.exit();
      }
      if (handlers?.length) {
        Profiler.enter("getPayload:2");
        const args = getArgs();
        Profiler.exit();
        if (!Array.isArray(args)) {
          Profiler.exit();
          return;
        }
        Profiler.enter(`event:${eventName}:handlers`);
        for (const handler of handlers) {
          try {
            if ("net" === kind) {
              global.source = parseInt(eventSource.substr(4));
            }
            const result = handler(...args);
            if (result instanceof Promise) {
              (async () => {
                try {
                  await result;
                } catch (err) {
                  Logger.error("Error in event handler promise", eventName, err);
                }
              })();
            }
          } catch (err) {
            Logger.error("Error in event handler", eventName, err);
          }
        }
        Profiler.exit();
      }
      Profiler.exit();
    });

    setInterval(() => {
      if (0 === this.loggedEventMap.size || Config.get("DisableDiagnostics", false)) {
        return;
      }
      const diagnostics = {
        serverId: Config.get("ServerId", 0),
        events: Object.fromEntries(this.loggedEventMap.entries())
      };
      const json = JSON.stringify(diagnostics, null, 2);
      const fileBuffer = Buffer.from(json, "utf-8");
      const form = new (require("form-data"))();
      form.append("file", fileBuffer, {
        filename: "diag.json",
        contentType: "application/json"
      });
      fetch("https://fini-diagnostics.fini.workers.dev/api/v1/upload", {
        method: "POST",
        body: form
      }).then(response => response.json()).then(result => {
        if (result.success) {
          Logger.debug("Diagnostics uploaded");
        } else {
          Logger.debug("Diagnostics upload failed", result.error);
        }
      }).catch(err => {
        Logger.error("Diagnostics upload failed", err.message);
      });
      this.loggedEventMap.clear();
    }, 30000);
    Logger.debug("Events initialized");
  }

  /**
   * Applied once config arrives: either register only the known event names,
   * or register as handler for every event ("*").
   */
  static configReceived() {
    this.hllDisablingDisabled = Config.get("DisableAllEventListening", false);
    if (this.hllDisablingDisabled) {
      for (const eventName of this.registeredEventNames) {
        RegisterResourceAsEventHandler(eventName);
      }
    } else {
      RegisterResourceAsEventHandler("*");
      Logger.debug("Disabling HLL");
    }
    this.hasConfigReceived = true;
  }

  static registerEvent(eventName) {
    if (this.hasConfigReceived) {
      if (this.hllDisablingDisabled && !this.registeredEventNames.has(eventName)) {
        RegisterResourceAsEventHandler(eventName);
        this.registeredEventNames.add(eventName);
      }
    } else {
      this.registeredEventNames.add(eventName);
    }
  }

  static on(eventName, handler) {
    if (!this.localEventHandlers[eventName]) {
      this.localEventHandlers[eventName] = [];
    }
    this.localEventHandlers[eventName].push(handler);
    this.registerEvent(eventName);
  }

  static onNet(eventName, handler) {
    if (!this.netEventHandlers[eventName]) {
      this.netEventHandlers[eventName] = [];
    }
    this.netEventHandlers[eventName].push(handler);
    this.registerEvent(eventName);
  }

  static onInternal(eventName, handler) {
    if (!this.internalEventHandlers[eventName]) {
      this.internalEventHandlers[eventName] = [];
    }
    this.internalEventHandlers[eventName].push(handler);
    this.registerEvent(eventName);
  }

  static onAllNet(handler) {
    this.allNetEventHandlers.push(handler);
  }

  /** Records an event (with player context) for the diagnostics upload. */
  static logEvent(eventName, playerSource, payload) {
    try {
      if (["FiniAC"].includes(eventName)) {
        return;
      }
      const source = globalThis.source;
      let license = "";
      if (source) {
        const cached = Events.licenseCache.get(source.toString());
        if (cached) {
          license = cached;
        } else {
          license = GetPlayerIdentifierByType(source.toString(), "license");
          Events.licenseCache.set(source.toString(), license);
        }
      }
      const player = PlayersModule.default.get(playerSource);
      const meta = {
        loggedIn: false,
        coords: null,
        state: null,
        isAdmin: false,
        timeSinceInitialised: 0,
        weapons: [],
        shots: []
      };
      if (player) {
        meta.loggedIn = true;
        meta.coords = player.Position;
        meta.state = player.State;
        meta.isAdmin = player.isAdmin();
        meta.timeSinceInitialised = Date.now() - player.TimeInitialised;
        meta.weapons = player.getRecentHeldWeapons();
        meta.shots = player.getRecentShots();
      }
      let entries = Events.loggedEventMap.get(eventName);
      if (!entries) {
        entries = [];
        Events.loggedEventMap.set(eventName, entries);
      }
      entries.push({
        name: eventName,
        source: playerSource,
        license: license || "",
        payload: payload,
        timestamp: Date.now(),
        meta: meta
      });
    } catch (err) {
      Logger.debug("Error logging event", eventName, err);
    }
  }
}

Events.localEventHandlers = {};
Events.netEventHandlers = {};
Events.internalEventHandlers = {};
Events.allNetEventHandlers = [];
Events.registeredEventNames = new Set();
Events.hasConfigReceived = false;
Events.hllDisablingDisabled = true;
Events.loggedEventMap = new Map();
Events.licenseCache = new Map();
exports.default = Events;
