/**
 * Server-side representation of a connected player: identifiers, comms
 * channel, AC payload delivery, admin/ban checks, position history,
 * routing-bucket isolation and per-player config payloads.
 */
const Config = require("../config/Config").default;
const Utils = require("../util/Utils").default;
const Logger = require("../util/Logger").default;
const fetch = require("node-fetch");
// NOTE: FiniACModule, PlayersModule are part of a require cycle with this module; `.default` is read lazily at call time.
const FiniACModule = require("../index");
const { EVENT_REINIT } = require("../comms/CommsConstants");
const { RandomStr } = require("../util/Helpers");
const { createSubscribable } = require("../util/Subscribable");
const { Entities } = require("../entities/Entities");
const { tickCached } = require("../util/TickCache");
const { Profiler } = require("../util/Profiler");
const PlayersModule = require("./Players");
const AdminHandler = require("../admin/AdminHandler").default;
const PlayerHandlers = require("./PlayerHandlers").default;
const RemoteState = require("../state/RemoteState").default;
const { PaintballCoords } = require("../data/GameData");
const { computeBypassedDetections } = require("../detections/DetectionMiddleware");

/** TypeScript `__decorate` helper (kept for the method decorator below). */
function __decorate(decorators, target, key, desc) {
  const argc = arguments.length;
  let result = argc < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc;
  if (typeof Reflect == "object" && typeof Reflect.decorate == "function") {
    result = Reflect.decorate(decorators, target, key, desc);
  } else {
    for (let i = decorators.length - 1; i >= 0; i--) {
      const decorator = decorators[i];
      if (decorator) {
        result = (argc < 3 ? decorator(result) : argc > 3 ? decorator(target, key, result) : decorator(target, key)) || result;
      }
    }
  }
  if (argc > 3 && result) {
    Object.defineProperty(target, key, result);
  }
  return result;
}

/** TypeScript `__metadata` helper. */
function __metadata(key, value) {
  if (typeof Reflect == "object" && typeof Reflect.metadata == "function") {
    return Reflect.metadata(key, value);
  }
}

exports.PlayerFiniState = undefined;

/** Persistent per-license state stored under "player:<license>". */
class PlayerFiniState {
  constructor(license) {
    this.license = license;
    this.stateKey = `player:${license}`;
  }

  async get() {
    return RemoteState.get(this.stateKey);
  }

  async load() {
    return RemoteState.fetch(this.stateKey);
  }

  set(values) {
    const current = RemoteState.get(this.stateKey) ?? {};
    RemoteState.update(this.stateKey, {
      ...current,
      ...values
    });
  }

  append(prefix, value, limit, suffix) {
    const key = suffix ? `${prefix}:${this.license}:${suffix}` : `${prefix}:${this.license}`;
    RemoteState.append(key, value, limit);
  }
}

// NOTE: the bundle exported an undeclared identifier `playerFiniState` (class declared as
// `playerFiniState2`; obfuscator artefact); the class is clearly what was meant.
exports.PlayerFiniState = PlayerFiniState;

const clampInt16 = value => Math.max(-32768, Math.min(32767, Math.round(value)));

