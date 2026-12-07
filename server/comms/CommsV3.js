"use strict";

/**
 * Entry point for the V3 encrypted comms: wires network events for handshakes,
 * frames and reinit replies to the per-player sessions.
 */
const Logger = require("../util/Logger").default;
const NetEvents = require("../events/Events").default;
const Players = require("../player/Players").default;
const { EVENT_HANDSHAKE, EVENT_FRAME, EVENT_REINIT } = require("./CommsConstants");
const { normalizeHandshake, hexHead, describeShape, coerceBytes } = require("./HandshakeCodec");
const CommsSession = require("./CommsSession").default;

/** Last handshake time per source, used to drop duplicate handshakes. */
const lastHandshakeAt = new Map();

/**
 * Extracts `{ src, rawMsg }` from a buffered hello entry (array or object form).
 */
function parseBufferedHello(entry) {
  if (Array.isArray(entry)) {
    const src = entry[1];
    return typeof src == "string" ? {
      src: src,
      rawMsg: entry[0]
    } : null;
  }
  if (entry && typeof entry == "object") {
    const obj = entry;
    return typeof obj.src == "string" ? {
      src: obj.src,
      rawMsg: obj.msg
    } : null;
  }
  return null;
}

/** Returns true if a handshake from `src` arrived less than 1s ago (and records it otherwise). */
function isDuplicateHandshake(src) {
  const now = Date.now();
  const last = lastHandshakeAt.get(src);
  if (last && now - last < 1000) {
    return true;
  }
  lastHandshakeAt.set(src, now);
  if (lastHandshakeAt.size > 256) {
    for (const [key, time] of lastHandshakeAt) {
      if (now - time > 4000) {
        lastHandshakeAt.delete(key);
      }
    }
  }
  return false;
}

/** Processes hellos buffered (in a global) before this module was initialised. */
function drainPendingHellos() {
  const globals = globalThis;
  const pendingHellos = globals.FiniACPendingV3Hellos;
  if (!pendingHellos?.length) {
    return;
  }
  const latestBySource = new Map();
  for (const entry of pendingHellos) {
    const parsed = parseBufferedHello(entry);
    if (parsed) {
      latestBySource.set(parsed.src, parsed.rawMsg);
    }
  }
  globals.FiniACPendingV3Hellos = [];
  Logger.debug(`commsv3: draining ${pendingHellos.length} buffered Hello(s) -> ${latestBySource.size} source(s) (latest each)`);
  for (const [src, rawMsg] of latestBySource) {
    const handshake = normalizeHandshake(rawMsg);
    if (handshake) {
      lastHandshakeAt.set(src, Date.now());
      CommsSession.onIncomingHandshake(src, handshake);
    } else {
      Logger.debug(`commsv3: dropping malformed buffered handshake from ${src} (got ${describeShape(rawMsg)})`);
    }
  }
}

exports.default = class CommsV3 {
  static init() {
    NetEvents.onNet(EVENT_HANDSHAKE, (msg) => {
      const src = global.source?.toString();
      if (!src) {
        return;
      }
      if (isDuplicateHandshake(src)) {
        return;
      }
      const handshake = normalizeHandshake(msg);
      if (handshake) {
        Logger.debug(`commsv3: net handshake from ${src} type=${handshake.t} (sid+${handshake.sid.length}B pub+${handshake.pub.length}B[${hexHead(handshake.pub, 4)}]${handshake.t === "hello" ? ` salt+${handshake.salt.length}B` : ""}) wire=${describeShape(msg)}`);
        CommsSession.onIncomingHandshake(src, handshake);
      } else {
        Logger.debug(`commsv3: malformed handshake from ${src} (got ${describeShape(msg)})`);
      }
    });
    NetEvents.onNet(EVENT_FRAME, (msg) => {
      const src = global.source?.toString();
      if (!src) {
        return;
      }
      const bytes = coerceBytes(msg);
      if (bytes) {
        CommsSession.onIncomingFrame(src, bytes);
      } else {
        Logger.debug(`commsv3: net frame from ${src} dropped (got ${describeShape(msg)})`);
      }
    });
    NetEvents.onNet(EVENT_REINIT, (state) => {
      const src = global.source?.toString();
      if (!src) {
        return;
      }
      Logger.debug(`commsv3: reinit reply from ${src} state=${String(state)}`);
      const player = Players.get(src);
      if (player) {
        const cleanState = String(state).replace(new RegExp("[^a-z]", "gi"), "");
        player.ReinitEchoAt = Date.now();
        player.ReinitEchoState = cleanState.slice(0, 16);
      }
    });
    Logger.debug(`commsv3: initialised (events: ${EVENT_HANDSHAKE}, ${EVENT_FRAME})`);
    drainPendingHellos();
  }

  static initiateFromServer(player) {
    Logger.debug(`commsv3: initiateFromServer called for ${player}`);
    let session = CommsSession.get(player.Id);
    if (!session) {
      session = new CommsSession(player);
    }
    session.initiateFromServer();
  }

  static onPlayerDisconnect(src) {
    CommsSession.remove(src);
  }

  static debugDedupSize() {
    return lastHandshakeAt.size;
  }

  static onAll(event, handler) {
    CommsSession.onAll(event, handler);
  }
};
