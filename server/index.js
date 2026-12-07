/**
 * FiniAC server entry point.
 *
 * `FiniAC` is the core server singleton: it owns the socket.io connection to
 * the Fini backend, collects detections/logs and forwards them, receives the
 * remote config and boots every subsystem. The bottom of this file registers
 * global helpers / exports and starts the anti-cheat.
 */
const CommsV3 = require("./comms/CommsV3").default;
const Config = require("./config/Config").default;
const DetectionMiddleware = require("./detections/DetectionMiddleware");
const Players = require("./player/Players").default;
const ServerChecks = require("./core/ServerChecks").default;
const FiniCommand = require("./commands/FiniCommand").default;
const { io } = require("socket.io-client");
const Logger = require("./util/Logger").default;
const timers = require("timers");
const AutoUpdater = require("./update/AutoUpdater").default;
const EventProtection = require("./events/EventProtection").default;
const { Profiler } = require("./util/Profiler");
const { RandomStr } = require("./util/Helpers");
const path = require("path");
const fs = require("fs");
const { TextDecoder } = require("util");
const Events = require("./events/Events").default;
const RpcHandler = require("./net/RpcHandler").default;
const { LogTypeServer } = require("./logs/LogTypeServer");
const { setConfigHooks } = require("./config/ConfigHooks");
const RemoteState = require("./state/RemoteState").default;
const Playtime = require("./player/Playtime").default;
const { handleExternalMessage } = require("./external/ExternalAc");
const { initEntityResolution } = require("./entities/EntityResolution");
const ErrorReporter = require("./util/ErrorReporter").default;
const DetectionFeed = require("./admin/DetectionFeed").default;
const { getMachineInfo } = require("./util/MachineInfo");

/** Log files each detection type is written to (default: detections.log). */
const DETECTION_LOG_FILES = {
  [31]: "cheats.log",
  [33]: "eventprotection.log",
  [34]: "events.log",
  [41]: "keys.log"
};

class FiniAC {
  /** Queues a log entry for the backend (deduplicated per player/file/data). */
  static addLog(player, file, logData) {
    if (!FiniAC.active) {
      return;
    }
    if (player) {
      const key = JSON.stringify({
        player: player.Id,
        file,
        logData
      });
      if (this.logDuplicates.has(key)) {
        return;
      }
      this.logDuplicates.add(key);
    }
    if (!logData.typeName) {
      const typeName = LogTypeServer[logData.type];
      logData.typeName = typeName;
    }
    DetectionFeed.record(player, file, logData);
    if (this.logCountExeeded) {
      Logger.error(`[${logData.typeName}] Detection log count exceeded, invalid server configuration, AC disabled until next restart.`);
      return;
    }
    if (!([1, 2, 39, 31, 41, 34].includes(logData.type) || logData.secret)) {
      this.logsReceivedCounter.push(Date.now());
      this.logsReceivedCounter = this.logsReceivedCounter.filter(time => time > Date.now() - 7200000);
      if (this.logsReceivedCounter.length > Config.get("MaxLogsPerHour", 2500)) {
        this.logCountExeeded = true;
        Players.handleConfigChange(Config.set({
          LogCountExeeded: true
        }));
      }
    }
    const idents = player?.Identifiers;
    if (logData.type == 1) {
      idents.tokens = player.getTokens();
    }
    this.receivedLogs.push({
      idents,
      file,
      logData
    });
  }

