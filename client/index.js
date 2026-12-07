"use strict";

/**
 * FiniAC client entry point.
 *
 * Defines the ClientAC class (exposed as `globalThis.ClientAC`) which wires
 * up every client-side check, captures screenshots/clips through the NUI
 * page, and batches detections into a periodic heartbeat to the server.
 */

require("./natives/NativePolyfills"); // native polyfills (side effects only)
const Config = require("./config/Config").default;
const { RandomStr, Wait, calculateSizeDifference, GetDistance } = require("./util/Utils");
const { ClientEP } = require("./security/ClientEP");
const { WeaponHashToName, WeaponDamageSettings } = require("./data/Weapons");
const { GetSetting, SetSetting } = require("./natives/Natives");
const ClientHooks = require("./hooks/ClientHooks").default;
const { isMountedOrInVehicle, getRunningAnimpostFxs, getExpensivePedActiveTasks } = require("./util/PedHelpers");
const MessageChannel = require("./net/MessageChannel").default;
const { createSubscribable } = require("./state/Subscribable");
const Scheduler = require("./util/Scheduler").default;
const { fetchNui, initNui } = require("./nui/Nui");
const { clientState } = require("./state/ClientState");
const { initMoneyTracker } = require("./state/MoneyTracker");
const { aimbotDetection, passiveAimbotDetection, disableControllerAimLock } = require("./checks/AimbotDetection");
const { antiSilentAim } = require("./checks/AntiSilentAim");
const { nativeHookDetection } = require("./checks/NativeHookDetection");
const { nativeVarianceDetection } = require("./checks/NativeVarianceDetection");
const { antiNoclip } = require("./checks/AntiNoclip");
const { antiNoclipV2 } = require("./checks/AntiNoclipV2");
const { antiNoclipV3 } = require("./checks/AntiNoclipV3");
const { antiFreecamV2 } = require("./checks/AntiFreecamV2");
const { antiFreecamV5 } = require("./checks/AntiFreecamV5");
const { antiFreecamV6 } = require("./checks/AntiFreecamV6");
const { antiFreecamV7 } = require("./checks/AntiFreecamV7");
const { attachSanitization } = require("./checks/AttachSanitization");
const { antiLaunch } = require("./checks/AntiLaunch");
const { antiVehicleHijack } = require("./checks/AntiVehicleHijack");
const { initEvents, onPlayerDied, onPlayerKilled, onPlayerSpawned } = require("./events/GameEvents");
const { initShotTracking, drainShots } = require("./checks/ShotTracking");
const { initShotEvents } = require("./events/ShotEvents");
const { initShotState } = require("./state/ShotState");
const { spoofedWeaponDetection } = require("./checks/SpoofedWeaponDetection");
const { menuDetection } = require("./checks/MenuDetection");
const { antiTxEvents } = require("./checks/AntiTxEvents");

const formatCoords = (coords, digits) => coords.map((c) => c.toFixed(digits));

/**
 * Client-side anti-cheat controller.
 *
 * NOTE: in the obfuscated bundle the class was declared under one name while
 * `exports.default` / `globalThis.ClientAC` referenced another, unbound name;
 * unified here as `ClientAC`.
 */
class ClientAC {
  constructor() {
    this.detectionsList = [];
    this.lastSpawnTime = 0;
    this.lastDeathTime = 0;
    this.isLoggedIn = false;
    this.locallyWhitelistedWeapons = [];
    this.capturedUrls = [];
    this.state = createSubscribable({});
    this.timeInitialised = 0;
    this.clipInProgress = false;
    this.lastClipTime = Date.now();

    // The bootstrap hands over comms functions through two one-shot globals;
    // the first hand-over triggers initialisation().
    let firstInit = true;
    on("FiniAC:ResetFuncs", (sendMessageKey, onMessageKey) => {
      const globalObject = global;
      const sendMessage = globalObject[sendMessageKey];
      const onMessage = globalObject[onMessageKey];
      if (sendMessage && onMessage) {
        this.sendMessage = sendMessage;
        this.onMessage = onMessage;
        this.comms = new MessageChannel(sendMessage, onMessage);
        globalObject[sendMessageKey] = undefined;
        globalObject[onMessageKey] = undefined;
        if (firstInit) {
          this.initialisation();
          firstInit = false;
        }
      }
    });

    let rewindEnabled = Config.get("RewindRecording", false);
    Config.setHook("rewind", (entry) => {
      if (entry.name.toLowerCase() === "rewindrecording") {
        if (!rewindEnabled && entry.value === true) {
          fetchNui("RewindEnable").catch(() => {});
          rewindEnabled = true;
        }
      }
    });

    initNui({
      onFailure: (reason, details) => {
        this.pushDetection({
          type: 13,
          data: ["NUI"],
          debugData: [reason, JSON.stringify(details)],
        });
      },
      onDevTools: (info) => this.sendMessage("nuidt", info),
      constantRewind: rewindEnabled,
    }).then((result) => {
      if (result) {
        this.sendMessage("clientinit", {
          sess: result.sess,
          fp: result.fp,
          timings: this.getTimings(),
        });
      }
    });

    menuDetection(this);
    this.entityValidation();
    aimbotDetection(this);
    passiveAimbotDetection(this);
    disableControllerAimLock();
    antiSilentAim(this);
    nativeHookDetection(this);
    nativeVarianceDetection(this);
    spoofedWeaponDetection(this);
    antiTxEvents(this);
    if (Config.get("AntiNoclip", false)) {
      antiNoclip(this);
      if (Config.get("Game") === "gta5") {
        antiNoclipV2(this);
      }
      antiNoclipV3(this);
    }
    if (Config.get("AntiSuperJump", true)) {
      this.antiSuperJump();
    }
    if (Config.get("RenderClientIdentifier", true) && Config.get("Game") === "gta5") {
      this.renderClientIdentifier();
    }
    this.antiTp();
    this.antiFreecam();
    this.antiFreecamV4();
    antiFreecamV2(this);
    antiFreecamV5(this);
    antiFreecamV6(this);
    antiFreecamV7(this);
    attachSanitization();
    antiLaunch(this);
    antiVehicleHijack(this);
    console.log("Client Initialised...");

    this.startMainLoop();
  }

