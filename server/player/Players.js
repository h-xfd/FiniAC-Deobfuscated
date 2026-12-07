"use strict";

const Config = require("../config/Config").default;
const Logger = require("../util/Logger").default;
const { Wait } = require("../util/Helpers");
const Utils = require("../util/Utils").default;
const { Profiler } = require("../util/Profiler");
// Circular dependencies: referenced through their module objects and resolved lazily.
const ServerACModule = require("../index");
const PlayerModule = require("./Player");
const ExternalAc = require("../external/ExternalAc");
const AntiCrashModule = require("../checks/AntiCrash");

/** Messages for missing required identifiers. */
const MISSING_IDENTIFIER_MESSAGES = {
  fivem: "No Cfx FiveM account detected. Please create one and log into the FiveM Launcher.",
  steam: "No Steam account detected. Please ensure Steam is running and restart FiveM.",
  discord: "No Discord account linked. Please ensure you have Discord linked on FiveM.",
  license: "No Rockstar account detected. Please ensure you have a valid Rockstar account connected with FiveM."
};

/**
 * Player registry (keyed by server id / temporary id) and connection lifecycle:
 * deferral checks on connect, joining/disconnect handling, kick queue and
 * client code generation.
 */
class Players {
  /**
   * `playerConnecting` handler: runs all join checks inside the deferral.
   * @param {string} playerName
   * @param {Function} setKickReason unused
   * @param {object} deferrals
   */
  static async onConnect(playerName, setKickReason, deferrals) {
    deferrals.defer();
    const sourceId = global.source.toString();

    /** Rejects with the ban template. */
    const rejectBanned = (player, extraData = []) => {
      ServerACModule.default.addLog(player, "connection.log", {
        type: 39,
        data: [`Banned license ${player.Identifiers.license}`, ...extraData]
      });
      emit("FiniAC:DeferFinished", sourceId, false);
      deferrals.done(Utils.getBanTemplate(player.Identifiers, Config.get("BanMessageContact", "") || "If you think this is a mistake, please contact a server admin.", Config.get("BanMessageStyle", "normal"), Config.get("TranslationLanguage", "english")));
    };

    /** Rejects with a custom message. */
    const reject = (player, message, logData = [message]) => {
      ServerACModule.default.addLog(player, "connection.log", {
        type: 39,
        data: logData
      });
      emit("FiniAC:DeferFinished", sourceId, false);
      deferrals.done(message);
    };

    emit("FiniAC:DeferStarted", sourceId);
    await Wait(0);
    deferrals.update(`Hello ${playerName}. We are checking your identifiers.`);
    const player = Players.get(sourceId);
    if (!Config.get("DebugLogs", false) && !player?.Identifiers?.license) {
      await Wait(500);
      emit("FiniAC:DeferFinished", sourceId, false);
      deferrals.done("Invalid identifiers, try restarting your game.");
      return;
    }

    const joinData = await player.getPlayerJoinData();
    const connectLogData = [];
    if (joinData?.newAccount) {
      connectLogData.push("New account");
    }
    if (!joinData) {
      connectLogData.push("join-data-timeout");
    }
    ServerACModule.default.addLog(player, "connection.log", {
      type: 1,
      data: connectLogData
    });

    try {
      if (await player.isBanned()) {
        rejectBanned(player);
        return;
      }
    } catch (err) {
      Logger.error(`Error checking ban for player ${player}, using fallback: ${err.message}`);
      // NOTE: joinData may be null here (would throw); preserved as-is.
      if (joinData.isBanned) {
        rejectBanned(player);
        return;
      }
    }

    if (!joinData) {
      Logger.warn(`Client ${player} join data check timed out`);
      emit("FiniAC:DeferFinished", sourceId, true);
      deferrals.done();
      return;
    }

    const {
      joinToken,
      tosAccepted,
      trustScore,
      vpn,
      ipBanned,
      cfxAge,
      accountAge,
      cheatingDiscord
    } = joinData;
    player.State.hasCheatingDiscord = cheatingDiscord ?? false;
    player.State.joinToken = joinToken;
    deferrals.handover({
      joinToken: joinToken
    });

    let tosAcceptedNow = false;
    if (Config.get("RequireTos", false) && !tosAccepted) {
      tosAcceptedNow = await new Promise(resolve => {
        const language = Config.get("TranslationLanguage", "english").toLowerCase();
        const [tosCard, declineMessage] = Utils.getTosCard(language);
        Players.presetCard(deferrals, JSON.stringify(tosCard), async ({ submitId }) => {
          if ("decline" == submitId) {
            reject(player, declineMessage, ["Declined TOS"]);
            resolve(false);
            return;
          }
          resolve(true);
        });
        // NOTE: tosAcceptedNow is always false at this point, so this always logs.
        if (!tosAcceptedNow) {
          Logger.debug(`Player ${player} declined TOS`);
        }
      });
    }

    if (vpn && Config.get("BlockVpns", false)) {
      const vpnWhitelist = Config.get("VpnWhitelist", []);
      if (!player.isAnyIdentifierIn(vpnWhitelist) && !player.isAdmin()) {
        const message = Config.get("VpnKickMessage", "This server does not allow connecting with VPNs.");
        reject(player, message);
        Profiler.exit();
        return;
      }
    }

    if (ipBanned) {
      const ipBanWhitelist = Config.get("IpBansWhitelist", []);
      if (!player.isAnyIdentifierIn(ipBanWhitelist) && !player.isAdmin()) {
        rejectBanned(player, ["IP banned"]);
        Logger.info(`Player ${player} is IP banned (${player.Identifiers.ip}), kicking...`);
        Profiler.exit();
        return;
      }
    }

    Profiler.enter("onConnect (handleConnection)");
    deferrals.update(`Hello ${playerName}. We are checking if you're banned.`);
    const isAdmin = player.isAdmin();
    const ageWhitelisted = player.isAnyIdentifierIn(Config.get("AccountAgeWhitelist", []));
    const discordMinAge = Config.get("DiscordAccountMinAge", 0);
    const cfxMinAge = Config.get("CfxAccountMinAge", 0);
    const finiMinAge = Config.get("FiniAccountMinAge", 0);
    const requiredIdentifiers = [...Config.get("RequiredIdentifiers", [])];
    if (discordMinAge > 0 && !ageWhitelisted) {
      requiredIdentifiers.push("discord");
    }
    if (cfxMinAge > 0 && !ageWhitelisted) {
      requiredIdentifiers.push("fivem");
    }

    const identifiers = player.Identifiers;
    for (const identifierType of requiredIdentifiers) {
      if (!identifiers[identifierType] && !isAdmin) {
        reject(player, MISSING_IDENTIFIER_MESSAGES[identifierType] || `You are missing a required identifier '${identifierType}'.`);
        Profiler.exit();
        return;
      }
    }

    if (discordMinAge > 0 && !isAdmin && !ageWhitelisted) {
      const discord = identifiers.discord;
      const discordCreatedAt = Utils.discordIdToDate(discord);
      if ((Date.now() - discordCreatedAt) / 1000 < 86400 * discordMinAge) {
        reject(player, "Your Discord account does not meet the minimum age requirement.");
        Profiler.exit();
        return;
      }
    }
    if (cfxMinAge > 0 && !isAdmin && !ageWhitelisted && (null == cfxAge || cfxAge < cfxMinAge)) {
      reject(player, "Your Cfx (FiveM) account does not meet the minimum age requirement.");
      Profiler.exit();
      return;
    }
    if (finiMinAge > 0 && !isAdmin && !ageWhitelisted && (null == accountAge || accountAge < finiMinAge)) {
      reject(player, "Your account does not meet the minimum age requirement for this server.");
      Profiler.exit();
      return;
    }

    if (undefined !== trustScore) {
      const requiredTrustScore = Config.get("RequiredTrustScoreNumber", -1);
      const trustScoreNumber = Utils.trustScoreToNumber(trustScore);
      player.State.trustScore = trustScore;
      player.State.trustScoreNumber = trustScoreNumber;
      Logger.debug(`Player ${player} TrustScore: ${trustScoreNumber} Limit: ${requiredTrustScore}`);
      if (trustScoreNumber < requiredTrustScore && requiredTrustScore >= 0 && !isAdmin && !player.isTrustScoreWhitelisted()) {
        const requiredTrustScoreName = Config.get("RequiredTrustScore", "n/a");
        const rejectionMessage = Config.get("TrustScoreRejectionMessage", "");
        reject(player, Utils.getTrustScoreTemplate(rejectionMessage || undefined), ["Trust score too low", `${trustScore} < ${requiredTrustScoreName}`]);
        Profiler.exit();
        return;
      }
    } else {
      Logger.warn(`Player ${player} TrustScore unavailable`);
    }

    let blacklistedStrings = Config.get("BlacklistedStrings", []);
    if (!Array.isArray(blacklistedStrings)) {
      Logger.error("Invalid detection strings config, expected array.");
      blacklistedStrings = [];
    }
    const nameBlacklist = ["skript", "eulen", "vex cheat", "tzproject", "projectcheats", ...blacklistedStrings].map(entry => entry.toLowerCase());
    const lowerName = playerName.toLowerCase();
    if (lowerName && nameBlacklist.some(entry => lowerName.includes(entry))) {
      reject(player, "Your player name does not meet the server requirements.");
      Profiler.exit();
      return;
    }

    Logger.debug(`${isAdmin ? "Admin" : "Player"} connected with identifiers:`, identifiers);
    Profiler.exit();

    const connection = await player.connection({
      tosAccepted: tosAcceptedNow
    });
    const banned = await player.isBanned(connection?.banInfo);
    const externalConfig = Config.get("ExternalAcConfig", {});
    if (externalConfig?.enabled) {
      const requiredForIdentifiers = externalConfig?.requiredForIdentifiers ?? [];
      const requiredForTrustScore = externalConfig?.requiredForTrustScore ?? "off";
      if ((externalConfig?.requiredForAll ?? false) || player.isAnyIdentifierIn(requiredForIdentifiers) || player.State.trustScoreNumber < Utils.trustScoreToNumber(requiredForTrustScore) || player.matchesPlayerCriteria(Config.get("ExternalAcPlayers"))) {
        deferrals.update("This server requires you to run FiniAC External to join. Please download it here: https://fini.ac/external");
        try {
          if (!(await ExternalAc.handleExternal(player, deferrals))) {
            reject(player, "FiniAC External failed to load or timed out");
            return;
          }
        } catch (err) {
          reject(player, err.message);
          return;
        }
      }
    }

    if (banned) {
      rejectBanned(player);
      delete Players.playersBySource[player.Id];
      return;
    }

    setTimeout(() => {
      const pendingKick = Players.kickPending[sourceId] || Players.kickPending[identifiers.license];
      if (pendingKick) {
        reject(player, pendingKick.reason, ["Kick by trigger", pendingKick.reason]);
        delete Players.kickPending[sourceId];
        delete Players.kickPending[identifiers.license];
        delete Players.playersBySource[player.Id];
        return;
      }
      emit("FiniAC:DeferFinished", sourceId, true);
      deferrals.done();
    }, 1500);
  }

