"use strict";

/**
 * Fan-out of game events (baseevents, spawn, damage, gunshots) to any number
 * of registered listeners.
 */

const playerDiedListeners = [];
const playerKilledListeners = [];
const playerWastedListeners = [];
const playerSpawnedListeners = [];
const entityDamagedListeners = [];
const gunShotListeners = [];
const gunShotBulletImpactListeners = [];

exports.initEvents = function () {
  on("baseevents:onPlayerDied", (killerType, coords) => {
    for (const listener of playerDiedListeners) listener(killerType, coords);
  });
  on("baseevents:onPlayerKilled", (killerId, data) => {
    for (const listener of playerKilledListeners) listener(killerId, data);
  });
  on("baseevents:onPlayerWasted", (coords) => {
    for (const listener of playerWastedListeners) listener(coords);
  });
  on("playerSpawned", (spawn) => {
    for (const listener of playerSpawnedListeners) listener(spawn);
  });
  on("entityDamaged", (victim, culprit, weapon, baseDamage) => {
    for (const listener of entityDamagedListeners) listener(victim, culprit, weapon, baseDamage);
  });
  on("CEventGunShot", (entities, eventEntity) => {
    for (const listener of gunShotListeners) listener(entities, eventEntity);
  });
  on("CEventGunShotBulletImpact", (entities, eventEntity) => {
    for (const listener of gunShotBulletImpactListeners) listener(entities, eventEntity);
  });
};

exports.onPlayerDied = function (listener) {
  playerDiedListeners.push(listener);
};
exports.onPlayerKilled = function (listener) {
  playerKilledListeners.push(listener);
};
exports.onPlayerWasted = function (listener) {
  playerWastedListeners.push(listener);
};
exports.onPlayerSpawned = function (listener) {
  playerSpawnedListeners.push(listener);
};
exports.onEntityDamaged = function (listener) {
  entityDamagedListeners.push(listener);
};
exports.onGunShot = function (listener) {
  gunShotListeners.push(listener);
};
exports.onGunShotBulletImpact = function (listener) {
  gunShotBulletImpactListeners.push(listener);
};
