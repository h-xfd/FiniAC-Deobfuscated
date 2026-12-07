"use strict";

const { RandomStr, HashString } = require("../util/Utils");

/** XOR each char code with the repeating key and hex-encode the result. */
const xorHex = (text, key) =>
  text
    .split("")
    .map((char, index) => (char.charCodeAt(0) ^ key[index % key.length]).toString(16).padStart(2, "0"))
    .join("");

/**
 * Build a signed "join" token describing the calling resource.
 * When the call comes from "181", the first non-loader stack frame
 * (source + line) is included; flag bit 1 = from 181, bit 2 = stack unavailable.
 *
 * @param {string} secret mixed into the checksum
 * @param {{from: string, resource: string, stack?: Array<{short_src: string, currentline: number}>}} info
 * @returns {string} "join<hex>:<checksum>"
 */
exports.ClientEP = function (secret, info) {
  const nonce = RandomStr(16);
  const timestamp = Date.now();
  const resource = info.resource;
  let frame = [];
  let flags = 0;
  if (info.from == "181") {
    flags |= 1;
    const stack = info.stack;
    try {
      if (stack && Array.isArray(stack)) {
        const callerFrame = stack.find(
          (entry) => !entry.short_src.includes("fini_events") && !entry.short_src.includes("Luraph") && entry.short_src != "a:4"
        );
        frame = callerFrame ? [callerFrame.short_src, callerFrame.currentline] : [];
      } else {
        flags |= 2;
      }
    } catch (err) {
      flags |= 2;
    }
  }
  const payload = [nonce, timestamp, resource, flags, ...frame].join(":");
  const encoded = xorHex(payload, [123, 45, 60, 94, 42, 3, 125, 38]);
  const token = `join${encoded}`;
  const checksum = Math.floor(HashString(token) + HashString(secret));
  return `${token}:${checksum}`;
};
