"use strict";

const Scheduler = require("../util/Scheduler").default;
const RateCounter = require("../util/RateCounter").default;
const Config = require("../config/Config").default;
const { clientState } = require("../state/ClientState");
const { onGunShot } = require("../events/GameEvents");
const { GetDistance } = require("../util/Utils");
const { readBlipPosition } = require("./AntiNoclipV2");
const Natives = require("../natives/Natives");

const UNARMED_HASH = GetHashKey("WEAPON_UNARMED");

/**
 * Run `check` now with a "confirm" callback; if the check fires, run it again
 * on the next tick with the real `report` callback (filters one-frame noise).
 */
const confirmNextTick = (check, report) => {
  check(() => {
    setTimeout(() => check(report), 0);
  });
};

/** Gun weapon groups (hashes). */
const GUN_GROUPS = new Set(
  ["GROUP_PISTOL", "GROUP_SMG", "GROUP_RIFLE", "GROUP_MG", "GROUP_SHOTGUN", "GROUP_SNIPER"].map((group) => GetHashKey(group))
);

const formatVec = (vec) => vec.map((c) => c.toFixed(2)).join(", ");

/** Common ped-context debug lines appended to coordinate-variance reports. */
const pedContext = (ped, coords) => {
  const [groundHit, groundZ] = GetGroundZFor_3dCoord(coords[0], coords[1], coords[2], false);
  return [
    `inVehicle(${GetPedConfigFlag(ped, 62)})`,
    `vehicle(${GetVehiclePedIsIn(ped, false)})`,
    `height(${GetEntityHeightAboveGround(ped).toFixed(2)})`,
    `probe(${groundHit} ${groundZ.toFixed(2)})`,
    `frozen(${IsEntityPositionFrozen(ped)})`,
    `attached(${IsEntityAttached(ped)})`,
    `dead(${IsPedDeadOrDying(ped)})`,
    `ragdoll(${IsPedRagdoll(ped)})`,
    `camDist(${GetDistance(...GetFinalRenderedCamCoord(), ...coords).toFixed(1)})`,
    `interior(${GetInteriorFromEntity(ped)})`,
    `collision(${HasCollisionLoadedAroundEntity(ped)})`,
    `switch(${IsPlayerSwitchInProgress()})`,
  ];
};

/** Allowed speed/velocity mismatch: 0.1% of magnitude, at least 0.01. */
const velocityTolerance = (magnitude) => Math.max(0.01, 0.001 * magnitude);

/** Mouse look controls compared against their unbound values. */
const LOOK_CONTROLS = [1, 2];

