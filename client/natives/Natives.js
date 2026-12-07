"use strict";

/**
 * Direct native invocations by hash, bypassing the global native wrappers
 * (which could be hooked). Each entry holds the [hi, lo] 32-bit halves of the
 * native hash; RDR3 overrides some of them.
 */

const Config = require("../config/Config").default;

/** GTA5 native hashes: name -> [hashHigh, hashLow]. */
const GTA5_NATIVES = {
  GET_SETTING: [3297312547, 1458206609],
  SET_SETTING: [2043875496, 1634303177],
  PLAYER_PED_ID: [3624491260, 1961461926],
  IS_PED_SHOOTING: [878798888, 3439849889],
  IS_PED_IN_ANY_VEHICLE: [2574957927, 489015819],
  IS_PED_IN_COVER: [1625280617, 437717896],
  IS_PED_AIMING_FROM_COVER: [966308135, 1781727461],
  IS_PED_GOING_INTO_COVER: [2674252741, 937794261],
  IS_PED_IN_MELEE_COMBAT: [1310759724, 514675033],
  IS_PED_A_PLAYER: [307448884, 2355934859],
  IS_ENTITY_DEAD: [1603613427, 3050054993],
  GET_PED_LAST_WEAPON_IMPACT_COORD: [1816986633, 3122277314],
  GET_SCREEN_COORD_FROM_WORLD_COORD: [887631621, 3744036085],
  GET_ENTITY_COORDS: [1072658189, 1083575642],
  GET_SELECTED_PED_WEAPON: [174961814, 1450496579],
  GET_WEAPONTYPE_GROUP: [3274211043, 84916044],
  GET_IS_TASK_ACTIVE: [2960524081, 3349823829],
  GET_GAMEPLAY_CAM_COORD: [349631847, 2374966071],
  GET_GAMEPLAY_CAM_ROT: [2205640098, 1400434875],
  GET_PLAYER_PED: [1134980145, 3330576832],
  IS_AIM_CAM_ACTIVE: [1760418344, 2778164487],
  GET_PED_CONFIG_FLAG: [2128949528, 3365057811],
  IS_GAMEPLAY_CAM_SHAKING: [23857414, 819928969],
  IS_PLAYER_FREE_AIMING: [775520210, 3973282951],
  IS_ENTITY_IN_AIR: [2288924652, 1232208054],
  GET_DISABLED_CONTROL_NORMAL: [300308852, 2843894652],
  GET_GAMEPLAY_CAM_RELATIVE_HEADING: [1949697892, 2329757063],
  GET_GAMEPLAY_CAM_RELATIVE_PITCH: [979920820, 2220617122],
  GET_GAMEPLAY_CAM_FOV: [1694603088, 2687648051],
  GET_COLLISION_NORMAL_OF_LAST_HIT_FOR_ENTITY: [3831878827, 2091298418],
  GET_PED_LAST_DAMAGE_BONE: [3612958966, 3181290652],
  GET_PLAYER_SERVER_ID: [0, 1301789895],
  GET_FRAME_COUNT: [4236378863, 3326273266],
  NETWORK_GET_ENTITY_OWNER: [0, 1383067185],
  IS_GAMEPLAY_CAM_RENDERING: [968217009, 58978504],
  GET_RENDERING_CAM: [1379203569, 152693434],
  SET_GAMEPLAY_CAM_RELATIVE_HEADING: [3035374354, 4108694001],
  IS_INTERPOLATING_FROM_SCRIPT_CAMS: [809772045, 772778050],
  GET_CAM_VIEW_MODE_FOR_CONTEXT: [4000812940, 2115060450],
  GET_FOLLOW_PED_CAM_ZOOM_LEVEL: [870762735, 3503133673],
  GET_CONTROL_UNBOUND_NORMAL: [1535430812, 3964799429],
  GET_DISABLED_CONTROL_UNBOUND_NORMAL: [1334453928, 2432525051]
};

