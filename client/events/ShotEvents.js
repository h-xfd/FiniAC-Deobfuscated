"use strict";

const Config = require("../config/Config").default;
const { clientState } = require("../state/ClientState");
const { onGunShot, onGunShotBulletImpact, onEntityDamaged } = require("./GameEvents");
const Natives = require("../natives/Natives");

/** Reset flag 14 = ped is shooting this frame. */
const isPedShooting = (ped) => GetPedResetFlag(ped, 14);

/** True if any component of the vector is exactly 0 (treated as "no impact"). */
const hasZeroComponent = (coord) => coord[0] === 0 || coord[1] === 0 || coord[2] === 0;

let lastGunShotAt = 0;
let lastBulletImpactAt = 0;
let impactAvailableAtLastShot = false;

/** Resolve after two macrotask hops (roughly the next frame). */
exports.nextFrame = () => new Promise((resolve) => setTimeout(() => setTimeout(resolve, 0), 0));

/** Project a world coordinate to the screen and measure its distance from the crosshair. */
exports.projectImpact = (coord) => {
  const [onScreen, screenX, screenY] = Natives._GetScreenCoordFromWorldCoord(coord[0], coord[1], coord[2]);
  return {
    onScreen: !!onScreen,
    screenX: onScreen ? screenX : null,
    screenY: onScreen ? screenY : null,
    crosshairDist: onScreen ? Math.hypot(screenX - 0.5, screenY - 0.5) : null,
  };
};

/**
 * GTA5 only: translate local-player gunshot, bullet impact and player-damage
 * events into `playerShot`, `playerBulletImpact` and `playerHitPlayer`
 * updates on clientState.
 */
exports.initShotEvents = function () {
  if (Config.get("Game", "gta5") === "rdr3") {
    return;
  }

  onGunShot((entities, shooter) => {
    const ped = clientState.ped;
    if (shooter !== ped) {
      return;
    }
    const now = Date.now();
    const sinceLast = now - lastGunShotAt;
    if (sinceLast >= 0 && sinceLast < 10) {
      return;
    }
    if (!isPedShooting(ped)) {
      return;
    }
    lastGunShotAt = now;
    const [impactAvailable] = Natives._GetPedLastWeaponImpactCoord(ped);
    impactAvailableAtLastShot = impactAvailable;
    const playerShot = {
      time: now,
      frame: Natives._GetFrameCount(),
      weapon: clientState.weapon,
      weaponGroup: clientState.weaponGroup,
      shooterPos: Natives._GetEntityCoords(ped),
      camCoord: Natives._GetGameplayCamCoord(),
      camRot: Natives._GetGameplayCamRot(2),
      impactAvailableAtShot: impactAvailable,
    };
    clientState.update({ playerShot });
  });

  onGunShotBulletImpact(async (entities, shooter) => {
    const ped = clientState.ped;
    if (shooter !== ped) {
      return;
    }
    const now = Date.now();
    const sinceLast = now - lastBulletImpactAt;
    if (sinceLast >= 0 && sinceLast < 10) {
      return;
    }
    const frame = Natives._GetFrameCount();
    const [hasImpact, impactCoord] = Natives._GetPedLastWeaponImpactCoord(ped);
    if (!hasImpact || !impactCoord || hasZeroComponent(impactCoord)) {
      return;
    }
    lastBulletImpactAt = now;
    if (impactAvailableAtLastShot) {
      await exports.nextFrame();
    }
    const playerBulletImpact = Object.assign(
      {
        time: now,
        frame,
        impactCoord,
      },
      exports.projectImpact(impactCoord)
    );
    clientState.update({ playerBulletImpact });
  });

  onEntityDamaged((victim, culprit, weapon, baseDamage) => {
    const ped = clientState.ped;
    if (culprit !== ped) {
      return;
    }
    if (!Natives._IsPedAPlayer(victim)) {
      return;
    }
    const [, bone] = Natives._GetPedLastDamageBone(victim);
    const [hasImpact, impactCoord] = Natives._GetPedLastWeaponImpactCoord(ped);
    const impactCoordAtDamage = hasImpact && impactCoord && !hasZeroComponent(impactCoord) ? impactCoord : null;
    const playerHitPlayer = {
      time: Date.now(),
      frame: Natives._GetFrameCount(),
      victim,
      victimServerId: Natives._GetPlayerServerId(Natives._NetworkGetEntityOwner(victim)),
      victimPos: Natives._GetEntityCoords(victim),
      bone,
      weapon,
      weaponGroup: weapon === clientState.weapon ? clientState.weaponGroup : Natives._GetWeapontypeGroup(weapon),
      baseDamage,
      shooterPos: Natives._GetEntityCoords(ped),
      victimHealth: GetEntityHealth(victim) + GetPedArmour(victim),
      impactCoordAtDamage,
      isPedShootingAtDamage: isPedShooting(ped),
    };
    clientState.update({ playerHitPlayer });
  });
};
