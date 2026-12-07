/** Small generic helpers. */

exports.RandomStr = length => {
  let result = "";
  for (let i = 0; i < length; i++) {
    result += "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".charAt(Math.floor(62 * Math.random()));
  }
  return result;
};

exports.Wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/** Euclidean length of the element-wise difference between two vectors. */
exports.calculateSizeDifference = (a, b) => {
  const diff = a.map((value, i) => value - b[i]);
  return Math.abs(Math.sqrt(diff.reduce((sum, d) => sum + d * d, 0)));
};

exports.HashString = str => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash += str.charCodeAt(i) * str.charCodeAt(i);
  }
  return hash;
};

exports.GetDistance = (x1, y1, z1, x2, y2, z2, useZ = true) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  return Math.sqrt(dy * dy + dx * dx + (useZ ? dz * dz : 0));
};

exports.TrustScoreToNumber = score => {
  switch (score) {
    case "red":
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
