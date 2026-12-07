/**
 * Auto updater: downloads the file manifest from the Fini API, stages changed
 * files as *.finitmp, then commits them atomically (with *.finibak backups
 * and rollback on failure).
 */
const fetch = require("node-fetch");
const Logger = require("../util/Logger").default;
const CryptoJS = require("crypto-js");
const fs = require("fs");
const path = require("path");
const Config = require("../config/Config").default;

class AutoUpdater {
  static async execute() {
    try {
      if (!Config.get("AutoUpdate", true)) {
        return;
      }
      const response = await fetch(`${AutoUpdater.apiUrl}server/update/files`, {
        timeout: 30000
      });
      if (!response.ok) {
        throw new Error(`Manifest request failed: HTTP ${response.status}`);
      }
      const manifest = await response.json();
      if (!manifest?.success || !Array.isArray(manifest.files)) {
        throw new Error("Invalid response from server");
      }
      const resourceDir = path.resolve(GetResourcePath(GetCurrentResourceName()));
      this.recoverFromCrashedCommit(resourceDir, manifest.files);
      const outdated = manifest.files.filter(file => this.needsUpdate(resourceDir, file));
      if (outdated.length === 0) {
        Logger.debug("Auto update: all files up to date");
        return;
      }
      const staged = [];
      try {
        for (const file of outdated) {
          staged.push(await this.stage(resourceDir, file));
        }
      } catch (err) {
        this.cleanupTemps(staged);
        throw new Error(`Update aborted, no files changed: ${err.message}`);
      }
      this.commit(staged);
      Logger.info(`Auto updated ${staged.length} files`);
    } catch (err) {
      Logger.warn("Auto update error:", err.message);
    }
  }

  /** Cleans leftover temp files and restores backups from an interrupted commit. */
  static recoverFromCrashedCommit(resourceDir, files) {
    for (const file of files) {
      let target;
      try {
        target = this.safeTarget(resourceDir, file.path);
      } catch {
        continue;
      }
      try {
        if (fs.existsSync(`${target}.finitmp`)) {
          fs.unlinkSync(`${target}.finitmp`);
        }
        if (fs.existsSync(`${target}.finibak`)) {
          if (fs.existsSync(target)) {
            fs.unlinkSync(`${target}.finibak`);
          } else {
            fs.renameSync(`${target}.finibak`, target);
            Logger.warn(`Auto update: restored ${file.path} from interrupted update`);
          }
        }
      } catch (err) {
        Logger.warn(`Auto update: recovery failed for ${file.path}:`, err.message);
      }
    }
  }

  static safeTarget(resourceDir, relPath) {
    const target = path.resolve(path.join(resourceDir, relPath));
    if (target !== resourceDir && !target.startsWith(resourceDir + path.sep)) {
      throw new Error(`Refusing path outside resource dir: ${relPath}`);
    }
    return target;
  }

  static hashContents(contents) {
    return CryptoJS.SHA256("finiFileSalt" + contents).toString();
  }

  static needsUpdate(resourceDir, file) {
    if (!Array.isArray(file.hashes)) {
      return false;
    }
    const target = this.safeTarget(resourceDir, file.path);
    let contents;
    try {
      contents = fs.readFileSync(target);
    } catch {
      contents = "";
    }
    // A manifest entry without url means the file should not exist.
    return file.url ? !file.hashes.includes(this.hashContents(contents)) : contents !== "";
  }

  static async stage(resourceDir, file) {
    const target = this.safeTarget(resourceDir, file.path);
    if (!file.url) {
      return {
        file,
        target,
        tmpPath: null
      };
    }
    const response = await fetch(file.url, {
      timeout: 30000
    });
    if (!response.ok) {
      throw new Error(`Download failed for ${file.path}: HTTP ${response.status}`);
    }
    const data = Buffer.from(await response.arrayBuffer());
    if (!file.hashes.includes(this.hashContents(data))) {
      throw new Error(`Downloaded content hash mismatch for ${file.path}`);
    }
    const tmpPath = `${target}.finitmp`;
    const dir = path.dirname(target);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, {
        recursive: true
      });
    }
    const fd = fs.openSync(tmpPath, "w");
    try {
      fs.writeSync(fd, data);
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    if (!fs.readFileSync(tmpPath).equals(data)) {
      throw new Error(`Staged file readback mismatch for ${file.path}`);
    }
    return {
      file,
      target,
      tmpPath
    };
  }

  static commit(changes) {
    const applied = [];
    try {
      for (const change of changes) {
        let hadBackup = false;
        if (fs.existsSync(change.target)) {
          fs.renameSync(change.target, `${change.target}.finibak`);
          hadBackup = true;
        }
        if (change.tmpPath) {
          fs.renameSync(change.tmpPath, change.target);
        }
        applied.push({
          change,
          hadBackup
        });
      }
    } catch (err) {
      for (const { change, hadBackup } of applied.reverse()) {
        try {
          if (change.tmpPath && fs.existsSync(change.target)) {
            fs.unlinkSync(change.target);
          }
          if (hadBackup) {
            fs.renameSync(`${change.target}.finibak`, change.target);
          }
        } catch (rollbackErr) {
          Logger.warn(`Auto update: rollback failed for ${change.file.path}:`, rollbackErr.message);
        }
      }
      this.cleanupTemps(changes);
      throw new Error(`Commit failed, rolled back: ${err.message}`);
    }
    for (const { change, hadBackup } of applied) {
      if (hadBackup) {
        try {
          fs.unlinkSync(`${change.target}.finibak`);
        } catch {}
      }
    }
  }

  static cleanupTemps(changes) {
    for (const change of changes) {
      if (change.tmpPath) {
        try {
          if (fs.existsSync(change.tmpPath)) {
            fs.unlinkSync(change.tmpPath);
          }
        } catch {}
      }
    }
  }
}
AutoUpdater.apiUrl = "https://fivem.fini.dev/api/v1/";

// NOTE: the bundle referenced an undeclared identifier `v` for the class here (obfuscator renamed
// only the class declaration); the class is clearly what was meant.
exports.default = AutoUpdater;
