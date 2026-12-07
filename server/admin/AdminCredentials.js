"use strict";

const Logger = require("../util/Logger").default;
// Circular dependencies: referenced through their module objects and resolved lazily.
const ServerACModule = require("../index");

/**
 * Per-admin FiniAC API credentials (fetched from the backend via the admin's
 * Discord id) plus ACE-based menu permission checks.
 */
class AdminCredentials {
  constructor(player) {
    this.player = player;
    this.creds = null;
    this.error = null;
    this.inflight = null;
    this.menuCache = false;
    this.menuCacheAt = 0;
  }

  /** Current credentials, or null if missing / expiring within 60s. */
  get current() {
    if (this.creds && 1000 * this.creds.expiresAt - Date.now() < 60000) {
      this.creds = null;
    }
    return this.creds;
  }

  get lastError() {
    return this.error;
  }

  get permissions() {
    return this.current?.permissions ?? [];
  }

  has(permission) {
    return this.permissions.includes(permission);
  }

  ace(permission) {
    try {
      return IsPlayerAceAllowed(this.player.Id, permission);
    } catch {
      return false;
    }
  }

  menuAllowed() {
    this.menuCache = this.ace("finiadmin.menu");
    this.menuCacheAt = Date.now();
    return this.menuCache;
  }

  menuAllowedCached() {
    return Date.now() - this.menuCacheAt < AdminCredentials.MENU_CACHE_MS ? this.menuCache : this.menuAllowed();
  }

  grants() {
    return {
      menu: this.menuAllowed(),
      ban: this.has("BANS.ADD"),
      stream: this.has("APOLLO.STREAM"),
      screenshot: this.has("APOLLO.SCREENSHOT"),
      debug: this.ace("finiadmin.debug") || this.ace("command")
    };
  }

  /** Returns valid credentials, requesting them once if needed (deduplicated). */
  async ensure() {
    const current = this.current;
    if (current) {
      return current;
    }
    if (!this.inflight) {
      this.inflight = this.request().finally(() => {
        this.inflight = null;
      });
    }
    return this.inflight;
  }

  async request() {
    const discord = this.player.Identifiers?.discord;
    if (!discord) {
      this.error = "No Discord identifier on this account";
      Logger.debug(`Admin ${this.player} has no Discord ID, skipping API credentials`);
      return null;
    }
    let response = null;
    const acknowledged = await ServerACModule.default.socketSend("admin:credentials", discord, reply => {
      response = reply;
    });
    if (!acknowledged || !response) {
      this.error = "Credential request timed out";
      Logger.warn(`API credentials request timed out for admin ${this.player}`);
      return null;
    }
    const result = response;
    if (result.success && result.accessKey && result.secretKey) {
      this.error = null;
      this.creds = {
        accessKey: result.accessKey,
        secretKey: result.secretKey,
        permissions: Array.isArray(result.permissions) ? result.permissions : [],
        expiresAt: result.expiresAt ?? Math.floor(Date.now() / 1000) + 43200,
        serverIp: result.serverIp ?? ""
      };
      return this.creds;
    }
    this.error = result.message || "Credential request failed";
    Logger.debug(`Failed to get API credentials for admin ${this.player}: ${this.error}`);
    return null;
  }
}

AdminCredentials.MENU_CACHE_MS = 5000;
exports.default = AdminCredentials;
