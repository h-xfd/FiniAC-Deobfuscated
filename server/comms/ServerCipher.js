/** ChaCha20 stream cipher implementation (Node crypto) used for the comms channel. */
const crypto = require("crypto");
const { CIPHER_ID, KEY_BYTES, NONCE_BYTES } = require("./CommsConstants");

function chacha20(mode, data, key, nonce) {
  // Node's chacha20 takes a 16-byte IV: 4-byte counter (zero) followed by the 12-byte nonce.
  const iv = Buffer.alloc(16);
  iv.set(nonce, 4);
  const cipher = mode === "encrypt" ? crypto.createCipheriv("chacha20", key, iv) : crypto.createDecipheriv("chacha20", key, iv);
  const out = Buffer.concat([cipher.update(data), cipher.final()]);
  return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
}

const serverCipher = {
  id: CIPHER_ID,
  keyLength: KEY_BYTES,
  nonceLength: NONCE_BYTES,
  encrypt: (data, key, nonce) => chacha20("encrypt", data, key, nonce),
  decrypt: (data, key, nonce) => chacha20("decrypt", data, key, nonce)
};

exports.getServerCipher = function () {
  return serverCipher;
};
