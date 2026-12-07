"use strict";

const Config = require("../config/Config").default;
const Scheduler = require("../util/Scheduler").default;
const { clientState, getCameraMovement } = require("../state/ClientState");
const { getExpensivePedActiveTasks } = require("../util/PedHelpers");
const { _IsInterpolatingFromScriptCams } = require("../natives/Natives");

const DEG_TO_RAD = Math.PI / 180;
/** cos(15deg): minimum alignment between a camera's forward and the real view direction. */
const MIN_ALIGNMENT = Math.cos(15 * DEG_TO_RAD);

/** Forward unit vector for a rotation [pitch, roll, yaw] in degrees. */
const rotationToDirection = (rotation) => {
  const pitch = rotation[0] * DEG_TO_RAD;
  const yaw = rotation[2] * DEG_TO_RAD;
  const cosPitch = Math.cos(pitch);
  return [-Math.sin(yaw) * cosPitch, Math.cos(yaw) * cosPitch, Math.sin(pitch)];
};

/** Zero vector or outside of the playable map bounds. */
const isInvalidCoord = (coord) =>
  (coord[0] === 0 && coord[1] === 0 && coord[2] === 0) ||
  Math.abs(coord[0]) > 64000 ||
  Math.abs(coord[1]) > 64000 ||
  coord[2] < -6800 ||
  coord[2] > 10800;

/**
 * Freecam check v7: compares the real view (world coord under the screen
 * centre) against both the final rendered cam and the gameplay cam. Reports
 * type 98 after 3 consecutive mismatches. Gated by "AntiFreecam6".
 */
exports.antiFreecamV7 = (clientAC) => {
  let strikes = 0;
  Scheduler.schedule("max", () => {
    if (!Config.get("AntiFreecam6", false)) {
      return;
    }
    const finalRenderedCamCoord = GetFinalRenderedCamCoord();
    const finalRenderedCamRot = GetFinalRenderedCamRot(2);
    const gameplayCamCoord = GetGameplayCamCoord();
    const gameplayCamRot = GetGameplayCamRot(2);
    const [realCamCoord, realDirection] = GetWorldCoordFromScreenCoord(0.5, 0.5);
    if (isInvalidCoord(realCamCoord) || isInvalidCoord(finalRenderedCamCoord) || isInvalidCoord(gameplayCamCoord)) {
      strikes = 0;
      return;
    }

    const finalDir = rotationToDirection(finalRenderedCamRot);
    const finalDot = finalDir[0] * realDirection[0] + finalDir[1] * realDirection[1] + finalDir[2] * realDirection[2];
    const finalDist = Math.hypot(
      realCamCoord[0] - finalRenderedCamCoord[0],
      realCamCoord[1] - finalRenderedCamCoord[1],
      realCamCoord[2] - finalRenderedCamCoord[2]
    );
    const finalMatches = finalDot >= MIN_ALIGNMENT && finalDist <= 10;
    const gameplayDir = rotationToDirection(gameplayCamRot);
    const gameplayDot = gameplayDir[0] * realDirection[0] + gameplayDir[1] * realDirection[1] + gameplayDir[2] * realDirection[2];
    const gameplayDist = Math.hypot(
      realCamCoord[0] - gameplayCamCoord[0],
      realCamCoord[1] - gameplayCamCoord[1],
      realCamCoord[2] - gameplayCamCoord[2]
    );
    if (finalMatches || (gameplayDot >= MIN_ALIGNMENT && gameplayDist <= 10)) {
      strikes = 0;
      return;
    }
    if (++strikes < 3) {
      return;
    }
    strikes = 0;

    const ped = clientState.ped;
    const entityCoords = GetEntityCoords(ped);
    const camMove = getCameraMovement(200);
    const dotToDegrees = (dot) => (Math.acos(Math.max(-1, Math.min(1, dot))) / DEG_TO_RAD).toFixed(1);
    const fmt = (vec, digits) => vec.map((v) => v.toFixed(digits)).join(",");
    clientAC.pushDetection({
      type: 98,
      debugData: [
        `cam(${fmt(finalRenderedCamCoord, 2)})`,
        `gpCam(${fmt(gameplayCamCoord, 2)})`,
        `realCam(${fmt(realCamCoord, 2)})`,
        `realDir(${fmt(realDirection, 3)})`,
        `rot(${finalRenderedCamRot[0].toFixed(2)},${finalRenderedCamRot[2].toFixed(2)})`,
        `gpRot(${gameplayCamRot[0].toFixed(2)},${gameplayCamRot[2].toFixed(2)})`,
        `angle(final:${dotToDegrees(finalDot)} gp:${dotToDegrees(gameplayDot)})`,
        `dist(final:${finalDist.toFixed(1)} gp:${gameplayDist.toFixed(1)})`,
        `pedPos(${fmt(entityCoords, 2)})`,
        `fps(${(1 / GetFrameTime()).toFixed(0)})`,
        `camMove200(p:${camMove.pitch.toFixed(1)} y:${camMove.yaw.toFixed(1)})`,
        `sinceInitialised(${Date.now() - clientAC.timeInitialised}ms)`,
        `tasks(${getExpensivePedActiveTasks(ped).join(", ")})`,
        `interpolating(${_IsInterpolatingFromScriptCams()})`,
      ],
      secret: true,
      video: true,
    });
  }, 1000);
};