class Player {
  constructor(id) {
    this.id = id;
    this.isTxAdmin = false;
    this.position = null;
    this.commsV3 = null;
    this.heldWeapons = {};
    this.clientWeapon = 0;
    this.shots = [];
    this.MAX_SHOT_RECORDS = 16;
    this.SHOT_TRACKING_DURATION = 15000;
    this.idents = {};
    this.shouldLoadAp = false;
    this.WEAPON_TRACKING_DURATION = 30000;
    this.playerFiniState = null;
    this.state = createSubscribable({});
    this.initialised = false;
    this.timeInitialised = 0;
    this.LastHeartbeat = 0;
    this.JoinedAt = 0;
    this.ReinitEchoAt = 0;
    this.ReinitEchoState = "";
    this.commsStartedAt = 0;
    this.payloadSentAt = 0;
    this.payloadSends = 0;
    this.joinTokenRequest = null;
    this.acMonitorAttached = false;
    this.positionHistory = null;
    this.positionHistoryStart = 0;
    this.positionHistoryWrite = 0;
    this.positionHistoryCount = 0;
    this.positionHistoryLastDelta = -1;
    this.originalRoutingBucket = null;
    this.currentRoutingBucket = null;
    this.ISOLATION_BUCKET = 6969;
    this.adminFrozen = false;
    this.adminIsolatedFrom = null;
    this.connected = true;
    this.nameStringCache = null;
    this.nameStringCacheAt = 0;
    this.isAdminCache = null;
    this.isAdminCacheAt = 0;
    this.bypassedDetections = null;
    this.rewindRecordingCache = null;
    this.events = {
      kicked: [],
      updated: []
    };
    const idents = {};
    const playerName = GetPlayerName(this.id);
    if (!playerName) {
      throw new Error("No name");
    }
    idents.name = playerName;
    for (let i = 0; i < GetNumPlayerIdentifiers(this.id); i++) {
      const parts = GetPlayerIdentifier(this.id, i).split(":");
      if (parts.length != 2) {
        continue;
      }
      const [type, value] = parts;
      idents[type] = value;
    }
    this.idents = idents;
  }

  get Initialised() {
    return this.initialised;
  }

  get TimeInitialised() {
    return this.timeInitialised;
  }

  get PayloadSends() {
    return this.payloadSends;
  }

  get PayloadSentAt() {
    return this.payloadSentAt;
  }

  get AcContactAt() {
    return this.commsStartedAt;
  }

  get Id() {
    return this.id;
  }

  get Identifiers() {
    return {
      ...this.idents
    };
  }

  get IdentifiersRef() {
    return this.idents;
  }

  get Position() {
    if (!this.position) {
      const playerPed = GetPlayerPed(this.Id);
      return DoesEntityExist(playerPed) ? GetEntityCoords(playerPed) : null;
    }
    return this.position;
  }

  get Comms() {
    return this.commsV3;
  }

  get ShouldLoadAp() {
    return this.shouldLoadAp;
  }

  get Statebag() {
    return globalThis.Player(this.Id).state;
  }

  get State() {
    return this.state;
  }

  get FiniState() {
    if (!this.playerFiniState) {
      const license = this.idents.license;
      if (!license) {
        throw new Error("Cannot access FiniState without a license identifier");
      }
      this.playerFiniState = new PlayerFiniState(license);
    }
    return this.playerFiniState;
  }

  get Entities() {
    return Entities.getByPlayerId(this.Id) || new Set();
  }

  changeId(id) {
    this.id = id;
  }

  isConnected() {
    // Temporary ids (>= 65535) are used while connecting.
    return Number(this.id) >= 65535 ? !!GetPlayerName(this.id) && !!GetPlayerPing(this.id) : this.connected;
  }

  markDropped() {
    this.connected = false;
  }

  getLastMsg() {
    return GetPlayerLastMsg(this.id);
  }

  getNameString() {
    const now = Date.now();
    if (!(this.nameStringCache !== null && now - this.nameStringCacheAt < Player.NAME_CACHE_TTL_MS)) {
      this.nameStringCache = `${GetPlayerName(this.id) || "Unknown"}/${this.id}`;
      this.nameStringCacheAt = now;
    }
    return this.nameStringCache;
  }

  getTokens() {
    const numPlayerTokens = GetNumPlayerTokens(this.Id);
    try {
      const tokens = [];
      for (let i = 0; i < numPlayerTokens; i++) {
        const playerToken = GetPlayerToken(this.Id, i);
        tokens.push(playerToken);
      }
      return tokens;
    } catch (err) {
      Logger.error(`Player ${this.getNameString()} failed to get tokens: ${err}, number of tokens: ${numPlayerTokens}`);
      return [];
    }
  }

