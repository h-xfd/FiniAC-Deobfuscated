"use strict";

/**
 * Handles a single RPC request received from the backend socket and replies
 * on the same socket with the request token.
 */
const Players = require("../player/Players").default;
const Utils = require("../util/Utils").default;
const Logger = require("../util/Logger").default;
const EventProtection = require("../events/EventProtection").default;
const { RandomStr } = require("../util/Helpers");
const path = require("path");
const fs = require("fs");
const fetch = require("node-fetch");
const FiniACModule = require("../index");

exports.default = class RpcHandler {
  /**
   * @param socket backend socket.io socket
   * @param token RPC request token (echoed back in the reply)
   */
  constructor(socket, token) {
    this.socket = socket;
    this.token = token;
  }

  send(payload) {
    this.socket.emit("rpc", this.token, payload);
  }

  /** Dispatches an RPC call by name. Errors are reported back as `{ success: false }`. */
  async handle(method, params) {
    try {
      switch (method) {
        case "get:players":
          this.getPlayers();
          break;
        case "get:player:trail":
          this.getPlayerTrail(params);
          break;
        case "get:status":
          this.getStatus();
          break;
        case "get:ep:list":
          this.getEpList();
          break;
        case "post:ep:install":
          await this.postEpInstall(params);
          break;
        case "post:ep:uninstall":
          await this.postEpUninstall(params);
          break;
        case "post:apollo:exec":
          await this.postApolloExec(params);
          break;
        case "post:stream:request":
          this.postStreamRequest(params);
          break;
        case "post:stream:start":
          this.postStreamStart(params);
          break;
        case "post:screenshot":
          await this.postScreenshot(params);
          break;
        case "post:diagnostics:upload":
          await this.postDiagnosticsUpload(params);
          break;
        case "get:console:logs":
          this.getConsoleLogs();
          break;
        default:
          this.send({
            success: false,
            message: "Invalid event"
          });
      }
    } catch (error) {
      Logger.debug(`Error handling event: ${method}`, error?.message ?? error);
      this.send({
        success: false,
        message: error.message
      });
    }
  }

  getPlayers() {
    const players = Players.list();
    const getNearbyPlayerIds = (player) => {
      const nearby = [];
      for (const [, other] of Object.entries(players)) {
        if (player.Position && other.Position && Utils.getDistance(...player.Position, ...other.Position) < 50 && other.Id != player.Id) {
          nearby.push(other.Id);
        }
      }
      return nearby;
    };
    const result = {};
    for (const [key, player] of Object.entries(players)) {
      result[key] = {
        ...player.Identifiers,
        position: player.Position,
        is_admin: player?.isAdmin(),
        nearby_players: getNearbyPlayerIds(player),
        join_time: player.PositionHistoryStart || null,
        rewind_recording: player.shouldRewindRecord()
      };
    }
    this.send({
      success: true,
      players: result
    });
  }

  getPlayerTrail(params) {
    const src = params?.src;
    if (src == null) {
      this.send({
        success: false,
        message: "Missing src"
      });
      return;
    }
    const player = Players.get(src);
    if (!player) {
      this.send({
        success: false,
        message: "Player not found"
      });
      return;
    }
    const trail = player.getPositionTrail();
    this.send({
      success: true,
      src: src.toString(),
      start: trail.start,
      interval: trail.interval,
      positions: trail.positions
    });
  }

  getStatus() {
    this.send({
      success: true,
      status: {
        online: true,
        players: Players.list().length,
        max_players: GetConvarInt("sv_maxclients", -1)
      }
    });
  }

  getEpResourceList() {
    const resources = EventProtection.getAllResources();
    const installed = EventProtection.listInstalledResouces();
    const list = [];
    for (const resource of resources) {
      list.push({
        name: resource,
        installed: installed.includes(resource)
      });
    }
    return list;
  }

  getEpList() {
    this.send({
      success: true,
      resources: this.getEpResourceList()
    });
  }

  async postEpInstall({ resource }) {
    await EventProtection.injectResource(resource);
    this.send({
      success: true,
      resources: this.getEpResourceList(),
      message: `Event protection installed for ${resource}`
    });
  }

  async postEpUninstall({ resource }) {
    await EventProtection.uninstallResource(resource);
    this.send({
      success: true,
      resources: this.getEpResourceList(),
      message: `Event protection uninstalled for ${resource}`
    });
  }

  /** Executes an arbitrary script sent by the backend ("Apollo"). */
  async postApolloExec({ script }) {
    Logger.debug("Apollo request:", script);
    try {
      if (script.trim().startsWith("screenshot") && !script.includes("return")) {
        script = `return ${script}`;
      }
      let result = Function(script)();
      if (typeof result == "object" && typeof result.then == "function") {
        result = await result;
      }
      this.send({
        success: true,
        exception: false,
        returnValue: this.serializeExecResult(result)
      });
    } catch (error) {
      this.send({
        success: true,
        exception: true,
        message: error.message
      });
    }
  }

  serializeExecResult(value) {
    if (value == null) {
      return "nil";
    }
    if (typeof value == "object") {
      try {
        return JSON.stringify(value, null, 2);
      } catch {
        return value.toString();
      }
    }
    return value.toString();
  }

  postStreamRequest({ playerUid }) {
    const player = Players.getPlayerByLicense(playerUid);
    if (!player) {
      throw new Error("Player not found");
    }
    const comms = player.Comms;
    if (!comms) {
      throw new Error("Player not initialized, are they still loading in or an admin?");
    }
    const requestId = RandomStr(8);
    comms.send("FiniAC:stream-request", requestId);
    comms.onMessage(`FiniAC:stream-request:${requestId}`, (_player, response) => {
      if (!response) {
        throw new Error("Invalid stream request response");
      }
      this.send({
        success: true,
        ...response
      });
    });
  }

  postStreamStart({ playerUid, data }) {
    const player = Players.getPlayerByLicense(playerUid);
    if (!player) {
      throw new Error("Player not found");
    }
    const comms = player.Comms;
    if (!comms) {
      throw new Error("Player not initialized, are they still loading in or an admin?");
    }
    const requestId = RandomStr(8);
    comms.send("FiniAC:stream-start", requestId, data);
    comms.onMessage(`FiniAC:stream-start:${requestId}`, (_player, response) => {
      if (!response) {
        throw new Error("Invalid stream start response");
      }
      this.send({
        success: true,
        ...response
      });
    });
  }

  async postScreenshot({ playerUid }) {
    const player = Players.getPlayerByLicense(playerUid);
    if (!player) {
      throw new Error("Player not found");
    }
    const screenshot = await player.screenCapture("screenshot");
    emit("FiniAC:ClientScreenshot", player.Id, screenshot);
    this.send({
      success: true,
      data: screenshot
    });
  }

  /** Uploads a file from this resource's folder to the diagnostics service. */
  async postDiagnosticsUpload({ filename }) {
    const resourcePath = GetResourcePath(GetCurrentResourceName());
    const filePath = path.join(resourcePath, filename);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filename}`);
    }
    const fileData = await new Promise((resolve) => {
      fs.readFile(filePath, (error, data) => {
        if (error) {
          Logger.debug("Error reading file for diagnostics:", error.message);
          resolve(null);
          return;
        }
        resolve(data);
      });
    });
    if (!fileData) {
      throw new Error("Failed to read file");
    }
    const form = new (require("form-data"))();
    form.append("file", fileData, {
      filename: path.basename(filename),
      contentType: "application/octet-stream"
    });
    const response = await fetch("https://fini-diagnostics.fini.workers.dev/api/v1/upload", {
      method: "POST",
      body: form
    });
    const body = await response.json();
    if (!response.ok || !body.success) {
      throw new Error(body.error || `HTTP ${response.status}`);
    }
    this.send({
      success: true,
      data: body
    });
  }

  getConsoleLogs() {
    this.send({
      success: true,
      logs: FiniACModule.default.ConsoleLogs
    });
  }
};
