"use strict";

const Config = require("../config/Config").default;
const Scheduler = require("../util/Scheduler").default;
const { _GetScreenCoordFromWorldCoord, _IsInterpolatingFromScriptCams } = require("../natives/Natives");
const { clientState, getCameraMovement } = require("../state/ClientState");
const { getExpensivePedActiveTasks } = require("../util/PedHelpers");

const DEG_TO_RAD = Math.PI / 180;
/** cos(15deg) */
const MIN_ALIGNMENT = Math.cos((Math.PI / 180) * 15);

/** Point `distance` units in front of `origin` along rotation [pitch, roll, yaw] (degrees). */
const pointAlongRotation = (origin, rotation, distance) => {
  const pitch = rotation[0] * DEG_TO_RAD;
  const yaw = rotation[2] * DEG_TO_RAD;
  const cosPitch = Math.cos(pitch);
  return [
    origin[0] - Math.sin(yaw) * cosPitch * distance,
    origin[1] + Math.cos(yaw) * cosPitch * distance,
    origin[2] + Math.sin(pitch) * distance,
  ];
};

/** Forward unit vector for rotation [pitch, roll, yaw] (degrees). */
const rotationToDirection = (rotation) => {
  const pitch = rotation[0] * DEG_TO_RAD;
  const yaw = rotation[2] * DEG_TO_RAD;
  const cosPitch = Math.cos(pitch);
  return [-Math.sin(yaw) * cosPitch, Math.cos(yaw) * cosPitch, Math.sin(pitch)];
};

const nextTick = () => new Promise((resolve) => setTimeout(() => setTimeout(resolve, 0), 0));

/** Distance of a projected point from the screen centre (1 when off-screen). */
const centreDistance = ([onScreen, x, y]) => (onScreen ? Math.hypot(x - 0.5, y - 0.5) : 1);

/**
 * Freecam check v5: projects probe points in front of the final rendered
 * cam, the gameplay cam and the real view over up to 5 ticks; if neither cam
 * probe lands near the crosshair and the cameras' separation is zero or keeps
 * churning, strike. 3 strikes report type 94. Gated by "AntiFreecam5".
 */