  updatePlayer(update) {
    this.position = update?.pos;
    const now = Date.now();
    const playerPed = GetPlayerPed(this.Id);
    const selectedPedWeapon = GetSelectedPedWeapon(playerPed);
    if (update?.pos) {
      this.recordPosition(update.pos, now);
    }
    this.heldWeapons[selectedPedWeapon] = now;
    this.clientWeapon = update.weapon;
    for (const weapon in this.heldWeapons) {
      if (now - this.heldWeapons[weapon] > this.WEAPON_TRACKING_DURATION) {
        delete this.heldWeapons[weapon];
      }
    }
    this.emit("updated", update);
  }

  get PositionHistoryStart() {
    return this.positionHistoryStart;
  }

  /**
   * Records a position sample in a ring buffer of Int16 slots:
   * [intervalIndex, x, y, z], one per HISTORY_INTERVAL_MS.
   */
  recordPosition(pos, time) {
    const interval = Player.HISTORY_INTERVAL_MS;
    const capacity = Player.HISTORY_CAPACITY;
    const slots = Player.HISTORY_SLOTS;
    const slotStart = Math.floor(time / interval) * interval;
    if (!this.positionHistory) {
      this.positionHistory = new Int16Array(capacity * slots);
      this.positionHistoryStart = slotStart;
      this.positionHistoryWrite = 0;
      this.positionHistoryCount = 0;
      this.positionHistoryLastDelta = -1;
    }
    let delta = Math.floor((slotStart - this.positionHistoryStart) / interval);
    if (delta === this.positionHistoryLastDelta) {
      return;
    }
    if (delta > 32767) {
      this.positionHistoryStart = slotStart;
      this.positionHistoryWrite = 0;
      this.positionHistoryCount = 0;
      this.positionHistoryLastDelta = -1;
      delta = 0;
    }
    const offset = this.positionHistoryWrite * slots;
    this.positionHistory[offset] = delta;
    this.positionHistory[offset + 1] = clampInt16(pos[0]);
    this.positionHistory[offset + 2] = clampInt16(pos[1]);
    this.positionHistory[offset + 3] = clampInt16(pos[2]);
    this.positionHistoryWrite = (this.positionHistoryWrite + 1) % capacity;
    if (this.positionHistoryCount < capacity) {
      this.positionHistoryCount++;
    }
    this.positionHistoryLastDelta = delta;
  }

  getPositionTrail() {
    const interval = Player.HISTORY_INTERVAL_MS;
    const capacity = Player.HISTORY_CAPACITY;
    const slots = Player.HISTORY_SLOTS;
    const positionHistory = this.positionHistory;
    if (!positionHistory || this.positionHistoryCount === 0) {
      return {
        start: 0,
        interval,
        positions: []
      };
    }
    const count = this.positionHistoryCount;
    const first = count < capacity ? 0 : this.positionHistoryWrite;
    const positions = new Array(count);
    const firstDelta = positionHistory[first * slots];
    const start = this.positionHistoryStart + firstDelta * interval;
    for (let i = 0; i < count; i++) {
      const offset = (first + i) % capacity * slots;
      const delta = positionHistory[offset] - firstDelta;
      positions[i] = [delta, positionHistory[offset + 1], positionHistory[offset + 2], positionHistory[offset + 3]];
    }
    return {
      start,
      interval,
      positions
    };
  }

  setCommsV3(commsV3) {
    if (this.commsV3 === commsV3) {
      return;
    }
    this.commsV3 = commsV3;
    this.commsStartedAt = Date.now();
    this.setStateHandler();
    commsV3.onMessage("channelReady", async () => {
      try {
        await this.ensureJoinToken();
        this.sendClientPayloadV3();
      } catch (err) {
        Logger.error(`commsv3: sendClientPayloadV3 failed for ${this}:`, err);
      }
    });
    this.ensureJoinToken();
  }

