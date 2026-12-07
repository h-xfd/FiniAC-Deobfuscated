"use strict";

// NOTE: the bundle's __importDefault helper in this module wrapped non-ES
// modules under the key "l*}g{{." instead of "default" (obfuscation
// artefact). Both imports are ES modules, so plain `.default` is equivalent.
const Scheduler = require("../util/Scheduler").default;
const Config = require("../config/Config").default;
const { clientState } = require("../state/ClientState");
const { isMountedOrInVehicle } = require("../util/PedHelpers");
const Natives = require("../natives/Natives");
const { SampleStats } = require("../util/SampleStats");

/** Look (mouse X/Y) control ids per game. */
const LOOK_CONTROLS = {
  gta5: [1, 2],
  rdr3: [2844205919, 3523508616],
};

/** Movement (left/right, up/down) control ids per game. */
const MOVE_CONTROLS = {
  gta5: [30, 31],
  rdr3: [1301263553, 4255658384],
};

exports.disableControllerAimLock = () => {
  // NOTE: evaluates the config values but does nothing with the result (kept as-is).
  if (Config.get("AimbotDetection", false) || Config.get("AimbotDetectionV2", false)) {
    Config.get("DisableControllerAimLock", true);
  }
};

/** Set once the relative-heading native throws; it is not called again afterwards. */
let relHeadingBroken = false;

/** Gameplay cam relative heading via direct native, or null if unavailable. */
const readRelativeHeading = () => {
  if (relHeadingBroken) {
    return null;
  }
  try {
    return Natives._GetGameplayCamRelativeHeading();
  } catch (err) {
    relHeadingBroken = true;
    return null;
  }
};

/** Wrap an angle into (-180, 180]. */
const wrapAngle = (angle) => {
  let wrapped = angle % 360;
  if (wrapped > 180) {
    wrapped -= 360;
  } else if (wrapped < -180) {
    wrapped += 360;
  }
  return wrapped;
};

/** Set once the relative-pitch native throws. */
let relPitchBroken = false;

/**
 * Active aimbot check ("AimbotDetection"): every 600 ms while aiming, disable
 * the look controls for one tick and measure how much the camera still
 * rotates. Repeated rotation without input reports type 48 (hard/soft
 * thresholds) or type 83 (statistical anomaly rate).
 */