/** Shot-related variance: fires without the shooting native, unarmed shots, shots without events. */
function watchShotVariance(report) {
  // Shots flagged by reset flag while IsPedShooting disagrees; repeated unarmed "gun task" shots.
  const unarmedShotTimes = [];
  clientState.subscribe("lastShotAtMs", () => {
    if (!IsPedShooting(clientState.ped)) {
      report(["sv1"]);
    }
    if (IsPedInAnyVehicle(clientState.ped, true)) {
      return;
    }
    if (GetSelectedPedWeapon(clientState.ped) !== UNARMED_HASH || !GetIsTaskActive(clientState.ped, 290)) {
      unarmedShotTimes.length = 0;
      return;
    }
    const now = Date.now();
    while (unarmedShotTimes.length && now - unarmedShotTimes[0] > 5000) {
      unarmedShotTimes.shift();
    }
    unarmedShotTimes.push(now);
    if (unarmedShotTimes.length >= 3) {
      report([
        "sv:w",
        `shots(${unarmedShotTimes.length})`,
        `spanMs(${now - unarmedShotTimes[0]})`,
        `current(${GetCurrentPedWeapon(clientState.ped, true)[1]})`,
        `cached(${clientState.weapon})`,
        `gunTask(${GetIsTaskActive(clientState.ped, 290)})`,
        `aimFlag(${GetPedConfigFlag(clientState.ped, 78)})`,
        `frames(${GetFrameCount() - clientState.lastShotFrame})`,
      ]);
    }
  });

  // Gunshot events from our ped while no local shooting state was observed.
  const strikes = new RateCounter(10000);
  let events = [];
  let lastAmmo = null;
  onGunShot((witnesses, shooter) => {
    if (shooter !== clientState.ped) {
      return;
    }
    const ped = clientState.ped;
    const weapon = clientState.weapon;
    const [, clip] = GetAmmoInClip(ped, weapon);
    const ammoInPedWeapon = GetAmmoInPedWeapon(ped, weapon);
    const clipDelta = lastAmmo && lastAmmo.weapon === weapon ? clip - lastAmmo.clip : null;
    const totalDelta = lastAmmo && lastAmmo.weapon === weapon ? ammoInPedWeapon - lastAmmo.total : null;
    lastAmmo = { weapon, clip, total: ammoInPedWeapon };
    if (
      IsPedShooting(ped) ||
      GetFrameCount() - clientState.lastShotFrame <= 1 ||
      !GUN_GROUPS.has(clientState.weaponGroup) ||
      !GetIsTaskActive(ped, 290) ||
      GetPedConfigFlag(ped, 62)
    ) {
      strikes.reset("sv2");
      events = [];
      return;
    }
    events.push(
      [
        `flag=${GetPedResetFlag(ped, 14)}`,
        `aimTask=${GetIsTaskActive(ped, 4)}`,
        `aimFlag=${GetPedConfigFlag(ped, 78)}`,
        `clip=${clip}${clipDelta === null ? "" : `(${clipDelta})`}`,
        `total=${ammoInPedWeapon}${totalDelta === null ? "" : `(${totalDelta})`}`,
        `attack=${IsDisabledControlPressed(0, 24) || IsControlPressed(0, 24)}`,
        `sinceFlag=${Date.now() - clientState.lastShotAtMs}ms`,
        `witnesses=${witnesses.length}`,
      ].join(" ")
    );
    strikes.increment("sv2");
    if (strikes.isExceeded("sv2", 3)) {
      strikes.reset("sv2");
      report([
        "sv2",
        `weapon(${weapon})`,
        "strikes(3)",
        `group(${clientState.weaponGroup})`,
        `aimCam(${IsAimCamActive()})`,
        `viewMode(${GetFollowPedCamViewMode()})`,
        `events(${events.join(" | ")})`,
      ]);
      events = [];
    }
  });
}