/** RDR3 native hashes (GTA5 table with overrides). */
const RDR3_NATIVES = Object.assign(Object.assign({}, GTA5_NATIVES), {
  PLAYER_PED_ID: [157447560, 2609778400],
  IS_ENTITY_DEAD: [2103123848, 3880799162],
  GET_SCREEN_COORD_FROM_WORLD_COORD: [3411072943, 3431665350],
  GET_ENTITY_COORDS: [2825740038, 2476340301],
  GET_WEAPONTYPE_GROUP: [3989443786, 1369046821],
  GET_GAMEPLAY_CAM_COORD: [1498619936, 194533742],
  GET_GAMEPLAY_CAM_ROT: [38982325, 1479104422],
  GET_FRAME_COUNT: [2011146584, 4243652801],
  GET_PLAYER_PED: [660546910, 3523328311],
  IS_AIM_CAM_ACTIVE: [1770997103, 3104432247],
  IS_GAMEPLAY_CAM_SHAKING: [3930873674, 2695158767],
  IS_PLAYER_FREE_AIMING: [2473563773, 1273089693],
  GET_GAMEPLAY_CAM_RELATIVE_HEADING: [3299603766, 76126378],
  GET_GAMEPLAY_CAM_FOV: [4138298970, 3471601232],
  IS_GAMEPLAY_CAM_RENDERING: [2254498417, 1211425810],
  GET_RENDERING_CAM: [61379358, 3430946262],
  SET_GAMEPLAY_CAM_RELATIVE_HEADING: [1562292515, 3938832497],
  IS_INTERPOLATING_FROM_SCRIPT_CAMS: [621953482, 3966791942]
});

let cachedGame;
let activeNatives = GTA5_NATIVES;

/** Native hash table for the configured game (re-evaluated when "Game" changes). */
function getNatives() {
  const game = Config.get("Game", "gta5");
  if (game !== cachedGame) {
    cachedGame = game;
    activeNatives = game === "rdr3" ? RDR3_NATIVES : GTA5_NATIVES;
  }
  return activeNatives;
}

const citizen = globalThis.Citizen;
const pointerVector = citizen.pointerValueVector();
const pointerFloat = citizen.pointerValueFloat();
const pointerInt = citizen.pointerValueInt();
const returnResultAnyway = citizen.returnResultAnyway();
exports._rv = citizen.resultAsVector();
const resultAsFloat = citizen.resultAsFloat();

/**
 * Thin wrapper around Citizen.invokeNativeByHash.
 *
 * NOTE: in the obfuscated bundle the class was declared under one name while
 * all references (including `exports.default`) used another, unbound name;
 * unified here as `NativeInvoker`.
 */
class NativeInvoker {
  static invoke(nativeHash, ...args) {
    const [hashHigh, hashLow] = nativeHash;
    return citizen.invokeNativeByHash(hashHigh, hashLow, ...args);
  }
}

const invoke = (name, ...args) => NativeInvoker.invoke(getNatives()[name], ...args);