  /** Main 4 s loop ("c1"): assorted state checks, then send the heartbeat. */
  startMainLoop() {
    let speedStrikes = 0;
    let freecam3Strikes = 0;
    const reportedDamageValues = new Set();
    const reportedDamageMultipliers = new Set();
    let noHeadshotReported = false;
    let hitboxReported = false;

    Scheduler.schedule("c1", async () => {
      const pedId = PlayerPedId();

      // Spectate
      if (Config.get("AntiSpectate", true) && NetworkIsInSpectatorMode()) {
        if (!this.isPedInWhitelistZone(pedId, "Spectate")) {
          await this.pushDetection({ type: 3 });
        }
      }

      // Invisible
      if (Config.get("AntiInvisible", true)) {
        const entityAlpha = GetEntityAlpha(pedId);
        if ((!IsEntityVisible(pedId) || entityAlpha < 200) && !IsPedFatallyInjured(pedId) && this.isLoggedIn) {
          if (!this.hasRecentlyDiedOrSpawned() && !this.isPedInWhitelistZone(pedId, "InvisiblePed")) {
            await this.pushDetection({ type: 6 });
          }
        }
      }

      // Night / thermal vision
      if (Config.get("AntiVisionModifiers", true) && !IsPedInAnyVehicle(pedId, true) && Config.get("Game") === "gta5") {
        if (GetUsingnightvision()) {
          await this.pushDetection({ type: 4 });
        }
        if (GetUsingseethrough()) {
          await this.pushDetection({ type: 5 });
        }
      }

      // Modified freemode ped hitbox (model dimensions)
      if (Config.get("AntiHitbox", false) && !hitboxReported) {
        const expectedMax = [0.60998106002808, 0.25000002980232, 0.94499999284744];
        const expectedMin = [-0.60951751470566, -0.25000002980232, -1.2999999523163];
        const models = ["mp_m_freemode_01", "mp_f_freemode_01"].map((name) => GetHashKey(name));
        const deadline = Date.now() + 1000;
        for (const model of models) {
          RequestModel(model);
          while (!HasModelLoaded(model) && Date.now() < deadline) {
            await Wait(0);
          }
          if (!HasModelLoaded(model)) {
            continue;
          }
          const [minDim, maxDim] = GetModelDimensions(model);
          const maxDiff = calculateSizeDifference(expectedMax, maxDim);
          const minDiff = calculateSizeDifference(expectedMin, minDim);
          if (maxDiff >= 0.001 || minDiff >= 0.001) {
            await this.pushDetection({
              type: 43,
              data: [`modelHash(${model})`, `min(${minDiff.toFixed(4)})`, `max(${maxDiff.toFixed(4)})`],
            });
            hitboxReported = true;
            break;
          }
        }
      }

      // Speed hack
      {
        const entitySpeed = GetEntitySpeed(pedId);
        const maxSpeed = Config.get("PlayerMaxSpeed", 35) / 3.6;
        if (entitySpeed > maxSpeed && maxSpeed > 0 && !IsPedRagdoll(pedId) && !IsPedFalling(pedId) && !IsPedInParachuteFreeFall(pedId)) {
          const hasMovementTask = [421, 396, 46].some((task) => GetIsTaskActive(pedId, task));
          if (
            !(
              isMountedOrInVehicle(pedId) ||
              IsPedJumpingOutOfVehicle(pedId) ||
              IsPedPerformingMeleeAction(pedId) ||
              hasMovementTask ||
              this.isNearVehicle(pedId) ||
              this.isNearBoat(pedId) ||
              this.isPedUnderground(pedId)
            )
          ) {
            speedStrikes++;
            if (speedStrikes > 2) {
              await this.pushDetection({
                type: 17,
                data: [`${Math.round(3.6 * entitySpeed)}km/h`],
              });
              speedStrikes = 0;
            }
          }
        }
      }

      // God mode
      if (Config.get("AntiGodMode", true) && !this.isPedInWhitelistZone(pedId, "GodModePed")) {
        if ((GetPlayerInvincible(PlayerId()) || GetPlayerInvincible_2(PlayerId())) && this.isLoggedIn && GetRenderingCam() == -1) {
          await this.pushDetection({
            type: 7,
            data: ["GetPlayerInvincible"],
          });
        }
        if (Config.get("Game") === "gta5") {
          const proofs = GetEntityProofs(pedId).slice(1);
          if (proofs.includes(true)) {
            await this.pushDetection({
              type: 7,
              data: ["GetEntityProofs", JSON.stringify(proofs)],
            });
          }
        }
      }

      // Health / armour above the configured maximum (not awaited)
      const entityHealth = GetEntityHealth(pedId);
      const maxHealth = Config.get("MaxHealth", 200);
      if (maxHealth > 0 && entityHealth > maxHealth) {
        this.pushDetection({
          type: 8,
          data: ["MaxHealth", `health(${entityHealth})`, `maxhealth(${maxHealth})`],
        });
      }
      if (Config.get("Game") === "gta5") {
        const pedArmour = GetPedArmour(pedId);
        const maxArmour = Config.get("MaxArmour", 100);
        if (maxArmour > 0 && pedArmour > maxArmour) {
          this.pushDetection({
            type: 8,
            data: ["MaxArmour", `armour(${pedArmour})`, `maxArmour(${maxArmour})`],
          });
        }
      }

      // Fly hack
      if (
        Config.get("AntiFly", true) &&
        !isMountedOrInVehicle(pedId) &&
        !IsPedFalling(pedId) &&
        !IsEntityDead(pedId) &&
        !IsPedClimbing(pedId) &&
        !IsPedSwimming(pedId) &&
        !IsPedInParachuteFreeFall(pedId) &&
        GetPedParachuteState(pedId) < 1 &&
        this.isLoggedIn &&
        !this.hasRecentlyDiedOrSpawned() &&
        !this.isPedInWhitelistZone(pedId, "FlyHack")
      ) {
        const entityHeightAboveGround = GetEntityHeightAboveGround(pedId);
        const [hasWater] = GetWaterHeight(...GetEntityCoords(pedId));
        if (
          entityHeightAboveGround > Config.get("MaxFlyHeight", 20) &&
          !this.isNearVehicle(pedId) &&
          !this.isPedUnderground(pedId) &&
          !hasWater
        ) {
          await this.pushDetection({
            type: 24,
            data: [`${Math.round(entityHeightAboveGround)}m`],
          });
        }
      }

      // Infinite ammo
      if (Config.get("AntiInfiniteAmmo", true)) {
        SetPedInfiniteAmmoClip(PlayerPedId(), false);
        const selectedPedWeapon = GetSelectedPedWeapon(pedId);
        if (!Config.get("InfiniteAmmoWeaponWhitelist", []).includes(selectedPedWeapon)) {
          const [, ammoInClip] = GetAmmoInClip(pedId, selectedPedWeapon);
          const [, ammoInClip2] = GetAmmoInClip(pedId, selectedPedWeapon);
          const ammoInPedWeapon = GetAmmoInPedWeapon(pedId, selectedPedWeapon);
          const maxAmmo = Config.get("AntiInfiniteAmmoMaxAmmo", 250);
          if ([ammoInClip, ammoInClip2, ammoInPedWeapon].some((ammo) => ammo > maxAmmo)) {
            if (!this.isPedInWhitelistZone(pedId, "InfiniteAmmo")) {
              await this.pushDetection({
                type: 21,
                data: [
                  `weapon(${selectedPedWeapon})`,
                  `ammo(${ammoInClip})`,
                  `totalAmmo(${ammoInPedWeapon})`,
                  `maxAmmo(${ammoInClip2})`,
                ],
              });
            }
          }
        }
      }

      // Freecam v3: gameplay cam too far from an off-screen ped
      if (Config.get("AntiFreecam3", false) && Config.get("Game") === "gta5") {
        if (
          !(
            IsGameplayCamRendering() &&
            GetRenderingCam() == -1 &&
            GetCamAnimCurrentPhase(-1) == 0 &&
            IsFollowPedCamActive() &&
            GetEntityAlpha(pedId) > 200
          ) ||
          NetworkIsInSpectatorMode() ||
          IsPlayerCamControlDisabled() ||
          IsPauseMenuActive() ||
          IsPlayerSwitchInProgress()
        ) {
          freecam3Strikes = 0;
        } else if (IsEntityOnScreen(pedId) || IsPedInAnyVehicle(pedId, true) || IsPedDeadOrDying(pedId) || GetIsTaskActive(pedId, 134)) {
          freecam3Strikes = 0;
        } else {
          const gameplayCamCoord = GetGameplayCamCoord();
          const entityCoords = GetEntityCoords(PlayerPedId());
          const distance = GetDistance(...gameplayCamCoord, ...entityCoords, true);
          const followPedCamViewMode = GetFollowPedCamViewMode();
          let maxDistance = 0;
          if (followPedCamViewMode === 0) {
            maxDistance = 1.5;
          }
          if (followPedCamViewMode === 1) {
            maxDistance = 3;
          }
          if (followPedCamViewMode === 2) {
            maxDistance = 4;
          }
          if ((maxDistance > 0 && distance >= maxDistance) || distance === 0) {
            freecam3Strikes++;
            if (freecam3Strikes >= 3) {
              this.pushDetection({
                type: 63,
                data: [],
                debugData: [
                  `zoom(${followPedCamViewMode})`,
                  `distance(${distance.toFixed(2)}m)`,
                  `pedPos(${formatCoords(entityCoords, 2).join(", ")})`,
                  `camPos(${formatCoords(gameplayCamCoord, 2).join(", ")})`,
                  `anims(${getRunningAnimpostFxs().join(", ")})`,
                  `swimming(${IsPedSwimming(pedId)})`,
                  `tasks(${getExpensivePedActiveTasks(pedId).join(", ")})`,
                ],
                video: true,
              });
              freecam3Strikes = 0;
            }
          }
        }
      }

      // Weapon damage modification
      if (Config.get("AntiWeaponDamageModification", false) && Config.get("Game") === "gta5") {
        const id = PlayerId();
        const pedId2 = PlayerPedId();
        const [hasWeapon, weaponHash] = GetCurrentPedWeapon(pedId2, true);
        if (hasWeapon && weaponHash in WeaponHashToName) {
          const weaponName = WeaponHashToName[weaponHash];
          if (!(weaponHash in Config.get("AntiWeaponDamageModificationWhitelist", {}))) {
            const expected = WeaponDamageSettings[weaponName];
            const playerWeaponDamageModifier = GetPlayerWeaponDamageModifier(id);
            const weaponDamage = GetWeaponDamage(weaponHash, null);
            if (expected.mlti < playerWeaponDamageModifier && !reportedDamageMultipliers.has(weaponHash)) {
              reportedDamageMultipliers.add(weaponHash);
              await this.pushDetection({
                type: 67,
                data: [weaponName, "damage_multiplier", `${playerWeaponDamageModifier}>${expected.mlti}`],
              });
            }
            if (expected.dmg < weaponDamage && !reportedDamageValues.has(weaponHash)) {
              reportedDamageValues.add(weaponHash);
              await this.pushDetection({
                type: 67,
                data: [weaponName, "damage_value", `${weaponDamage}>${expected.dmg}`],
              });
            }
          }
        }
      }

      // Blacklisted weapons (hash -> display name)
      const blacklistedWeapons = Config.get("blacklistedWeapons", []);
      for (const [hashKey, weaponName] of Object.entries(blacklistedWeapons)) {
        const weaponHash = parseInt(hashKey);
        if (HasPedGotWeapon(pedId, weaponHash, false)) {
          if (!this.locallyWhitelistedWeapons.includes(weaponHash) && !this.isPedInWhitelistZone(pedId, "BlacklistedWeapon")) {
            await this.pushDetection({
              type: 20,
              data: ["weapon_in_hand", `weapon(${weaponName})`],
            });
          }
        }
      }

      // Blacklisted texture dictionaries
      const loadedTextures = Config.get("blacklistedTextures", []).filter((dict) => HasStreamedTextureDictLoaded(dict));
      if (loadedTextures.length > 0) {
        await this.pushDetection({
          type: 22,
          data: [...loadedTextures],
        });
      }

      // Voice proximity
      const maxTalkerProximity = Config.get("MaxTalkerProximity", 0);
      if (maxTalkerProximity > 0) {
        const proximity = MumbleGetTalkerProximity(pedId);
        if (proximity > maxTalkerProximity) {
          await this.pushDetection({
            type: 76,
            data: [`proximity(${proximity.toFixed(2)}m)`],
          });
          MumbleSetTalkerProximity(maxTalkerProximity);
        }
      }

      // No-headshot ped config flag (reported once)
      if (Config.get("AntiNoHeadshot", false) && !noHeadshotReported && this.isLoggedIn) {
        if (GetPedConfigFlag(pedId, 2)) {
          await this.pushDetection({
            type: 79,
            data: [],
            debugData: [
              `loggedIn(${this.isLoggedIn})`,
              `lastSpawnTime(${this.lastSpawnTime})`,
              `lastDeathTime(${this.lastDeathTime})`,
              `activeTasks(${getExpensivePedActiveTasks(pedId).join(", ")})`,
            ],
          });
          noHeadshotReported = true;
        }
      }

      this.heartbeat(this.detectionsList);
    }, 4000);
  }

