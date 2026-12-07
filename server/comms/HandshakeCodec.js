/** Helpers for (de)serialising comms handshake messages and debugging byte buffers. */

/**
 * Coerces Uint8Array / ArrayBuffer / typed-array views / number arrays /
 * index-keyed objects ({ "0": n, "1": n, ... }) to a Uint8Array, or null.
 */
function coerceBytes(value) {
  if (value instanceof Uint8Array) {
    return value;
  }
  if (value instanceof ArrayBuffer) {
    return new Uint8Array(value);
  }
  if (typeof value == "object" && value !== null && typeof value.byteLength == "number" && value.buffer instanceof ArrayBuffer) {
    const view = value;
    return new Uint8Array(view.buffer, view.byteOffset ?? 0, view.byteLength);
  }
  if (Array.isArray(value) && value.every(item => typeof item == "number")) {
    return new Uint8Array(value);
  }
  if (typeof value == "object" && value !== null) {
    return indexedObjectToBytes(value);
  }
  return null;
}

/** Converts { "0": n, "1": n, ... } with contiguous keys into a Uint8Array, or null. */
function indexedObjectToBytes(obj) {
  const keys = Object.keys(obj);
  if (keys.length === 0) {
    return null;
  }
  const indices = new Array(keys.length);
  for (let i = 0; i < keys.length; i++) {
    const index = Number(keys[i]);
    if (!Number.isInteger(index) || index < 0 || index >= keys.length) {
      return null;
    }
    indices[i] = index;
  }
  indices.sort((a, b) => a - b);
  const bytes = new Uint8Array(indices.length);
  for (let i = 0; i < indices.length; i++) {
    if (indices[i] !== i) {
      return null;
    }
    const byte = obj[String(i)];
    if (typeof byte != "number") {
      return null;
    }
    bytes[i] = 255 & byte;
  }
  return bytes;
}

function bytesToHex(bytes) {
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

function toAB(view) {
  return view.byteOffset === 0 && view.byteLength === view.buffer.byteLength ? view.buffer : view.slice().buffer;
}

exports.PAD_TARGET_PLAINTEXT_BYTES = undefined;
exports.coerceBytes = coerceBytes;

exports.normalizeHandshake = function (message) {
  if (!message || typeof message != "object") {
    return null;
  }
  const msg = message;
  if (msg.t !== "hello" && msg.t !== "helloack") {
    return null;
  }
  const sid = coerceBytes(msg.sid);
  const pub = coerceBytes(msg.pub);
  if (!sid || !pub) {
    return null;
  }
  if (msg.t === "hello") {
    const salt = coerceBytes(msg.salt);
    return salt ? {
      t: "hello",
      sid,
      pub,
      salt
    } : null;
  }
  return {
    t: "helloack",
    sid,
    pub
  };
};

exports.toAB = toAB;

exports.encodeHandshakeForWire = function (handshake) {
  if (handshake.t === "hello") {
    return {
      t: "hello",
      sid: toAB(handshake.sid),
      pub: toAB(handshake.pub),
      salt: toAB(handshake.salt)
    };
  }
  return {
    t: "helloack",
    sid: toAB(handshake.sid),
    pub: toAB(handshake.pub)
  };
};

exports.trimTrailingZeros = function (bytes) {
  let end = bytes.length;
  while (end > 0 && bytes[end - 1] === 0) {
    end--;
  }
  return end === bytes.length ? bytes : bytes.subarray(0, end);
};

exports.describeShape = function describeShape(value) {
  if (value === null) {
    return "null";
  }
  if (value === undefined) {
    return "undefined";
  }
  const type = typeof value;
  if (type !== "object") {
    return type;
  }
  const tag = Object.prototype.toString.call(value);
  const ctorName = value.constructor?.name ?? "noctor";
  if (value instanceof Uint8Array) {
    return `${tag}/${ctorName}(len=${value.length})`;
  }
  if (value instanceof ArrayBuffer) {
    return `${tag}/${ctorName}(len=${value.byteLength})`;
  }
  if (Array.isArray(value)) {
    return `${tag}/${ctorName}(len=${value.length})`;
  }
  const obj = value;
  const keys = Object.keys(obj);
  const parts = keys.slice(0, 6).map(key => `${key}:${describeShape(obj[key])}`);
  return `${tag}/${ctorName}{${parts.join(",")}${keys.length > 6 ? ",..." : ""}}(${keys.length}keys)`;
};

exports.hexHead = function (bytes, count) {
  const head = bytes.subarray(0, Math.min(count, bytes.length));
  let out = "";
  for (let i = 0; i < head.length; i++) {
    out += (i ? " " : "") + head[i].toString(16).padStart(2, "0");
  }
  return out;
};

exports.shortHex = function (bytes) {
  if (bytes.length <= 8) {
    return bytesToHex(bytes);
  }
  return `${bytesToHex(bytes.subarray(0, 4))}..${bytesToHex(bytes.subarray(bytes.length - 4))}(${bytes.length}B)`;
};

exports.PAD_TARGET_PLAINTEXT_BYTES = 300;