  ensureJoinToken() {
    if (!this.joinTokenRequest) {
      this.joinTokenRequest = this.State.joinToken || !this.Identifiers?.license ? Promise.resolve() : PlayersModule.default.requestJoinTokens([this], Player.JOIN_TOKEN_TIMEOUT_MS);
    }
    return this.joinTokenRequest;
  }

  /** Sends the client AC payload (admin or player variant), at most PAYLOAD_MAX_SENDS times. */
  sendClientPayloadV3() {
    if (!this.commsV3 || this.initialised) {
      return;
    }
    if (this.payloadSends >= Player.PAYLOAD_MAX_SENDS || (this.payloadSends > 0 && Date.now() - this.payloadSentAt < Player.PAYLOAD_RESEND_AFTER_MS)) {
      return;
    }
    Profiler.enter("sendClientPayloadV3");
    try {
      const adminBypass = Config.get("AdminBypass", false);
      const isAdmin = this.isAdmin();
      const code = isAdmin && adminBypass ? PlayersModule.default.getAdminAcCode(this) : PlayersModule.default.getClientAcCode(this);
      if (!code && isAdmin) {
        return;
      }
      if (!this.commsV3.send("ClientExecute", code)) {
        return;
      }
      this.payloadSentAt = Date.now();
      this.payloadSends++;
      Logger.debug(`commsv3: sent ClientExecute to ${this.getNameString()} (send ${this.payloadSends})`);
      if (!this.acMonitorAttached) {
        this.acMonitorAttached = true;
        if (isAdmin) {
          new AdminHandler(this);
        } else {
          new PlayerHandlers(this);
        }
      }
      if (isAdmin) {
        this.initialised = true;
        this.timeInitialised = Date.now();
      } else {
        this.moveToIsolationBucket();
      }
    } finally {
      Profiler.exit();
    }
  }

  markHeartbeat() {
    this.LastHeartbeat = Date.now();
    if (!this.initialised) {
      this.initialised = true;
      this.timeInitialised = Date.now();
      Logger.debug(`commsv3: ${this.getNameString()} initialised (first heartbeat)`);
    }
    if (this.isInIsolationBucket()) {
      this.restoreOriginalBucket();
    }
  }

  reinit() {
    Logger.debug(`watchdog: nudging reinit for ${this.getNameString()}`);
    TriggerClientEvent(EVENT_REINIT, this.Id);
  }

  setIsTxAdmin(isTxAdmin) {
    this.isTxAdmin = isTxAdmin;
  }

  isAdminFrozen() {
    return this.adminFrozen;
  }

  isAdmin() {
    if (this.isTxAdmin) {
      return true;
    }
    if (this.isAdminCache !== null && Date.now() - this.isAdminCacheAt < Player.ADMIN_CACHE_TTL_MS) {
      return this.isAdminCache;
    }
    this.isAdminCacheAt = Date.now();
    // Cached as true up front; only reset to false once every check fails.
    this.isAdminCache = true;
    const adminList = Config.get("AdminList", []);
    if (this.isAnyIdentifierIn(adminList)) {
      return true;
    }
    const aceEntries = adminList.filter(entry => entry.toLowerCase().startsWith("ace:"));
    if (aceEntries.length) {
      try {
        for (const entry of aceEntries) {
          const ace = entry.substring(4);
          if (IsPlayerAceAllowed(this.Id, ace)) {
            return true;
          }
        }
      } catch {
        Logger.warn("Admin ACE check failed, is Adhesive enabled?");
      }
    }
    this.isAdminCache = false;
    return false;
  }

  clearIsAdminCache() {
    this.isAdminCache = null;
  }

  getBypassedDetections() {
    if (!this.bypassedDetections) {
      this.bypassedDetections = computeBypassedDetections(this.Id);
    }
    return this.bypassedDetections;
  }

