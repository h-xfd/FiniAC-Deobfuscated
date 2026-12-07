"use strict";

/**
 * Shared, observable snapshot of the local player's state (ped, weapon,
 * aiming/firing, cover, fov, ...), refreshed by two scheduled pollers.
 * Also keeps a 100-sample ring buffer of gameplay camera rotation.
 */

const Scheduler = require("../util/Scheduler").default;
const { createSubscribable } = require("./Subscribable");
const Config = require("../config/Config").default;
const { isMountedOrInVehicle } = require("../util/PedHelpers");

const CAM_HISTORY_SIZE = 100;

exports.clientState = undefined;

/**
 * Sum of absolute camera pitch/yaw deltas over the last `windowMs` ms.
 */
exports.getCameraMovement = function (windowMs) {
  if (camHistoryCount < 2) {
    return { pitch: 0, yaw: 0, total: 0 };
  }
  const since = camTimes[(camHistoryIndex - 1 + CAM_HISTORY_SIZE) % CAM_HISTORY_SIZE] - windowMs;
  let pitch = 0;
  let yaw = 0;
  const samples = Math.min(camHistoryCount, CAM_HISTORY_SIZE);
  for (let i = 1; i < samples; i++) {
    const current = (camHistoryIndex - i + CAM_HISTORY_SIZE) % CAM_HISTORY_SIZE;
    const previous = (camHistoryIndex - i - 1 + CAM_HISTORY_SIZE) % CAM_HISTORY_SIZE;
    if (camTimes[previous] < since) {
      break;
    }
    pitch += Math.abs(camPitches[current] - camPitches[previous]);
    yaw += Math.abs(camYaws[current] - camYaws[previous]);
  }
  return { pitch, yaw, total: pitch + yaw };
};

exports.clientState = createSubscribable({
  lastShotAtMs: 0,
  lastShotFrame: 0,
  lastAimingAtMs: 0,
  lastCoverAtMs: 0,
  isAiming: false,
  isFiring: false,
  fovChangeAtMs: 0,
  hasErr: false,
  money: {
    cash: 0,
    bank: 0,
  },
  weapon: 0,
  weaponGroup: 0,
  ped: 0,
  shoulderSwitchedAtMs: 0,
  playerShot: null,
  playerBulletImpact: null,
  playerHitPlayer: null,
  shot: null,
  pedCoords: [0, 0, 0],
  isInVehicle: false,
  cutsceneActiveAtMs: 0,
});

let wasAiming = false;
let wasFiring = false;
let lastFov = 0;
const camTimes = new Float64Array(CAM_HISTORY_SIZE);
const camPitches = new Float32Array(CAM_HISTORY_SIZE);
const camYaws = new Float32Array(CAM_HISTORY_SIZE);
let camHistoryIndex = 0;
let camHistoryCount = 0;

// Every-tick poller: ped, firing, camera history, aiming, shoulder switch (RDR3).
Scheduler.schedule("cs:f", () => {
  try {
    const isRdr3 = Config.get("Game") === "rdr3";
    const pedId = PlayerPedId();
    exports.clientState.update({ ped: pedId });

    const isFiring = isRdr3 ? IsPedShooting(pedId) : GetPedResetFlag(pedId, 14);
    if (isFiring !== wasFiring) {
      wasFiring = isFiring;
      exports.clientState.update({ isFiring });
    }
    if (isFiring) {
      exports.clientState.update({
        lastShotAtMs: Date.now(),
        lastShotFrame: GetFrameCount(),
      });
    }

    const gameplayCamRot = GetGameplayCamRot(2);
    camTimes[camHistoryIndex] = Date.now();
    camPitches[camHistoryIndex] = gameplayCamRot[0];
    camYaws[camHistoryIndex] = gameplayCamRot[2];
    camHistoryIndex = (camHistoryIndex + 1) % CAM_HISTORY_SIZE;
    if (camHistoryCount < CAM_HISTORY_SIZE) {
      camHistoryCount++;
    }

    const aimCamActive = IsAimCamActive();
    if (aimCamActive !== wasAiming) {
      wasAiming = aimCamActive;
      exports.clientState.update({ isAiming: wasAiming });
      if (aimCamActive) {
        exports.clientState.update({ lastAimingAtMs: Date.now() });
      }
    }
    if (isRdr3) {
      if (IsDisabledControlJustPressed(0, 2189336296)) {
        exports.clientState.update({ shoulderSwitchedAtMs: Date.now() });
      }
    }
  } catch (err) {
    exports.clientState.update({ hasErr: true });
    throw err;
  }
}, 0);

// Slower poller: cover, fov change, weapon, coords, vehicle, cutscene.
Scheduler.schedule("cs:s", () => {
  try {
    const ped = exports.clientState.ped;
    if (IsPedAimingFromCover(ped) || IsPedInCover(ped, false) || IsPedGoingIntoCover(ped)) {
      exports.clientState.update({ lastCoverAtMs: Date.now() });
    }
    const finalRenderedCamFov = GetFinalRenderedCamFov();
    if (Math.abs(finalRenderedCamFov - lastFov) > 1.5) {
      lastFov = finalRenderedCamFov;
      exports.clientState.update({ fovChangeAtMs: Date.now() });
    }
    const selectedPedWeapon = GetSelectedPedWeapon(ped);
    exports.clientState.update({
      weapon: selectedPedWeapon,
      weaponGroup: GetWeapontypeGroup(selectedPedWeapon),
    });
    exports.clientState.update({
      pedCoords: GetEntityCoords(ped),
      isInVehicle: isMountedOrInVehicle(ped),
    });
    if (IsCutsceneActive()) {
      exports.clientState.update({ cutsceneActiveAtMs: Date.now() });
    }
  } catch (err) {
    exports.clientState.update({ hasErr: true });
    throw err;
  }
}, 75);
