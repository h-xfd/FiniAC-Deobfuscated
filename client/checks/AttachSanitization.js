"use strict";

const Config = require("../config/Config").default;
const Scheduler = require("../util/Scheduler").default;
const { clientState } = require("../state/ClientState");

/**
 * GTA5 only: toggles OneSync remote-attachment sanitization off while another
 * player is within "AttachSanitizationRange" (default 7) of us, on otherwise.
 * Only active while "AntiRemoteAttach" is enabled (else forced off).
 */
exports.attachSanitization = () => {
  if (Config.get("Game") !== "gta5") {
    return;
  }
  let currentState = null;
  const setSanitization = (enabled) => {
    if (currentState !== enabled) {
      currentState = enabled;
      OnesyncEnableRemoteAttachmentSanitization(enabled);
    }
  };

  const isPlayerNearby = () => {
    const ped = clientState.ped;
    if (!ped) {
      return false;
    }
    const entityCoords = GetEntityCoords(ped);
    const range = Config.get("AttachSanitizationRange", 7);
    const rangeSq = range * range;
    for (const player of GetActivePlayers()) {
      const playerPed = GetPlayerPed(player);
      if (!playerPed || playerPed === ped || !DoesEntityExist(playerPed)) {
        continue;
      }
      const otherCoords = GetEntityCoords(playerPed);
      const dx = otherCoords[0] - entityCoords[0];
      const dy = otherCoords[1] - entityCoords[1];
      const dz = otherCoords[2] - entityCoords[2];
      if (dx * dx + dy * dy + dz * dz <= rangeSq) {
        return true;
      }
    }
    return false;
  };

  Scheduler.schedule("as", () => {
    if (Config.get("AntiRemoteAttach", false)) {
      setSanitization(!isPlayerNearby());
    } else {
      setSanitization(false);
    }
  }, 3000);
};