  send(eventName, data) {
    this.comms.sendMessage(eventName, data);
  }

  /** Runs once, after the comms functions were handed over ("FiniAC:ResetFuncs"). */
  initialisation() {
    global.exports("ClientEP", ClientEP);
    Scheduler.schedule("i1", () => {
      global.exports("ClientEP", ClientEP);
    }, 15000);

    this.onMessage("FiniAC:screenshot", async (requestId) => {
      try {
        const url = await this.getScreenshit();
        this.sendMessage(`FiniAC:screenshot:${requestId}`, {
          success: true,
          url,
        });
      } catch (err) {
        this.sendMessage(`FiniAC:screenshot:${requestId}`, {
          success: false,
          message: `Screenshot request failed: ${err.message ?? err}`,
        });
      }
    });

    this.onMessage("FiniAC:video", async (requestId) => {
      try {
        const clip = await this.getVideoClip();
        this.sendMessage(`FiniAC:video:${requestId}`, {
          success: true,
          // NOTE: key "Cho" looks like an obfuscation artefact (probably "url"); kept verbatim.
          Cho: clip,
        });
      } catch (err) {
        this.sendMessage(`FiniAC:video:${requestId}`, {
          success: false,
          message: `Video request failed: ${err.message ?? err}`,
        });
      }
    });

    this.onMessage("FiniAC:stream-request", async (requestId) => {
      try {
        const { result } = await fetchNui("stream-request");
        this.sendMessage(`FiniAC:stream-request:${requestId}`, result);
      } catch (err) {
        this.sendMessage(`FiniAC:stream-request:${requestId}`, {
          success: false,
          message: "Failed to get stream",
        });
      }
    });

    this.onMessage("FiniAC:stream-start", async (requestId, data) => {
      try {
        const { result } = await fetchNui("stream-start", { data });
        this.sendMessage(`FiniAC:stream-start:${requestId}`, result);
      } catch (err) {
        this.sendMessage(`FiniAC:stream-start:${requestId}`, {
          success: false,
          message: "Failed to start stream",
        });
      }
    });

    // Resolve network ids to archetype names, flagging missing/mismatched entities.
    this.onMessage("entityResolution", (entities) => {
      const response = {
        missing: [],
        mismatched: [],
        err: [],
        resolved: {},
      };
      for (const { netId, model } of entities) {
        try {
          if (!NetworkDoesEntityExistWithNetworkId(netId)) {
            response.missing.push(netId);
            continue;
          }
          const entity = NetworkGetEntityFromNetworkId(netId);
          if (model !== GetEntityModel(entity)) {
            response.mismatched.push(netId);
            continue;
          }
          const entityArchetypeName = GetEntityArchetypeName(entity);
          response.resolved[netId] = entityArchetypeName;
        } catch (err) {
          response.err.push(netId);
        }
      }
      this.sendMessage("entityResolution", response);
    });

    initEvents();
    initShotEvents();
    initShotState();
    initShotTracking();
    onPlayerDied(() => {
      this.lastDeathTime = Date.now();
    });
    onPlayerKilled(() => {
      this.lastDeathTime = Date.now();
    });
    onPlayerSpawned(() => {
      setTimeout(() => {
        this.lastSpawnTime = Date.now();
      }, 1000);
    });

    on("FiniAC:WeaponWhitelist", (weapon, callbackEvent = "") => {
      weapon = parseInt(weapon.toString()) ? parseInt(weapon.toString()) : GetHashKey(weapon.toString());
      this.locallyWhitelistedWeapons.push(weapon);
      if (callbackEvent) {
        emit(callbackEvent);
      }
    });

    on(Config.get("PlayerLoadEvent", "playerSpawned"), () => {
      if (this.isLoggedIn) {
        return;
      }
      const loginDelay = Config.get("LoginDelay", 5);
      setTimeout(() => {
        this.isLoggedIn = true;
      }, 1000 * loginDelay);
    });
    if (Config.get("DebugLogs", false)) {
      this.isLoggedIn = true;
    }

    try {
      globalThis.setMaxEventListeners(3000);
      new ClientHooks(this).performWaitHook();
    } catch (err) {}

    clientState.subscribe("hasErr", () => {
      this.pushDetection({
        type: 75,
        data: ["aim_err"],
        secret: true,
      });
    });

    initMoneyTracker();
    clientState.subscribe("money", (previous, money) => {
      this.state.update({ money });
    });
    this.state.subscribeAll((changes) => {
      this.comms.sendMessage("state", changes);
    });

    // Every second: publish active tasks, paintball status and last aim time to the shared state.
    let tick = 0;
    let inPaintball = false;
    Scheduler.schedule("i2", () => {
      const pedId = PlayerPedId();
      tick++;
      const watchedTasks = [97, 134];
      const activeTasks = [];
      for (const task of watchedTasks) {
        if (GetIsTaskActive(pedId, task)) {
          activeTasks.push(task);
        }
      }
      if (tick % 5 == 0) {
        try {
          inPaintball = global.exports.nass_paintball?.inGame() ?? false;
        } catch (err) {}
      }
      const lastAimingAtMs = clientState.lastAimingAtMs;
      this.state.update({
        activeTasks,
        paintball: inPaintball,
        lastAimingAtMs,
      });
    }, 1000);

    // Periodic screenshots for specific licenses.
    const license = Config.get("license", null);
    const screenshotLicenses = Config.get("IntervalScreenshotLicenses", []);
    const screenshotInterval = Config.get("IntervalScreenshotInterval", 600000);
    if (screenshotLicenses.includes(license)) {
      setInterval(async () => {
        try {
          const url = await this.getScreenshotObjectUrl();
          this.capturedUrls.push(url);
        } catch (err) {}
      }, screenshotInterval);
    }

    this.timeInitialised = Date.now();
  }

