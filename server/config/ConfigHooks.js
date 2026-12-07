"use strict";

const Utils = require("../util/Utils").default;
const Config = require("./Config").default;
const { GetKeys } = require("../util/Keys");
const { LogTypeServer } = require("../logs/LogTypeServer");

/** Hash-list conversion: { [hash]: originalEntry } (numeric entries kept as numbers). */
function toHashLookup(list) {
  const lookup = {};
  for (const entry of list) {
    const asString = entry.toString();
    if (parseInt(asString) == entry) {
      lookup[Number(entry)] = entry;
    } else {
      lookup[GetHashKey(asString)] = entry;
    }
  }
  return lookup;
}

/** Converts key names (or numeric codes) to key codes; unknown names become -1. */
function toKeyCodes(list) {
  const keyCodes = [];
  const keys = GetKeys();
  for (const entry of list) {
    if (parseInt(entry) != entry) {
      keyCodes.push(keys[entry.toUpperCase()] ?? -1);
    } else {
      keyCodes.push(parseInt(entry));
    }
  }
  return keyCodes;
}

/** Converts a list of explosion names/ids to { [explosionId]: "name" }. */
function toExplosionLookup(list) {
  const lookup = {};
  for (const entry of list) {
    lookup[resolveExplosionType(entry)] = entry.toString();
  }
  return lookup;
}

/**
 * Registers config value hooks (normalising config values on set), client
 * config hooks and the list of server-only config keys.
 */