/** Local fire flagged repeatedly without any gunshot event / published shot. */
function watchShotsWithoutEvents(report) {
  let fires = 0;
  let fireLog = [];
  let lastAmmo = null;
  let lastRawEventAt = 0;
  let lastPublishedAt = 0;

  onGunShot((witnesses, shooter) => {
    if (shooter === clientState.ped) {
      lastRawEventAt = Date.now();
    }
  });
  clientState.subscribe("playerShot", (previous, shot) => {
    if (shot) {
      lastPublishedAt = Date.now();
      fires = 0;
      fireLog = [];
    }
  });
  clientState.subscribe("lastShotAtMs", () => {
    if (!GUN_GROUPS.has(clientState.weaponGroup) || clientState.isInVehicle) {
      fires = 0;
      fireLog = [];
      return;
    }
    const ped = clientState.ped;
    const weapon = clientState.weapon;
    if (GetPedResetFlag(ped, 62)) {
      report(["sv:suppressflag", `weapon(${weapon})`]);
      fires = 0;
      fireLog = [];
      return;
    }
    const [, clip] = GetAmmoInClip(ped, weapon);
    const ammoInPedWeapon = GetAmmoInPedWeapon(ped, weapon);
    const clipDelta = lastAmmo && lastAmmo.weapon === weapon ? clip - lastAmmo.clip : null;
    const totalDelta = lastAmmo && lastAmmo.weapon === weapon ? ammoInPedWeapon - lastAmmo.total : null;
    lastAmmo = { weapon, clip, total: ammoInPedWeapon };
    const now = Date.now();
    fireLog.push(
      [
        `native=${IsPedShooting(ped)}`,
        `gunTask=${GetIsTaskActive(ped, 290)}`,
        `aimTask=${GetIsTaskActive(ped, 4)}`,
        `aimFlag=${GetPedConfigFlag(ped, 78)}`,
        `clip=${clip}${clipDelta === null ? "" : `(${clipDelta})`}`,
        `total=${ammoInPedWeapon}${totalDelta === null ? "" : `(${totalDelta})`}`,
        `attack=${IsDisabledControlPressed(0, 24) || IsControlPressed(0, 24)}`,
        `rawEvent=${lastRawEventAt ? `${now - lastRawEventAt}ms` : "never"}`,
        `published=${lastPublishedAt ? `${now - lastPublishedAt}ms` : "never"}`,
        `silenced=${IsPedCurrentWeaponSilenced(ped)}`,
      ].join(" ")
    );
    if (fireLog.length > 5) {
      fireLog.shift();
    }
    fires++;
    if (fires >= 5) {
      report([
        "sv:noevent",
        `fires(${fires})`,
        `weapon(${weapon})`,
        `group(${clientState.weaponGroup})`,
        `aimCam(${IsAimCamActive()})`,
        `viewMode(${GetFollowPedCamViewMode()})`,
        `frame(${GetFrameCount()})`,
        `lastShotFrame(${clientState.lastShotFrame})`,
        `fires(${fireLog.join(" | ")})`,
      ]);
      fires = 0;
      fireLog = [];
    }
  });
}

/** Aim-state variance: aiming tasks/flags without an aim cam, unarmed aiming. */
function watchAimVariance(report) {
  let strikes = 0;
  Scheduler.schedule("av", () => {
    const ped = clientState.ped;
    confirmNextTick((fire) => {
      if (IsFirstPersonAimCamActive() && !IsAimCamActive()) {
        fire(["av:fp"]);
      }
    }, report);

    if (
      !(GetIsTaskActive(ped, 6) && GetIsTaskActive(ped, 4) && GetPedConfigFlag(ped, 78)) ||
      IsAimCamActive() ||
      IsFollowPedCamActive() ||
      GetFollowPedCamViewMode() >= 3 ||
      IsPlayerSwitchInProgress()
    ) {
      strikes = 0;
    } else {
      strikes++;
      if (strikes >= 3) {
        strikes = 0;
        report([
          "av:cam",
          `taskGun(${GetIsTaskActive(ped, 290)})`,
          `gameplayCam(${IsGameplayCamRendering()})`,
          `viewMode(${GetFollowPedCamViewMode()})`,
          `weapon(${GetSelectedPedWeapon(ped)})`,
        ]);
      }
    }

    confirmNextTick((fire) => {
      const ped2 = clientState.ped;
      if (
        GetIsTaskActive(ped2, 6) &&
        GetFollowPedCamViewMode() < 3 &&
        !IsFirstPersonAimCamActive() &&
        GetIsTaskActive(ped2, 4) &&
        GetPedConfigFlag(ped2, 78) &&
        GetSelectedPedWeapon(ped2) === UNARMED_HASH &&
        GetCurrentPedWeapon(ped2, true)[1] === UNARMED_HASH
      ) {
        fire([
          "wv:aim",
          `current(${GetCurrentPedWeapon(ped2, true)[1]})`,
          `gunTask(${GetIsTaskActive(ped2, 290)})`,
          `aimCam(${IsAimCamActive()})`,
          `viewMode(${GetFollowPedCamViewMode()})`,
          `inCover(${GetIsTaskActive(ped2, 309)})`,
        ]);
      }
    }, report);
  }, 1000);
}

