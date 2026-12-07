"use strict";

const crypto = require("crypto");
const CommsConstants = require("./CommsConstants");

/** base64url -> bytes */
function base64UrlDecode(input) {
  const padding = input.length % 4 == 0 ? "" : "=".repeat(4 - input.length % 4);
  const base64 = input.replace(new RegExp("-", "g"), "+").replace(new RegExp("_", "g"), "/") + padding;
  return new Uint8Array(Buffer.from(base64, "base64"));
}

/** bytes -> base64url (no padding) */
function base64UrlEncode(bytes) {
  return Buffer.from(bytes).toString("base64").replace(new RegExp("\+", "g"), "-").replace(new RegExp("\/", "g"), "_").replace(new RegExp("=+$", ""), "");
}

/**
 * Generates an ephemeral P-256 key pair.
 * @returns {Promise<{publicKeyRaw: Uint8Array, privateKey: crypto.KeyObject}>}
 *   `publicKeyRaw` is the 65-byte uncompressed point (0x04 || X || Y).
 */
exports.generateEphemeralKeypair = function () {
  return new Promise((resolve, reject) => {
    crypto.generateKeyPair("ec", {
      namedCurve: "prime256v1"
    }, (err, publicKey, privateKey) => {
      if (err) {
        reject(err);
        return;
      }
      const jwk = publicKey.export({
        format: "jwk"
      });
      const x = base64UrlDecode(jwk.x);
      const y = base64UrlDecode(jwk.y);
      const raw = new Uint8Array(1 + x.length + y.length);
      raw[0] = 4;
      raw.set(x, 1);
      raw.set(y, 1 + x.length);
      resolve({
        publicKeyRaw: raw,
        privateKey: privateKey
      });
    });
  });
};

/**
 * ECDH with the peer's raw public key, then HKDF-SHA256 to derive the session key.
 * @param {crypto.KeyObject} privateKey
 * @param {Uint8Array} peerPublicKeyRaw 65-byte uncompressed P-256 point
 * @param {*} salt
 * @returns {Uint8Array}
 */
exports.deriveSessionKey = function (privateKey, peerPublicKeyRaw, salt) {
  if (65 !== peerPublicKeyRaw.length || 4 !== peerPublicKeyRaw[0]) {
    throw new Error("peer public key must be 65-byte uncompressed P-256 point");
  }
  const x = peerPublicKeyRaw.slice(1, 33);
  const y = peerPublicKeyRaw.slice(33, 65);
  const peerPublicKey = crypto.createPublicKey({
    key: {
      kty: "EC",
      crv: "P-256",
      x: base64UrlEncode(x),
      y: base64UrlEncode(y)
    },
    format: "jwk"
  });
  const sharedSecret = crypto.diffieHellman({
    privateKey: privateKey,
    publicKey: peerPublicKey
  });
  const derived = crypto.hkdfSync("sha256", sharedSecret, Buffer.from(salt), Buffer.from(CommsConstants.HKDF_INFO, "utf8"), CommsConstants.KEY_BYTES);
  return new Uint8Array(derived);
};
