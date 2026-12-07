"use strict";

/**
 * Per-player V3 encrypted comms channel: ephemeral key handshake (initiator or
 * responder), frame encryption/decryption, replay protection and rekeying.
 */
const crypto = require("crypto");
const Logger = require("../util/Logger").default;
const Players = require("../player/Players").default;
const FiniACModule = require("../index");
const { Profiler } = require("../util/Profiler");
const { getServerCipher } = require("./ServerCipher");
const { encodeFrame, decodeFrame, readFrameSid } = require("./FrameCodec");
const { OutboundSeq, ReplayWindow } = require("./ReplayWindow");
const {
  EVENT_FRAME,
  EVENT_HANDSHAKE,
  EVENT_REINIT,
  SESSION_ID_BYTES,
  SALT_BYTES,
  DECRYPT_FAIL_WINDOW_MS,
  DECRYPT_FAIL_THRESHOLD,
  HANDSHAKE_TIMEOUT_MS,
  MAX_HANDSHAKE_RETRIES,
  sidToHex,
  compareSid
} = require("./CommsConstants");
const { toAB, encodeHandshakeForWire, shortHex, trimTrailingZeros } = require("./HandshakeCodec");
const { generateEphemeralKeypair, deriveSessionKey } = require("./KeyExchange");

const cipher = getServerCipher();

/** Returns `length` cryptographically random bytes. */
function randomBytes(length) {
  const buffer = Buffer.alloc(length);
  crypto.randomFillSync(buffer);
  return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
}

// NOTE: in the original bundle the class was declared as `ad` but referenced and exported
// as `ab` (obfuscator artefact); a single class name is used here.
class CommsSession {
  /** Registers a callback invoked for message `name` from any player: `(playerId, ...body)`. */
  static onAll(name, callback) {
    if (!CommsSession.globalCallbacks[name]) {
      CommsSession.globalCallbacks[name] = [];
    }
    CommsSession.globalCallbacks[name].push(callback);
  }

  static get(playerId) {
    return CommsSession.clients[playerId];
  }

  static remove(playerId) {
    const client = CommsSession.clients[playerId];
    if (client) {
      client.cancelPendingHandshake();
      delete CommsSession.clients[playerId];
    }
  }

  static onIncomingHandshake(src, handshake) {
    let client = CommsSession.clients[src];
    if (!client) {
      const player = Players.get(src);
      if (!player) {
        return;
      }
      client = new CommsSession(player);
    }
    client.handleHandshake(handshake);
  }

  static onIncomingFrame(src, frame) {
    const client = CommsSession.clients[src];
    if (client) {
      client.handleFrame(frame);
    }
  }

  constructor(player) {
    this.player = player;
    this.status = "idle";
    this.session = null;
    this.pending = null;
    this.messageCallbacks = {};
    this.channelEstablishedCallback = null;
    this.decryptFailures = [];
    CommsSession.clients[player.Id] = this;
    player.setCommsV3(this);
  }

