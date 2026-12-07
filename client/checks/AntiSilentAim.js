"use strict";

const Config = require("../config/Config").default;
const { GetDistance } = require("../util/Utils");
const { getExpensivePedActiveTasks } = require("../util/PedHelpers");
const { clientState, getCameraMovement } = require("../state/ClientState");
const { SampleStats } = require("../util/SampleStats");
const Natives = require("../natives/Natives");

/** Situations where aim analysis is unreliable (vehicle, cover, melee, cinematic/first-person cam, mount). */
const isAimGated = (ped) =>
  Natives._IsPedInAnyVehicle(ped, true) ||
  Natives._IsPedInCover(ped, false) ||
  Natives._IsPedAimingFromCover(ped) ||
  Natives._IsPedGoingIntoCover(ped) ||
  Natives._IsPedInMeleeCombat(ped) ||
  GetFollowPedCamViewMode() >= 3 ||
  IsPedOnMount(ped);

/** Weapon groups always exempt from silent-aim checks (hash -> true). */
const EXEMPT_WEAPON_GROUPS = ["GROUP_MELEE", "GROUP_SHOTGUN", "GROUP_THROWN", "GROUP_UNARMED", "GROUP_SNIPER"].reduce(
  (map, group) => {
    map[GetHashKey(group)] = true;
    return map;
  },
  {}
);

/** Forward unit vector for a camera rotation in degrees. */
const camRotToDirection = (rotation) => {
  const degToRad = Math.PI / 180;
  const yaw = rotation[2] * degToRad;
  const pitch = rotation[0] * degToRad;
  const cosPitch = Math.abs(Math.cos(pitch));
  return [-Math.sin(yaw) * cosPitch, Math.cos(yaw) * cosPitch, Math.sin(pitch)];
};

/**
 * Distance between the impact point and the point at the same distance along
 * the camera's forward ray.
 */
const trajectoryDeviation = (impactCoord, camCoord, direction) => {
  const distance = GetDistance(impactCoord[0], impactCoord[1], impactCoord[2], camCoord[0], camCoord[1], camCoord[2], true);
  const projectedX = camCoord[0] + direction[0] * distance;
  const projectedY = camCoord[1] + direction[1] * distance;
  const projectedZ = camCoord[2] + direction[2] * distance;
  return GetDistance(impactCoord[0], impactCoord[1], impactCoord[2], projectedX, projectedY, projectedZ, true);
};

/**
 * Silent-aim detection on player-hitting shots:
 *  - v1 ("AntiSilentAim", type 55): p75 of crosshair distance from the impact.
 *  - v2 ("AntiSilentAimV2", type 88): p75 of trajectory deviation from the camera ray.
 */
