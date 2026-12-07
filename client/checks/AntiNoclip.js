"use strict";

const Config = require("../config/Config").default;
const { GetDistance } = require("../util/Utils");
const { onPlayerKilled } = require("../events/GameEvents");
const { isMountedOrInVehicle } = require("../util/PedHelpers");
const { clientState } = require("../state/ClientState");

/**
 * Noclip check (ped coords): every 150 ms compares horizontal ped movement
 * against GetEntitySpeed. Fast unexplained moves above
 * "NoclipSpeedThreshold" km/h are collected; 10 within a minute report type 49.
 * Stops permanently once "AntiNoclip" is disabled.
 */
exports.antiNoclip = (clientAC) => {
  let lastPedCoords = null;
  let lastCamCoords = null;
  let anchorCoords = null;
  let killedAt = 0;
  let violations = [];

  onPlayerKilled(() => {
    killedAt = Date.now();
    lastPedCoords = null;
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
    const entityCoords = GetEntityCoords(ped);
    if (GetDistance(...finalRenderedCamCoord, ...entityCoords, true) > 50) {
      return;
    }
    if (Date.now() - killedAt < 5000) {
      lastPedCoords = entityCoords;
      lastCamCoords = finalRenderedCamCoord;
      anchorCoords = null;
      return;
    }
    if (!lastPedCoords) {
      lastPedCoords = entityCoords;
      lastCamCoords = finalRenderedCamCoord;
      return;
    }
    if (Config.get("Game") === "rdr3" && IsPedFalling(ped)) {
      lastPedCoords = entityCoords;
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
      lastPedCoords = entityCoords;
      lastCamCoords = finalRenderedCamCoord;
      return;
    }

    const distance = GetDistance(...lastPedCoords, ...entityCoords, false);
    lastPedCoords = entityCoords;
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
      positionChange = GetDistance(...anchorCoords, ...entityCoords, false);
      if (positionChange < 25) {
        return;
      }
    } else {
      anchorCoords = entityCoords;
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
          position: entityCoords,
          delta: distance,
          speed: speedKmh,
        });
      }
      violations = violations.filter((v) => now - v.time < 60000);
      if (violations.length >= 10) {
        clientAC.pushDetection({
          type: 49,
          data: [`speed(${speedKmh.toFixed(1)}km/h)`, `positionChange(${positionChange.toFixed(2)}m)`],
          debugData: [
            violations
              .map(
                (v) =>
                  `time(${now - v.time}ms) pos(${v.position.map((c) => c.toFixed(2)).join(", ")}) delta(${v.delta.toFixed(2)}m) speed(${v.speed.toFixed(1)}km/h)`
              )
              .join(",\n"),
          ],
        });
        violations = [];
      }
    } else {
      anchorCoords = null;
    }
  }, 150);
};
