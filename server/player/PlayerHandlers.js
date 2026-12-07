"use strict";

const Config = require("../config/Config").default;
const Logger = require("../util/Logger").default;
const Utils = require("../util/Utils").default;
const { WeaponList } = require("../data/GameData");
// Circular dependencies: referenced through their module objects and resolved lazily.
const PlayersModule = require("./Players");
const ServerACModule = require("../index");
const RemoteStateModule = require("../state/RemoteState");

/** Formats a finite number with one decimal, otherwise "bad". */
const formatNumber = value => "number" == typeof value && Number.isFinite(value) ? value.toFixed(1) : "bad";

/** Formats a 3-component vector, otherwise "bad". */
const formatVector = value => Array.isArray(value) && 3 === value.length ? value.map(formatNumber).join(", ") : "bad";

/**
 * Per-player server-side handlers: client comms messages (heartbeat, launch,
 * NUI devtools, client init fingerprints), kick cleanup, weapon spoofing and
 * suspicious money detection, plus money/shot series tracking.
 */
class PlayerHandlers {
  constructor(player) {
    this.player = player;
    this.seenNonces = new Set();
    this.weaponDetCount = 0;
    this.susMoneyBaseline = null;
    this.lastMoneyAppendAt = 0;
    this.lastMoneyCid = null;
    this.susMoneyCid = null;
    this.lastLaunchReportAt = 0;
    this.setupKickHandler();
    this.setupWeaponSpoofingDetection();
    this.setupHeartbeatHandler();
    this.setupLaunchHandler();
    this.setupSecurityHandlers();
    this.setupFingerprintCollection();
    this.setupSusMoneyDetection();
    this.setupMoneySeries();
  }

  setupMoneySeries() {
    this.player.State.subscribe("money", (oldMoney, money) => {
      if (!Config.get("MoneyTracking", false) || !money) {
        return;
      }
      const license = this.player.Identifiers?.license;
      if (!license) {
        return;
      }
      const cid = "string" == typeof money.cid && money.cid.length > 0 ? money.cid.slice(0, 64) : null;
      const now = Date.now();
      const interval = Config.get("MoneyTrackingIntervalMs", 300000);
      if (cid === this.lastMoneyCid && now - this.lastMoneyAppendAt < interval) {
        return;
      }
      this.lastMoneyAppendAt = now;
      this.lastMoneyCid = cid;
      this.player.FiniState.append("money", {
        timestamp: now,
        cash: money.cash,
        bank: money.bank
      }, Config.get("MoneyTrackingMaxLength", 1000), cid ?? undefined);
      if (cid) {
        const characterName = "string" == typeof money.name && money.name.length > 0 ? money.name.slice(0, 50) : null;
        this.updateKnownCharacters(license, cid, characterName, now);
      }
    });
  }

  /** Updates the remote `characters:<license>` list (10 most recently played). */
  updateKnownCharacters(license, cid, name, lastPlayed) {
    (async () => {
      try {
        const key = `characters:${license}`;
        const characters = ((await RemoteStateModule.default.get(key)) ?? []).filter(character => character && "string" == typeof character.cid);
        const index = characters.findIndex(character => character.cid === cid);
        if (index >= 0) {
          characters[index] = {
            cid: cid,
            name: name ?? characters[index].name,
            last_played: lastPlayed
          };
        } else {
          characters.push({
            cid: cid,
            name: name,
            last_played: lastPlayed
          });
        }
        characters.sort((a, b) => b.last_played - a.last_played);
        RemoteStateModule.default.update(key, characters.slice(0, 10));
      } catch (err) {
        Logger.debug("updateKnownCharacters failed", err);
      }
    })();
  }

  setupSusMoneyDetection() {
    this.player.State.subscribe("money", (oldMoney, money) => {
      const limit = Config.get("SusMoneyLimit", 0);
      if (limit <= 50000 || !money) {
        return;
      }
      const total = money.cash + money.bank;
      if (0 === total) {
        return;
      }
      const now = Date.now();
      const cid = "string" == typeof money.cid ? money.cid : null;
      if (cid !== this.susMoneyCid) {
        this.susMoneyCid = cid;
        this.susMoneyBaseline = {
          time: now,
          money: total
        };
        return;
      }
      if (!this.susMoneyBaseline) {
        this.susMoneyBaseline = {
          time: now,
          money: total
        };
        return;
      }
      const { time: baselineTime, money: baselineMoney } = this.susMoneyBaseline;
      const moneyDiff = total - baselineMoney;
      const timeDiff = now - baselineTime;
      if (moneyDiff > limit) {
        ServerACModule.default.addClientDetection(this.player.Id, {
          type: 59,
          data: [`startingMoney(${baselineMoney})`, `cash(${money.cash})`, `bank(${money.bank})`, `diff(${moneyDiff})`, `timeDiff(${Math.floor(timeDiff / 1000)}s)`]
        });
        this.susMoneyBaseline = {
          time: now,
          money: total
        };
      } else if (timeDiff > 3600000) {
        this.susMoneyBaseline = {
          time: now,
          money: total
        };
      }
    });
  }