  /** True if any identifier matches an entry as "value" or "type:value". */
  isAnyIdentifierIn(list) {
    const identifiers = {
      ...this.Identifiers
    };
    delete identifiers.name;
    for (const [type, value] of Object.entries(identifiers)) {
      if (list.includes(value) || list.includes(`${type}:${value}`)) {
        return true;
      }
    }
    return false;
  }

  matchesPlayerCriteria(criteria) {
    if (!criteria || typeof criteria != "object") {
      return false;
    }
    const players = criteria.players ?? [];
    let matches = criteria.targetingMode === "all" ? !this.isAnyIdentifierIn(players) : this.isAnyIdentifierIn(players);
    const trustScore = criteria.trustScore ?? "off";
    if (!matches && trustScore !== "off" && this.State.trustScoreNumber <= Utils.trustScoreToNumber(trustScore)) {
      matches = true;
    }
    if (!matches && criteria.cheatingDiscord && this.State.hasCheatingDiscord) {
      matches = true;
    }
    return matches;
  }

  shouldRewindRecord(useCache = true) {
    if (useCache && this.rewindRecordingCache !== null) {
      return this.rewindRecordingCache;
    }
    const rewindRecordingCache = this.matchesPlayerCriteria(Config.get("RewindConfig", {}));
    this.rewindRecordingCache = rewindRecordingCache;
    return rewindRecordingCache;
  }

  isTrustScoreWhitelisted() {
    const whitelist = Config.get("TrustScoreWhitelist", []);
    const identifiers = {
      ...this.Identifiers
    };
    delete identifiers.name;
    for (const [type, value] of Object.entries(identifiers)) {
      if (whitelist.includes(value) || whitelist.includes(`${type}:${value}`)) {
        return true;
      }
    }
    return !!this.isWhitelisted();
  }

  /** Checks the ban API; falls back to `fallbackBanInfo` (from the socket) if the request fails. */
  async isBanned(fallbackBanInfo) {
    const license = this.Identifiers?.license;
    if (!license) {
      return false;
    }
    let banInfo = null;
    try {
      banInfo = await this.fetchBanInfo(license);
    } catch (err) {
      Logger.error(`isBanned ${license} primary check failed: ${err.message}`);
      if (!fallbackBanInfo) {
        return false;
      }
      Logger.debug(`isBanned ${license} using socket fallback banInfo:`, fallbackBanInfo);
      banInfo = fallbackBanInfo;
    }
    return !!banInfo && this.applyBanRules(license, banInfo);
  }

  async fetchBanInfo(license) {
    const endpoint = Config.get("BanEndpoint", "");
    if (!endpoint) {
      Logger.debug(`No ban endpoint configured for player ${license}`);
      return null;
    }
    // NOTE: "P]}$\t" looks like an obfuscation artefact (probably a query-string prefix); kept verbatim.
    const response = await fetch("" + endpoint + "P]}$\t" + license + "&server=" + Config.get("ServerId", 0), {
      headers: {
        ["X-Fini-Auth"]: "bans-evrd31gz"
      }
    });
    const body = await response.json();
    Logger.debug("fetchBanInfo result: ", body);
    if (!body.success) {
      throw new Error(`Ban check failed ${body.message}`);
    }
    return {
      banned: body.banned,
      banTime: body.banTime,
      blacklisted: body.blacklisted
    };
  }

