"use strict";

/**
 * Integration with "FiniAC External" (a separate desktop agent): registers joining
 * players with the backend and handles pushed actions/detections.
 */
const PlayersModule = require("../player/Players");
const Config = require("../config/Config").default;
const FiniACModule = require("../index");
const Logger = require("../util/Logger").default;
const { randomUUID } = require("crypto");

const serverEndpoint = GetConvar("eFiniAC:ServerEndpoint", "");
const licenseKeyToken = GetConvar("sv_licenseKeyToken", "");
const underscoreIndex = licenseKeyToken.indexOf("_");
const colonIndex = licenseKeyToken.indexOf(":");
/** Part of the license key token between the first "_" and the first ":" (if any). */
const serverContext = underscoreIndex >= 0 && colonIndex > underscoreIndex ? licenseKeyToken.substring(underscoreIndex + 1, colonIndex) : "";

/** Kick messages per denial reason. */
const DENY_MESSAGES = {
  ok: "",
  no_agent: "FiniAC External was not detected. Launch it before joining.",
  invalid_payload: "FiniAC External registration failed. Please relaunch the external and try again.",
  duplicate_license: "This account is already connected to the server.",
  gateway_unreachable: "",
  denied: "Connection denied by FiniAC External."
};

/** Adaptive card shown to the player while waiting for the external to authenticate. */
const buildWaitingCard = (connectionToken) => ({
  type: "AdaptiveCard",
  $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
  version: "1.2",
  body: [{
    type: "Container",
    items: [{
      type: "TextBlock",
      size: "Large",
      weight: "Bolder",
      text: "FiniAC External Required",
      spacing: "padding"
    }, {
      type: "TextBlock",
      text: "This server requires you to run FiniAC External to join.",
      wrap: true,
      spacing: "Medium"
    }, {
      type: "TextBlock",
      text: "Download it from https://fini.ac/external",
      wrap: true,
      isSubtle: true
    }, {
      type: "TextBlock",
      text: "Waiting for FiniAC External to authenticate…",
      wrap: true,
      spacing: "Large",
      weight: "Bolder"
    }, {
      type: "TextBlock",
      text: `connectionToken(${connectionToken})`,
      isVisible: false
    }]
  }]
});

/** Validates the shape of a message pushed from the backend. */
const isValidExternalMessage = (message) => {
  if (!message || typeof message != "object") {
    return false;
  }
  const msg = message;
  if (typeof msg.license != "string" || !msg.license) {
    return false;
  }
  return msg.type === "action" || msg.type === "detection" || msg.type === "agent_lost";
};

/**
 * Registers a connecting player with the external backend and waits for authorization.
 * @param player the connecting player
 * @param deferrals connection deferrals (used to present the waiting card)
 * @returns {Promise<true>} resolves true when allowed; throws an Error with the kick message when blocked
 */
exports.handleExternal = async function (player, deferrals) {
  const playerId = player.Id;
  const identifiers = player.Identifiers;
  if (!identifiers.license) {
    Logger.warn(`[External] Missing license for player ${playerId}, allowing`);
    return true;
  }
  const externalConfig = Config.get("ExternalAcConfig", {});
  const deadline = Math.max(10000, externalConfig?.deadlineMs ?? 120000);
  const connectionToken = `${randomUUID()}.${Date.now()}`;
  Logger.debug(`[External] Register player ${playerId} token=${connectionToken} deadline=${deadline}ms`);
  deferrals.presentCard(JSON.stringify(buildWaitingCard(connectionToken)));
  const request = {
    type: "register",
    license: identifiers.license,
    connectionToken: connectionToken,
    deadline: deadline,
    serverEndpoint: serverEndpoint || undefined,
    serverContext: serverContext || undefined
  };
  const response = await new Promise((resolve) => {
    let settled = false;
    const settle = (value) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };
    FiniACModule.default.socketSend("finiac:external", request, (reply) => settle(reply), deadline + 30000).then((sent) => {
      if (!sent) {
        Logger.warn("[External] Socket not connected / timed out, failing open");
        settle({
          allowed: true,
          reason: "ok"
        });
      }
    });
  });
  if (response.allowed) {
    Logger.info(`[External] Player ${playerId} authorized (reason=${response.reason ?? "ok"})`);
    return true;
  }
  const reason = response.reason ?? "denied";
  const message = DENY_MESSAGES[reason] ?? DENY_MESSAGES.denied;
  Logger.warn(`[External] Player ${playerId} blocked: reason=${reason}`);
  throw new Error(message);
};

/**
 * Handles a message pushed from the backend for a connected player.
 */
exports.handleExternalMessage = async function (message) {
  if (!isValidExternalMessage(message)) {
    return;
  }
  const player = PlayersModule.default.getPlayerByLicense(message.license);
  if (!player) {
    Logger.debug(`[External] Push for license ${message.license} but no player`);
    return;
  }
  switch (message.type) {
    case "action":
      if (message.action === "kick") {
        const reason = message.reason ?? "You have been kicked by FiniAC External";
        player.kick(reason);
        Logger.info(`[External] Action kick player=${player.Id}: ${reason}`);
      }
      return;
    case "detection":
      Logger.warn(`[External] Detection player=${player.Id} scanType=${message.scanType}`);
      player.kick(`FiniAC External detection: ${message.scanType}`);
      return;
    case "agent_lost": {
      Logger.warn(`[External] Agent lost player=${player.Id} agentId=${message.agentId} reason=${message.reason}`);
      const externalConfig = Config.get("ExternalAcConfig", {});
      if (externalConfig?.allowAgentLoss) {
        return;
      }
      player.kick("FiniAC External lost connection. Please relaunch the external and rejoin.");
      return;
    }
  }
};
