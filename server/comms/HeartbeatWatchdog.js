"use strict";

/**
 * Watchdog that detects players whose client anti-cheat never made contact,
 * failed to initialise, or stopped sending heartbeats.
 */
const Config = require("../config/Config").default;
const Players = require("../player/Players").default;
const FiniACModule = require("../index");

const startedAt = Date.now();
/** Per-player tracking state, keyed by player id. */
const tracks = new Map();

// NOTE: in the original bundle the class was declared as `r` but referenced and exported
// as `q` (obfuscator artefact); a single class name is used here.
class HeartbeatWatchdog {
  static tick() {
    const now = Date.now();
    const ctx = {
      now: now,
      heartbeatMs: Config.get("V3LivenessTimeoutMs", 120000),
      initMs: Config.get("V3InitTimeoutMs", 120000),
      noContactMs: Config.get("V3NoContactTimeoutMs", 45000),
      kicksEnabled: Config.get("EnableHeartbeatTimeoutKicks", true),
      heartbeatLost: []
    };
    const onlineIds = new Set();
    for (const source of getPlayers()) {
      const player = Players.get(source);
      if (player) {
        onlineIds.add(player.Id);
        if (!player.isAdmin()) {
          HeartbeatWatchdog.check(player, ctx);
        }
      }
    }
    for (const id of tracks.keys()) {
      if (!onlineIds.has(id)) {
        tracks.delete(id);
      }
    }
    // Many simultaneous heartbeat losses likely indicate a server-side issue: don't kick then.
    const massLoss = ctx.heartbeatLost.length >= 4;
    for (const { player, track } of ctx.heartbeatLost) {
      HeartbeatWatchdog.flag(player, track, "heartbeat_timeout", now, ctx.kicksEnabled && !massLoss, [`candidates: ${ctx.heartbeatLost.length}`]);
    }
  }

  static check(player, ctx) {
    const { now } = ctx;
    let track = tracks.get(player.Id);
    if (!track) {
      track = {
        positions: [],
        inGameAt: 0,
        nudged: false,
        flagged: null
      };
      tracks.set(player.Id, track);
    }
    const isSilent = () => player.getLastMsg() > 3000;

    if (track.inGameAt > 0 && player.AcContactAt > 0) {
      FiniACModule.default.addClientDetection(player.Id, {
        type: 75,
        debugData: [
          ...HeartbeatWatchdog.debugData(player, track, "late_contact", now),
          `afterEvidence: ${player.AcContactAt - track.inGameAt}`,
          `wasFlagged: ${track.flagged === "no_ac_contact"}`
        ],
        secret: true
      }, false);
      track.inGameAt = 0;
    }

    if (player.LastHeartbeat > 0) {
      if (now - player.LastHeartbeat > ctx.heartbeatMs) {
        if (!isSilent() && track.flagged !== "heartbeat_timeout") {
          ctx.heartbeatLost.push({
            player: player,
            track: track
          });
        }
      } else {
        track.flagged = null;
      }
      return;
    }

    const acContactAt = player.AcContactAt;
    if (acContactAt > 0) {
      const sinceContact = now - acContactAt;
      if (sinceContact <= 30000) {
        return;
      }
      if (isSilent()) {
        return;
      }
      player.sendClientPayloadV3();
      if (sinceContact > ctx.initMs) {
        HeartbeatWatchdog.flag(player, track, "init_failed", now, false);
      }
      return;
    }

    if (isSilent()) {
      return;
    }
    const position = player.Position;
    if (position && track.positions.length < 5) {
      const key = position.map((coord) => coord.toFixed(0)).join(",");
      if (!track.positions.includes(key)) {
        track.positions.push(key);
      }
    }
    const state = player.State;
    const hasInGameEvidence = !!(state?.qbLoaded || state?.esxLoaded || state?.oxLoaded) || track.positions.length >= 5;
    if (!hasInGameEvidence) {
      return;
    }
    if (track.inGameAt === 0) {
      track.inGameAt = now;
      if (!track.nudged) {
        track.nudged = true;
        player.reinit();
      }
      return;
    }
    if (now - track.inGameAt > ctx.noContactMs) {
      HeartbeatWatchdog.flag(player, track, "no_ac_contact", now, ctx.kicksEnabled);
    }
  }

  static flag(player, track, reason, now, kick, extraDebug = []) {
    if (track.flagged === reason) {
      return;
    }
    track.flagged = reason;
    const isNoContact = reason === "no_ac_contact";
    FiniACModule.default.addClientDetection(player.Id, {
      type: isNoContact ? 13 : 75,
      data: isNoContact ? ["No contact from the client anti-cheat"] : undefined,
      debugData: [...HeartbeatWatchdog.debugData(player, track, reason, now), ...extraDebug, `kick: ${kick}`],
      secret: !isNoContact
    }, false);
    if (kick) {
      player.kick("Anti-cheat is not running, please restart your game.");
    }
  }

  static debugData(player, track, reason, now) {
    const state = player.State;
    const ago = (timestamp) => timestamp ? now - timestamp : null;
    return [
      `watchdog:${reason}`,
      `comms: ${player.AcContactAt ? "v3" : "none"}`,
      `contactAgo: ${ago(player.AcContactAt)}`,
      `lastHeartbeatAgo: ${ago(player.LastHeartbeat)}`,
      `payloadSends: ${player.PayloadSends}`,
      `payloadSentAgo: ${ago(player.PayloadSentAt)}`,
      `inGameEvidenceAgo: ${ago(track.inGameAt)}`,
      `moves: ${track.positions.length}`,
      `frameworks: qb=${!!state?.qbLoaded} esx=${!!state?.esxLoaded} ox=${!!state?.oxLoaded}`,
      `bucket: ${player.getRoutingBucket()}`,
      `lastMsg: ${player.getLastMsg()}`,
      `ping: ${GetPlayerPing(player.Id)}`,
      `joinedAgo: ${ago(player.JoinedAt)}`,
      `joinToken: ${!!state?.joinToken}`,
      `reinitEcho: ${player.ReinitEchoState || "none"}`,
      `reinitEchoAgo: ${ago(player.ReinitEchoAt)}`,
      `acUptime: ${now - startedAt}`
    ];
  }
}

exports.default = HeartbeatWatchdog;