exports.antiFreecamV5 = (clientAC) => {
  let strikes = 0;
  let running = false;
  let lastCamDelta = null;
  let deltaChanges = 0;

  Scheduler.schedule("map", async () => {
    if (!Config.get("AntiFreecam5", false) || running) {
      return;
    }
    const frameTime = GetFrameTime();
    if (frameTime > 0.1) {
      strikes = 0;
      deltaChanges = 0;
      lastCamDelta = null;
      return;
    }
    const finalRenderedCamCoord = GetFinalRenderedCamCoord();
    const finalRenderedCamRot = GetFinalRenderedCamRot(2);
    const gameplayCamCoord = GetGameplayCamCoord();
    const gameplayCamRot = GetGameplayCamRot(2);
    const finalRenderedCamFarClip = GetFinalRenderedCamFarClip();
    const probeDistance = Math.max(5, Math.min(100, 0.5 * finalRenderedCamFarClip));
    const finalProbe = pointAlongRotation(finalRenderedCamCoord, finalRenderedCamRot, probeDistance);
    const gameplayProbe = pointAlongRotation(gameplayCamCoord, gameplayCamRot, probeDistance);
    const [realCamCoord, realDirection] = GetWorldCoordFromScreenCoord(0.5, 0.5);
    const realProbe = [
      realCamCoord[0] + realDirection[0] * probeDistance,
      realCamCoord[1] + realDirection[1] * probeDistance,
      realCamCoord[2] + realDirection[2] * probeDistance,
    ];
    const camDelta = Math.hypot(
      finalRenderedCamCoord[0] - gameplayCamCoord[0],
      finalRenderedCamCoord[1] - gameplayCamCoord[1],
      finalRenderedCamCoord[2] - gameplayCamCoord[2]
    );

    running = true;
    let finalDist = 1;
    let gameplayDist = 1;
    let realDist = 1;
    let realOnScreen = false;
    const projections = [];
    try {
      for (let frame = 0; frame < 5; frame++) {
        await nextTick();
        const [realVisible, realX, realY] = _GetScreenCoordFromWorldCoord(...realProbe);
        if (realVisible) {
          realOnScreen = true;
          const dist = Math.hypot(realX - 0.5, realY - 0.5);
          if (dist < realDist) {
            realDist = dist;
          }
        }
        const finalFrameDist = centreDistance(_GetScreenCoordFromWorldCoord(...finalProbe));
        if (finalFrameDist < finalDist) {
          finalDist = finalFrameDist;
        }
        const gameplayFrameDist = centreDistance(_GetScreenCoordFromWorldCoord(...gameplayProbe));
        if (gameplayFrameDist < gameplayDist) {
          gameplayDist = gameplayFrameDist;
        }
        projections.push(`f${frame + 1}(final:${finalFrameDist.toFixed(4)} gp:${gameplayFrameDist.toFixed(4)})`);
        if (finalDist <= 0.2 && gameplayDist <= 0.2) {
          break;
        }
      }
    } finally {
      running = false;
    }

    if (finalDist <= 0.2 || gameplayDist <= 0.2) {
      strikes = 0;
      deltaChanges = 0;
      lastCamDelta = null;
      return;
    }
    const realToFinal = Math.hypot(
      realCamCoord[0] - finalRenderedCamCoord[0],
      realCamCoord[1] - finalRenderedCamCoord[1],
      realCamCoord[2] - finalRenderedCamCoord[2]
    );
    const realToGameplay = Math.hypot(
      realCamCoord[0] - gameplayCamCoord[0],
      realCamCoord[1] - gameplayCamCoord[1],
      realCamCoord[2] - gameplayCamCoord[2]
    );
    const finalDir = rotationToDirection(finalRenderedCamRot);
    const claimDot = finalDir[0] * realDirection[0] + finalDir[1] * realDirection[1] + finalDir[2] * realDirection[2];
    if (realOnScreen && claimDot >= MIN_ALIGNMENT && realToFinal <= 10) {
      strikes = 0;
      deltaChanges = 0;
      lastCamDelta = null;
      return;
    }
    if (lastCamDelta !== null) {
      if (Math.abs(camDelta - lastCamDelta) > 0.5) {
        deltaChanges++;
      } else {
        deltaChanges = 0;
      }
    }
    lastCamDelta = camDelta;
    const zeroDelta = camDelta <= 0.5;
    if (!zeroDelta && deltaChanges < 3) {
      return;
    }
    if (!clientAC.isPedUnderground(clientState.ped)) {
      strikes++;
    }
    if (strikes < 3) {
      return;
    }

    strikes = 0;
    const reportedDeltaChanges = deltaChanges;
    deltaChanges = 0;
    lastCamDelta = null;
    const ped = clientState.ped;
    const collisionLoadedAroundEntity = HasCollisionLoadedAroundEntity(ped);
    const entityCoords = GetEntityCoords(ped);
    const finalToPed = Math.hypot(
      finalRenderedCamCoord[0] - entityCoords[0],
      finalRenderedCamCoord[1] - entityCoords[1],
      finalRenderedCamCoord[2] - entityCoords[2]
    );
    const gameplayToPed = Math.hypot(
      gameplayCamCoord[0] - entityCoords[0],
      gameplayCamCoord[1] - entityCoords[1],
      gameplayCamCoord[2] - entityCoords[2]
    );
    let seat = "none";
    if (IsPedInAnyVehicle(ped, false)) {
      const vehiclePedIsIn = GetVehiclePedIsIn(ped, false);
      const vehicleModelNumberOfSeats = GetVehicleModelNumberOfSeats(GetEntityModel(vehiclePedIsIn));
      for (let seatIndex = -1; seatIndex < vehicleModelNumberOfSeats - 1; seatIndex++) {
        if (GetPedInVehicleSeat(vehiclePedIsIn, seatIndex) === ped) {
          seat = seatIndex.toString();
          break;
        }
      }
    }
    const camMove = getCameraMovement(200);
    const fmt = (vec, digits) => vec.map((c) => c.toFixed(digits)).join(",");
    clientAC.pushDetection({
      type: 94,
      debugData: [
        `cam(${fmt(finalRenderedCamCoord, 2)})`,
        `gpCam(${fmt(gameplayCamCoord, 2)})`,
        `camDelta(${camDelta.toFixed(3)})`,
        `verdict(${zeroDelta ? "zero-delta" : "delta-churn"})`,
        `rot(${finalRenderedCamRot[0].toFixed(2)},${finalRenderedCamRot[2].toFixed(2)})`,
        `gpRot(${gameplayCamRot[0].toFixed(2)},${gameplayCamRot[2].toFixed(2)})`,
        `proj(${projections.join(" ")})`,
        `dist(final:${finalDist.toFixed(4)} gp:${gameplayDist.toFixed(4)})`,
        `fps(${(1 / frameTime).toFixed(0)})`,
        `pedPos(${fmt(entityCoords, 2)})`,
        `pedDist(final:${finalToPed.toFixed(1)} gp:${gameplayToPed.toFixed(1)})`,
        `seat(${seat})`,
        `camMove200(p:${camMove.pitch.toFixed(1)} y:${camMove.yaw.toFixed(1)})`,
        `realCam(${fmt(realCamCoord, 2)})`,
        `realDir(${fmt(realDirection, 3)})`,
        `realDelta(final:${realToFinal.toFixed(1)} gp:${realToGameplay.toFixed(1)})`,
        `ctrl(on:${realOnScreen} dist:${realDist.toFixed(4)})`,
        `claimAngle(${(Math.acos(Math.max(-1, Math.min(1, claimDot))) / DEG_TO_RAD).toFixed(1)})`,
        `frameMs(${(1000 * frameTime).toFixed(1)})`,
        `rotDelta(${Math.hypot(
          GetFinalRenderedCamRot(2)[0] - finalRenderedCamRot[0],
          GetFinalRenderedCamRot(2)[2] - finalRenderedCamRot[2]
        ).toFixed(2)})`,
        `deltaChanges(${reportedDeltaChanges})`,
        `probe(${probeDistance.toFixed(1)} farClip:${finalRenderedCamFarClip.toFixed(1)})`,
        `sinceInitialised(${Date.now() - clientAC.timeInitialised}ms)`,
        `collisionLoaded(${collisionLoadedAroundEntity})`,
        `tasks(${getExpensivePedActiveTasks(ped).join(", ")})`,
        `interpolating(${_IsInterpolatingFromScriptCams()})`,
      ],
      secret: false,
    });
  }, 1000);
};