exports.setConfigHooks = () => {
  Config.setHook("conv:hash", ({ name, value }) => {
    return ["InfiniteAmmoWeaponWhitelist", "MaxEntityCreateDistanceWhitelist", "AimbotWeaponWhitelist"].includes(name) && Array.isArray(value) ? value.map(entry => parseInt(entry) == entry ? parseInt(entry) : GetHashKey(entry)) : value;
  });
  Config.setHook("conv:hashlist", ({ name, value }) => {
    return ["PropList", "PropRatelimitWhitelist", "blacklistedWeapons", "ArmedPedWhitelist", "EntityProtectionWhitelist", "EntityValidationWhitelist", "FrameworkInvWeaponWhitelist", "PlayerPedList", "PtFxWhitelist", "SilentAimWhitelist", "AntiWeaponDamageModificationWhitelist", "ClientVehicleSpawnerWhitelist", "EntitySpawnMinPlaytimeWhitelist"].includes(name) ? toHashLookup(value) : value;
  });
  Config.setHook("conv:object", ({ name, value }) => {
    if (["blacklistedCommands", "EPWhitelistedEvents"].includes(name)) {
      const lookup = {};
      if (Array.isArray(value)) {
        for (const entry of value) {
          lookup[entry] = true;
        }
      }
      return lookup;
    }
    return value;
  });
  Config.setHook("conv:keylist", ({ name, value }) => {
    return ["LoggedKeys"].includes(name) ? toKeyCodes(value) : value;
  });
  Config.setHook("conv:explosions", ({ name, value }) => {
    return ["ExplosionList", "ExplosionRatelimitWhitelist", "ExplosionModifierWhitelist"].includes(name) && Array.isArray(value) ? toExplosionLookup(value) : value;
  });
  Config.setHook("conv:lowercase", ({ name, value }) => {
    if (["AntiRequestControl", "EventLogs"].includes(name)) {
      if (Array.isArray(value)) {
        return value.map(entry => entry.toLowerCase());
      }
      if ("string" == typeof value) {
        return value.toLowerCase();
      }
    }
    return value;
  });
  Config.setHook("conv:trustscore", ({ name, value }, changed) => {
    if ("RequiredTrustScore" == name) {
      const normalized = "string" == typeof value ? value.toLowerCase() : value;
      changed.requiredtrustscorenumber = Utils.trustScoreToNumber(normalized);
      return normalized;
    }
    return value;
  });
  Config.setHook("conv:sstypes", ({ name, value }) => {
    if ("DetectionScreenCaptureTypes" == name && value && "object" == typeof value) {
      const byType = {};
      for (const [typeName, setting] of Object.entries(value)) {
        const type = LogTypeServer[typeName];
        if (type) {
          byType[type] = setting;
        }
      }
      return byType;
    }
    return value;
  });
  Config.setClientHook("client:license", player => {
    return {
      license: player?.Identifiers?.license
    };
  }, []);
  Config.setClientHook("client:rewind", player => {
    return {
      RewindRecording: player.shouldRewindRecord(false)
    };
  }, ["RewindConfig"]);
  Config.setClientHook("client:runtime", player => {
    return {
      RuntimeToken: player?.State?.joinToken
    };
  }, []);
  Config.setClientHook("client:bypass", player => {
    const bypassed = [...player.getBypassedDetections()];
    return bypassed.length ? {
      BypassedDetections: bypassed
    } : null;
  }, []);
  Config.ServerOnlyConfig = ["AccountAgeWhitelist", "AdminBypass", "AdminList", "AdvancedProtectionEnabled", "AllowPlayerConnectOnError", "AntiCrash", "AntiDuplicateLicenses", "ArmedPedWhitelist", "AutoUpdate", "BanMessageContact", "BanWhitelist", "BlacklistedEvents", "BlockExplosionModifiers", "ClientParticlesMax", "ClientScreenshotApi", "DefaultBanMessage", "DefaultKickMessage", "DetectionSettings", "DiscordAccountMinAge", "CfxAccountMinAge", "FiniAccountMinAge", "EnableHeartbeatTimeoutKicks", "EPBlockEvents", "EPLogAllEvents", "EPWhitelistedEvents", "ExplosionList", "ExplosionListType", "ExplosionRatelimitMax", "ExplosionRatelimitTimer", "ExplosionRatelimitWhitelist", "GlobalStringBlacklist", "LegacyBanApi", "MaxEntityCreateDistance", "MaxEntityCreateDistanceWhitelist", "PropList", "PropListType", "PropRatelimitMax", "PropRatelimitTimer", "PropRatelimitWhitelist", "RequiredIdentifiers", "RequiredTrustScore", "RequiredTrustScoreNumber", "PlayerPedList", "PlayerPedListType", "PtFxWhitelist", "AntiClientWeaponSpoofing", "AntiVehicleThrowing", "AntiRemoveWeapon", "CustomerGlobalBanExpireDays", "EPV3EventAI", "VpnWhitelist", "BlockVpns", "AudioConnectEndpoint", "EPV3EventScoringEvents", "EPV3EventScoring", "EPV3EventPositioning", "EPV3EventValidation", "EPLogEventStats", "LogStatebags", "LocalVehicleSpawnerCheck", "ptFxMaxScale", "PtFxWhitelist", "PtFxBlockRemoteParticles", "PlayerPedList", "PlayerPedListType", "TrustScoreRejectionMessage", "TrustScoreWhitelist", "RequiredTrustScore", "SusVehicleLimiter", "SusMoneyLimit", "AntiGodmode3", "AntiGodmode2", "AntiPlateChange", "BanMessageStyle", "ClientCommunicationTimeout", "FrameworkInvOpenDistanceCheck", "FrameworkInvDistinctPlateLimit", "FrameworkInvWeaponWhitelist", "FrameworkInvWeaponCheck", "AntiDamageEventMismatch", "AntiRagdoll", "EntityProtectionWhitelist", "ArmedPedWhitelist", "EPDoExtraChecks", "PropResourceWhitelist", "EntityProtection", "EventLogs", "BanEndpoint", "GlobalBanExpireDays", "AntiRequestControl", "MaxKillDistance", "AntiArmedPeds", "DisableNetworkSounds", "BanWhitelistSlots", "RequireTos", "ExplosionRatelimitWhitelist", "AntiGiveWeapon", "AllowPlayerConnectOnError", "BanWhitelist", "AntiSuperJumpServer", "RarePlayerBlacklistException", "ExplosionModifierWhitelist", "RewindConfig", "ExternalAcPlayers", "BetaBuildPlayers"];
};