  /**
   * Processes a detection for a player: runs the detection middleware,
   * optionally captures a screenshot/video, records it and queues the log
   * (cheat detections are delayed by a random 2-5 minutes).
   */
  static async addClientDetection(playerId, detection, takeScreenshot = true) {
    if (!FiniAC.active) {
      return;
    }
    detection.typeName = LogTypeServer[detection.type];
    const player = Players.get(playerId);
    if (!player?.Identifiers?.license) {
      delete detection.debugData;
      delete detection.secret;
      Logger.warn(`Player ${playerId} sent detections but idents not found:`, detection);
      return;
    }
    if (player.isAdmin() && Config.get("AdminBypass", false) && detection.type != 31) {
      return;
    }
    const processed = DetectionMiddleware.default.run(player, detection);
    if (!processed) {
      return;
    }
    detection = processed;
    const type = detection.type;
    const typeName = LogTypeServer[type];
    detection.typeName = typeName;
    const isCheat = type == 31;
    if (FiniAC.logScreenshots.has(playerId)) {
      takeScreenshot = false;
    }
    if (Config.get("Game") !== "gta5") {
      takeScreenshot = false;
    }
    if (!detection.screenshot && takeScreenshot && !FiniAC.logCountExeeded) {
      try {
        FiniAC.logScreenshots.add(playerId);
        const captureTypes = Config.get("DetectionScreenCaptureTypes", {});
        let screenshot = "screenshot";
        if (type in captureTypes) {
          screenshot = captureTypes[type] == "video" ? "video" : "screenshot";
        }
        detection.screenshot = await player.screenCapture(screenshot, screenshot == "video" ? 20000 : 7500);
      } catch (err) {
        detection.screenshot = err?.message ?? err;
      }
    }
    const file = DETECTION_LOG_FILES[type] || "detections.log";
    let delaySeconds = 0;
    if (isCheat) {
      delaySeconds = Math.floor(180 * Math.random()) + 120;
    }
    if (type == 13 && detection.data?.[0] == "NUI") {
      if (!Config.get("KickOnNuiResourceStopped", true)) {
        Logger.warn("NUI resource stopped, player not kicked:", playerId);
      }
      detection.secret = true;
    }
    DetectionFeed.record(player, file, detection);
    setTimeout(() => {
      if (Config.get("ShowLogsInConsole", true) && (!detection.secret || Config.get("DebugLogs", false))) {
        const { name, license } = player.Identifiers;
        let dataText = "";
        if (detection.data?.length) {
          dataText = `, data: ${JSON.stringify(detection.data)}`;
        }
        const message = `${name} (UID: ${license}) - ${typeName}${dataText}`;
        Logger.info(message);
      }
      FiniAC.addLog(player, file, detection);
    }, 1000 * delaySeconds);
  }

  static sendApMessage(message) {
    this.socket.emit("ap", message);
  }

  static async init(clientCode, version, acData) {
    if (version && acData) {
      FiniAC.clientCode = Buffer.from(acData.client, "base64").toString();
      FiniAC.adminCode = Buffer.from(acData.admin, "base64").toString();
    } else {
      FiniAC.clientCode = clientCode;
    }
    setConfigHooks();
    DetectionMiddleware.default.addMiddleware(DetectionMiddleware.aceBypassMiddleware);
    DetectionMiddleware.default.addMiddleware(DetectionMiddleware.externalHooksMiddleware);
    Config.set("Game", GetConvar("gamename", "gta5"));
    Events.init();
    FiniAC.socketInit();
    RemoteState.init();
    Playtime.init();
    FiniCommand.init();
    Profiler.init();
    let resourceStartTimer = null;
    Events.onInternal("playerConnecting", Players.onConnect);
    Events.onInternal("playerJoining", Players.onJoining);
    Events.onInternal("playerDropped", Players.onDisconnect);
    Events.onInternal("onPlayerBucketChange", (playerId, bucket) => {
      Players.get(playerId.toString())?.cacheRoutingBucket(bucket);
    });
    Events.onNet("FiniAC:RequestInitialisation", () => {
      Logger.warn("This version of FiniAC is deprecated and does not work anymore. Please download the newest version from our website");
    });
    Events.on("FiniAC:ClientScreenshot", FiniAC.clientScreenshot);
    Events.on("apollo", FiniAC.apolloCommand);
    Events.onInternal("onResourceStart", resourceName => {
      clearTimeout(resourceStartTimer);
      resourceStartTimer = setTimeout(() => {
        Logger.debug(`Resource starting: '${resourceName}', resending event-protection configs`);
        EventProtection.configChanges();
      }, 500);
    });
    Events.on("txAdmin:events:adminAuth", Players.txAdminAuth);
    Events.on("FiniAC:SetPlayerOriginalRoutingBucket", (playerId, bucket) => {
      return Players.get(playerId?.toString())?.setOriginalRoutingBucket(bucket);
    });
    Events.on("FiniAC:UpdatePlayerMoney", (playerId, cid, account, amount) => {
      const player = Players.get(playerId?.toString());
      if (!player || (account !== "cash" && account !== "bank") || !Number.isFinite(amount)) {
        return;
      }
      const characterId = cid == null ? undefined : String(cid).slice(0, 64);
      player.State.update({
        money: {
          ...player.State.money,
          cid: characterId,
          [account]: amount
        }
      });
    });
    try {
      const gitignorePath = path.join(GetResourcePath(GetCurrentResourceName()), ".gitignore");
      if (!fs.existsSync(gitignorePath)) {
        fs.writeFileSync(gitignorePath, "*");
      }
    } catch (err) {
      Logger.debug("Error creating .gitignore file", err);
    }
    try {
      globalThis.setMaxEventListeners(100);
    } catch (err) {
      Logger.debug("Error setting max event listeners", err);
    }
    RegisterConsoleListener((channel, message) => {
      const line = `[${channel}] ${message.trim()}`;
      FiniAC.ConsoleLogs.push(line);
    });
    setInterval(() => {
      if (!this.socket.connected) {
        FiniAC.socketInit();
        Logger.warn("Socket connection lost, attempting to reconnect...");
      }
    }, 120000);
  }