/** Coordinate variance: entity coords vs. own offset, frozen coords while the blip keeps moving. */
function watchCoordVariance(report) {
  let lastCoords = null;
  let lastBlip = null;
  let blipTrail = [];
  Scheduler.schedule("cv", () => {
    confirmNextTick((fire) => {
      const ped2 = clientState.ped;
      if (GetPedConfigFlag(ped2, 62)) {
        return;
      }
      const entityCoords2 = GetEntityCoords(ped2);
      const offsetFromEntityInWorldCoords = GetOffsetFromEntityInWorldCoords(ped2, 0, 0, 0);
      const distance = GetDistance(...entityCoords2, ...offsetFromEntityInWorldCoords);
      if (distance > 0.01) {
        const blip = readBlipPosition();
        fire([
          "cv:self",
          `coords(${formatVec(entityCoords2)})`,
          `self(${formatVec(offsetFromEntityInWorldCoords)})`,
          `delta(${distance.toFixed(2)})`,
          `blip(${blip ? formatVec(blip) : null})`,
          ...pedContext(ped2, entityCoords2),
        ]);
      }
    }, report);

    const ped = clientState.ped;
    const entityCoords = GetEntityCoords(ped);
    const blip = readBlipPosition();
    const previousCoords = lastCoords;
    const previousBlip = lastBlip;
    lastCoords = entityCoords;
    lastBlip = blip;
    if (
      DoesEntityExist(ped) &&
      GetVehiclePedIsIn(ped, false) === 0 &&
      GetEntityAttachedTo(ped) === 0 &&
      blip &&
      previousBlip &&
      previousCoords &&
      GetDistance(...previousCoords, ...entityCoords) === 0 &&
      !(GetDistance(...previousBlip, ...blip) < 5)
    ) {
      if (!blipTrail.length) {
        blipTrail.push(previousBlip);
      }
      blipTrail.push(blip);
      if (blipTrail.length > 3) {
        report([
          "cv:blip",
          `coords(${formatVec(entityCoords)})`,
          `blip(${blipTrail.map(formatVec).join(" -> ")})`,
          `self(${formatVec(GetOffsetFromEntityInWorldCoords(ped, 0, 0, 0))})`,
          ...pedContext(ped, entityCoords),
        ]);
        blipTrail = [];
      }
    } else {
      blipTrail = [];
    }
  }, 3000);
}

/** Ground-probe variance: GetGroundZFor_3dCoord results that depend on the probe start height. */
function watchGroundVariance(report) {
  let strikes = 0;
  Scheduler.schedule("gv", () => {
    const interiorFromEntity = GetInteriorFromEntity(clientState.ped);
    if (interiorFromEntity !== 0) {
      strikes = 0;
      return;
    }
    const [x, y, z] = clientState.pedCoords;
    const gap = 30 + 50 * Math.random();
    const probes = [z + gap, z, z - gap].map((start) => {
      const [hit, ground] = GetGroundZFor_3dCoord(x, y, start, false);
      return { start, hit, ground };
    });
    let verdict = null;
    for (const probe of probes) {
      if (probe.hit && probe.ground > probe.start + 0.5) {
        verdict = "aboveStart";
      }
    }
    for (let i = 1; i < probes.length && !verdict; i++) {
      const upper = probes[i - 1];
      const lower = probes[i];
      if (upper.hit && lower.hit) {
        if (lower.ground > upper.ground + 0.01) {
          verdict = "inverted";
        } else if (Math.abs(upper.ground - lower.ground - gap) < 0.05) {
          verdict = "tracksArgument";
        }
      }
    }
    if (verdict) {
      strikes++;
      if (strikes >= 3) {
        strikes = 0;
        report([
          "gv:probe",
          verdict,
          `z(${z.toFixed(2)})`,
          `gap(${gap.toFixed(2)})`,
          ...probes.map((p, i) => `p${i}(${p.start.toFixed(2)} ${p.hit} ${p.ground.toFixed(2)})`),
          `height(${GetEntityHeightAboveGround(clientState.ped).toFixed(2)})`,
          `interior(${interiorFromEntity})`,
          `collision(${HasCollisionLoadedAroundEntity(clientState.ped)})`,
        ]);
      }
    } else {
      strikes = 0;
    }
  }, 3000);
}