  setupKickHandler() {
    this.player.on("kicked", () => {
      if (Config.get("DeletePlayerEntitiesOnKick", true)) {
        Logger.debug(`Player ${this.player.getNameString()} was kicked, deleting ${this.player.Entities.size} entities`);
        for (const entity of this.player.Entities) {
          const entityId = entity.entityId;
          if (DoesEntityExist(entityId)) {
            DeleteEntity(entityId);
          }
        }
      }
    });
  }

  setupWeaponSpoofingDetection() {
    const unarmedHash = GetHashKey("WEAPON_UNARMED");
    this.player.on("updated", update => {
      const enabled = Config.get("AntiClientWeaponSpoofing", false);
      if (!(enabled && parseInt(enabled))) {
        return;
      }
      if (update?.weapon !== unarmedHash) {
        this.weaponDetCount = 0;
        return;
      }
      const vehicle = GetVehiclePedIsIn(GetPlayerPed(this.player.Id), false);
      if (0 !== vehicle) {
        return;
      }
      const serverWeapon = GetSelectedPedWeapon(GetPlayerPed(this.player.Id));
      if (serverWeapon !== unarmedHash && 0 !== serverWeapon) {
        this.weaponDetCount++;
        if (this.weaponDetCount >= 2) {
          ServerACModule.default.addClientDetection(this.player.Id, {
            type: 56,
            data: ["client_server_mismatch", `client(${WeaponList[update.weapon] || update.weapon})`, `server(${WeaponList[serverWeapon] || serverWeapon})`, `vehicle(${vehicle})`, `enabled(${enabled}, ${typeof enabled})`],
            secret: true
          });
          this.weaponDetCount = 0;
        }
      } else {
        this.weaponDetCount = 0;
      }
    });
  }

  /** Client reports being launched by another player (remote attach). */
  setupLaunchHandler() {
    this.player.Comms.onMessage("launch", (victim, report) => {
      if (!Config.get("AntiRemoteAttach", false) || "number" != typeof report?.attacker) {
        return;
      }
      const now = Date.now();
      if (now - this.lastLaunchReportAt < 10000) {
        return;
      }
      this.lastLaunchReportAt = now;
      const attacker = PlayersModule.default.get(report.attacker);
      if (!attacker || attacker === victim) {
        return;
      }
      const clientDebugData = [`rise(${formatNumber(report.rise)}m)`, `dist(${formatNumber(report.dist)}m)`, `attackerPos(${formatVector(report.attackerPos)})`, `victimPos(${formatVector(report.victimPos)})`, `victimVel(${formatVector(report.victimVel)})`];
      const victimPed = GetPlayerPed(victim.Id);
      const attackerPed = GetPlayerPed(attacker.Id);
      if (!victimPed || !attackerPed || GetEntityAttachedTo(attackerPed) !== victimPed) {
        ServerACModule.default.addClientDetection(victim.Id, {
          type: 101,
          secret: true,
          data: ["unverified", `attacker(${attacker})`],
          debugData: clientDebugData
        });
        return;
      }
      const lastVictimPos = victim.Position;
      const victimCoords = GetEntityCoords(victimPed);
      const attackerCoords = GetEntityCoords(attackerPed);
      const serverRise = lastVictimPos ? victimCoords[2] - lastVictimPos[2] : null;
      const serverDist = Utils.getDistance(...attackerCoords, ...victimCoords, true);
      const confirmed = "number" == typeof report.dist && Math.abs(report.dist - 90) <= 2 && serverDist > 10;
      ServerACModule.default.addClientDetection(attacker.Id, {
        type: 101,
        secret: !confirmed,
        data: [`victim(${victim})`, `rise(${formatNumber(report.rise)}m)`, `dist(${formatNumber(report.dist)}m)`],
        debugData: [`serverRise(${null === serverRise ? "n/a" : formatNumber(serverRise)}m)`, `serverDist(${formatNumber(serverDist)}m)`, `attackerServerPos(${formatVector(attackerCoords)})`, `victimServerPos(${formatVector(victimCoords)})`, ...clientDebugData]
      });
    });
  }

