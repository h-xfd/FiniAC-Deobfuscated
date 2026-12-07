"use strict";

/**
 * Constants and session-id helpers for the V3 encrypted client/server comms.
 */

/**
 * Converts a session id byte array to a lowercase hex string.
 * @param {Uint8Array} sid
 * @returns {string}
 */
exports.sidToHex = function (sid) {
  let hex = "";
  for (let i = 0; i < sid.length; i++) {
    const byte = sid[i];
    hex += (byte < 16 ? "0" : "") + byte.toString(16);
  }
  return hex;
};

/**
 * Lexicographically compares two session ids.
 * @returns {number} negative, zero or positive
 */
exports.compareSid = function (a, b) {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (a[i] !== b[i]) {
      return a[i] - b[i];
    }
  }
  return a.length - b.length;
};

exports.EVENT_HANDSHAKE = "FiniAC:V3:H";
exports.EVENT_FRAME = "FiniAC:V3";
exports.EVENT_REINIT = "FiniAC:Reinit";
exports.CIPHER_ID = "chacha20";
exports.HKDF_INFO = `fac-commsv3|${exports.CIPHER_ID}`;
exports.SESSION_ID_BYTES = 16;
exports.SALT_BYTES = 16;
exports.NONCE_BYTES = 12;
exports.KEY_BYTES = 32;
exports.HEADER_BYTES = exports.SESSION_ID_BYTES + 8 + exports.NONCE_BYTES;
exports.HANDSHAKE_TIMEOUT_MS = 5000;
exports.MAX_HANDSHAKE_RETRIES = 3;
exports.REPLAY_WINDOW = 64;
exports.DECRYPT_FAIL_THRESHOLD = 3;
exports.DECRYPT_FAIL_WINDOW_MS = 10000;
