"use strict";

/**
 * Binary frame encoding/decoding for V3 comms.
 * Frame layout: [sid (16)] [seq u64 little-endian (8)] [nonce (12)] [ciphertext].
 */
const Constants = require("./CommsConstants");

const BIG_ZERO = BigInt(0);
const BIG_BYTE_MASK = BigInt(255);
const BIG_EIGHT = BigInt(8);

/** Writes a BigInt as 8 little-endian bytes into `target` at `offset`. */
function writeU64LE(target, offset, value) {
  let remaining = value;
  for (let i = 0; i < 8; i++) {
    target[offset + i] = Number(remaining & BIG_BYTE_MASK);
    remaining >>= BIG_EIGHT;
  }
}

/** Reads 8 little-endian bytes from `source` at `offset` as a BigInt. */
function readU64LE(source, offset) {
  let value = BIG_ZERO;
  for (let i = 7; i >= 0; i--) {
    value = value << BIG_EIGHT | BigInt(source[offset + i]);
  }
  return value;
}

/**
 * Encrypts `plaintext` and builds a frame.
 * @param cipher object with `encrypt(plaintext, key, nonce)`
 * @param key encryption key
 * @param {Uint8Array} sid session id
 * @param {bigint} seq sequence number
 * @param plaintext data to encrypt
 * @param {(n: number) => Uint8Array} randomBytes nonce generator
 */
exports.encodeFrame = function (cipher, key, sid, seq, plaintext, randomBytes) {
  if (sid.length !== Constants.SESSION_ID_BYTES) {
    throw new Error(`bad sid length ${sid.length}`);
  }
  const nonce = randomBytes(Constants.NONCE_BYTES);
  const ciphertext = cipher.encrypt(plaintext, key, nonce);
  const frame = new Uint8Array(Constants.HEADER_BYTES + ciphertext.length);
  frame.set(sid, 0);
  writeU64LE(frame, 16, seq);
  frame.set(nonce, 24);
  frame.set(ciphertext, Constants.HEADER_BYTES);
  return frame;
};

/**
 * Parses and decrypts a frame.
 * @returns {{sid: Uint8Array, seq: bigint, nonce: Uint8Array, plaintext: any}}
 */
exports.decodeFrame = function (cipher, key, frame) {
  if (frame.length < Constants.HEADER_BYTES) {
    throw new Error(`frame too short: ${frame.length} bytes`);
  }
  const sid = frame.slice(0, Constants.SESSION_ID_BYTES);
  const seq = readU64LE(frame, 16);
  const nonce = frame.slice(24, 24 + Constants.NONCE_BYTES);
  const ciphertext = frame.slice(Constants.HEADER_BYTES);
  const plaintext = cipher.decrypt(ciphertext, key, nonce);
  return {
    sid: sid,
    seq: seq,
    nonce: nonce,
    plaintext: plaintext
  };
};

/** Returns the session id of a frame, or null if the frame is too short. */
exports.readFrameSid = function (frame) {
  if (frame.length < Constants.HEADER_BYTES) {
    return null;
  }
  return frame.slice(0, Constants.SESSION_ID_BYTES);
};
