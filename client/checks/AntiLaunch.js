"use strict";

const Config = require("../config/Config").default;
const { GetDistance } = require("../util/Utils");
const { clientState } = require("../state/ClientState");

/**
 * Detects being launched by a remote player attached to us: if our Z rises
 * 15+ units within ~1s while on foot and another player's ped (more than 10
 * units away) is attached to our ped, send a "launch" report (10 s cooldown).
 * Gated by "AntiRemoteAttach".
 */
exports.antiLaunch = (clientAC) => {
  const heightHistory = [];
  let lastReportAt = 0;
  clientState.subscribe("pedCoords", (previous, coords) => {
    const now = Date.now();
    heightHistory.push({ t: now, z: coords[2] });
    while (heightHistory.length > 1 && now - heightHistory[1].t > 1000) {
      heightHistory.shift();
    }
    if (clientState.isInVehicle || now - lastReportAt < 10000) {
      return;
    }
    let minZ = Infinity;
    for (const sample of heightHistory) {
      if (sample.z < minZ) {
        minZ = sample.z;
      }
    }
    const rise = coords[2] - minZ;
    if (rise < 15 || !Config.get("AntiRemoteAttach", false)) {
      return;
    }
    const ped = clientState.ped;
    if (ped && !GetEntityAttachedTo(ped)) {
      for (const player of GetActivePlayers()) {
        const playerPed = GetPlayerPed(player);
        if (!playerPed || playerPed === ped || GetEntityAttachedTo(playerPed) !== ped) {
          continue;
        }
        const entityCoords = GetEntityCoords(playerPed);
        const distance = GetDistance(...entityCoords, ...coords, true);
        if (distance <= 10) {
          continue;
        }
        lastReportAt = now;
        const report = {
          attacker: GetPlayerServerId(Number(player)),
          // NOTE: odd key "n{ty" looks like an obfuscation artefact (probably the rise/height); kept verbatim.
          ["n{ty"]: rise,
          dist: distance,
          attackerPos: entityCoords,
          victimPos: coords,
          victimVel: GetEntityVelocity(ped),
        };
        clientAC.send("launch", report);
        return;
      }
    }
  });
};
