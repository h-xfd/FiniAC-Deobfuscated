"use strict";

const Config = require("../config/Config").default;
const { GetDistance } = require("../util/Utils");
const { onPlayerKilled } = require("../events/GameEvents");
const { isMountedOrInVehicle } = require("../util/PedHelpers");
const { clientState } = require("../state/ClientState");

/** Position of the main player blip, or null if unavailable/invalid or spectating. */
exports.readBlipPosition = () => {
  if (NetworkIsInSpectatorMode()) {
    return null;
  }
  const mainPlayerBlipId = GetMainPlayerBlipId();
  if (!mainPlayerBlipId || !DoesBlipExist(mainPlayerBlipId)) {
    return null;
  }
  const blipCoords = GetBlipCoords(mainPlayerBlipId);
  if (
    !Array.isArray(blipCoords) ||
    blipCoords.length < 3 ||
    !blipCoords.every((c) => typeof c === "number" && isFinite(c)) ||
    blipCoords[2] === 0
  ) {
    return null;
  }
  return blipCoords;
};

/**
 * Noclip check v2: same algorithm as v1 but tracks the main player blip
 * instead of ped coords (harder to spoof). Reports type 99.
 */
exports.antiNoclipV2 = (clientAC) => {
  let lastBlipCoords = null;
  let lastCamCoords = null;
  let anchorCoords = null;
  let killedAt = 0;
  let violations = [];

  onPlayerKilled(() => {
    killedAt = Date.now();
    lastBlipCoords = null;
    lastCamCoords = null;
    anchorCoords = null;
    violations = [];
  });

  const interval = setInterval(() => {
    if (!Config.get("AntiNoclip", false)) {
      clearInterval(interval);
      return;
    }
    const ped = clientState.ped;
    const finalRenderedCamCoord = GetFinalRenderedCamCoord();
    const blipCoords = exports.readBlipPosition();
    if (!blipCoords) {
      return;
    }
    if (GetDistance(...finalRenderedCamCoord, ...blipCoords, true) > 50) {
      return;
    }
    if (Date.now() - killedAt < 5000) {
      lastBlipCoords = blipCoords;
      lastCamCoords = finalRenderedCamCoord;
      anchorCoords = null;
      return;
    }
    if (!lastBlipCoords) {
      lastBlipCoords = blipCoords;
      lastCamCoords = finalRenderedCamCoord;
      return;
    }
    if (
      (isMountedOrInVehicle(ped) ||
        IsEntityAttached(ped) ||
        IsEntityAttachedToAnyPed(ped) ||
        IsPedDeadOrDying(ped) ||
        clientAC.isPedUnderground(ped)) &&
      !IsEntityAttachedToEntity(ped, ped)
    ) {
      lastBlipCoords = blipCoords;
      lastCamCoords = finalRenderedCamCoord;
      return;
    }

    const distance = GetDistance(...lastBlipCoords, ...blipCoords, false);
    lastBlipCoords = blipCoords;
    if (distance < 0.1 || distance > 100) {
      return;
    }
    const camDistance = GetDistance(...lastCamCoords, ...finalRenderedCamCoord, true);
    lastCamCoords = finalRenderedCamCoord;
    if (camDistance < 0.1) {
      return;
    }

    let positionChange = 0;
    if (anchorCoords) {
      positionChange = GetDistance(...anchorCoords, ...blipCoords, false);
      if (positionChange < 25) {
        return;
      }
    } else {
      anchorCoords = blipCoords;
    }

    const speed = distance / 0.15;
    if (speed / 1.5 > GetEntitySpeed(ped)) {
      if (clientAC.isPedInWhitelistZone(ped, "Noclip")) {
        return;
      }
      const now = Date.now();
      const speedKmh = 3.6 * speed;
      if (speedKmh > Config.get("NoclipSpeedThreshold", 50)) {
        violations.push({
          time: now,
          position: blipCoords,
          delta: distance,
          speed: speedKmh,
        });
      }
      violations = violations.filter((v) => now - v.time < 60000);
      if (violations.length >= 10) {
        const coordsDelta = GetDistance(...blipCoords, ...GetEntityCoords(ped), false);
        clientAC.pushDetection({
          type: 99,
          data: [
            `speed(${speedKmh.toFixed(1)}km/h)`,
            `positionChange(${positionChange.toFixed(2)}m)`,
            `coordsDelta(${coordsDelta.toFixed(2)}m)`,
          ],
          debugData: [
            violations
              .map(
                (v) =>
                  `time(${now - v.time}ms) pos(${v.position.map((c) => c.toFixed(2)).join(", ")}) delta(${v.delta.toFixed(2)}m) speed(${v.speed.toFixed(1)}km/h)`
              )
              .join(",\n"),
          ],
          secret: false,
          video: true,
        });
        violations = [];
      }
    } else {
      anchorCoords = null;
    }
  }, 150);
};