  static onDisconnect(reason) {
    const sourceId = global.source.toString();
    const player = Players.get(sourceId);
    if (player) {
      AntiCrashModule.AntiCrash.onDropped(player, reason);
      ServerACModule.default.addLog(player, "connection.log", {
        type: 2,
        data: [reason, `source(${player.Id})`, `position(${JSON.stringify(player.Position)})`]
      });
      const externalConfig = Config.get("ExternalAcConfig", {});
      const license = player.Identifiers?.license;
      if (externalConfig?.enabled && license) {
        ServerACModule.default.socketSend("finiac:external", {
          type: "disconnect",
          license: license,
          reason: reason
        });
      }
      player.cleanup();
    }
    Logger.debug(`Player ${sourceId} disconnected: ${reason}`);
    delete Players.playersBySource[sourceId];
  }

  /** `playerJoining`: move the player from its temporary id to the real server id. */
  static onJoining(oldId) {
    const sourceId = source.toString();
    Logger.debug(`Player onJoining: src(${sourceId}) old(${oldId})`);
    const player = Players.get(oldId);
    delete Players.playersBySource[oldId];
    if (player) {
      player.changeId(sourceId);
      Players.playersBySource[sourceId] = player;
    } else {
      Players.get(sourceId);
    }
    const joinedPlayer = Players.playersBySource[sourceId];
    if (joinedPlayer) {
      joinedPlayer.JoinedAt = Date.now();
    }
    const externalConfig = Config.get("ExternalAcConfig", {});
    const license = player?.Identifiers?.license;
    if (externalConfig?.enabled && license) {
      ServerACModule.default.socketSend("finiac:external", {
        type: "player_joining",
        license: license
      });
      Logger.debug(`Sent external agent joining event to backend for ${player}`);
    }
  }