exports.GetSetting = function (setting) {
  return Number(invoke("GET_SETTING", setting));
};
exports.SetSetting = function (setting, value) {
  invoke("SET_SETTING", setting, value);
};
exports._PlayerPedId = function () {
  return invoke("PLAYER_PED_ID");
};
exports._IsPedShooting = function (ped) {
  return !!invoke("IS_PED_SHOOTING", ped);
};
exports._IsPedInAnyVehicle = function (ped, atGetIn) {
  return !!invoke("IS_PED_IN_ANY_VEHICLE", ped, atGetIn);
};
exports._IsPedInCover = function (ped, exceptUseWeapon) {
  return !!invoke("IS_PED_IN_COVER", ped, exceptUseWeapon);
};
exports._IsPedAimingFromCover = function (ped) {
  return !!invoke("IS_PED_AIMING_FROM_COVER", ped);
};
exports._IsPedGoingIntoCover = function (ped) {
  return !!invoke("IS_PED_GOING_INTO_COVER", ped);
};
exports._IsPedInMeleeCombat = function (ped) {
  return !!invoke("IS_PED_IN_MELEE_COMBAT", ped);
};
exports._IsPedAPlayer = function (ped) {
  return !!invoke("IS_PED_A_PLAYER", ped);
};
exports._GetCamViewModeForContext = function (context) {
  return Number(invoke("GET_CAM_VIEW_MODE_FOR_CONTEXT", context));
};
exports._GetFollowPedCamZoomLevel = function () {
  return Number(invoke("GET_FOLLOW_PED_CAM_ZOOM_LEVEL"));
};
exports._GetControlUnboundNormal = function (padIndex, control) {
  return invoke("GET_CONTROL_UNBOUND_NORMAL", padIndex, control, resultAsFloat);
};
exports._GetDisabledControlUnboundNormal = function (padIndex, control) {
  return invoke("GET_DISABLED_CONTROL_UNBOUND_NORMAL", padIndex, control, resultAsFloat);
};
exports._IsEntityDead = function (entity) {
  return !!invoke("IS_ENTITY_DEAD", entity);
};
exports._GetPedLastWeaponImpactCoord = function (ped) {
  return invoke("GET_PED_LAST_WEAPON_IMPACT_COORD", ped, pointerVector, returnResultAnyway);
};
exports._GetScreenCoordFromWorldCoord = function (worldX, worldY, worldZ) {
  return invoke("GET_SCREEN_COORD_FROM_WORLD_COORD", worldX, worldY, worldZ, pointerFloat, pointerFloat, returnResultAnyway);
};
exports._GetEntityCoords = function (entity) {
  return invoke("GET_ENTITY_COORDS", entity, exports._rv);
};
exports._GetSelectedPedWeapon = function (ped) {
  return invoke("GET_SELECTED_PED_WEAPON", ped);
};
exports._GetFrameCount = function () {
  return invoke("GET_FRAME_COUNT");
};
exports._GetWeapontypeGroup = function (weaponHash) {
  return invoke("GET_WEAPONTYPE_GROUP", weaponHash);
};
exports._GetIsTaskActive = function (ped, taskIndex) {
  return !!invoke("GET_IS_TASK_ACTIVE", ped, taskIndex);
};
exports._GetGameplayCamCoord = function () {
  return invoke("GET_GAMEPLAY_CAM_COORD", exports._rv);
};
exports._GetGameplayCamRot = function (rotationOrder) {
  return invoke("GET_GAMEPLAY_CAM_ROT", rotationOrder, exports._rv);
};
exports._GetPlayerPed = function (player) {
  return invoke("GET_PLAYER_PED", player);
};
exports._IsAimCamActive = function () {
  return !!invoke("IS_AIM_CAM_ACTIVE");
};
exports._GetPedConfigFlag = function (ped, flagId) {
  return !!invoke("GET_PED_CONFIG_FLAG", ped, flagId);
};
exports._IsGameplayCamShaking = function () {
  return !!invoke("IS_GAMEPLAY_CAM_SHAKING");
};
exports._IsPlayerFreeAiming = function (player) {
  return !!invoke("IS_PLAYER_FREE_AIMING", player);
};
exports._IsEntityInAir = function (entity) {
  return !!invoke("IS_ENTITY_IN_AIR", entity);
};
exports._GetDisabledControlNormal = function (padIndex, control) {
  return invoke("GET_DISABLED_CONTROL_NORMAL", padIndex, control);
};
exports._GetGameplayCamRelativeHeading = function () {
  return invoke("GET_GAMEPLAY_CAM_RELATIVE_HEADING", resultAsFloat);
};
exports._GetGameplayCamRelativePitch = function () {
  return invoke("GET_GAMEPLAY_CAM_RELATIVE_PITCH", resultAsFloat);
};
exports._GetGameplayCamFov = function () {
  return invoke("GET_GAMEPLAY_CAM_FOV", resultAsFloat);
};
exports._GetCollisionNormalOfLastHitForEntity = function (entity) {
  return invoke("GET_COLLISION_NORMAL_OF_LAST_HIT_FOR_ENTITY", entity, exports._rv);
};
exports._GetPedLastDamageBone = function (ped) {
  return invoke("GET_PED_LAST_DAMAGE_BONE", ped, pointerInt, returnResultAnyway);
};
exports._GetPlayerServerId = function (player) {
  return invoke("GET_PLAYER_SERVER_ID", player);
};
exports._NetworkGetEntityOwner = function (entity) {
  return invoke("NETWORK_GET_ENTITY_OWNER", entity);
};
exports._IsGameplayCamRendering = function () {
  return !!invoke("IS_GAMEPLAY_CAM_RENDERING");
};
exports._GetRenderingCam = function () {
  return invoke("GET_RENDERING_CAM");
};
exports._SetGameplayCamRelativeHeading = function (heading) {
  invoke("SET_GAMEPLAY_CAM_RELATIVE_HEADING", heading);
};
exports._IsInterpolatingFromScriptCams = function () {
  return !!invoke("IS_INTERPOLATING_FROM_SCRIPT_CAMS");
};

exports.default = NativeInvoker;