  setupHeartbeatHandler() {
    this.player.Comms.onMessage("heartbeat", (player, heartbeat) => {
      const detections = heartbeat.detections;
      // NOTE: this compares `detections?.length` against null, which is true even when
      // `detections` is undefined (the loop would then throw). Preserved as-is.
      if (detections?.length !== null) {
        for (const detection of detections) {
          const skipScreenshot = "skipped_burst" === detection?.captureStatus || "busy" === detection?.captureStatus || "string" == typeof detection?.screenshot && (detection.screenshot.includes("already_recording") || detection.screenshot.includes("already_requested"));
          ServerACModule.default.addClientDetection(player.Id, detection, !skipScreenshot);
        }
        if (Config.get("EnableHeartbeatVerification", true)) {
          const nonce = heartbeat.nonce;
          if (this.seenNonces.has(nonce)) {
            ServerACModule.default.addClientDetection(this.player.Id, {
              type: 36,
              data: ["Duplicate heartbeat nonce", nonce]
            });
            return;
          }
          this.seenNonces.add(nonce);
          const time = heartbeat.time;
          const timeDiff = GetGameTimer() - time;
          if (timeDiff > 180000 && Config.get("HeartbeatTimerCheck", false)) {
            ServerACModule.default.addClientDetection(this.player.Id, {
              type: 36,
              data: [`Heartbeat time invalid, server/client difference: ${timeDiff}ms`]
            });
          }
        }
        this.player.markHeartbeat();
        this.player.updatePlayer({
          pos: heartbeat?.player?.pos,
          weapon: heartbeat?.player?.weapon
        });
        if (heartbeat.shots?.length) {
          this.handleShots(heartbeat.shots);
        }
      } else {
        Logger.warn(`Empty heartbeat from ${this.player.getNameString()}`);
      }
    });
  }

  /** Appends reported shots (capped per heartbeat) to the player's "shots" series. */
  handleShots(shots) {
    if (!this.player.Identifiers?.license) {
      return;
    }
    const maxLength = Config.get("ShotTrackingMaxLength", 3000);
    const count = Math.min(shots.length, PlayerHandlers.MAX_SHOTS_PER_HEARTBEAT);
    for (let i = 0; i < count; i++) {
      const shot = shots[i];
      if (!shot || !Array.isArray(shot.shooterPos) || !Array.isArray(shot.victimPos)) {
        continue;
      }
      const victimLicense = PlayersModule.default.get(shot.victimServerId)?.Identifiers?.license;
      if (!victimLicense) {
        continue;
      }
      const crosshairDist = shot.crosshairDist;
      const roundedCrosshairDist = "number" == typeof crosshairDist && Number.isFinite(crosshairDist) && crosshairDist >= 0 && crosshairDist <= 2000 ? Math.round(crosshairDist) : null;
      const record = {
        timestamp: shot.timestamp,
        bone: shot.bone,
        weapon: shot.weapon,
        shooterPos: shot.shooterPos,
        victimPos: shot.victimPos,
        distance: Math.round(Utils.getDistance(...shot.shooterPos, ...shot.victimPos, true)),
        victimLicense: victimLicense,
        crosshairDist: roundedCrosshairDist
      };
      this.player.FiniState.append("shots", record, maxLength);
    }
  }

  setupSecurityHandlers() {
    this.player.Comms.onMessage("nuidt", (player, payload) => {
      ServerACModule.default.addLog(player, "connection.log", {
        type: 18,
        debugData: [`phase(${payload?.phase ?? "unknown"})`, `at(${payload?.dtAt ?? "unknown"})`]
      });
      PlayersModule.default.kick(player.Id, "NUI DevTools are not allowed on this server.");
    });
  }

  setupFingerprintCollection() {
    this.player.Comms.onMessage("clientinit", async (player, payload) => {
      const license = this.player.Identifiers?.license;
      if (!license) {
        Logger.debug("Invalid license, skipping fingerprints");
        return;
      }
      const nuiPrinting = Config.get("NuiPrinting", false);
      const fingerprints = {
        session: payload?.sess,
        nuifp: nuiPrinting ? payload?.fp : undefined,
        timings: payload?.timings ? JSON.stringify(payload.timings) : undefined
      };
      Logger.debug(`Sent fingerprints for ${license}`);
      await PlayersModule.default.sendFingerprints(this.player, fingerprints);
    });
  }
}

PlayerHandlers.MAX_SHOTS_PER_HEARTBEAT = 512;
exports.default = PlayerHandlers;