  static requestMeta() {
    const missingToken = [];
    for (const playerId of getPlayers()) {
      const player = Players.get(playerId);
      if (player?.Identifiers.license && !player.State.joinToken) {
        missingToken.push(player);
      }
    }
    if (missingToken.length) {
      Players.requestJoinTokens(missingToken);
    }
  }

  static async requestJoinTokens(players, timeout = 15000) {
    const licenses = players.map(player => player.Identifiers.license);
    await ServerACModule.default.socketSend("players-meta", {
      licenses: licenses
    }, response => {
      for (const player of players) {
        const joinToken = response?.[player.Identifiers.license]?.joinToken;
        if (joinToken) {
          player.State.joinToken = joinToken;
        }
      }
      Logger.debug(`players-meta: join tokens set for ${players.length} players`);
    }, timeout);
  }

  static checkDisconnects() {
    const connected = new Set(getPlayers());
    for (const [playerId, player] of Object.entries(Players.playersBySource)) {
      const disconnected = Number(playerId) >= 65535 ? !player.isConnected() : !connected.has(playerId);
      if (disconnected) {
        player.markDropped();
        Logger.debug(`Player ${playerId} is not connected, removing from players list`);
        delete Players.playersBySource[playerId];
      }
    }
  }

  /** @param {boolean} includeTemporary include players still on temporary (>= 65535) ids */
  static list(includeTemporary = false) {
    const playersBySource = Players.playersBySource;
    if (includeTemporary) {
      return playersBySource;
    }
    const result = {};
    for (const [playerId, player] of Object.entries(playersBySource)) {
      if (!(parseInt(playerId) >= 65535)) {
        result[playerId] = player;
      }
    }
    return result;
  }