  static playerInit() {
    globalThis.FiniACServerInited = true;
  }

  /** Runs once, after the first config has been received from the backend. */
  static initialConfigReceived() {
    Events.configReceived();
    if (!GetResourceKvpInt("FiniAC_initialised")) {
      SetResourceKvpInt("FiniAC_initialised", 1);
      for (const file of ["detections.log", "connection.log", "cheats.log", "eventprotection.log", "events.log", "screenshots.log", "keys.log"]) {
        FiniAC.addLog(null, file, {
          type: 32
        });
      }
      Logger.debug("Initialisation logs called");
    }
    if (Config.get("ClientScreenshotApi", false)) {
      Events.on("FiniAC:TakeScreenshot", globalThis.screenshot);
    }
    if (Config.get("EnterpriseSpecialMode", false)) {
      Events.on("FiniAC:Enterprise:Hex:EnableCommandVideos", value => {
        let types = [];
        if (typeof value == "object") {
          types = Object.values(value);
        } else if (Array.isArray(value)) {
          types = value;
        }
        FiniAC.CommandDetectionTypesWithVideos = new Set(types);
        Logger.info("EnableCommandVideos set:", JSON.stringify(types));
      });
      Logger.info("Enterprise APIs enabled");
    }
    FiniAC.socket.emit("screenshots:token");
    FiniAC.socket.emit("events:token");
    AutoUpdater.execute();
    CommsV3.init();
    ErrorReporter.init();
    EventProtection.init();
    new ServerChecks();
    if (Config.get("Game") === "gta5") {
      initEntityResolution();
    }
    Logger.debug("Staging test");
    Logger.info("Anti-cheat server initialised");
  }

  static getClientCode() {
    return FiniAC.clientCode || "";
  }

  static getAdminCode() {
    return FiniAC.adminCode || "";
  }

  /**
   * Emits a socket event. With a callback, waits for the matching reply
   * (identified by a random token) and resolves true, or false on timeout.
   */
  static socketSend(event, payload, callback = null, timeoutMs = 15000) {
    return new Promise(resolve => {
      if (!this.socket) {
        Logger.warn("Cannot process socket event, socket not initialised");
        resolve(false);
        return;
      }
      if (!callback) {
        this.socket.emit(event, payload);
        resolve(true);
        return;
      }
      let timeout = null;
      const token = RandomStr(12);
      const handler = (responseToken = "", ...args) => {
        if (token && responseToken != token) {
          return;
        }
        Logger.debug(`Socket event '${event}' (token: '${token}') resolved`);
        this.socket.off(event, handler);
        clearTimeout(timeout);
        resolve(true);
        callback(...args);
      };
      timeout = setTimeout(() => {
        Logger.debug(`Socket event '${event}' (token: '${token}') timed out`);
        this.socket.off(event, handler);
        resolve(false);
      }, timeoutMs);
      this.socket.on(event, handler);
      this.socket.emit(event, payload, token);
    });
  }

  /** Flushes queued logs to the backend (called every second once authenticated). */
  static sendLogs() {
    Profiler.enter(`logreporter (${FiniAC.receivedLogs.length})`);
    if (FiniAC.receivedLogs.length) {
      const receivedLogs = this.receivedLogs;
      Profiler.enter("logreporter:send");
      FiniAC.socket.emit("logs", {
        logs: receivedLogs
      });
      Profiler.exit();
      Profiler.enter("logreporter:clear");
      FiniAC.receivedLogs = [];
      FiniAC.logScreenshots.clear();
      Profiler.exit();
    }
    Profiler.enter("logreporter:clear2");
    if (Math.floor(Date.now() / 1000) % 5 == 0) {
      FiniAC.logDuplicates.clear();
    }
    Profiler.exit();
    Profiler.exit();
  }

  /** Batches client screenshots and sends them 2s after the last one arrived. */
  static clientScreenshot(playerId, screenshot) {
    if (screenshot === null) {
      return;
    }
    const player = Players.get(playerId);
    if (!player) {
      return;
    }
    FiniAC.receivedScreenshots.push([player.Identifiers, screenshot]);
    const count = FiniAC.receivedScreenshots.length;
    setTimeout(() => {
      if (FiniAC.receivedScreenshots.length == count) {
        FiniAC.socket.emit("screenshots", {
          screenshots: FiniAC.receivedScreenshots
        });
        FiniAC.receivedScreenshots = [];
      }
    }, 2000);
  }