  /** Super jump: jumps longer than "AntiSuperJumpLength" ms rising more than 2 m (type 19). */
  antiSuperJump() {
    let jumpTicks = 0;
    let jumpHeight = 0;
    let maxJumpHeight = 0;
    let isJumping = false;
    let jumpStartCoords = null;
    let capturePromise = null;
    Scheduler.schedule("d4", async () => {
      const maxJumpLength = Config.get("AntiSuperJumpLength", 400);
      if (maxJumpLength <= 0) {
        return;
      }
      const pedId = PlayerPedId();
      if (IsPedJumping(pedId)) {
        if (!isJumping) {
          isJumping = true;
          jumpStartCoords = GetEntityCoords(pedId);
        }
        const entityCoords = GetEntityCoords(pedId);
        jumpHeight = entityCoords[2] - jumpStartCoords[2];
        jumpTicks++;
        if (10 * jumpTicks > maxJumpLength && jumpHeight > 2) {
          if (!capturePromise) {
            const captureType = this.getCaptureType(19);
            capturePromise = captureType === "screenshot" ? this.getScreenshit() : this.getVideoClip();
          }
          maxJumpHeight = jumpHeight;
        }
      } else if (isJumping) {
        isJumping = false;
        if (maxJumpHeight > 2 && capturePromise) {
          let screenshot;
          try {
            screenshot = await capturePromise;
          } catch (err) {
            screenshot = `Failed to get screenshot: : ${err.message || err}`;
          }
          this.pushDetection({
            type: 19,
            data: [`jumpDuration(${10 * jumpTicks}ms)`, `jumpHeight(${Math.round(maxJumpHeight)}m)`],
            screenshot,
          });
        }
        jumpTicks = 0;
        jumpHeight = 0;
        maxJumpHeight = 0;
        capturePromise = null;
      }
    }, 10);
  }

