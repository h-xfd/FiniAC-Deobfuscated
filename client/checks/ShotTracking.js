"use strict";

const Config = require("../config/Config").default;
const { clientState } = require("../state/ClientState");

/** Buffered shots that hit a player (max 256, oldest dropped first). */
const trackedShots = [];

const roundCoords = (coords) => [Math.round(coords[0]), Math.round(coords[1]), Math.round(coords[2])];

/** Record every player-hitting shot published on `clientState.shot` (when "ShotTracking" is enabled). */
exports.initShotTracking = function () {
  clientState.subscribe("shot", (previous, shot) => {
    if (
      Config.get("ShotTracking", false) &&
      shot &&
      shot.hitPlayer &&
      shot.bone &&
      shot.victimServerId !== null &&
      shot.victimPos
    ) {
      if (trackedShots.length >= 256) {
        trackedShots.shift();
      }
      trackedShots.push({
        timestamp: shot.time,
        bone: shot.bone,
        weapon: shot.weapon,
        shooterPos: roundCoords(shot.shooterPos),
        victimPos: roundCoords(shot.victimPos),
        victimServerId: shot.victimServerId,
        crosshairDist: shot.crosshairDist === null ? null : Math.round(1000 * shot.crosshairDist),
      });
    }
  });
};

/** Remove and return all buffered shots. */
exports.drainShots = function () {
  if (trackedShots.length === 0) {
    return [];
  }
  return trackedShots.splice(0, trackedShots.length);
};