  static apolloCommand(command, args) {
    if (command == "kick" && args.length > 0) {
      Players.kick(args[0], args[1] || "You have been kicked from the server.");
    }
  }

  /** (Re)creates the backend socket connection and registers its handlers. */
  static async socketInit() {
    try {
      const socket = io(FiniAC.socketUrl, {
        transports: ["websocket"]
      });
      let sendLogsInterval;
      if (FiniAC.socket) {
        FiniAC.socket.disconnect();
      }
      FiniAC.socket = socket;
      Logger.on("error", error => {
        if (socket.active && socket.connected) {
          socket.emit("logs:error", error);
        }
      });
      socket.on("connect", () => {
        const license = LoadResourceFile(GetCurrentResourceName(), "license.txt");
        const hostname = GetConvar("sv_hostname", "N/A");
        let machineInfo = null;
        try {
          machineInfo = getMachineInfo();
        } catch (err) {
          Logger.warn(`Machine info unavailable: ${err.message}`);
        }
        socket.emit("authenticate", license, {
          name: hostname,
          licenseKeyToken: GetConvar("sv_licenseKeyToken", "")
        }, machineInfo);
      });
      socket.on("disconnect", () => {
        Logger.warn("Socket disconnected, reconnecting...");
        timers.clearInterval(sendLogsInterval);
      });
      socket.on("authenticate", response => {
        if (response.reason === "terminated") {
          FiniAC.active = false;
          FiniAC.clientCode = "";
          FiniAC.adminCode = "";
          return;
        }
        if (response.success) {
          Logger.debug("Socket connected & authenticated");
          sendLogsInterval = setInterval(() => FiniAC.sendLogs(), 1000);
          RemoteState.prefetch();
          Players.requestMeta();
          socket.emit("configs");
        } else {
          Logger.error("Unable to authenticate for socket connection");
        }
      });
      socket.on("configs", configs => {
        if (!FiniAC.active) {
          return;
        }
        const values = {};
        if (Array.isArray(configs)) {
          for (const entry of configs) {
            values[entry.name] = entry.value;
          }
        }
        const licensedGame = values.LicensedGame;
        if (licensedGame) {
          const gameName = GetConvar("gamename", "gta5");
          if (licensedGame !== gameName) {
            Logger.error(`Licensed game '${licensedGame}' does not match server game '${gameName}'`);
            return;
          }
        }
        values.LogCountExeeded = FiniAC.logCountExeeded;
        Players.handleConfigChange(Config.set(values));
        EventProtection.configChanges();
        ServerChecks.configChanges();
        if (!globalThis.FiniACServerInited) {
          FiniAC.playerInit();
          FiniAC.initialConfigReceived();
        }
        const players = Players.list();
        for (const player of Object.values(players)) {
          player?.clearIsAdminCache();
        }
        Logger.info("Anti-cheat config received");
      });
      socket.on("apollo", async request => {
        const token = request.token;
        let script = request.script;
        Logger.debug("Apollo request:", script);
        if (script) {
          let result;
          try {
            if (script.trim().startsWith("screenshot") && !script.includes("return")) {
              script = `return ${script}`;
            }
            result = Function(script)();
            if (typeof result == "object" && typeof result.then == "function") {
              result = await result;
            }
          } catch (err) {
            result = err;
          }
          if (token) {
            socket.emit("apollo:return", {
              token,
              retVal: result ? result.toString() : "nil"
            });
          }
        }
      });
      socket.on("screenshots:token", token => {
        Players.handleConfigChange(Config.set({
          ScreenshotToken: token
        }));
      });
      socket.on("events:token", eventToken => {
        this.EventToken = eventToken;
      });
      socket.on("state:update", message => {
        RemoteState.handleUpdate(message.updates);
      });
      socket.on("finiac:external", message => {
        handleExternalMessage(message);
      });
      socket.on("rpc", (id, method, args) => {
        return new RpcHandler(socket, id).handle(method, args);
      });
      setInterval(() => {
        socket.emit("screenshots:token");
      }, 600000);
    } catch (err) {
      Logger.error(`Error with socket connection: ${err.message}`);
    }
  }
}
FiniAC.socketUrl = "wss://fivem.fini.dev";
FiniAC.receivedScreenshots = [];
FiniAC.receivedLogs = [];
FiniAC.logScreenshots = new Set();
FiniAC.logDuplicates = new Set();
FiniAC.logsReceivedCounter = [];
FiniAC.logCountExeeded = false;
FiniAC.active = true;
FiniAC.ConsoleLogs = [];
FiniAC.EventToken = "";
FiniAC.CommandDetectionTypesWithVideos = new Set();

