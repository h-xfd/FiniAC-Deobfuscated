/**
 * Reads txAdmin's playersDB.json to know each player's total playtime
 * (used by the entity spawn playtime gate).
 */
const os = require("node:os");
const path = require("node:path");
const Config = require("../config/Config").default;
const Logger = require("../util/Logger").default;
const { shellReadFile } = require("../util/ShellFs");

class Playtime {
  static init() {
    this.dbPath = this.resolvePlayersDbPath();
    Logger.debug(`Playtime: playersDB path resolved to ${this.dbPath}`);
    setInterval(() => {
      if (Config.get("EntitySpawnMinPlaytime", 0) <= 0) {
        return;
      }
      const retryInterval = this.snapshotTime === 0 ? 60000 : 300000;
      if (Date.now() - this.lastAttempt >= retryInterval) {
        this.refresh();
      }
    }, 60000);
  }

  /** Playtime in minutes (stored total + time since this session started), or null if unknown. */
  static getEffectivePlaytime(player) {
    if (this.snapshotTime === 0 || !player) {
      return null;
    }
    const license = player.Identifiers?.license;
    if (!license) {
      return null;
    }
    const stored = this.playTimes.get(license) ?? 0;
    let sessionMinutes = 0;
    if (player.isConnected()) {
      const since = Math.max(this.snapshotTime, player.TimeInitialised || Date.now());
      sessionMinutes = Math.max(0, Math.floor((Date.now() - since) / 60000));
    }
    return stored + sessionMinutes;
  }

  static async refresh() {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;
    this.lastAttempt = Date.now();
    try {
      const snapshotTime = Date.now();
      const data = await shellReadFile(this.dbPath);
      if (!data) {
        Logger.warn("Playtime: failed to read playersDB.json, entity spawn playtime gate inactive");
        return;
      }
      const db = JSON.parse(data.toString("utf8"));
      if (!Array.isArray(db.players)) {
        Logger.warn("Playtime: playersDB.json has no players array, entity spawn playtime gate inactive");
        return;
      }
      const playTimes = new Map();
      for (const entry of db.players) {
        if (typeof entry?.license == "string" && typeof entry.playTime == "number") {
          playTimes.set(entry.license, entry.playTime);
        }
      }
      this.playTimes = playTimes;
      this.snapshotTime = snapshotTime;
      Logger.debug(`Playtime: loaded ${playTimes.size} players from playersDB.json in ${Date.now() - snapshotTime}ms`);
    } catch (err) {
      Logger.warn(`Playtime: failed to parse playersDB.json: ${err.message}`);
    } finally {
      this.refreshing = false;
    }
  }

  static resolvePlayersDbPath() {
    // NOTE: `({}).TXHOST_DATA_PATH` is a bundler-substituted `process.env.TXHOST_DATA_PATH`; it is always undefined.
    let dataPath = ({}).TXHOST_DATA_PATH || GetConvar("txDataPath", "");
    if (!dataPath) {
      const isWindows = os.type() === "Windows_NT";
      const exeDir = path.dirname(process.execPath);
      dataPath = path.join(exeDir, isWindows ? ".." : "../../../", "txData");
    }
    let profile = GetConvar("serverProfile", "default").replace(new RegExp("[^a-z0-9._-]", "gi"), "");
    if (!profile) {
      profile = "default";
    }
    return path.join(dataPath, profile, "data", "playersDB.json");
  }
}
Playtime.playTimes = new Map();
Playtime.snapshotTime = 0;
Playtime.lastAttempt = 0;
Playtime.refreshing = false;
Playtime.dbPath = "";

// NOTE: the bundle used an undeclared identifier `q` for the class here (obfuscator renamed only
// the class declaration); the class is clearly what was meant.
exports.default = Playtime;
