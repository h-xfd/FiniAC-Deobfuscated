"use strict";

const Config = require("../config/Config").default;
const Scheduler = require("../util/Scheduler").default;

const DEG_TO_RAD = Math.PI / 180;

/** Forward unit vector for pitch/yaw in degrees. */
const anglesToDirection = (pitchDeg, yawDeg) => {
  const pitch = pitchDeg * DEG_TO_RAD;
  const yaw = yawDeg * DEG_TO_RAD;
  const cosPitch = Math.cos(pitch);
  return [-Math.sin(yaw) * cosPitch, Math.cos(yaw) * cosPitch, Math.sin(pitch)];
};

/**
 * Freecam check v6: a random point in front of the final rendered cam should
 * be visible and a random point behind it should not. Reports type 95 after
 * 3 consecutive failures. Gated by "AntiFreecam6".
 */
exports.antiFreecamV6 = (clientAC) => {
  let strikes = 0;
  Scheduler.schedule("fc6", () => {
    if (!Config.get("AntiFreecam6", false)) {
      return;
    }
    const finalRenderedCamCoord = GetFinalRenderedCamCoord();
    const finalRenderedCamRot = GetFinalRenderedCamRot(2);
    const finalRenderedCamFov = GetFinalRenderedCamFov();
    const jitter = Math.max(0.5, finalRenderedCamFov / 8);

    const frontDir = anglesToDirection(
      finalRenderedCamRot[0] + (2 * Math.random() - 1) * jitter,
      finalRenderedCamRot[2] + (2 * Math.random() - 1) * jitter
    );
    const frontDist = 8 + 17 * Math.random();
    const sphereVisible = IsSphereVisible(
      finalRenderedCamCoord[0] + frontDir[0] * frontDist,
      finalRenderedCamCoord[1] + frontDir[1] * frontDist,
      finalRenderedCamCoord[2] + frontDir[2] * frontDist,
      0.1
    );

    const backDir = anglesToDirection(
      -finalRenderedCamRot[0] + 15 * (2 * Math.random() - 1),
      finalRenderedCamRot[2] + 180 + 15 * (2 * Math.random() - 1)
    );
    const backDist = 8 + 17 * Math.random();
    const sphereVisible2 = IsSphereVisible(
      finalRenderedCamCoord[0] + backDir[0] * backDist,
      finalRenderedCamCoord[1] + backDir[1] * backDist,
      finalRenderedCamCoord[2] + backDir[2] * backDist,
      0.1
    );

    if (!sphereVisible || sphereVisible2) {
      if (++strikes >= 3) {
        strikes = 0;
        clientAC.pushDetection({
          type: 95,
          debugData: [
            `res(vis:${sphereVisible} hid:${sphereVisible2})`,
            // NOTE: "type" prefix (no opening paren) looks like an obfuscation artefact (probably "cam("); kept verbatim.
            `type${finalRenderedCamCoord.map((v) => v.toFixed(2)).join(",")})`,
            `rot(${finalRenderedCamRot[0].toFixed(2)},${finalRenderedCamRot[2].toFixed(2)})`,
            `fov(${finalRenderedCamFov.toFixed(2)})`,
          ],
          secret: false,
          video: true,
        });
      }
    } else {
      strikes = 0;
    }
  }, 1000);
};