  /** Queues a kick by server id or identifier (`type:value` matches full identifiers). */
  static kick(idOrIdentifier, reason) {
    const player = Players.getPlayerByLicense(idOrIdentifier, idOrIdentifier.includes(":"));
    if (player) {
      Logger.debug(`Added player to kick queue: ${player}: ${reason}`);
      Players.kickPending[player.Id] = {
        reason: reason || "You have been kicked",
        count: 0
      };
    } else {
      Logger.debug(`Cannot kick ${idOrIdentifier}, couldn't find player`);
    }
  }

  static handleKicks() {
    for (const [playerId, pendingKick] of Object.entries(Players.kickPending)) {
      const player = Players.get(playerId);
      if (player && player.isConnected()) {
        player.emit("kicked", pendingKick.reason);
        DropPlayer(playerId, pendingKick.reason);
        if (pendingKick.count > 30) {
          delete Players.kickPending[playerId];
        } else {
          Players.kickPending[playerId].count++;
        }
      } else {
        delete Players.kickPending[playerId];
      }
    }
  }

  static getPlayerByLicense(value, matchFullIdentifier = false) {
    if (value in Players.playersBySource && !matchFullIdentifier) {
      return Players.playersBySource[value];
    }
    for (const playerId in Players.playersBySource) {
      const player = Players.playersBySource[playerId];
      const identifiers = player.Identifiers;
      if (identifiers) {
        if (matchFullIdentifier) {
          if (Object.entries(identifiers).map(([type, id]) => `${type}:${id}`).includes(value)) {
            return player;
          }
        } else if (Object.values(identifiers).includes(value)) {
          return player;
        }
      }
    }
    return null;
  }