exports.aimbotDetection = (clientAC) => {
  let detections = [];
  const yawStats = new SampleStats(500);
  const hotSamples = [];
  let aimingSince = 0;
  const exemptGroups = [
    GetHashKey("GROUP_SNIPER"),
    GetHashKey("GROUP_MELEE"),
    GetHashKey("GROUP_UNARMED"),
    GetHashKey("GROUP_THROWN"),
  ];
  let hardThreshold = 0.07;
  let softThreshold = 0.035;
  const enterpriseMode = Config.get("EnterpriseSpecialMode", false);
  const sensitivityMode = Config.get("AimbotSensitivityMode", "default");
  if (sensitivityMode?.toLowerCase() === "sensitive") {
    hardThreshold = 0.035;
    softThreshold = 0.02;
  }
  if (enterpriseMode) {
    hardThreshold = 0.02;
    softThreshold = 0.015;
  }
  const game = Config.get("Game");
  const lookControls = LOOK_CONTROLS[game];

  Scheduler.schedule("d3", () => {
    if (!Config.get("AimbotDetection", false)) {
      return;
    }
    const pedId = PlayerPedId();
    const { isAiming, lastAimingAtMs, lastCoverAtMs, lastShotAtMs, fovChangeAtMs } = clientState;
    aimingSince = isAiming ? lastAimingAtMs || Date.now() : 0;
    if (aimingSince === 0) {
      return;
    }
    const now = Date.now();
    if (now - aimingSince < 450) {
      return;
    }
    if (now - fovChangeAtMs < 500) {
      return;
    }
    if (now - clientState.shoulderSwitchedAtMs < 1000) {
      return;
    }
    if (now - lastCoverAtMs < 2000) {
      detections = [];
      return;
    }
    if (IsPauseMenuActive() || IsNuiFocused() || IsPedDeadOrDying(pedId) || IsPlayerInScope(PlayerId())) {
      detections = [];
      return;
    }
    const selectedPedWeapon = GetSelectedPedWeapon(pedId);
    const weapontypeGroup = GetWeapontypeGroup(selectedPedWeapon);
    if (
      IsPedInMeleeCombat(pedId) ||
      exemptGroups.includes(weapontypeGroup) ||
      Config.get("AimbotWeaponWhitelist", [966099553, 126349499]).includes(selectedPedWeapon)
    ) {
      detections = [];
      return;
    }
    if (
      IsGameplayCamShaking() ||
      IsCinematicCamRendering() ||
      IsCinematicIdleCamRendering() ||
      GetRenderingCam() != -1 ||
      isMountedOrInVehicle(pedId) ||
      GetFollowPedCamViewMode() == 4 ||
      GetFinalRenderedCamMotionBlurStrength() > 0.0001 ||
      GetPedParachuteState(pedId) > 0
    ) {
      detections = [];
      return;
    }
    if (GetFrameTime() > 0.02 || !IsUsingKeyboard(0)) {
      return;
    }

    // Block mouse look for this frame (re-reads "Game" on purpose, as the original did).
    {
      const currentLookControls = LOOK_CONTROLS[Config.get("Game")];
      DisableControlAction(0, currentLookControls[0], true);
      DisableControlAction(0, currentLookControls[1], true);
    }
    const finalRenderedCamRot = GetFinalRenderedCamRot();
    const relHeadingBefore = readRelativeHeading();

    setTimeout(() => {
      if (IsControlEnabled(0, lookControls[0]) || IsControlEnabled(0, lookControls[1])) {
        return;
      }
      const finalRenderedCamRot2 = GetFinalRenderedCamRot();
      const diffX = Math.abs(finalRenderedCamRot[2] - finalRenderedCamRot2[2]);
      const diffPitch = Math.abs(finalRenderedCamRot[0] - finalRenderedCamRot2[0]);
      const inputLeak =
        Math.abs(GetDisabledControlNormal(0, lookControls[0])) + Math.abs(GetDisabledControlNormal(0, lookControls[1]));
      const relHeadingAfter = readRelativeHeading();
      const relHDiff =
        relHeadingBefore !== null && relHeadingAfter !== null ? Math.abs(relHeadingBefore - relHeadingAfter) : null;

      if (clientState.isAiming && diffX < 1) {
        const shotTime = now - lastShotAtMs;
        if (!(Config.get("AimbotDetectionIgnoreCustomRecoil", false) && shotTime < 100)) {
          yawStats.push(diffX);
          if (diffX >= softThreshold) {
            hotSamples.push({
              diffX,
              diffPitch,
              inputLeak,
              time: now,
              aimingTime: now - aimingSince,
              shotTime,
            });
            if (hotSamples.length > 30) {
              hotSamples.shift();
            }
            detections.push({
              diffX,
              diffPitch,
              inputLeak,
              relHDiff,
              speed: GetEntitySpeed(pedId),
              time: now,
              aimingTime: now - aimingSince,
              shotTime,
              fovChange: now - fovChangeAtMs,
            });
          }
        }
      }

      const hardDetections = detections.filter((d) => d.diffX >= hardThreshold && now - d.time < 15000);
      const softDetections = detections.filter((d) => d.diffX >= softThreshold && now - d.time < 15000);
      const verdict = hardDetections.length >= 3 ? "hard" : softDetections.length >= 6 ? "soft" : "none";
      if (verdict !== "none") {
        const weaponRecoilShakeAmplitude = GetWeaponRecoilShakeAmplitude(selectedPedWeapon);
        const sinceCover = now - lastCoverAtMs;
        clientAC.pushDetection({
          type: 48,
          data: [`weapon(${selectedPedWeapon})`],
          debugData: [
            `weapon_group(${weapontypeGroup})`,
            `recoil(${weaponRecoilShakeAmplitude})`,
            `lastCover(${sinceCover}ms)`,
            `hardDets(${hardDetections.length})`,
            `softDets(${softDetections.length})`,
            `debug(${JSON.stringify(
              detections.map((d) => ({
                time: `${((now - d.time) / 1000).toFixed(2)}s`,
                diffX: d.diffX.toFixed(4),
                diffPitch: d.diffPitch.toFixed(4),
                leak: d.inputLeak.toFixed(4),
                relH: d.relHDiff === null ? "n/a" : d.relHDiff.toFixed(4),
                speed: d.speed.toFixed(2),
                aimingTime: `${d.aimingTime}ms`,
                shotTime: `${d.shotTime}ms`,
                fovChange: `${d.fovChange}ms`,
              }))
            )})`,
          ],
          video: true,
        });
        detections = [];
        yawStats.clear();
        hotSamples.length = 0;
      }

      if (yawStats.size >= 20) {
        const softRate = yawStats.anomalyRate(softThreshold);
        const hardCount = yawStats.countAbove(hardThreshold);
        const hardRate = hardCount / yawStats.size;
        if (softRate >= 0.07 || (hardRate >= 0.03 && hardCount >= 4)) {
          clientAC.pushDetection({
            type: 83,
            data: [`weapon(${selectedPedWeapon})`],
            debugData: [
              yawStats.summary(),
              `softRate(${(100 * softRate).toFixed(1)}% of ${yawStats.size})`,
              `hardRate(${(100 * hardRate).toFixed(1)}%, n=${hardCount})`,
              `hotSamples(${JSON.stringify(
                hotSamples.map((s) => ({
                  time: `${((now - s.time) / 1000).toFixed(1)}s`,
                  diffX: s.diffX.toFixed(4),
                  diffPitch: s.diffPitch.toFixed(4),
                  leak: s.inputLeak.toFixed(4),
                  aimingTime: `${s.aimingTime}ms`,
                  shotTime: `${s.shotTime}ms`,
                }))
              )})`,
            ],
            secret: false,
          });
          yawStats.clear();
          hotSamples.length = 0;
        }
      }
    }, 0);
  }, 600);
};