/** GTA V explosion tags (name -> id). */
const GTA5_EXPLOSION_TAGS = {
  EXP_TAG_GRENADE: 0,
  EXP_TAG_GRENADELAUNCHER: 1,
  EXP_TAG_STICKYBOMB: 2,
  EXP_TAG_MOLOTOV: 3,
  EXP_TAG_ROCKET: 4,
  EXP_TAG_TANKSHELL: 5,
  EXP_TAG_HI_OCTANE: 6,
  EXP_TAG_CAR: 7,
  EXP_TAG_PLANE: 8,
  EXP_TAG_PETROL_PUMP: 9,
  EXP_TAG_BIKE: 10,
  EXP_TAG_DIR_STEAM: 11,
  EXP_TAG_DIR_FLAME: 12,
  EXP_TAG_DIR_WATER_HYDRANT: 13,
  EXP_TAG_DIR_GAS_CANISTER: 14,
  EXP_TAG_BOAT: 15,
  EXP_TAG_SHIP_DESTROY: 16,
  EXP_TAG_TRUCK: 17,
  EXP_TAG_BULLET: 18,
  EXP_TAG_SMOKEGRENADELAUNCHER: 19,
  EXP_TAG_SMOKEGRENADE: 20,
  EXP_TAG_BZGAS: 21,
  EXP_TAG_FLARE: 22,
  EXP_TAG_GAS_CANISTER: 23,
  EXP_TAG_EXTINGUISHER: 24,
  EXP_TAG_PROGRAMMABLEAR: 25,
  EXP_TAG_TRAIN: 26,
  EXP_TAG_BARREL: 27,
  EXP_TAG_PROPANE: 28,
  EXP_TAG_BLIMP: 29,
  EXP_TAG_DIR_FLAME_EXPLODE: 30,
  EXP_TAG_TANKER: 31,
  EXP_TAG_PLANE_ROCKET: 32,
  EXP_TAG_VEHICLE_BULLET: 33,
  EXP_TAG_GAS_TANK: 34,
  EXP_TAG_BIRD_CRAP: 35,
  EXP_TAG_RAILGUN: 36,
  EXP_TAG_BLIMP2: 37,
  EXP_TAG_FIREWORK: 38,
  EXP_TAG_SNOWBALL: 39,
  EXP_TAG_PROXMINE: 40,
  EXP_TAG_VALKYRIE_CANNON: 41,
  EXP_TAG_AIR_DEFENSE: 42,
  EXP_TAG_PIPEBOMB: 43,
  EXP_TAG_VEHICLEMINE: 44,
  EXP_TAG_EXPLOSIVEAMMO: 45,
  EXP_TAG_APCSHELL: 46,
  EXP_TAG_BOMB_CLUSTER: 47,
  EXP_TAG_BOMB_GAS: 48,
  EXP_TAG_BOMB_INCENDIARY: 49,
  EXP_TAG_BOMB_STANDARD: 50,
  EXP_TAG_TORPEDO: 51,
  EXP_TAG_TORPEDO_UNDERWATER: 52,
  EXP_TAG_BOMBUSHKA_CANNON: 53,
  EXP_TAG_BOMB_CLUSTER_SECONDARY: 54,
  EXP_TAG_HUNTER_BARRAGE: 55,
  EXP_TAG_HUNTER_CANNON: 56,
  EXP_TAG_ROGUE_CANNON: 57,
  EXP_TAG_MINE_UNDERWATER: 58,
  EXP_TAG_ORBITAL_CANNON: 59,
  EXP_TAG_BOMB_STANDARD_WIDE: 60,
  EXP_TAG_EXPLOSIVEAMMO_SHOTGUN: 61,
  EXP_TAG_OPPRESSOR2_CANNON: 62,
  EXP_TAG_MORTAR_KINETIC: 63,
  EXP_TAG_VEHICLEMINE_KINETIC: 64,
  EXP_TAG_VEHICLEMINE_EMP: 65,
  EXP_TAG_VEHICLEMINE_SPIKE: 66,
  EXP_TAG_VEHICLEMINE_SLICK: 67,
  EXP_TAG_VEHICLEMINE_TAR: 68,
  EXP_TAG_SCRIPT_DRONE: 69,
  EXP_TAG_RAYGUN: 70,
  EXP_TAG_BURIEDMINE: 71,
  EXP_TAG_SCRIPT_MISSILE: 72,
  EXP_TAG_RCTANK_ROCKET: 73,
  EXP_TAG_BOMB_WATER: 74,
  EXP_TAG_BOMB_WATER_SECONDARY: 75,
  _0xF728C4A9: 76,
  _0xBAEC056F: 77,
  EXP_TAG_FLASHGRENADE: 78,
  EXP_TAG_STUNGRENADE: 79,
  _0x763D3B3B: 80,
  EXP_TAG_SCRIPT_MISSILE_LARGE: 81,
  EXP_TAG_SUBMARINE_BIG: 82
};

