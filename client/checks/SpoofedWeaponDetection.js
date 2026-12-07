"use strict";

const Config = require("../config/Config").default;
const { clientState } = require("../state/ClientState");
const { _GetSelectedPedWeapon } = require("../natives/Natives");

/**
 * Detect shots fired while the state reports WEAPON_UNARMED and the raw
 * native confirms it (type 92, secret). Enabled by "AntiSpoofedWeapon".
 */
exports.spoofedWeaponDetection = (clientAC) => {
  if (!Config.get("AntiSpoofedWeapon", false)) {
    return;
  }
  const unarmedHash = GetHashKey("WEAPON_UNARMED");
  clientState.subscribe("lastShotAtMs", () => {
    if (clientState.weapon !== unarmedHash) {
      return;
    }
    const ped = clientState.ped;
    if (_GetSelectedPedWeapon(ped) === unarmedHash) {
      clientAC.pushDetection({
        type: 92,
        data: ["weapon(unarmed)"],
        secret: true,
      });
    }
  });
};