  /**
   * Waypoint teleport: remembers far-away waypoints and reports reaching one
   * at an average speed above 100 m/s (type 53). Also reports suspicious
   * small-integer waypoint coordinates once each.
   */
  antiTp() {
    let trackedWaypoints = [];
    const reportedInvalidWaypoints = [];
    const fmt = (coords) => coords.map((c) => c.toFixed(2));
    const coordsKey = (coords) => fmt(coords).join(",");

    const getWaypointCoords = () => {
      if (!IsWaypointActive()) {
        return null;
      }
      if (Config.get("Game") === "rdr3") {
        return GetWaypointCoords();
      }
      const firstBlipInfoId = GetFirstBlipInfoId(GetWaypointBlipEnumId());
      return GetBlipCoords(firstBlipInfoId);
    };

    /** Positive integer X < 1000 and Y < 100 (each distinct value reported once). */
    const isInvalidWaypoint = (waypoint) => {
      if (!waypoint) {
        return false;
      }
      const [x, y] = waypoint;
      if (x === 0 || y === 0) {
        return false;
      }
      const key = `${x},${y}`;
      if (reportedInvalidWaypoints.includes(key)) {
        return false;
      }
      const invalid = Number.isInteger(x) && Number.isInteger(y) && x < 1000 && y < 100 && x > 0 && y > 0;
      if (invalid) {
        reportedInvalidWaypoints.push(key);
      }
      return invalid;
    };

    Scheduler.schedule("d5", () => {
      if (!Config.get("AntiWaypointTp", false)) {
        return;
      }
      const pedId = PlayerPedId();
      const entityCoords = GetEntityCoords(pedId);
      const waypoint = getWaypointCoords();
      if (isInvalidWaypoint(waypoint)) {
        this.pushDetection({
          type: 53,
          data: ["invalid_waypoint", `toPos(${entityCoords.join(",")})`, `waypointPos(${waypoint.join(",")})`],
          secret: true,
          video: true,
        });
      }
      if (!waypoint) {
        return;
      }
      const distance = GetDistance(...entityCoords, ...waypoint, false);
      const minDistance = Config.get("AntiWaypointTpDistance", 200);
      const now = Date.now();
      if (distance > minDistance) {
        const key = coordsKey(waypoint);
        if (!trackedWaypoints.some((w) => coordsKey(w.coords) === key)) {
          trackedWaypoints.push({
            coords: waypoint,
            fromPos: entityCoords,
            startDistance: distance,
            time: now,
          });
        }
      }
      trackedWaypoints = trackedWaypoints.filter((w) => now - w.time < 30000);
    }, 500);

    Scheduler.schedule("d6", () => {
      if (!Config.get("AntiWaypointTp", false)) {
        return;
      }
      if (trackedWaypoints.length === 0) {
        return;
      }
      const pedId = PlayerPedId();
      const entityCoords = GetEntityCoords(pedId);
      const now = Date.now();
      for (const waypoint of trackedWaypoints) {
        const distance = GetDistance(...entityCoords, ...waypoint.coords, false);
        if (distance < 20) {
          if (this.isPedInWhitelistZone(pedId, "Teleport")) {
            return;
          }
          const elapsedSeconds = (now - waypoint.time) / 1000;
          if (elapsedSeconds > 0) {
            const avgSpeed = waypoint.startDistance / elapsedSeconds;
            if (avgSpeed > 100) {
              let shouldReport = true;
              if (IsPedInAnyVehicle(pedId, true)) {
                const vehiclePedIsIn = GetVehiclePedIsIn(pedId, false);
                if (NetworkGetEntityOwner(vehiclePedIsIn) != PlayerId()) {
                  shouldReport = false;
                }
              }
              if (shouldReport) {
                const waypointSummary = trackedWaypoints.map((w) => {
                  const ageSeconds = Math.round((now - w.time) / 1000);
                  return `[${fmt(w.coords).join(",")}@${ageSeconds}s,${Math.round(w.startDistance)}m]`;
                });
                this.pushDetection({
                  type: 53,
                  data: [
                    "teleport_to_waypoint",
                    `distance(${Math.round(distance)}m)`,
                    `fromPos(${fmt(waypoint.fromPos).join(",")})`,
                    `toPos(${fmt(entityCoords).join(",")})`,
                  ],
                  debugData: [
                    `fromPos(${fmt(waypoint.fromPos).join(",")})`,
                    `toPos(${fmt(entityCoords).join(",")})`,
                    `waypointPos(${fmt(waypoint.coords).join(",")})`,
                    `distance(${Math.round(waypoint.startDistance)}m)`,
                    `timeElapsed(${elapsedSeconds.toFixed(2)}s)`,
                    `avgSpeed(${Math.round(avgSpeed)}m/s)`,
                    `distToWaypoint(${Math.round(distance)}m)`,
                    `waypoints(${waypointSummary.join(",")})`,
                  ],
                  video: true,
                });
                trackedWaypoints = [];
                break;
              }
            }
          }
        }
      }
    }, 3000);
  }