/** Ped task variance: falling/vault/swim/parachute/vehicle natives vs. tasks and flags. */
function watchPedTaskVariance(report) {
  let fallStrikes = 0;
  Scheduler.schedule("ped", () => {
    const ped = clientState.ped;
    const isTaskActive = GetIsTaskActive(ped, 423);
    if (IsPedFalling(ped) || GetPedResetFlag(ped, 19) || !isTaskActive || GetIsTaskActive(ped, 335) || GetIsTaskActive(ped, 16)) {
      fallStrikes = 0;
    } else {
      fallStrikes++;
      if (fallStrikes >= 3) {
        report([
          "ptv:fall",
          `native(${IsPedFalling(ped)})`,
          `flag(${GetPedResetFlag(ped, 125)})`,
          `inAir(${IsEntityInAir(ped)})`,
          `ragdoll(${IsPedRagdoll(ped)})`,
          `highFall(${GetIsTaskActive(ped, 396)})`,
          `height(${GetEntityHeightAboveGround(ped).toFixed(2)})`,
          `speed(${GetEntitySpeed(ped).toFixed(2)})`,
        ]);
        fallStrikes = 0;
      }
    }
    if (GetIsTaskActive(ped, 50) && !IsPedVaulting(ped) && !IsPedClimbing(ped)) {
      report(["ptv:vault"]);
    }
    if (IsPedSwimming(ped) !== GetPedConfigFlag(ped, 65)) {
      report(["ptv:swimflag"]);
    }
    if (GetIsTaskActive(ped, 281) && !IsPedSwimming(ped)) {
      report(["ptv:swimtask"]);
    }
    confirmNextTick((fire) => {
      const ped2 = clientState.ped;
      const isTaskActive2 = GetIsTaskActive(ped2, 335);
      const pedParachuteState = GetPedParachuteState(ped2);
      if (Boolean(isTaskActive2) !== pedParachuteState >= 0) {
        fire(["ptv:para", `task(${isTaskActive2})`, `state(${pedParachuteState})`]);
      }
    }, report);
    const pedConfigFlag = GetPedConfigFlag(ped, 62);
    const pedInAnyVehicle = IsPedInAnyVehicle(ped, false);
    if (pedConfigFlag && !pedInAnyVehicle) {
      report(["ptv:veh"]);
    }
    confirmNextTick((fire) => {
      if (IsPedInAnyVehicle(ped, false) && !GetPedConfigFlag(ped, 62)) {
        fire(["ptv:vehhook"]);
      }
    }, report);
    if (GetVehiclePedIsIn(ped, false) === 0 && pedInAnyVehicle) {
      report(["ptv:vehid"]);
    }
  }, 3000);
}