/**
 * Passive aimbot check ("AimbotDetectionV2"): every tick while aiming,
 * looks for runs of camera yaw rotation with zero mouse input and zero
 * relative-heading change (i.e. the camera is being rotated by script).
 * 10-frame runs are strikes; 5 strikes in 5 s report type 74, and a high
 * strike rate per aimed minute reports type 90.
 */
exports.passiveAimbotDetection = (clientAC) => {
  let lastCamRot = null;
  let lastRelHeading = 0;
  let lastFov = 0;
  let lastMouseInput = 0;
  let fovStableFrames = 0;
  let runFrames = 0;
  let lastWeaponBlockedAt = 0;
  let lastCollisionAt = 0;
  let lastWeaponSwitchAt = 0;
  let lastWeapon = GetHashKey("WEAPON_UNARMED");
  let strikeTimes = [];
  let aimedMs = 0;
  let strikeCount = 0;
  let lastTickAt = 0;
  let runLength = 0;
  let runStartedAt = 0;
  const strikeLog = [];
  const runDurations = new SampleStats(500);
  let lastMouseInputAt = 0;
  let lastMoveInputAt = 0;
  let runYaw = 0;
  let runPitch = 0;
  let runRelH = 0;
  let lastRawRelHeading = null;
  const strikeDebug = [];
  let divStart = null;
  let divEnd = null;
  let divOsc = 0;
  let divSamples = [];
  let probeFrames = 0;
  let orbitFrames = 0;
  let orbitDegrees = 0;
  const exemptGroups = [
    GetHashKey("GROUP_HEAVY"),
    GetHashKey("GROUP_THROWN"),
    GetHashKey("GROUP_MELEE"),
    GetHashKey("GROUP_UNARMED"),
    GetHashKey("GROUP_SNIPER"),
    GetHashKey("GROUP_HELD"),
    GetHashKey("GROUP_FISHINGROD"),
    GetHashKey("GROUP_SHOTGUN"),
  ];
  const game = Config.get("Game");
  const lookControls = LOOK_CONTROLS[game];
  const moveControls = MOVE_CONTROLS[game];
  const hasViewModeNative = typeof GetFollowPedCamViewMode === "function";
  const hasFreeAimNatives = typeof GetEntityPlayerIsFreeAimingAt === "function" && typeof IsPedAPlayer === "function";

  const resetRun = () => {
    runFrames = 0;
    lastCamRot = null;
  };

  Scheduler.schedule("d:pab", () => {
    if (!Config.get("AimbotDetectionV2", false)) {
      return;
    }
    if (!clientState.isAiming) {
      resetRun();
      return;
    }
    // NOTE: `Date.ped` does not exist (obfuscation artefact, probably `Date.now`).
    // Kept verbatim: this throws on every aiming tick and the Scheduler logs the error.
    const now = Date.ped();
    const { ped, weapon, weaponGroup } = clientState;
    if (!ped) {
      return;
    }
    if (
      Natives._IsPedInCover(ped, false) ||
      Natives._IsPedInAnyVehicle(ped, false) ||
      IsPedOnMount(ped) ||
      IsPlayerInScope(PlayerId()) ||
      (hasViewModeNative && GetFollowPedCamViewMode() === 4)
    ) {
      resetRun();
      return;
    }
    if (
      now - lastWeaponBlockedAt < 1000 ||
      now - lastWeaponSwitchAt < 1000 ||
      now - lastCollisionAt < 1000 ||
      now - clientState.shoulderSwitchedAtMs < 1000 ||
      (Config.get("AimbotDetectionIgnoreCustomRecoil", false) && now - clientState.lastShotAtMs < 100)
    ) {
      resetRun();
      return;
    }
    if (Natives._IsGameplayCamShaking() && GetFollowPedCamViewMode() === 4 && Natives._IsPlayerFreeAiming(PlayerId())) {
      resetRun();
      return;
    }
    if (!IsUsingKeyboard(0) || Natives._IsEntityInAir(ped)) {
      resetRun();
      return;
    }
    if (exemptGroups.includes(weaponGroup) || Config.get("AimbotWeaponWhitelist", [966099553, 126349499]).includes(weapon)) {
      lastCamRot = null;
      return;
    }

    const camRot = Natives._GetGameplayCamRot(2);
    const relHeading = game === "gta5" ? Natives._GetGameplayCamRelativeHeading() : 0;
    const disabledControlNormal = GetDisabledControlNormal(0, lookControls[0]);
    const disabledControlNormal2 = GetDisabledControlNormal(0, lookControls[1]);
    const moveInput =
      Math.abs(GetDisabledControlNormal(0, moveControls[0])) + Math.abs(GetDisabledControlNormal(0, moveControls[1]));
    const fov = Natives._GetGameplayCamFov();

    if (Math.abs(fov - lastFov) < 0.05) {
      fovStableFrames++;
    } else {
      fovStableFrames = 0;
    }

    if (lastCamRot && fovStableFrames > 3) {
      const tickDelta = now - lastTickAt;
      lastTickAt = now;
      if (tickDelta < 500) {
        aimedMs += tickDelta;
      } else {
        runLength = 0;
      }
      const yawDelta = Math.abs(camRot[2] - lastCamRot[2]);
      const relHeadingDelta = Math.abs(relHeading - lastRelHeading);
      const mouseInput = Math.abs(disabledControlNormal) + Math.abs(disabledControlNormal2);
      if (mouseInput > 0) {
        lastMouseInputAt = now;
      }
      if (moveInput > 0) {
        lastMoveInputAt = now;
      }
      const rawRelHeading = readRelativeHeading();
      const rawRelHeadingDelta =
        rawRelHeading !== null && lastRawRelHeading !== null ? Math.abs(rawRelHeading - lastRawRelHeading) : 0;
      lastRawRelHeading = rawRelHeading;
      const entityHeading = GetEntityHeading(ped);
      const divergence = rawRelHeading !== null ? wrapAngle(camRot[2] - (rawRelHeading + entityHeading)) : null;
      const relPitch = (() => {
        if (relPitchBroken || Config.get("Game", "gta5") !== "gta5") {
          return null;
        }
        try {
          return Natives._GetGameplayCamRelativePitch();
        } catch (err) {
          relPitchBroken = true;
          return null;
        }
      })();
      const pitchDivergence = relPitch !== null ? wrapAngle(camRot[0] - relPitch) : null;

      probeFrames++;
      if (yawDelta > 0.005 && mouseInput === 0 && lastMouseInput === 0 && rawRelHeadingDelta > 0.0005) {
        orbitFrames++;
        orbitDegrees += rawRelHeadingDelta;
      }
      if (yawDelta > 0.005 && relHeadingDelta === 0 && mouseInput === 0 && lastMouseInput === 0) {
        runFrames++;
        if (runLength === 0) {
          runStartedAt = now;
          runYaw = 0;
          runPitch = 0;
          runRelH = 0;
          divStart = divergence;
          divEnd = divergence;
          divOsc = 0;
          divSamples = [];
        }
        runLength++;
        runYaw += yawDelta;
        runPitch += Math.abs(camRot[0] - lastCamRot[0]);
        runRelH += rawRelHeadingDelta;
        if (divergence !== null) {
          if (divEnd !== null) {
            divOsc += Math.abs(wrapAngle(divergence - divEnd));
          }
          divEnd = divergence;
          if (divSamples.length < 12) {
            divSamples.push(
              `${camRot[2].toFixed(1)}|${divergence.toFixed(3)}|${pitchDivergence === null ? "n/a" : pitchDivergence.toFixed(3)}`
            );
          }
        }
      } else {
        runFrames = 0;
        if (runLength >= 3) {
          runDurations.push(now - runStartedAt);
        }
        runLength = 0;
      }
      lastMouseInput = mouseInput;
    } else {
      runFrames = 0;
    }

    if (runFrames >= 10) {
      strikeTimes.push(now);
      strikeTimes = strikeTimes.filter((t) => now - t < 5000);
      runFrames = 0;
      let aimAt = "n/a";
      if (hasFreeAimNatives) {
        const [isAimingAtEntity, entity] = GetEntityPlayerIsFreeAimingAt(PlayerId());
        aimAt = isAimingAtEntity && entity ? (IsPedAPlayer(entity) ? "player" : "ent") : "none";
      }
      strikeDebug.push({
        time: now,
        yawRun: runYaw,
        pitchRun: runPitch,
        relHRun: runRelH,
        sinceShot: now - clientState.lastShotAtMs,
        sinceInput: now - lastMouseInputAt,
        speed: GetEntitySpeed(ped),
        fps: Math.round(1 / Math.max(GetFrameTime(), 0.001)),
        divStart,
        divEnd,
        divOsc,
        divs: divSamples.join(" "),
        viewMode: hasViewModeNative ? GetFollowPedCamViewMode() : -1,
        sinceMove: now - lastMoveInputAt,
        aimAt,
      });
      if (strikeDebug.length > 10) {
        strikeDebug.shift();
      }
      strikeCount++;
      strikeLog.push({ time: now, weapon });
      if (strikeLog.length > 30) {
        strikeLog.shift();
      }

      const burstDetected = strikeTimes.length >= 5;
      if (burstDetected) {
        clientAC.pushDetection({
          type: 74,
          data: [`weapon(${weapon})`],
          debugData: [
            `weapon_group(${weaponGroup})`,
            `strikes(${strikeTimes.length})`,
            `strikeTimes(${strikeTimes.map((t) => `${now - t}ms`).join(", ")})`,
            `relHNative(${relHeadingBroken ? "broken" : "ok"})`,
            `orbitProbe(${orbitFrames}/${probeFrames}f, ${orbitDegrees.toFixed(1)}deg)`,
            `strikeDebug(${JSON.stringify(
              strikeDebug.map((s) => ({
                t: `${((now - s.time) / 1000).toFixed(2)}s`,
                yaw: s.yawRun.toFixed(3),
                pitch: s.pitchRun.toFixed(3),
                relH: s.relHRun.toFixed(3),
                shot: `${s.sinceShot}ms`,
                input: `${s.sinceInput}ms`,
                spd: s.speed.toFixed(1),
                fps: s.fps,
                divNet: s.divStart !== null && s.divEnd !== null ? wrapAngle(s.divEnd - s.divStart).toFixed(3) : "n/a",
                divOsc: s.divOsc.toFixed(3),
                divs: s.divs,
                vm: s.viewMode,
                move: `${s.sinceMove}ms`,
                aim: s.aimAt,
              }))
            )})`,
          ],
        });
        strikeTimes = [];
        strikeDebug.length = 0;
        probeFrames = 0;
        orbitFrames = 0;
        orbitDegrees = 0;
      }
      if (aimedMs >= 60000 && strikeCount >= 4) {
        const strikesPerMin = strikeCount / (aimedMs / 60000);
        if (strikesPerMin >= 0.5) {
          clientAC.pushDetection({
            type: 90,
            data: [`weapon(${weapon})`],
            debugData: [
              `weapon_group(${weaponGroup})`,
              `strikes(${strikeCount})`,
              `aimed(${(aimedMs / 1000).toFixed(1)}s)`,
              `strikesPerMin(${strikesPerMin.toFixed(2)})`,
              `runMs(${runDurations.summary()})`,
              `strikeLog(${JSON.stringify(
                strikeLog.map((entry) => ({
                  time: `${((now - entry.time) / 1000).toFixed(1)}s`,
                  weapon: entry.weapon,
                }))
              )})`,
            ],
            secret: false,
          });
          strikeCount = 0;
          aimedMs = 0;
          strikeLog.length = 0;
          runDurations.clear();
        }
      }
      if (burstDetected) {
        strikeCount = 0;
        aimedMs = 0;
        strikeLog.length = 0;
        runDurations.clear();
      }
    }

    if (Natives._GetIsTaskActive(ped, 299)) {
      lastWeaponBlockedAt = now;
    }
    try {
      const collisionNormal = Natives._GetCollisionNormalOfLastHitForEntity(ped);
      if (
        Math.sqrt(collisionNormal[0] * collisionNormal[0] + collisionNormal[1] * collisionNormal[1] + collisionNormal[2] * collisionNormal[2]) > 0
      ) {
        lastCollisionAt = now;
      }
    } catch (err) {}
    if (lastWeapon !== weapon) {
      lastWeaponSwitchAt = now;
    }
    lastWeapon = weapon;
    lastFov = fov;
    lastCamRot = camRot;
    lastRelHeading = relHeading;
  }, 0);
};
