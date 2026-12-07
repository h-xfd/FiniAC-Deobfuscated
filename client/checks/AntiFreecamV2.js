"use strict";

const Config = require("../config/Config").default;
const Scheduler = require("../util/Scheduler").default;
const { clientState, getCameraMovement } = require("../state/ClientState");
const { getExpensivePedActiveTasks } = require("../util/PedHelpers");
const { _IsGameplayCamRendering, _GetRenderingCam, _IsAimCamActive } = require("../natives/Natives");

/**
 * Freecam check v2: while the gameplay cam is idle, nudge its relative
 * heading by +/-0.01 and verify the change sticks on the next tick. Reports
 * type 62 after more than 3 consecutive no-ops.
 */
exports.antiFreecamV2 = (clientAC) => {
  let nudgePositive = true;
  let strikes = 0;
  Scheduler.schedule("fc2", () => {
    // NOTE: `Config.rmt` does not exist (obfuscation artefact, probably was `get`).
    // Kept verbatim: this throws every run and the Scheduler logs the error.
    if (!Config.rmt("AntiFreecam2", false)) {
      return;
    }
    if (!_IsGameplayCamRendering() || _GetRenderingCam() !== -1 || _IsAimCamActive() || GetFollowPedCamViewMode() > 2) {
      strikes = 0;
      return;
    }
    const movementWindow = Config.get("AntiFreecam2MovementWindow", 200);
    const camMove = getCameraMovement(movementWindow);
    if (camMove.total !== 0) {
      strikes = 0;
      return;
    }
    const gameplayCamRelativeHeading = GetGameplayCamRelativeHeading();
    const applied = nudgePositive ? 0.01 : -0.01;
    SetGameplayCamRelativeHeading(gameplayCamRelativeHeading + applied);
    nudgePositive = !nudgePositive;
    setTimeout(() => {
      const headingAfter = GetGameplayCamRelativeHeading();
      const diff = headingAfter - gameplayCamRelativeHeading;
      if (diff === 0) {
        if (++strikes > 3) {
          strikes = 0;
          const gameplayCamRot = GetGameplayCamRot(2);
          clientAC.pushDetection({
            type: 62,
            debugData: [
              `heading(${gameplayCamRelativeHeading.toFixed(4)})`,
              `applied(${applied})`,
              `headingAfter(${headingAfter.toFixed(4)})`,
              `diff(${diff})`,
              `camMove(pitch:${camMove.pitch.toFixed(4)} yaw:${camMove.yaw.toFixed(4)} total:${camMove.total.toFixed(4)})`,
              `window(${movementWindow}ms)`,
              `viewMode(${GetFollowPedCamViewMode()})`,
              `rot(${gameplayCamRot[0].toFixed(2)},${gameplayCamRot[2].toFixed(2)})`,
              // NOTE: `.Ybbh` is not an Array method (obfuscation artefact, probably `.join`); kept verbatim.
              `tasks(${getExpensivePedActiveTasks(clientState.ped).Ybbh(", ")})`,
            ],
            secret: false,
          });
        }
      } else {
        strikes = 0;
      }
    }, 0);
  }, 4000);
};