  /**
   * Encrypts and sends a message to the client.
   * @returns {boolean} false if the channel is not established
   */
  send(name, ...body) {
    if (this.status !== "established" || !this.session) {
      Logger.debug(`commsv3: ${this.player} send('${name}') dropped (channel not established, status=${this.status})`);
      return false;
    }
    Profiler.enter("commsv3:send");
    try {
      const json = JSON.stringify({
        name: name,
        body: body
      });
      const buffer = Buffer.from(json, "utf8");
      const seq = this.session.outboundSeq.take();
      const frame = encodeFrame(cipher, this.session.key, this.session.sid, seq, new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength), randomBytes);
      TriggerClientEvent(EVENT_FRAME, this.player.Id, toAB(frame));
      Logger.debug(`commsv3: ${this.player} sent '${name}' seq=${seq.toString()} (${frame.length} bytes)`);
      return true;
    } finally {
      Profiler.exit();
    }
  }

  /** Registers a callback for message `name` from this player: `(player, ...body)`. */
  onMessage(name, callback) {
    if (!this.messageCallbacks[name]) {
      this.messageCallbacks[name] = [];
    }
    this.messageCallbacks[name].push(callback);
  }

  onChannelEstablished(callback) {
    this.channelEstablishedCallback = callback;
    if (this.status === "established") {
      callback();
    }
  }

  get IsEstablished() {
    return this.status === "established";
  }

  getDebugInfo() {
    const now = Date.now();
    return {
      status: this.status,
      pendingRole: this.pending?.role ?? null,
      pendingRetries: this.pending?.retries ?? 0,
      hasSession: !!this.session,
      sid: this.session ? sidToHex(this.session.sid).slice(0, 8) : null,
      decryptFailuresInWindow: this.decryptFailures.filter((time) => now - time < DECRYPT_FAIL_WINDOW_MS).length
    };
  }

  initiateFromServer() {
    if (this.status === "established") {
      return;
    }
    if (this.status === "handshaking" && this.pending?.role === "initiator") {
      return;
    }
    this.startHandshakeAsInitiator(0);
  }

  sendHandshake(handshake) {
    TriggerClientEvent(EVENT_HANDSHAKE, this.player.Id, encodeHandshakeForWire(handshake));
  }

  startHandshakeAsInitiator(retries) {
    this.cancelPendingHandshake();
    const sid = randomBytes(SESSION_ID_BYTES);
    const salt = randomBytes(SALT_BYTES);
    Logger.debug(`commsv3: ${this.player} starting initiator handshake sid=${sidToHex(sid).slice(0, 8)} retry=${retries}`);
    const keypairPromise = generateEphemeralKeypair();
    this.status = "handshaking";
    this.pending = {
      sid: sid,
      salt: salt,
      ourKeypair: keypairPromise,
      role: "initiator",
      retries: retries,
      timeout: null
    };
    keypairPromise.then((keypair) => {
      if (this.pending?.sid === sid) {
        Logger.debug(`commsv3: ${this.player} initiator keypair ready, pub=${shortHex(keypair.publicKeyRaw)} -> sending Hello`);
        this.sendHandshake({
          t: "hello",
          sid: sid,
          pub: keypair.publicKeyRaw,
          salt: salt
        });
      }
    }).catch((error) => {
      Logger.error(`keypair gen failed for ${this.player}:`, error);
      this.scheduleHandshakeRetryOrDie();
    });
    this.armHandshakeTimeout();
  }

  handleHandshake(handshake) {
    if (handshake.t === "hello") {
      this.handleHello(handshake);
    } else if (handshake.t === "helloack") {
      this.handleHelloAck(handshake);
    }
  }

  handleHello(hello) {
    if (hello.sid?.length !== SESSION_ID_BYTES) {
      Logger.debug(`commsv3: ${this.player} dropping malformed Hello (bad sid length)`);
      return;
    }
    Logger.debug(`commsv3: ${this.player} received Hello sid=${sidToHex(hello.sid).slice(0, 8)} status=${this.status}`);
    if (this.status === "established" && this.session) {
      if (compareSid(hello.sid, this.session.sid) === 0 && this.session.helloAckSent) {
        Logger.debug(`commsv3: ${this.player} resending cached HelloAck for same-sid retry sid=${sidToHex(hello.sid).slice(0, 8)}`);
        this.sendHandshake(this.session.helloAckSent);
        return;
      }
      Logger.debug(`commsv3: ${this.player} rekeying on Hello over established session`);
      this.session = null;
      this.status = "idle";
    }
    if (this.status === "handshaking" && this.pending) {
      if (compareSid(hello.sid, this.pending.sid) === 0) {
        Logger.debug(`commsv3: ${this.player} same-sid Hello while handshaking, ignoring (HelloAck pending)`);
        return;
      }
      Logger.debug(`commsv3: ${this.player} newer Hello supersedes pending (old=${sidToHex(this.pending.sid).slice(0, 8)} new=${sidToHex(hello.sid).slice(0, 8)})`);
      this.cancelPendingHandshake();
    }
    this.status = "handshaking";
    this.pending = {
      sid: hello.sid,
      salt: hello.salt,
      ourKeypair: generateEphemeralKeypair(),
      role: "responder",
      retries: 0,
      timeout: null
    };
    this.armHandshakeTimeout();
    this.finalizeHandshake("responder", hello.pub);
  }

  handleHelloAck(helloAck) {
    if (this.status !== "handshaking" || !this.pending) {
      Logger.debug(`commsv3: ${this.player} dropping HelloAck (status=${this.status})`);
      return;
    }
    if (this.pending.role !== "initiator") {
      Logger.debug(`commsv3: ${this.player} dropping HelloAck (we are responder)`);
      return;
    }
    if (compareSid(helloAck.sid, this.pending.sid) !== 0) {
      Logger.debug(`commsv3: ${this.player} dropping HelloAck for stale sid (got=${sidToHex(helloAck.sid).slice(0, 8)} ours=${sidToHex(this.pending.sid).slice(0, 8)})`);
      return;
    }
    Logger.debug(`commsv3: ${this.player} received HelloAck sid=${sidToHex(helloAck.sid).slice(0, 8)} peerPub=${shortHex(helloAck.pub)}`);
    this.finalizeHandshake("initiator", helloAck.pub);
  }

  finalizeHandshake(role, peerPublicKey) {
    const pending = this.pending;
    if (!pending) {
      return;
    }
    const { sid, salt, ourKeypair } = pending;
    ourKeypair.then((keypair) => {
      if (this.pending?.sid !== sid) {
        return;
      }
      let key;
      try {
        key = deriveSessionKey(keypair.privateKey, peerPublicKey, salt);
      } catch (error) {
        Logger.warn(`derive failed for ${this.player}:`, error);
        this.scheduleHandshakeRetryOrDie();
        return;
      }
      Logger.debug(`commsv3: ${this.player} ${role} derived key=${shortHex(key)}${role === "responder" ? " -> sending HelloAck" : ""}`);
      let helloAck = null;
      if (role === "responder") {
        helloAck = {
          t: "helloack",
          sid: sid,
          pub: keypair.publicKeyRaw
        };
        this.sendHandshake(helloAck);
      }
      this.activate(sid, key, helloAck);
    }).catch((error) => {
      Logger.error(`keypair gen failed for ${this.player}:`, error);
      this.scheduleHandshakeRetryOrDie();
    });
  }

  activate(sid, key, helloAckSent) {
    this.cancelHandshakeTimeout();
    this.pending = null;
    this.status = "established";
    this.session = {
      sid: sid,
      key: key,
      outboundSeq: new OutboundSeq(),
      inboundReplay: new ReplayWindow(),
      helloAckSent: helloAckSent
    };
    this.decryptFailures = [];
    Logger.debug(`commsv3: channel ESTABLISHED for ${this.player} sid=${sidToHex(sid).slice(0, 8)} key=${shortHex(key)}`);
    if (this.channelEstablishedCallback) {
      try {
        this.channelEstablishedCallback();
      } catch (error) {
        Logger.error(`onChannelEstablished callback threw for ${this.player}:`, error);
      }
    }
  }

  handleFrame(frame) {
    if (this.status !== "established" || !this.session) {
      Logger.debug(`commsv3: ${this.player} dropping inbound frame (no session, status=${this.status})`);
      return;
    }
    const frameSid = readFrameSid(frame);
    if (!frameSid || compareSid(frameSid, this.session.sid) !== 0) {
      Logger.debug(`commsv3: ${this.player} dropping frame for stale sid=${frameSid ? sidToHex(frameSid).slice(0, 8) : "<null>"}`);
      return;
    }
    let decoded;
    Profiler.enter("commsv3:recv");
    try {
      decoded = decodeFrame(cipher, this.session.key, frame);
    } catch (error) {
      Profiler.exit();
      this.recordDecryptFailure(`decodeFrame: ${error instanceof Error ? error.message : error}`);
      return;
    }
    if (!this.session.inboundReplay.accept(decoded.seq)) {
      Profiler.exit();
      Logger.debug(`commsv3: ${this.player} dropping replayed/old frame seq=${decoded.seq.toString()}`);
      return;
    }
    let message = null;
    try {
      const plaintext = trimTrailingZeros(decoded.plaintext);
      const json = Buffer.from(plaintext.buffer, plaintext.byteOffset, plaintext.byteLength).toString("utf8");
      message = JSON.parse(json);
    } catch {
      Profiler.exit();
      this.recordDecryptFailure("json_parse");
      return;
    }
    Profiler.exit();
    if (!message?.name) {
      return;
    }
    this.decryptFailures = [];
    const body = message.body ?? [];
    const globalCallbacks = CommsSession.globalCallbacks[message.name];
    if (globalCallbacks?.length) {
      for (const callback of globalCallbacks) {
        try {
          callback(this.player.Id, ...body);
        } catch (error) {
          Logger.debug(`commsv3: global callback for '${message.name}' threw:`, error);
        }
      }
    }
    const callbacks = this.messageCallbacks[message.name];
    if (callbacks?.length) {
      for (const callback of callbacks) {
        try {
          callback(this.player, ...body);
        } catch (error) {
          Logger.debug(`commsv3: callback for '${message.name}' threw:`, error);
        }
      }
    }
  }

  recordDecryptFailure(reason) {
    const now = Date.now();
    this.decryptFailures = this.decryptFailures.filter((time) => now - time < DECRYPT_FAIL_WINDOW_MS);
    this.decryptFailures.push(now);
    if (this.decryptFailures.length >= DECRYPT_FAIL_THRESHOLD) {
      Logger.warn(`${DECRYPT_FAIL_THRESHOLD} decrypt failures for ${this.player} (last: ${reason}), rekeying`);
      this.decryptFailures = [];
      this.requestRekey();
    }
  }

  requestRekey() {
    Logger.debug(`commsv3: ${this.player} requestRekey - dropping session, nudging client reinit`);
    this.cancelPendingHandshake();
    this.session = null;
    this.status = "idle";
    TriggerClientEvent(EVENT_REINIT, this.player.Id);
  }

  armHandshakeTimeout() {
    if (!this.pending) {
      return;
    }
    if (this.pending.timeout) {
      clearTimeout(this.pending.timeout);
    }
    this.pending.timeout = setTimeout(() => {
      this.scheduleHandshakeRetryOrDie();
    }, HANDSHAKE_TIMEOUT_MS);
  }

  scheduleHandshakeRetryOrDie() {
    const role = this.pending?.role;
    const retries = this.pending?.retries ?? 0;
    this.cancelPendingHandshake();
    if (retries >= MAX_HANDSHAKE_RETRIES - 1) {
      Logger.debug(`commsv3: ${this.player} handshake exhausted (retries=${retries}, role=${role})`);
      this.die("handshake_retries_exhausted");
      return;
    }
    if (role === "initiator") {
      Logger.debug(`commsv3: ${this.player} handshake retry #${retries + 1}`);
      this.startHandshakeAsInitiator(retries + 1);
    } else {
      Logger.debug(`commsv3: ${this.player} responder handshake timed out, going idle (waiting for re-Hello)`);
      this.status = "idle";
    }
  }

  die(reason) {
    if (this.status === "dead") {
      return;
    }
    this.status = "dead";
    Logger.warn(`Failed to complete handshake for ${this.player}`);
    FiniACModule.default.addClientDetection(this.player.Id, {
      type: 75,
      debugData: [`commsv3:die:${reason}`],
      secret: true
    });
    DropPlayer(this.player.Id, "Failed to complete network loading, rejoin.");
    CommsSession.remove(this.player.Id);
  }

  cancelHandshakeTimeout() {
    if (this.pending?.timeout) {
      clearTimeout(this.pending.timeout);
      this.pending.timeout = null;
    }
  }

  cancelPendingHandshake() {
    this.cancelHandshakeTimeout();
    this.pending = null;
  }
}
CommsSession.clients = {};
CommsSession.globalCallbacks = {};

exports.default = CommsSession;
