"use strict";

const Config = require("../config/Config").default;
const { GetDistance } = require("../util/Utils");
const { onPlayerKilled } = require("../events/GameEvents");
const { clientState } = require("../state/ClientState");

/**
 * Height of the ped above ground (or above water, if the water surface is
 * below the ped), or null when collision is not loaded or the reading is
 * indistinguishable from the ped's Z.
 */
const getHeightAboveSurface = (ped, [x, y, z]) => {
  if (!HasCollisionLoadedAroundEntity(ped)) {
    return null;
  }
  const entityHeightAboveGround = GetEntityHeightAboveGround(ped);
  if (Math.abs(entityHeightAboveGround - z) < 1) {
    return null;
  }
  const [hasWater, waterHeight] = GetWaterHeight(x, y, z);
  return hasWater && waterHeight <= z ? z - waterHeight : entityHeightAboveGround;
};

/** Downward LOS probe of `depth + 1` units; true if something is hit. */
const hasGroundBelow = (ped, [x, y, z], depth) => {
  const probe = StartExpensiveSynchronousShapeTestLosProbe(x, y, z, x, y, z - (depth + 1), 19, ped, 4);
  const [, hit] = GetShapeTestResult(probe);
  return Boolean(hit);
};

/**
 * Noclip check v3: every 500 ms flags on-foot moves faster than 20 m/0.5 s
 * (up to 150 m) while airborne with nothing beneath. 5 within a minute
 * report type 100.
 */
exports.antiNoclipV3 = (clientAC) => {
  let lastCoords = null;
  let killedAt = 0;
  let violations = [];

  onPlayerKilled(() => {
    killedAt = Date.now();
    violations = [];
  });

  const interval = setInterval(() => {
    if (!Config.get("AntiNoclip", false)) {
      clearInterval(interval);
      return;
    }
    const { ped, pedCoords, isInVehicle } = clientState;
    const previousCoords = lastCoords;
    lastCoords = pedCoords;
    if (!previousCoords) {
      return;
    }
    const distance = GetDistance(...previousCoords, ...pedCoords, false);
    const speed = distance / 0.5;
    if (speed <= 20 || distance > 150) {
      return;
    }
    const now = Date.now();
    if (
      now - killedAt < 5000 ||
      now - clientState.cutsceneActiveAtMs < 5000 ||
      isInVehicle ||
      (IsEntityAttached(ped) && !IsEntityAttachedToEntity(ped, ped)) ||
      IsPedDeadOrDying(ped) ||
      (Config.get("Game") !== "rdr3" && GetPedParachuteState(ped) !== -1)
    ) {
      return;
    }
    const height = getHeightAboveSurface(ped, pedCoords);
    if (height === null) {
      return;
    }
    if (height < 5 && hasGroundBelow(ped, pedCoords, 5)) {
      return;
    }
    if (clientAC.isNearVehicle(ped, 25) || clientAC.isPedInWhitelistZone(ped, "Noclip")) {
      return;
    }
    violations.push({
      time: now,
      from: previousCoords,
      to: pedCoords,
      moved: distance,
      speed,
      height,
    });
    violations = violations.filter((v) => now - v.time < 60000);
    if (violations.length < 5) {
      return;
    }
    const fmt = (vec) => vec.map((c) => c.toFixed(2)).join(", ");
    clientAC.pushDetection({
      type: 100,
      data: [`speed(${(3.6 * speed).toFixed(1)}km/h)`, `height(${height.toFixed(1)}m)`],
      debugData: violations.map(
        (v) =>
          `time(${now - v.time}ms) from(${fmt(v.from)}) to(${fmt(v.to)}) moved(${v.moved.toFixed(2)}m) speed(${(3.6 * v.speed).toFixed(1)}km/h) height(${v.height.toFixed(1)}m)`
      ),
      secret: false,
      video: true,
    });
    violations = [];
  }, 500);
};
