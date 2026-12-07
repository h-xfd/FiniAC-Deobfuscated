"use strict";

/**
 * Weapon lookup helpers built from the weapon data table.
 */
const weaponData = require("./WeaponStats").default;

/** Converts a hash to a signed 32-bit integer. */
function toSignedHash(hash) {
  return 0 | hash;
}

const weaponsByHashMap = new Map();
const weaponsByNameMap = new Map();
const weaponsByClassMap = new Map();

for (const [name, data] of Object.entries(weaponData)) {
  const weapon = {
    ...data,
    name: name,
    hash: GetHashKey(name)
  };
  weaponsByHashMap.set(weapon.hash, weapon);
  weaponsByNameMap.set(name, weapon);
  const classList = weaponsByClassMap.get(data.class) ?? [];
  classList.push(weapon);
  weaponsByClassMap.set(data.class, classList);
}

function weaponByHash(hash) {
  return weaponsByHashMap.get(toSignedHash(hash)) ?? null;
}

exports.toSignedHash = toSignedHash;
exports.weaponByHash = weaponByHash;

exports.weaponByName = function (name) {
  return weaponsByNameMap.get(name.toLowerCase()) ?? null;
};

exports.weaponsByClass = function (weaponClass) {
  return weaponsByClassMap.get(weaponClass) ?? [];
};

exports.weaponClassOf = function (hash) {
  return weaponByHash(hash)?.class ?? null;
};

exports.weaponLogName = function (hash) {
  return weaponByHash(hash)?.name ?? toSignedHash(hash).toString();
};

exports.isLocalOnlyWeapon = function (hash) {
  return weaponByHash(hash)?.localOnly === true;
};
