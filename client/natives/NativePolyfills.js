"use strict";

/**
 * Side-effect module: defines fallbacks on globalThis for natives that are
 * missing in the current game (GTA5 vs RDR3), so later code can call them
 * unconditionally.
 */

const globalObject = globalThis;
const citizen = globalObject.Citizen;

if (typeof citizen?.invokeNative === "function") {
  const pointerInt = citizen.pointerValueInt();
  const returnResultAnyway = citizen.returnResultAnyway();

  if (globalObject.GetSelectedPedWeapon === undefined) {
    globalObject.GetSelectedPedWeapon = (ped) => {
      const result = citizen.invokeNative("0x3A87E44BB9A01D54", ped, pointerInt, returnResultAnyway);
      return Array.isArray(result) ? Number(result[1] ?? 0) : 0;
    };
  }
  if (globalObject.SetTextFont === undefined) {
    globalObject.SetTextFont = (font) => {
      citizen.invokeNative("0xADA9255D", font);
    };
  }
}

if (globalObject.GetFollowPedCamViewMode === undefined) {
  globalObject.GetFollowPedCamViewMode = () => (IsInFullFirstPersonMode() ? 4 : IsInCinematicMode() ? 3 : 2);
}
if (globalObject.IsPedInParachuteFreeFall === undefined) {
  globalObject.IsPedInParachuteFreeFall = () => false;
}
if (globalObject.GetPedParachuteState === undefined) {
  globalObject.GetPedParachuteState = () => 0;
}
if (globalObject.GetCamAnimCurrentPhase === undefined) {
  globalObject.GetCamAnimCurrentPhase = () => 0;
}
if (globalObject.IsUsingKeyboard === undefined) {
  globalObject.IsUsingKeyboard = (padIndex) => IsUsingKeyboardAndMouse(padIndex);
}
if (globalObject.GetPlayerInvincible_2 === undefined) {
  globalObject.GetPlayerInvincible_2 = () => false;
}
if (globalObject.IsPedJumpingOutOfVehicle === undefined) {
  globalObject.IsPedJumpingOutOfVehicle = () => false;
}
if (globalObject.NetworkGetEntityIsLocal === undefined) {
  globalObject.NetworkGetEntityIsLocal = () => false;
}
if (globalObject.NetworkGetEntityNetScriptId === undefined) {
  globalObject.NetworkGetEntityNetScriptId = () => 0;
}
if (globalObject.IsCinematicIdleCamRendering === undefined) {
  globalObject.IsCinematicIdleCamRendering = () => false;
}
if (globalObject.GetFinalRenderedCamMotionBlurStrength === undefined) {
  globalObject.GetFinalRenderedCamMotionBlurStrength = () => 0;
}
if (globalObject.GetWeaponRecoilShakeAmplitude === undefined) {
  globalObject.GetWeaponRecoilShakeAmplitude = () => 0;
}
if (globalObject.GetWeaponAccuracySpread === undefined) {
  globalObject.GetWeaponAccuracySpread = () => 0;
}
if (globalObject.GetEntityArchetypeName === undefined) {
  globalObject.GetEntityArchetypeName = () => "";
}
if (globalObject.IsPedOnMount === undefined) {
  globalObject.IsPedOnMount = () => false;
}
if (globalObject.IsPlayerInScope === undefined) {
  globalObject.IsPlayerInScope = () => false;
}
if (globalObject.IsCutsceneActive === undefined) {
  globalObject.IsCutsceneActive = () => false;
}