  /** Freecam v1: rendered cam far from the ped and moving fast (type 10). */
  antiFreecam() {
    let strikes = 0;
    let lastCamCoords = null;
    Scheduler.schedule("d7", async () => {
      if (!Config.get("AntiFreecam", true)) {
        return;
      }
      const pedId = PlayerPedId();
      const finalRenderedCamCoord = GetFinalRenderedCamCoord();
      const entityCoords = GetEntityCoords(pedId);
      const distance = GetDistance(...finalRenderedCamCoord, ...entityCoords, true);
      let maxDistance = 15;
      if (isMountedOrInVehicle(pedId) || IsCinematicCamRendering()) {
        maxDistance = 40;
        const vehiclePedIsIn = GetVehiclePedIsIn(pedId, false);
        if (vehiclePedIsIn !== 0 && IsThisModelABoat(GetEntityModel(vehiclePedIsIn))) {
          maxDistance = 70;
        }
      }
      if (distance > maxDistance && !IsEntityDead(pedId) && this.isLoggedIn) {
        if (!this.isPedInWhitelistZone(pedId, "Freecam")) {
          const previousCamCoords = lastCamCoords;
          lastCamCoords = finalRenderedCamCoord;
          if (!previousCamCoords) {
            return;
          }
          const camSpeedKmh = 3.6 * GetDistance(...previousCamCoords, ...finalRenderedCamCoord, true);
          if (camSpeedKmh > Config.get("AntiFreecamSpeedThreshold", 50)) {
            strikes++;
            if (strikes >= 2) {
              strikes = 0;
              await this.pushDetection({
                type: 10,
                data: [`distance(${Math.round(distance)}m)`, `speed(${camSpeedKmh.toFixed(1)}km/h)`],
              });
            }
          }
        }
      } else {
        strikes = 0;
      }
    }, 1000);
  }

  /** Freecam v4: camera rotates while its position is perfectly static (type 73). */
  antiFreecamV4() {
    let lastCamCoords = null;
    let lastCamRot = null;
    let strikes = 0;
    const objectWeaponHash = GetHashKey("OBJECT");
    Scheduler.schedule("d8", () => {
      if (!Config.get("AntiFreecam4", true)) {
        return;
      }
      const pedId = PlayerPedId();
      const selectedPedWeapon = GetSelectedPedWeapon(pedId);
      if (
        !IsGameplayCamRendering() ||
        IsGameplayCamShaking() ||
        GetFollowPedCamViewMode() === 4 ||
        GetIsTaskActive(pedId, 200) ||
        selectedPedWeapon == objectWeaponHash ||
        IsEntityPlayingAnim(pedId, "cellphone@self", "selfie", 3)
      ) {
        return;
      }
      const finalRenderedCamCoord = GetFinalRenderedCamCoord();
      const finalRenderedCamRot = GetFinalRenderedCamRot();
      let coordinateChange = 0;
      let rotationChange = 0;
      if (lastCamCoords !== null && lastCamRot !== null) {
        const dx = finalRenderedCamCoord[0] - lastCamCoords[0];
        const dy = finalRenderedCamCoord[1] - lastCamCoords[1];
        const dz = finalRenderedCamCoord[2] - lastCamCoords[2];
        coordinateChange = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const dPitch = finalRenderedCamRot[0] - lastCamRot[0];
        const dRoll = finalRenderedCamRot[1] - lastCamRot[1];
        const dYaw = finalRenderedCamRot[2] - lastCamRot[2];
        rotationChange = Math.sqrt(dPitch * dPitch + dRoll * dRoll + dYaw * dYaw);
        let rotationThreshold = 7;
        const renderingCam = GetRenderingCam();
        if (renderingCam !== -1) {
          rotationThreshold = 25;
        }
        let lbPhoneOpen = false;
        try {
          if (GetResourceState("lb-phone") === "started") {
            lbPhoneOpen = !!global.exports["lb-phone"]?.IsOpen();
          }
        } catch (err) {
          lbPhoneOpen = false;
        }
        let roadPhoneOpen = false;
        try {
          if (GetResourceState("roadphone") === "started") {
            roadPhoneOpen = !!global.exports.roadphone?.isPhoneOpen();
          }
        } catch (err) {
          roadPhoneOpen = false;
        }
        if (
          rotationChange > rotationThreshold &&
          rotationChange < 360 - rotationThreshold &&
          coordinateChange === 0 &&
          !lbPhoneOpen &&
          !roadPhoneOpen
        ) {
          strikes++;
          if (strikes >= 5) {
            const animpostFxs = getRunningAnimpostFxs();
            const selectedPedWeapon2 = GetSelectedPedWeapon(pedId);
            this.pushDetection({
              type: 73,
              data: [],
              debugData: [
                `rotationChange(${rotationChange.toFixed(2)})`,
                `coordinateChange(${coordinateChange.toFixed(2)})`,
                `renderingCam(${renderingCam})`,
                `weapon(${selectedPedWeapon2})`,
                `anims(${animpostFxs.join(", ")})`,
                `tasks(${getExpensivePedActiveTasks(pedId).join(", ")})`,
                `lb(${lbPhoneOpen})`,
              ],
              secret: true,
              video: true,
            });
            strikes = 0;
          }
        }
      }
      lastCamCoords = finalRenderedCamCoord;
      lastCamRot = finalRenderedCamRot;
    }, 1000);
  }

  /**
   * GTA5 only, "AntiClientVehicleSpawner": inspects each new vehicle once and
   * reports (type 80) nearby vehicles owned by us whose creating script is
   * empty, "startup"/"scr_*", or a missing resource.
   */
  entityValidation() {
    if (Config.get("Game") !== "gta5") {
      return;
    }
    const validResources = {};
    const seenVehicles = new Set();
    Scheduler.schedule("d10", async () => {
      if (!Config.get("AntiClientVehicleSpawner", false)) {
        return;
      }
      const gamePool = GetGamePool("CVehicle");
      for (const vehicle of gamePool) {
        if (seenVehicles.has(vehicle)) {
          continue;
        }
        seenVehicles.add(vehicle);
        const [resource] = GetEntityScript(vehicle);
        if (resource === null) {
          continue;
        }
        if (resource === 0) {
          continue;
        }
        let reason = null;
        if (resource === "") {
          reason = "no-owner";
        } else if ([/startup/, /scr_.*/].some((pattern) => pattern.test(resource))) {
          reason = "bad-owner";
        } else {
          if (resource in validResources) {
            continue;
          }
          if (GetResourceState(resource) === "missing") {
            reason = "missing-owner";
          } else {
            validResources[resource] = true;
          }
        }
        if (reason) {
          const entityCoords = GetEntityCoords(vehicle);
          const playerCoords = GetEntityCoords(PlayerPedId());
          const distance = GetDistance(...entityCoords, ...playerCoords, true);
          if (distance > 100) {
            continue;
          }
          const entityScript = GetEntityScript(vehicle);
          const entityOwner = NetworkGetEntityOwner(vehicle);
          const id = PlayerId();
          const ownerServerId = GetPlayerServerId(entityOwner);
          const playerServerId = GetPlayerServerId(id);
          if (ownerServerId === playerServerId) {
            const entityModel = GetEntityModel(vehicle);
            const isLocal = !!NetworkGetEntityIsLocal(vehicle);
            const entityArchetypeName = GetEntityArchetypeName(vehicle);
            const entityPopulationType = GetEntityPopulationType(vehicle);
            const entityType = GetEntityType(vehicle);
            const isNetworked = NetworkGetEntityIsNetworked(vehicle);
            const entityVelocity = GetEntityVelocity(vehicle);
            const netScriptId = NetworkGetEntityNetScriptId(vehicle);
            const driver = GetPedInVehicleSeat(vehicle, -1);
            const vehicleType = GetVehicleType(vehicle);
            let driverTasks = [];
            let scriptTaskStatus = 0;
            if (driver) {
              scriptTaskStatus = GetScriptTaskStatus(driver, 1435919172);
              driverTasks = getExpensivePedActiveTasks(driver);
            }
            await this.pushDetection({
              type: 80,
              data: [`hash(${entityModel})`],
              debugData: [
                reason,
                `name(${entityArchetypeName})`,
                `isLocal(${isLocal})`,
                `playerId(${id})`,
                `owner(${entityOwner})`,
                `hash(${entityModel})`,
                `resource(${resource})`,
                `newResource(${entityScript})`,
                `popType(${entityPopulationType})`,
                `type(${entityType})`,
                `vehicleType(${vehicleType})`,
                `isNetworked(${isNetworked})`,
                `ownerServerId(${ownerServerId})`,
                `playerServerId(${playerServerId})`,
                `entityId(${vehicle})`,
                `velocity(${formatCoords(entityVelocity, 1).join(", ")})`,
                `driverTasks(${driverTasks.join(", ")})`,
                `scriptTaskStatus(${scriptTaskStatus})`,
                `position(${formatCoords(entityCoords, 1).join(", ")})`,
                `playerPos(${formatCoords(playerCoords, 1).join(", ")})`,
                `distance(${distance.toFixed(1)}m)`,
                `netScriptId(${netScriptId})`,
              ],
            });
          }
        }
      }
    }, 5000);
  }

