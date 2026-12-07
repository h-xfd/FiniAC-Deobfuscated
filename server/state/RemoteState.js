"use strict";

// Circular dependency: referenced through its module object and resolved lazily.
const ServerACModule = require("../index");

/**
 * Key/value state mirrored with the FiniAC backend over the socket.
 * Reads are fetched lazily (`state:get`) and cached; writes are batched and
 * flushed every two minutes (`state:update`), including append-only series.
 */
class RemoteState {
  static init() {
    if (!this.flushTimer) {
      this.flushTimer = setInterval(() => this.flush(), 120000);
    }
  }

  static prefetch() {
    this.fetch("entityNames").catch(() => {});
  }

  static async get(key) {
    if (key in this.state) {
      return this.state[key];
    }
    return await this.fetch(key);
  }

  static getCached(key) {
    return this.state[key];
  }

  static fetch(key) {
    const inFlight = this.inFlightFetches.get(key);
    if (inFlight) {
      return inFlight;
    }
    const promise = new Promise((resolve, reject) => {
      ServerACModule.default.socketSend("state:get", {
        key: key
      }, value => {
        this.state[key] = value;
        resolve(value);
      }, 15000).then(acknowledged => {
        if (!acknowledged) {
          reject();
        }
      });
    }).finally(() => {
      this.inFlightFetches.delete(key);
    });
    this.inFlightFetches.set(key, promise);
    return promise;
  }

  static update(key, value) {
    this.state[key] = value;
    this.dirtyKeys.add(key);
  }

  static append(key, value, maxLength) {
    let buffer = this.appendBuffers.get(key);
    if (!buffer) {
      buffer = {
        values: [],
        maxLength: maxLength
      };
      this.appendBuffers.set(key, buffer);
    }
    buffer.maxLength = maxLength;
    buffer.values.push(value);
  }

  static handleUpdate(values) {
    for (const [key, value] of Object.entries(values)) {
      this.state[key] = value;
    }
  }

  static flush() {
    if (0 === this.dirtyKeys.size && 0 === this.appendBuffers.size) {
      return;
    }
    const payload = {};
    if (this.dirtyKeys.size > 0) {
      const batch = {};
      for (const key of this.dirtyKeys) {
        batch[key] = this.state[key];
      }
      this.dirtyKeys.clear();
      payload.batch = batch;
    }
    if (this.appendBuffers.size > 0) {
      const series = [];
      for (const [key, buffer] of this.appendBuffers) {
        if (buffer.values.length > 0) {
          series.push({
            key: key,
            action: "append",
            maxLength: buffer.maxLength,
            values: buffer.values
          });
        }
      }
      this.appendBuffers.clear();
      if (series.length > 0) {
        payload.series = series;
      }
    }
    if (payload.batch || payload.series) {
      ServerACModule.default.socketSend("state:update", payload);
    }
  }
}

RemoteState.state = {};
RemoteState.dirtyKeys = new Set();
RemoteState.appendBuffers = new Map();
RemoteState.flushTimer = null;
RemoteState.inFlightFetches = new Map();
exports.default = RemoteState;