/** RedM explosion tags (name -> id). */
const RDR3_EXPLOSION_TAGS = {
  EXP_TAG_GRENADE: 0,
  EXP_TAG_STICKYBOMB: 1,
  EXP_TAG_MOLOTOV: 2,
  EXP_TAG_MOLOTOV_VOLATILE: 3,
  EXP_TAG_HI_OCTANE: 4,
  EXP_TAG_CAR: 5,
  EXP_TAG_PLANE: 6,
  EXP_TAG_PETROL_PUMP: 7,
  EXP_TAG_DIR_STEAM: 8,
  EXP_TAG_DIR_FLAME: 9,
  EXP_TAG_DIR_WATER_HYDRANT: 10,
  EXP_TAG_BOAT: 11,
  EXP_TAG_BULLET: 12,
  EXP_TAG_SMOKEGRENADE: 13,
  EXP_TAG_BZGAS: 14,
  EXP_TAG_GAS_CANISTER: 15,
  EXP_TAG_EXTINGUISHER: 16,
  EXP_TAG_TRAIN: 17,
  EXP_TAG_DIR_FLAME_EXPLODE: 18,
  EXP_TAG_VEHICLE_BULLET: 19,
  EXP_TAG_BIRD_CRAP: 20,
  EXP_TAG_FIREWORK: 21,
  EXP_TAG_TORPEDO: 22,
  EXP_TAG_TORPEDO_UNDERWATER: 23,
  EXP_TAG_LANTERN: 24,
  EXP_TAG_DYNAMITE: 25,
  EXP_TAG_DYNAMITESTACK: 26,
  EXP_TAG_DYNAMITE_VOLATILE: 27,
  EXP_TAG_RIVER_BLAST: 28,
  EXP_TAG_PLACED_DYNAMITE: 29,
  EXP_TAG_FIRE_ARROW: 30,
  EXP_TAG_DYNAMITE_ARROW: 31,
  EXP_TAG_PHOSPHOROUS_BULLET: 32,
  EXP_TAG_LIGHTNING_STRIKE: 33,
  EXP_TAG_TRACKING_ARROW: 34,
  EXP_TAG_POISON_BOTTLE: 35
};

/** Resolves an explosion name (per configured game) or numeric string to its id. */
function resolveExplosionType(explosion) {
  if ("number" == typeof explosion) {
    return explosion;
  }
  return ("rdr3" === Config.get("Game", "gta5") ? RDR3_EXPLOSION_TAGS : GTA5_EXPLOSION_TAGS)[explosion] ?? parseInt(explosion);
}