exports.antiSilentAim = (clientAC) => {
  const enterpriseMode = Config.get("EnterpriseSpecialMode", false);
  /** frame -> context captured at the time of the shot */
  const shotContexts = new Map();
  let lastShotTime = 0;

  clientState.subscribe("playerShot", (previous, shot) => {
    if (shot) {
      shotContexts.set(shot.frame, {
        gated: isAimGated(clientState.ped),
        cam200: getCameraMovement(200).total,
        sinceLastShotMs: lastShotTime ? shot.time - lastShotTime : Infinity,
      });
      lastShotTime = shot.time;
      if (shotContexts.size > 16) {
        shotContexts.delete(shotContexts.keys().next().value);
      }
    }
  });

  const v1Settings = {
    minSamples: 15,
    p75Limit: enterpriseMode ? 0.0025 : 0.015,
    flickThreshold: 5,
    shotDelay: 500,
  };
  const v1Stats = new SampleStats(100);
  const v2Settings = {
    minSamples: 15,
    flickThreshold: 20,
  };
  const v2Stats = new SampleStats(100);
  const v2Samples = [];

  const checkV2 = (shot, context, victim) => {
    if (context.cam200 > v2Settings.flickThreshold) {
      return;
    }
    if (GetIsTaskActive(victim, 134) || GetIsTaskActive(victim, 406)) {
      return;
    }
    let deviation = trajectoryDeviation(shot.impactCoord, shot.camCoord, camRotToDirection(shot.camRot));
    if (shot.hitDist > 60) {
      deviation /= 2;
    }
    const weaponAccuracySpread = GetWeaponAccuracySpread(shot.weapon);
    v2Stats.push(deviation);
    v2Samples.push({
      time: shot.time,
      trajDev: deviation,
      hitDist: shot.hitDist,
      weapon: shot.weapon,
      lastDamageBone: shot.bone,
      spread: weaponAccuracySpread,
    });
    if (v2Samples.length > v2Stats.size) {
      v2Samples.splice(0, v2Samples.length - v2Stats.size);
    }
    const { minSamples } = v2Settings;
    const limit = enterpriseMode ? 0.1 : Math.min(0.55, Math.max(0.25, 0.25 + 0.2 * (weaponAccuracySpread - 1.5)));
    if (v2Stats.size >= minSamples && v2Stats.getP(75) > limit) {
      const now = Date.now();
      const victimTasks = getExpensivePedActiveTasks(victim);
      const playerTasks = getExpensivePedActiveTasks(Natives._PlayerPedId());
      const weaponRecoilShakeAmplitude = GetWeaponRecoilShakeAmplitude(shot.weapon);
      clientAC.pushDetection({
        type: 88,
        debugData: [
          v2Stats.summary(),
          `weapon(${shot.weapon})`,
          `recoil(${weaponRecoilShakeAmplitude})`,
          `hitDist(${shot.hitDist.toFixed(2)})`,
          `playerAnims(${JSON.stringify(playerTasks)})`,
          `victimAnims(${JSON.stringify(victimTasks)})`,
          `samples(\n${v2Samples
            .map(
              (s) =>
                `time(${now - s.time}ms) dev(${s.trajDev.toFixed(4)}) dist(${s.hitDist.toFixed(2)}) weapon(${s.weapon}) bone(${s.lastDamageBone}) spread(${s.spread.toFixed(2)})`
            )
            .join(",\n")}\n)`,
        ],
      });
      v2Stats.clear();
      v2Samples.length = 0;
    }
  };

  const checkV1 = (shot, context, victim) => {
    if (context.sinceLastShotMs < v1Settings.shotDelay) {
      return;
    }
    if (!shot.onScreen || shot.crosshairDist === null) {
      return;
    }
    if (context.cam200 > v1Settings.flickThreshold) {
      return;
    }
    let crosshairDist = shot.crosshairDist;
    if (shot.hitDist > 40) {
      crosshairDist /= 2;
    }
    v1Stats.push(crosshairDist);
    const { minSamples, p75Limit } = v1Settings;
    if (v1Stats.size >= minSamples && v1Stats.getP(75) > p75Limit) {
      const victimTasks = getExpensivePedActiveTasks(victim);
      const playerTasks = getExpensivePedActiveTasks(Natives._PlayerPedId());
      const weaponRecoilShakeAmplitude = GetWeaponRecoilShakeAmplitude(shot.weapon);
      clientAC.pushDetection({
        type: 55,
        debugData: [
          v1Stats.summary(),
          `weapon(${shot.weapon})`,
          `recoil(${weaponRecoilShakeAmplitude})`,
          `hitDist(${shot.hitDist.toFixed(2)})`,
          `playerAnims(${JSON.stringify(playerTasks)})`,
          `victimAnims(${JSON.stringify(victimTasks)})`,
          `spread(${GetWeaponAccuracySpread(shot.weapon)})`,
        ],
      });
      v1Stats.clear();
    }
  };

  const isWhitelisted = (weapon, weaponGroup) => {
    const whitelist = Config.get("SilentAimWhitelist", {});
    return weapon in whitelist || weaponGroup in whitelist || weapon in EXEMPT_WEAPON_GROUPS || weaponGroup in EXEMPT_WEAPON_GROUPS;
  };

  clientState.subscribe("shot", (previous, shot) => {
    if (!shot) {
      return;
    }
    let context = shotContexts.get(shot.frame);
    shotContexts.delete(shot.frame);
    if (!context && shot.eventsSuppressed) {
      context = {
        gated: isAimGated(clientState.ped),
        cam200: getCameraMovement(200).total,
        sinceLastShotMs: lastShotTime ? shot.time - lastShotTime : Infinity,
      };
      lastShotTime = shot.time;
    }
    if (!context || context.gated || !shot.hitPlayer || shot.victim === null) {
      return;
    }
    if (!shot.impactCoord || shot.hitDist === null || shot.hitDist <= 2.1) {
      return;
    }
    if (isWhitelisted(shot.weapon, shot.weaponGroup)) {
      return;
    }
    const victim = shot.victim;
    if (Config.get("AntiSilentAimV2", false)) {
      checkV2(shot, context, victim);
    }
    if (Config.get("AntiSilentAim", false)) {
      checkV1(shot, context, victim);
    }
  });
};
