"use strict";

const { REPLAY_WINDOW } = require("./CommsConstants");

const ZERO = BigInt(0);
const ONE = BigInt(1);
const WINDOW_SIZE = BigInt(REPLAY_WINDOW);

/**
 * Sliding-window anti-replay filter for inbound sequence numbers (bigint).
 */
exports.ReplayWindow = class ReplayWindow {
  constructor() {
    this.highest = ZERO;
    this.bitmap = ZERO;
  }

  /** @returns {boolean} true if `seq` is new and was accepted. */
  accept(seq) {
    if (seq > this.highest) {
      const shift = seq - this.highest;
      this.bitmap = shift >= WINDOW_SIZE ? ONE : this.bitmap << shift | ONE;
      this.highest = seq;
      return true;
    }
    const offset = this.highest - seq;
    if (offset >= WINDOW_SIZE) {
      return false;
    }
    const bit = ONE << offset;
    if ((this.bitmap & bit) !== ZERO) {
      return false;
    }
    this.bitmap |= bit;
    return true;
  }
};

/** Monotonic outbound sequence counter starting at 1. */
exports.OutboundSeq = class OutboundSeq {
  constructor() {
    this.next = ONE;
  }

  take() {
    const seq = this.next;
    this.next = seq + ONE;
    return seq;
  }
};
