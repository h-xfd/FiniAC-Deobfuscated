"use strict";

/** Generic helpers shared by client modules. */

const ALPHANUMERIC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** Random alphanumeric string of the given length. */
exports.RandomStr = (length) => {
  let result = "";
  for (let i = 0; i < length; i++) {
    result += ALPHANUMERIC.charAt(Math.floor(62 * Math.random()));
  }
  return result;
};

/** Promise that resolves after `ms` milliseconds. */
exports.Wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Euclidean distance between two equally sized numeric vectors. */
exports.calculateSizeDifference = (a, b) => {
  const diff = a.map((value, index) => value - b[index]);
  return Math.abs(Math.sqrt(diff.reduce((sum, d) => sum + d * d, 0)));
};

/** Sum of squared char codes (cheap, non-cryptographic). */
exports.HashString = (str) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash += str.charCodeAt(i) * str.charCodeAt(i);
  }
  return hash;
};

/** 3D (or 2D when `useZ` is false) distance between two points. */
exports.GetDistance = (x1, y1, z1, x2, y2, z2, useZ = true) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  return Math.sqrt(dy * dy + dx * dx + (useZ ? dz * dz : 0));
};

/** Map a trust score colour name to a numeric level (-1 when unknown). */
exports.TrustScoreToNumber = (score) => {
  switch (score) {
    // NOTE: "+\t7" looks like an obfuscation artefact (probably was "red"); kept verbatim.
    case "+\t7":
    case "off":
      return 0;
    case "orange":
      return 1;
    case "yellow":
      return 2;
    case "lime":
      return 3;
    case "green":
      return 4;
    default:
      return -1;
  }
};
