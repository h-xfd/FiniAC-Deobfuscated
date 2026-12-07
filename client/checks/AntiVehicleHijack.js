"use strict";

const Config = require("../config/Config").default;
const { GetDistance } = require("../util/Utils");
const Scheduler = require("../util/Scheduler").default;
const { clientState } = require("../state/ClientState");

/**
 * GTA5 only: detects warping into the driver seat of a vehicle that another
 * player was driving less than 1 s earlier (without the enter-vehicle task).
 * Reports type 75 "vehicle-hijack" (secret, 10 s cooldown).
 * Gated by "AntiVehicleHijack" (default true).
 */
exports.antiVehicleHijack = (clientAC) => {
  if (Config.get("Game") !== "gta5") {
    return;
  }
  /** vehicle -> { ped, player, at } for vehicles recently driven by other players */
  const recentDrivers = new Map();
  let lastOnFootCoords = null;
  let lastReportAt = 0;
  const id = PlayerId();

  Scheduler.schedule("vh", () => {
    if (!Config.get("AntiVehicleHijack", true)) {
      return;
    }
    const now = Date.now();
    const ped = clientState.ped;
    if (!clientState.isInVehicle) {
      lastOnFootCoords = clientState.pedCoords;
    }
    for (const player of GetActivePlayers()) {
      const playerPed = GetPlayerPed(player);
      if (!playerPed || playerPed === ped) {
        continue;
      }
      const vehiclePedIsIn = GetVehiclePedIsIn(playerPed, false);
      if (vehiclePedIsIn && GetPedInVehicleSeat(vehiclePedIsIn, -1) === playerPed) {
        recentDrivers.set(vehiclePedIsIn, {
          ped: playerPed,
          player: Number(player),
          at: now,
        });
      }
    }
    for (const [vehicle, driver] of recentDrivers) {
      if (now - driver.at > 1000) {
        recentDrivers.delete(vehicle);
      }
    }
  }, 250);

  on("gameEventTriggered", (eventName, args) => {
    if (eventName !== "CEventNetworkPlayerEnteredVehicle" || !Config.get("AntiVehicleHijack", true)) {
      return;
    }
    const ped = clientState.ped;
    const [enteringEntity, vehicle] = args;
    if (enteringEntity !== id && enteringEntity !== ped) {
      return;
    }
    if (!vehicle || !DoesEntityExist(vehicle)) {
      return;
    }
    const entityPopulationType = GetEntityPopulationType(vehicle);
    if (entityPopulationType === 0 || entityPopulationType === 7) {
      return;
    }
    if (GetPedInVehicleSeat(vehicle, -1) !== ped) {
      return;
    }
    if (GetIsTaskActive(ped, 160) || GetSeatPedIsTryingToEnter(ped) !== -3) {
      return;
    }
    const now = Date.now();
    const previousDriver = recentDrivers.get(vehicle);
    if (!previousDriver || now - previousDriver.at > 1000) {
      return;
    }
    if (now - lastReportAt < 10000) {
      return;
    }
    lastReportAt = now;
    const entityCoords = GetEntityCoords(vehicle);
    const warpDistance = lastOnFootCoords ? GetDistance(...lastOnFootCoords, ...entityCoords, true) : -1;
    const previousDriverVehicle = GetVehiclePedIsIn(previousDriver.ped, false);
    const [scriptName] = GetEntityScript(vehicle);
    clientAC.pushDetection({
      type: 75,
      data: ["vehicle-hijack", `victim(${GetPlayerServerId(previousDriver.player)})`],
      debugData: [
        `hash(${GetEntityModel(vehicle)})`,
        `popType(${entityPopulationType})`,
        `resource(${scriptName})`,
        `owner(${GetPlayerServerId(NetworkGetEntityOwner(vehicle))})`,
        `prevDriverAge(${now - previousDriver.at}ms)`,
        `prevDriverStillIn(${previousDriverVehicle === vehicle})`,
        `warpDist(${warpDistance.toFixed(1)}m)`,
        `speed(${GetEntitySpeed(vehicle).toFixed(1)})`,
        `vehPos(${entityCoords.map((c) => c.toFixed(1)).join(", ")})`,
      ],
      secret: true,
    });
  });
};