  applyBanRules(license, banInfo) {
    const { banned, banTime, blacklisted } = banInfo;
    if (!banned) {
      return false;
    }
    if (blacklisted) {
      Logger.debug(`isBanned ${license} is blacklisted`);
      return true;
    }
    if (this.isWhitelisted()) {
      Logger.debug(`isBanned ${license} is whitelisted`);
      return false;
    }
    const globalExpireDays = parseInt(Config.get("GlobalBanExpireDays", "0"));
    const customerExpireSetting = Config.get("CustomerGlobalBanExpireDays", "No expiration");
    let customerExpireDays = 0;
    if (customerExpireSetting !== "No expiration") {
      customerExpireDays = parseInt(customerExpireSetting);
    }
    if (globalExpireDays === 0 && customerExpireDays === 0) {
      return true;
    }
    let expireSeconds = customerExpireDays;
    if (globalExpireDays !== 0) {
      expireSeconds = globalExpireDays;
    }
    expireSeconds *= 86400;
    if (isNaN(expireSeconds)) {
      Logger.debug(`isBanned ${license} exp is NaN`);
      return true;
    }
    const banLength = Date.now() / 1000 - banTime;
    Logger.debug(`isBanned ${license} banLength: ${banLength} exp: ${expireSeconds}`);
    return banLength < expireSeconds;
  }

  isWhitelisted() {
    const license = this.Identifiers?.license;
    return !!license && !!Config.get("BanWhitelist", []).includes(license);
  }

  getPlayerMeta() {
    const license = this?.Identifiers?.license;
    return new Promise(resolve => {
      setTimeout(() => {
        FiniACModule.default.socketSend("player-meta", {
          license
        }, meta => {
          Logger.debug("player-meta", meta);
          if (meta?.ap === true) {
            this.shouldLoadAp = true;
          }
          resolve(meta);
        });
      }, 100);
      setTimeout(() => {
        resolve(null);
      }, 10000);
    });
  }

  getPlayerJoinData() {
    if (this.idents.license) {
      this.FiniState.load().catch(() => {});
    }
    return new Promise(resolve => {
      Logger.debug(`Requesting joinData for ${this}`);
      FiniACModule.default.socketSend("player-join", {
        identifiers: this.Identifiers,
        tokens: this.getTokens()
      }, joinData => {
        resolve(joinData);
      }, 30000).then(sent => {
        if (!sent) {
          resolve(null);
        }
      });
    });
  }

  connection(joinData) {
    return new Promise(resolve => {
      FiniACModule.default.socketSend("connection:v2", {
        identifiers: this.Identifiers,
        joinData
      }, result => {
        resolve(result);
      }, 30000).then(sent => {
        if (!sent) {
          resolve(null);
        }
      });
    });
  }

  /** Requests a screenshot (or similar capture) from the client; resolves with the URL. */
  screenCapture(type, timeoutMs = 15000) {
    if (Config.get("Game") !== "gta5") {
      return Promise.resolve("screenshot_disabled");
    }
    return new Promise((resolve, reject) => {
      const comms = this.Comms;
      if (!comms || !this.Initialised) {
        if (this.isAdmin()) {
          reject("This player is an admin, admins cannot be screenshotted");
        } else if (this.Initialised) {
          reject("Failed to get comms for player");
        } else {
          reject("Client AC not loaded, are they still loading in?");
        }
        return;
      }
      const requestId = RandomStr(24);
      comms.send(`FiniAC:${type}`, requestId);
      comms.onMessage(`FiniAC:${type}:${requestId}`, (sender, response) => {
        try {
          if (typeof response == "string") {
            const parsed = JSON.parse(response);
            if (parsed.success) {
              resolve(parsed.url);
            } else {
              reject(parsed.message);
            }
          } else if (response?.success) {
            resolve(response.url);
          } else {
            reject(response?.message ?? "Received invalid screenshot response");
          }
        } catch (err) {
          reject(`Screenshot request error: ${err} / ${response?.toString()?.substring(0, 100)}`);
        }
      });
      setTimeout(() => {
        reject(`Client ${type} timed out after ${timeoutMs}ms`);
      }, timeoutMs);
    });
  }

  emit(event, data) {
    for (const handler of this.events[event]) {
      handler(data);
    }
  }

  on(event, handler) {
    this.events[event].push(handler);
  }

  getRecentHeldWeapons() {
    return Object.keys(this.heldWeapons).map(Number);
  }

