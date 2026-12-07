/** Writes an audit trail of admin actions to admin-audit.log in the resource folder. */
const path = require("path");
const FileLogger = require("../util/FileLogger").default;
// NOTE: PlayersModule is part of a require cycle with this module; `.default` is read lazily at call time.
const PlayersModule = require("../player/Players");
const Logger = require("../util/Logger").default;

class AdminAudit {
  static get log() {
    if (!this.logger) {
      this.logger = new FileLogger(path.join(GetResourcePath(GetCurrentResourceName()), "admin-audit.log"));
    }
    return this.logger;
  }

  static record(admin, action, payload, ok, error, source = "rpc") {
    try {
      const entry = {
        admin: this.who(admin),
        action,
        source,
        ok
      };
      const targetId = this.targetId(payload);
      if (targetId !== null && targetId !== Number(admin.Id)) {
        const target = PlayersModule.default.list()[String(targetId)];
        entry.target = target ? this.who(target) : {
          id: targetId,
          name: `ID ${targetId}`
        };
      }
      if (payload != null) {
        entry.payload = this.compact(payload);
      }
      if (error) {
        entry.error = error;
      }
      this.log.write(entry);
    } catch (err) {
      Logger.warn(`admin audit: could not write ${action}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  static who(player) {
    const identifiers = player.Identifiers;
    const info = {
      id: Number(player.Id),
      name: identifiers?.name ?? `ID ${player.Id}`
    };
    if (identifiers?.license) {
      info.license = identifiers.license;
    }
    return info;
  }

  static targetId(payload) {
    if (!payload || typeof payload != "object") {
      return null;
    }
    const id = payload.id;
    return typeof id == "number" && Number.isFinite(id) ? id : null;
  }

  static compact(payload) {
    return JSON.parse(JSON.stringify(payload, (key, value) => {
      return typeof value == "string" && value.length > 400 ? `${value.slice(0, 400)}… (${value.length} chars)` : value;
    }));
  }
}
AdminAudit.logger = null;

// NOTE: the bundle referenced an undeclared identifier `t` here (obfuscator renamed only the
// class declaration); the class is clearly what was meant.
exports.default = AdminAudit;