  /** Periodically draws the last 10 chars of the license at a random screen edge (faint watermark). */
  renderClientIdentifier() {
    const positions = [
      [0.01, 0.01], [0.01, 0.03], [0.01, 0.05], [0.01, 0.99],
      [0.97, 0.01], [0.97, 0.03], [0.97, 0.05], [0.97, 0.07], [0.97, 0.95], [0.97, 0.97], [0.97, 0.99],
      [0.2, 0.001], [0.3, 0.001], [0.4, 0.001], [0.5, 0.001], [0.6, 0.001], [0.7, 0.001], [0.8, 0.001],
      [0.2, 0.99], [0.3, 0.99], [0.4, 0.99], [0.5, 0.99], [0.6, 0.99], [0.7, 0.99], [0.8, 0.99],
    ];
    const showIdentifier = () => {
      const displayMs = 15000 * Math.random() + 10000;
      const pauseMs = 2 * displayMs;
      const license = Config.get("license");
      if (!license) {
        return;
      }
      const identifier = license.substring(license.length - 10);
      const position = positions[Math.floor(Math.random() * positions.length)];
      this.renderText(identifier, position[0], position[1], displayMs, [255, 255, 255, 80], 0.15);
      setTimeout(() => {
        showIdentifier();
      }, displayMs + pauseMs);
    };
    showIdentifier();
  }

  /** True when no ground is found below the ped (probe starts 0.5 below its coords). */
  isPedUnderground(ped) {
    const entityCoords = GetEntityCoords(ped);
    const [groundFound] = GetGroundZFor_3dCoord(entityCoords[0], entityCoords[1], entityCoords[2] - 0.5, false);
    return !groundFound;
  }

  hasRecentlyDiedOrSpawned() {
    return new Date().getTime() - Math.max(this.lastDeathTime, this.lastSpawnTime) < 5000;
  }

  isNearVehicle(ped, radius = 8) {
    const gamePool = GetGamePool("CVehicle");
    const entityCoords = GetEntityCoords(ped);
    return gamePool.some((vehicle) => {
      const vehicleCoords = GetEntityCoords(vehicle);
      return GetDistance(...entityCoords, ...vehicleCoords, true) < radius;
    });
  }

  isNearBoat(ped, radius = 25) {
    const gamePool = GetGamePool("CVehicle");
    const entityCoords = GetEntityCoords(ped);
    return gamePool.some((vehicle) => {
      if (!IsThisModelABoat(GetEntityModel(vehicle))) {
        return false;
      }
      const vehicleCoords = GetEntityCoords(vehicle);
      return GetDistance(...entityCoords, ...vehicleCoords, true) < radius;
    });
  }

  /** True if the ped is inside a "DetectionWhitelistSettings" zone that whitelists `detection`. */
  isPedInWhitelistZone(ped, detection) {
    try {
      const entityCoords = GetEntityCoords(ped);
      return Config.get("DetectionWhitelistSettings", []).some((zone) => {
        if (!zone.whitelist.includes(detection)) {
          return false;
        }
        const position = zone.position;
        return GetDistance(...entityCoords, ...position, true) < zone.radius;
      });
    } catch (err) {
      return false;
    }
  }

  /** Send queued detections (and tracked shots) to the server and clear the queue. */
  heartbeat(detections) {
    const pedId = PlayerPedId();
    const shots = drainShots();
    const payload = Object.assign(
      {
        player: {
          pos: GetEntityCoords(pedId).map(Math.round),
          weapon: GetSelectedPedWeapon(pedId),
        },
        detections,
        time: GetNetworkTime(),
        nonce: RandomStr(24),
      },
      shots.length ? { shots } : {}
    );
    this.sendMessage("heartbeat", payload);
    this.detectionsList = [];
  }

  /** Configured capture type for a detection type ("screenshot" by default). */
  getCaptureType(detectionType) {
    const captureTypes = Config.get("DetectionScreenCaptureTypes", {});
    let captureType = "screenshot";
    if (detectionType in captureTypes) {
      captureType = captureTypes[detectionType];
    }
    return captureType;
  }

