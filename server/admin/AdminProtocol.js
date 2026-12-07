"use strict";

/**
 * Shared admin-panel protocol constants and result helpers.
 */

/** Wraps a successful result. */
exports.ok = (data) => ({
  ok: true,
  data: data
});

/** Wraps an error result. */
exports.err = (error) => ({
  ok: false,
  error: error
});

exports.ADMIN_RPC_MESSAGE = "admin:rpc";
exports.ADMIN_SESSION_MESSAGE = "admin:session";
exports.ADMIN_LOG_MESSAGE = "admin:log";
exports.ADMIN_TOGGLES = [
  "godMode",
  "invisibility",
  "infiniteStamina",
  "healthRegen",
  "armorRegen",
  "superJump",
  "neverWanted",
  "noRagdoll",
  "infiniteAmmo",
  "noRecoil",
  "vehicleGodMode",
  "playerTags",
  "showCoordinates",
  "noclip"
];
exports.NUI_CB_READY = "admin:ready";
exports.NUI_CB_CLOSE = "admin:close";
exports.NUI_CB_RPC = "admin:rpc";
exports.NUI_CB_LOCAL = "admin:local";