  static txAdminAuth(data) {
    if (!data.isAdmin) {
      return;
    }
    const playerId = data.netid?.toString();
    const player = Players.get(playerId);
    if (player) {
      player.setIsTxAdmin(true);
      Logger.debug(`Added txadmin auth ${player}`);
    } else {
      Logger.warn(`Player ${playerId} not found in players list`);
    }
  }

  /** Gets (or lazily creates) the player for a server id; drops disconnected entries. */
  static get(playerId) {
    try {
      if (!playerId) {
        return null;
      }
      const key = playerId.toString();
      const existing = Players.playersBySource[key];
      if (existing) {
        if (existing.isConnected()) {
          return existing;
        }
        delete Players.playersBySource[key];
        return null;
      }
      const player = new PlayerModule.default(key);
      Players.playersBySource[key] = player;
      return player;
    } catch {
      return null;
    }
  }

  /** Presents an adaptive card, re-presenting every 4s for up to ~20s until submitted. */
  static presetCard(deferrals, cardJson, onSubmit) {
    const startedAt = Date.now();
    let interval = null;
    const present = () => {
      deferrals.presentCard(cardJson, result => {
        clearInterval(interval);
        if (onSubmit) {
          onSubmit(result);
        }
      });
      if (Date.now() - startedAt > 20000) {
        clearInterval(interval);
      }
    };
    present();
    interval = setInterval(present, 4000);
  }

  static getClientAcCode(player) {
    const configPayload = player.buildConfigPayload(Config.getConfigData(), true) ?? {};
    return `if (globalThis.FiniACLoaded) { return; } globalThis.FiniACLoaded = true;\n    ${ServerACModule.default.getClientCode()};\n    Config.set(${JSON.stringify(configPayload)});\n    new ClientAC(...arguments);\n    ResetClientACCommsV3();`;
  }

  static getAdminAcCode(player) {
    const adminCode = ServerACModule.default.getAdminCode();
    if (!adminCode) {
      return null;
    }
    if (!player) {
      return null;
    }
    const configPayload = player.buildConfigPayload(Config.getConfigData(), true) ?? {};
    return `if (globalThis.FiniACLoaded) { return; } globalThis.FiniACLoaded = true;\n    ${adminCode};\n    Config.set(${JSON.stringify(configPayload)});\n    new AdminAC(...arguments);\n    ResetClientACCommsV3();`;
  }

  static handleConfigChange(changed) {
    if (changed && 0 !== Object.keys(changed).length) {
      for (const player of Object.values(Players.playersBySource)) {
        if (player.Initialised) {
          player.sendConfig(changed, false);
        }
      }
    }
  }

  static async sendFingerprints(player, fingerprints) {
    const license = player.Identifiers?.license;
    if (license) {
      await ServerACModule.default.socketSend("fingerprint", {
        license: license,
        fingerprints: fingerprints
      });
      await Wait(5000);
      try {
        if (await player.isBanned()) {
          Logger.warn(`Player ${license} is banned, kicking...`);
          Players.kick(license, Config.get("DefaultBanMessage", "You have been banned from this server"));
        }
      } catch {}
    } else {
      Logger.warn(`Player ${player} has no license??`);
    }
  }
}

Players.playersBySource = {};
Players.kickPending = {};
exports.default = Players;