  /**
   * Queue a detection for the next heartbeat, attaching a screenshot or
   * video clip (GTA5 only) unless the type is bypassed, already queued in
   * this batch, or the detection already carries a screenshot.
   */
  async pushDetection(detection) {
    if (Config.get("BypassedDetections", []).includes(detection.type)) {
      this.detectionsList.push(
        Object.assign(Object.assign({}, detection), {
          screenshot: undefined,
          captureStatus: "bypassed",
        })
      );
      return;
    }
    const existing = this.detectionsList.find((d) => d.type == detection.type);
    if (existing) {
      this.detectionsList.push(
        Object.assign(Object.assign({}, detection), {
          screenshot: undefined,
          captureStatus: "skipped_burst",
          captureOn: existing.captureOn,
        })
      );
      return;
    }
    if (detection.screenshot || Config.get("Game") !== "gta5") {
      this.detectionsList.push(detection);
      return;
    }
    detection.captureOn = new Date().toISOString();
    let captureType = this.getCaptureType(detection.type);
    if (detection.video) {
      captureType = "video";
    }
    if (captureType === "video" && this.clipInProgress) {
      try {
        detection.screenshot = await this.getScreenshit();
      } catch (err) {
        detection.captureStatus = "busy";
      }
      this.detectionsList.push(detection);
    } else {
      try {
        detection.screenshot = captureType == "video" ? await this.getVideoClip() : await this.getScreenshit();
      } catch (err) {
        detection.captureStatus = "failed";
        detection.captureError = err?.message ?? String(err);
      }
      this.detectionsList.push(detection);
    }
  }

  getUploadUrl() {
    return `${Config.get("ScreenshotIngestUrl", "https://ss.fini.dev/upload/")}?serverid=${Config.get("ServerId", 0)}&auth=${Config.get("ScreenshotToken", "")}`;
  }

  /** Capture a screenshot through the NUI page and upload it; resolves with the URL. */
  getScreenshit() {
    return new Promise((resolve, reject) => {
      if (Config.get("LogCountExeeded", false)) {
        return reject("Log count exceeded");
      }
      const uploadUrl = this.getUploadUrl();
      fetchNui("SSUpload", { url: uploadUrl })
        .then((response) => resolve(response.url))
        .catch((err) => {
          // NOTE: original was `"..." + err.message || 0`; the `|| 0` can never apply.
          reject(`Failed to get screenshot: ${err.message}`);
        });
      setTimeout(() => {
        reject("Failed to get screenshot: timed out");
      }, 15000);
    });
  }

  /** Capture a screenshot kept in the NUI page; resolves with an object URL. */
  getScreenshotObjectUrl() {
    return new Promise((resolve, reject) => {
      if (Config.get("LogCountExeeded", false)) {
        return reject("Log count exceeded");
      }
      fetchNui("SSStore")
        .then((response) => resolve(response.url))
        .catch((err) => reject(`Failed to capture screenshot: ${err.message || err}`));
      setTimeout(() => {
        reject("Failed to capture screenshot: timed out");
      }, 15000);
    });
  }

  /** Record a video clip (rewind buffer if enabled, else a live 7 s clip); one at a time. */
  async getVideoClip() {
    if (Config.get("LogCountExeeded", false)) {
      throw "Log count exceeded";
    }
    if (this.clipInProgress) {
      throw `already_recording (${Date.now() - this.lastClipTime}ms ago)`;
    }
    this.clipInProgress = true;
    this.lastClipTime = Date.now();
    try {
      if (Config.get("RewindRecording", false)) {
        try {
          return await this.fetchRewindClip();
        } catch (err) {}
      }
      return await this.fetchLiveClip();
    } finally {
      this.clipInProgress = false;
    }
  }

  fetchRewindClip() {
    return new Promise((resolve, reject) => {
      let settled = false;
      const fail = (reason) => {
        if (!settled) {
          settled = true;
          reject(reason);
        }
      };
      const uploadUrl = this.getUploadUrl();
      fetchNui("GetRewindClip", { uploadUrl })
        .then((response) => {
          if (response?.rewindUnavailable) {
            fail(`rewind_unavailable: ${response.message ?? "unknown"}`);
          } else if (response?.url) {
            const url = response.url;
            if (!settled) {
              settled = true;
              resolve(url);
            }
          } else {
            fail("rewind_no_url");
          }
        })
        .catch((err) => fail(`rewind_failed: ${err.message || err}`));
      setTimeout(() => fail("rewind_timeout"), 25000);
    });
  }

  fetchLiveClip() {
    return new Promise((resolve, reject) => {
      let settled = false;
      const fail = (reason) => {
        if (!settled) {
          settled = true;
          reject(reason);
        }
      };
      const uploadUrl = this.getUploadUrl();
      fetchNui("GetClip", {
        duration: 7000,
        uploadUrl,
      })
        .then((response) => {
          const url = response.url;
          if (!settled) {
            settled = true;
            resolve(url);
          }
        })
        .catch((err) => fail(`Failed to get video clip: ${err.message || err}`));
      setTimeout(() => fail("Failed to get video clip: timed out"), 30000);
    });
  }

  /** Upload an image data URI through the NUI page; resolves with the hosted URL. */
  uploadScreenshotData(imageUri) {
    return new Promise((resolve, reject) => {
      if (Config.get("LogCountExeeded", false)) {
        return reject("Log count exceeded");
      }
      const callbackUrl = RandomStr(24);
      SendNUIMessage({
        callbackUrl,
        type: "FiniAC:SSSend",
        url: this.getUploadUrl(),
        field: "screenshot",
        imageUri,
      });
      RegisterRawNuiCallback(callbackUrl, (request, respond) => {
        respond({ success: true });
        try {
          const body = JSON.parse(request.body);
          resolve(body.url);
        } catch (err) {
          reject(err.message);
        }
      });
      setTimeout(() => {
        reject("Failed to upload screenshot: timed out");
      }, 15000);
    });
  }

  /** Draw text every frame for `durationMs` (not on RDR3). */
  renderText(text, x, y, durationMs, colour = [255, 255, 255, 255], scale = 0.25) {
    if (Config.get("Game") !== "rdr3") {
      Scheduler.schedule(
        "rt",
        () => {
          SetTextFont(0);
          SetTextScale(scale, scale);
          SetTextColour(...colour);
          SetTextOutline();
          BeginTextCommandDisplayText("STRING");
          AddTextComponentSubstringPlayerName(text);
          EndTextCommandDisplayText(x, y);
        },
        0,
        durationMs
      );
    }
  }

  /**
   * Persistent client markers stored in game settings 940/941:
   * first-seen timestamp and a random id (created on first use).
   */
  getTimings() {
    if (!Config.get("ReportTimings", true)) {
      return null;
    }
    try {
      let firstSeen = GetSetting(940);
      let randomId = GetSetting(941);
      if (!firstSeen) {
        const nowSeconds = Math.floor(Date.now() / 1000);
        SetSetting(940, nowSeconds);
        firstSeen = nowSeconds;
      }
      if (!randomId) {
        const id = Math.floor(2000000000 * Math.random());
        SetSetting(941, id);
        randomId = id;
      }
      return [firstSeen, randomId];
    } catch (err) {
      return null;
    }
  }
}

exports.default = ClientAC;
globalThis.ClientAC = ClientAC;
globalThis.Config = Config;