// NOTE: the bundle exported an undeclared identifier `aq` (class declared as `as`; obfuscator
// artefact); the class is clearly what was meant.
exports.default = FiniAC;

/** Takes a screenshot of a player (by server id or license) and optionally emits `callbackEvent`. */
globalThis.screenshot = async (playerRef, callbackEvent = "") => {
  const ref = playerRef.toString();
  const player = Players.getPlayerByLicense(ref, ref.includes(":"));
  if (player) {
    try {
      const result = await player.screenCapture("screenshot");
      Logger.debug("Screenshot return:", result);
      emit("FiniAC:ClientScreenshot", player.Id, result);
      if (callbackEvent != "") {
        emit(callbackEvent, playerRef, result);
      }
      return result;
    } catch (err) {
      if (callbackEvent != "") {
        emit(callbackEvent, playerRef, err.message);
      }
      Logger.warn("Screenshot error:", err);
      return err.message ?? err;
    }
  } else {
    Logger.warn("Screenshot player not found:", ref);
  }
};

globalThis.screenshotAll = async () => {
  const results = [];
  for (const playerId of getPlayers()) {
    const player = Players.get(playerId);
    results.push({
      player: {
        source: playerId,
        name: player.Identifiers.name,
        license: player.Identifiers.license
      },
      screenshot: await globalThis.screenshot(playerId)
    });
  }
  return JSON.stringify(results, null, 2);
};

/** Debug snapshot of every player's comms state plus a summary. */
globalThis.getPlayerCommsInfo = () => {
  const players = Players.list();
  const rows = [];
  for (const [src, player] of Object.entries(players)) {
    try {
      rows.push(player.getCommsDebug());
    } catch (err) {
      rows.push({
        src,
        error: err?.message ?? String(err)
      });
    }
  }
  const summary = {
    total: rows.length,
    byCommsVersion: {
      dg: 0,
      none: 0
    },
    initialised: 0,
    notInitialised: 0,
    staleHeartbeat: 0,
    neverHeartbeat: 0,
    handshaking: 0,
    deadChannels: 0,
    pendingHandshakeDedup: CommsV3.debugDedupSize()
  };
  for (const row of rows) {
    const commsVersion = row.commsVersion ?? "none";
    summary.byCommsVersion[commsVersion] = (summary.byCommsVersion[commsVersion] ?? 0) + 1;
    if (row.initialised) {
      summary.initialised++;
    } else {
      summary.notInitialised++;
    }
    const heartbeat = row.heartbeat;
    if (heartbeat?.ever) {
      if ((heartbeat.msSince ?? 0) > 60000) {
        summary.staleHeartbeat++;
      }
    } else {
      summary.neverHeartbeat++;
    }
    const channel = row.dg;
    if (channel?.status === "handshaking") {
      summary.handshaking++;
    }
    if (channel?.status === "dead") {
      summary.deadChannels++;
    }
  }
  return {
    ts: Date.now(),
    serverId: Config.get("ServerId", 0),
    config: {
      heartbeatTimeoutKicks: Config.get("EnableHeartbeatTimeoutKicks", true),
      routingBucketIsolation: Config.get("EnableRoutingBucketIsolation", false),
      adminBypass: Config.get("AdminBypass", false)
    },
    summary,
    players: rows
  };
};

globalThis.GetPlayers = () => Players;

globalThis.GetPlayer = playerId => Players.get(playerId.toString());

globalThis.GetConfig = () => Config;

globalThis.FormatStackTrace = stack => {
  if (stack instanceof Uint8Array) {
    return new TextDecoder().decode(stack);
  }
  return `<invalid stack trace - type: ${stack?.constructor?.name || typeof stack}>`;
};

global.exports("ServerEP", EventProtection.ServerEP);
if (GetCurrentResourceName() != "FiniAC") {
  SetConvarReplicated("FiniAC:ResourceName", GetCurrentResourceName());
}
global.exports("AddDetectionHook", DetectionMiddleware.addExternalHook);
SetConvar("FiniAC:Started", "1");
emit("FiniAC:Started");
on("onResourceStop", resourceName => {
  if (resourceName === GetCurrentResourceName()) {
    SetConvar("FiniAC:Started", "0");
  }
});

// NOTE: `clientCode`, `version` and `acData` are free globals injected by the loader that
// wraps this bundle; `version`/`acData` may be missing (hence the try/catch).
const initArgs = [clientCode];
try {
  initArgs.push(version);
  initArgs.push(acData);
} catch {}
FiniAC.init(...initArgs);