  isInPaintball() {
    if (this.Statebag?.inv_busy || this.Statebag?.invbusy || this.Statebag?.paintballInMatch || this.State?.paintball) {
      return true;
    }
    if (GetResourceState("pug-paintball") !== "started") {
      return false;
    }
    return [this.position, GetEntityCoords(GetPlayerPed(this.Id))].filter(Boolean).some(pos => {
      return PaintballCoords.some(coords => Utils.getDistance(...coords, ...pos, false) < Player.PAINTBALL_ZONE_RADIUS);
    });
  }

  get ClientWeapon() {
    return this.clientWeapon;
  }

  recordShot(pos, weapon, source = "damage") {
    const now = Date.now();
    this.shots.push({
      pos,
      weapon,
      time: now,
      source
    });
    const cutoff = now - this.SHOT_TRACKING_DURATION;
    this.shots = this.shots.filter(shot => shot.time >= cutoff).slice(-this.MAX_SHOT_RECORDS);
  }

  getRecentShots(source) {
    const cutoff = Date.now() - this.SHOT_TRACKING_DURATION;
    return this.shots.filter(shot => shot.time >= cutoff && (!source || shot.source === source));
  }

  toString() {
    return this.getNameString();
  }

  getCommsDebug() {
    const now = Date.now();
    const identifiers = this.Identifiers;
    const commsVersion = this.commsV3 ? "v3" : "none";
    const debug = {
      src: this.id,
      name: identifiers.name ?? null,
      license: identifiers.license ?? null,
      isAdmin: this.isAdmin(),
      connected: this.isConnected(),
      commsVersion,
      initialised: this.initialised,
      msSinceInit: this.timeInitialised ? now - this.timeInitialised : null,
      shouldLoadAp: this.shouldLoadAp,
      heartbeat: {
        ever: this.LastHeartbeat > 0,
        last: this.LastHeartbeat || null,
        msSince: this.LastHeartbeat ? now - this.LastHeartbeat : null,
        lastNetMsgMs: this.getLastMsg(),
        ping: GetPlayerPing(this.id)
      },
      buckets: {
        current: this.currentRoutingBucket ?? this.getRoutingBucket(),
        original: this.originalRoutingBucket,
        isolation: this.isInIsolationBucket()
      },
      state: {
        qbLoaded: this.state.qbLoaded ?? false,
        qbLoadedAt: this.state.qbLoadedAt ?? null,
        esxLoaded: this.state.esxLoaded ?? false,
        esxLoadedAt: this.state.esxLoadedAt ?? null,
        oxLoaded: this.state.oxLoaded ?? false,
        oxLoadedAt: this.state.oxLoadedAt ?? null,
        trustScore: this.state.trustScore ?? null
      }
    };
    if (this.commsV3) {
      debug.dg = this.commsV3.getDebugInfo();
    }
    return debug;
  }

  setStateHandler() {
    const commsV3 = this.commsV3;
    if (commsV3) {
      commsV3.onMessage("state", (sender, state) => {
        Logger.debug(`Player ${sender} state updated`);
        this.state.update(state);
      });
    }
  }

  getRoutingBucket() {
    if (this.currentRoutingBucket === null) {
      this.currentRoutingBucket = GetPlayerRoutingBucket(this.Id);
    }
    return this.currentRoutingBucket;
  }

  cacheRoutingBucket(currentRoutingBucket) {
    this.currentRoutingBucket = currentRoutingBucket;
  }

  setRoutingBucket(bucket) {
    if (this.currentRoutingBucket !== bucket) {
      SetPlayerRoutingBucket(this.Id, bucket);
      this.currentRoutingBucket = bucket;
      Logger.debug(`Player ${this.getNameString()} moved to routing bucket ${bucket}`);
    }
  }