/** Invariant checks: natives that must agree with the corresponding reset/config flags or tasks. */
function watchInvariants(report) {
  Scheduler.schedule("iv", () => {
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      if (IsPedJumping(ped) !== GetPedResetFlag(ped, 18)) {
        fire(["iv:jump"]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      const pedFalling = IsPedFalling(ped);
      const pedResetFlag = GetPedResetFlag(ped, 125);
      if (pedFalling !== pedResetFlag) {
        fire([
          "iv:fall",
          `native(${pedFalling})`,
          `flag(${pedResetFlag})`,
          `landing(${GetPedResetFlag(ped, 19)})`,
          `jumping(${GetPedResetFlag(ped, 18)})`,
          `taskFall(${GetIsTaskActive(ped, 423)})`,
          `taskJump(${GetIsTaskActive(ped, 422)})`,
          `taskHighFall(${GetIsTaskActive(ped, 396)})`,
          `para(${GetPedParachuteState(ped)})`,
          `ragdoll(${IsPedRagdoll(ped)})`,
          `inVehicle(${GetPedConfigFlag(ped, 62)})`,
          `height(${GetEntityHeightAboveGround(ped).toFixed(2)})`,
        ]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      if (GetPedConfigFlag(ped, 76) && !IsEntityInAir(ped)) {
        fire(["iv:air"]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      if (IsPedInCover(ped, false) !== GetIsTaskActive(ped, 309)) {
        fire(["iv:cover"]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      if (IsPedGoingIntoCover(ped) !== GetIsTaskActive(ped, 300)) {
        fire(["iv:covent"]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      if (IsPedAimingFromCover(ped) && !GetIsTaskActive(ped, 309)) {
        fire(["iv:covaim"]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      if (IsPedInMeleeCombat(ped) !== GetIsTaskActive(ped, 128)) {
        fire(["iv:melee"]);
      }
    }, report);
    confirmNextTick((fire) => {
      const followPedCamViewMode = GetFollowPedCamViewMode();
      const contextViewMode = Natives._GetCamViewModeForContext(0);
      const zoomLevel = Natives._GetFollowPedCamZoomLevel();
      if (!(followPedCamViewMode === contextViewMode && followPedCamViewMode === zoomLevel)) {
        fire(["vm:ctx", `mode(${followPedCamViewMode})`, `ctx(${contextViewMode})`, `zoom(${zoomLevel})`]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      const pedClimbing = IsPedClimbing(ped);
      const pedResetFlag = GetPedResetFlag(ped, 17);
      if (Boolean(pedClimbing) !== Boolean(pedResetFlag)) {
        fire([
          "iv:climb",
          `native(${pedClimbing})`,
          `flag(${pedResetFlag})`,
          `vaulting(${GetPedResetFlag(ped, 98)})`,
          `taskVault(${GetIsTaskActive(ped, 50)})`,
          `inVehicle(${GetPedConfigFlag(ped, 62)})`,
        ]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      if (IsPedShooting(ped) && !GetPedResetFlag(ped, 14)) {
        fire(["iv:shoot"]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      const entityAttachedToAnyPed = IsEntityAttachedToAnyPed(ped);
      const entityAttachedTo = GetEntityAttachedTo(ped);
      const parentIsPed = entityAttachedTo !== 0 && IsEntityAPed(entityAttachedTo);
      if (Boolean(entityAttachedToAnyPed) !== Boolean(parentIsPed)) {
        fire([
          "att:ped",
          `native(${entityAttachedToAnyPed})`,
          `parent(${entityAttachedTo})`,
          `parentIsPed(${parentIsPed})`,
          `attached(${IsEntityAttached(ped)})`,
        ]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      if (!DoesEntityExist(ped)) {
        return;
      }
      const entityModel = GetEntityModel(ped);
      if (!IsPedModel(ped, entityModel)) {
        fire(["mdl:ped", `model(${entityModel})`]);
      }
    }, report);
    confirmNextTick((fire) => {
      if (IsGameplayCamRendering() && IsCinematicCamRendering()) {
        fire(["cam:excl", `renderingCam(${GetRenderingCam()})`]);
      }
    }, report);
    confirmNextTick((fire) => {
      if (HasModelLoaded(67)) {
        fire(["mdl:loaded"]);
      }
    }, report);
    confirmNextTick((fire) => {
      if (IsModelValid(67)) {
        fire(["mdl:valid"]);
      }
    }, report);
    confirmNextTick((fire) => {
      if (IsModelInCdimage(67)) {
        fire(["mdl:cdimage"]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      const entitySpeed = GetEntitySpeed(ped);
      const entityVelocity = GetEntityVelocity(ped);
      const velocityMagnitude = Math.hypot(...entityVelocity);
      if (Math.abs(entitySpeed - velocityMagnitude) > velocityTolerance(velocityMagnitude)) {
        fire([
          "spv:vel",
          `speed(${entitySpeed})`,
          `velocity(${formatVec(entityVelocity)})`,
          `inVehicle(${GetPedConfigFlag(ped, 62)})`,
        ]);
      }
    }, report);
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      const pedConfigFlag = GetPedConfigFlag(ped, 62);
      const entity = pedConfigFlag ? GetVehiclePedIsIn(ped, false) : ped;
      if (entity === 0) {
        return;
      }
      const entityVelocity = GetEntityVelocity(ped);
      const entitySpeedVector = GetEntitySpeedVector(entity, false);
      if (GetDistance(...entityVelocity, ...entitySpeedVector) > velocityTolerance(Math.hypot(...entityVelocity))) {
        fire([
          "spv:vec",
          `velocity(${formatVec(entityVelocity)})`,
          `vector(${formatVec(entitySpeedVector)})`,
          `speed(${GetEntitySpeed(ped)})`,
          `inVehicle(${pedConfigFlag})`,
        ]);
      }
    }, report);
  }, 3000);
}

/** Waypoint variance: GPS route without waypoint, blip coords vs. blip info coords. */
function watchWaypointVariance(report) {
  Scheduler.schedule("wpv", () => {
    confirmNextTick((fire) => {
      const [hasRoute] = GetPosAlongGpsTypeRoute(true, 10, 0);
      if (hasRoute && !IsWaypointActive() && DoesBlipExist(GetFirstBlipInfoId(8))) {
        fire(["wpv:gps"]);
      }
    }, report);
    confirmNextTick((fire) => {
      const firstBlipInfoId = GetFirstBlipInfoId(8);
      if (DoesBlipExist(firstBlipInfoId)) {
        const blipCoords = GetBlipCoords(firstBlipInfoId);
        const blipInfoIdCoord = GetBlipInfoIdCoord(firstBlipInfoId);
        if (Math.abs(blipCoords[0] - blipInfoIdCoord[0]) > 0.01 || Math.abs(blipCoords[1] - blipInfoIdCoord[1]) > 0.01) {
          fire(["wpv:coord"]);
        }
      }
    }, report);
  }, 5000);
}

/** Input variance: keyboard detection per pad, control normals vs. unbound values, control ownership. */
function watchInputVariance(report) {
  Scheduler.schedule("abs", () => {
    confirmNextTick((fire) => {
      const usingKeyboard = IsUsingKeyboard(0);
      const usingKeyboard2 = IsUsingKeyboard(1);
      const usingKeyboard3 = IsUsingKeyboard(2);
      if (!(usingKeyboard === usingKeyboard2 && usingKeyboard === usingKeyboard3)) {
        fire(["kb:arg", `k0(${usingKeyboard})`, `k1(${usingKeyboard2})`, `k2(${usingKeyboard3})`]);
      }
    }, report);
    confirmNextTick((fire) => {
      for (const control of LOOK_CONTROLS) {
        const disabledControlNormal = GetDisabledControlNormal(0, control);
        const unbound = Natives._GetDisabledControlUnboundNormal(0, control);
        const clamped = Math.max(-1, Math.min(1, unbound));
        if (Math.abs(disabledControlNormal - clamped) > 0.000001) {
          fire(["ctl:raw", `control(${control})`, `normal(${disabledControlNormal})`, `unbound(${unbound})`]);
          return;
        }
      }
    }, report);
    confirmNextTick((fire) => {
      for (const control of LOOK_CONTROLS) {
        if (!IsControlEnabled(0, control)) {
          continue;
        }
        DisableControlAction(0, control, false);
        const controlEnabled = IsControlEnabled(0, control);
        const value = Natives._GetControlUnboundNormal(0, control);
        EnableControlAction(0, control, false);
        if (controlEnabled || value !== 0) {
          fire(["ctl:own", `control(${control})`, `enabled(${controlEnabled})`, `value(${value})`]);
          return;
        }
      }
    }, report);
  }, 5000);
}

/** Round-trip checks: setters must change and restore the value read back by getters. */
function watchRoundTrips(report) {
  const checkFlagRoundTrip = (label, getFlag, setFlag, flagId) => {
    confirmNextTick((fire) => {
      const ped = clientState.ped;
      if (!DoesEntityExist(ped)) {
        return;
      }
      const before = Boolean(getFlag(ped, flagId));
      setFlag(ped, flagId, !before);
      const probe = Boolean(getFlag(ped, flagId));
      setFlag(ped, flagId, before);
      const after = Boolean(getFlag(ped, flagId));
      if (!(probe !== before && after === before)) {
        fire([label, `before(${before})`, `probe(${probe})`, `after(${after})`]);
      }
    }, report);
  };
  Scheduler.schedule("abs", () => {
    checkFlagRoundTrip("rt:cfg", GetPedConfigFlag, SetPedConfigFlag, 409);
    checkFlagRoundTrip("rt:reset", GetPedResetFlag, SetPedResetFlag, 197);
    confirmNextTick((fire) => {
      if (!MumbleIsConnected()) {
        return;
      }
      const ped = clientState.ped;
      const before = MumbleGetTalkerProximity(ped);
      const target = before + 0.01;
      MumbleSetTalkerProximity(target);
      const probe = MumbleGetTalkerProximity(ped);
      MumbleSetTalkerProximity(before);
      const after = MumbleGetTalkerProximity(ped);
      if (Math.abs(probe - target) > 0.005 || Math.abs(after - before) > 0.005) {
        fire([
          "rt:mumble",
          `before(${before})`,
          `probe(${probe})`,
          `after(${after})`,
          `connected(${MumbleIsConnected()})`,
        ]);
      }
    }, report);
  }, 5000);
}

/** Shots fired while aiming flags are set but no aim cam is active. */
function watchShotsWithoutAim(report) {
  let strikes = 0;
  clientState.subscribe("lastShotAtMs", () => {
    if (clientState.isAiming || IsAimCamActive()) {
      strikes = 0;
      return;
    }
    const ped = clientState.ped;
    if (
      !GetPedConfigFlag(ped, 78) ||
      GetPedConfigFlag(ped, 62) ||
      Natives._GetCamViewModeForContext(0) === 4 ||
      GetIsTaskActive(ped, 309) ||
      GetIsTaskActive(ped, 335) ||
      IsPlayerSwitchInProgress()
    ) {
      strikes = 0;
    } else {
      strikes++;
      if (strikes >= 5) {
        strikes = 0;
        report([
          "sv:noaim",
          `weapon(${clientState.weapon})`,
          `aimCam(${IsAimCamActive()})`,
          `taskGun(${GetIsTaskActive(ped, 290)})`,
          `aimTask(${GetIsTaskActive(ped, 4)})`,
          `onFoot(${GetIsTaskActive(ped, 6)})`,
          `switch(${IsPlayerSwitchInProgress()})`,
          `renderingCam(${GetRenderingCam()})`,
        ]);
      }
    }
  });
}

/**
 * GTA5 only, gated by "NativeVariance": a battery of consistency checks
 * between natives, flags and tasks that hooked/spoofed natives tend to
 * break. Each distinct variance (first debug entry) is reported once as
 * type 96 (secret, with video).
 */
exports.nativeVarianceDetection = (clientAC) => {
  if (Config.get("Game") !== "gta5") {
    return;
  }
  if (!Config.get("NativeVariance", false)) {
    return;
  }
  const reported = new Set();
  const report = (debugData) => {
    const key = debugData[0];
    if (!reported.has(key)) {
      reported.add(key);
      clientAC.pushDetection({
        type: 96,
        debugData,
        secret: true,
        video: true,
      });
    }
  };
  watchShotVariance(report);
  watchShotsWithoutEvents(report);
  watchAimVariance(report);
  watchCoordVariance(report);
  watchGroundVariance(report);
  watchPedTaskVariance(report);
  watchInvariants(report);
  watchWaypointVariance(report);
  watchInputVariance(report);
  watchRoundTrips(report);
  watchShotsWithoutAim(report);
};