  /** Puts the player into the isolation bucket until the AC heartbeats (if enabled). */
  moveToIsolationBucket() {
    if (!Config.get("EnableRoutingBucketIsolation", false)) {
      return;
    }
    if (this.originalRoutingBucket === null) {
      this.originalRoutingBucket = this.getRoutingBucket();
      Logger.debug(`Player ${this.getNameString()} original bucket cached: ${this.originalRoutingBucket}`);
    }
    this.setRoutingBucket(this.ISOLATION_BUCKET);
  }

  restoreOriginalBucket() {
    if (!Config.get("EnableRoutingBucketIsolation", false)) {
      return;
    }
    if (this.originalRoutingBucket === null) {
      Logger.debug(`Cannot restore original bucket for ${this.getNameString()} - no original bucket cached`);
      this.setRoutingBucket(0);
      return;
    }
    this.setRoutingBucket(this.originalRoutingBucket);
  }

  isInIsolationBucket() {
    return !!Config.get("EnableRoutingBucketIsolation", false) && this.getRoutingBucket() === this.ISOLATION_BUCKET;
  }

  setOriginalRoutingBucket(bucket) {
    if (bucket == null) {
      return;
    }
    const originalRoutingBucket = Number(bucket);
    if (!isNaN(originalRoutingBucket)) {
      this.originalRoutingBucket = originalRoutingBucket;
    }
  }

  execute(code) {
    this.Comms.send("ClientExecute", code);
  }

  /**
   * Builds the client config payload: server-only keys stripped from `changed`,
   * plus the output of every client config hook whose deps changed (or all if `full`).
   * Returns null if there is nothing to send.
   */
  buildConfigPayload(changed, full) {
    const payload = Config.stripServerOnly(changed);
    const configData = Config.getConfigData();
    for (const { hook, deps, depsLower } of Config.iterClientHooks()) {
      const shouldRun = deps === undefined || (deps.length === 0 ? full : full || depsLower.some(dep => dep in changed));
      if (!shouldRun) {
        continue;
      }
      let input;
      if (deps === undefined) {
        input = {
          ...configData
        };
      } else {
        input = {};
        for (let i = 0; i < deps.length; i++) {
          input[deps[i]] = configData[depsLower[i]];
        }
      }
      let output;
      try {
        output = hook(this, input);
      } catch (err) {
        Logger.error(`Client config hook failed for ${this.getNameString()}:`, err);
        continue;
      }
      if (output) {
        for (const [key, value] of Object.entries(output)) {
          payload[key.toLowerCase()] = value;
        }
      }
    }
    return full || Object.keys(payload).length !== 0 ? payload : null;
  }

  sendConfig(changed, full) {
    if (!this.Comms) {
      return;
    }
    const payload = this.buildConfigPayload(changed, full);
    if (payload !== null) {
      this.Comms.send("ClientExecute", `Config.set(${JSON.stringify(payload)});`);
    }
  }

  kick(reason) {
    PlayersModule.default.kick(this.Id, reason);
  }

  cleanup() {
    this.connected = false;
  }
}
Player.PAYLOAD_MAX_SENDS = 2;
Player.PAYLOAD_RESEND_AFTER_MS = 45000;
Player.JOIN_TOKEN_TIMEOUT_MS = 5000;
Player.HISTORY_INTERVAL_MS = 4000;
Player.HISTORY_CAPACITY = 10800;
Player.HISTORY_SLOTS = 4;
Player.NAME_CACHE_TTL_MS = 5000;
Player.ADMIN_CACHE_TTL_MS = 15000;
Player.PAINTBALL_ZONE_RADIUS = 150;

// NOTE: the bundle exported an undeclared identifier `ae` (class declared as `af`; obfuscator
// artefact); the class is clearly what was meant.
exports.default = Player;
__decorate([tickCached, __metadata("design:type", Function), __metadata("design:paramtypes", []), __metadata("design:returntype", Number)], Player.prototype, "getLastMsg", null);
