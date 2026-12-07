"use strict";

const fs = require("fs");
const Logger = require("./Logger").default;

/**
 * Append-only log file writer. Every 10 minutes the file is either rotated
 * (renamed to `<path>.rotated`) or trimmed from the front once it exceeds
 * `maxFileSize`. Writes made during rotation/trim are buffered.
 */
exports.default = class FileLogger {
  /**
   * @param {string} path
   * @param {{cleanupStrategy?: "rotation"|"trim", maxFileSize?: number, trimSize?: number, onNewFile?: Function}} options
   */
  constructor(path, options = {}) {
    this.path = path;
    this.isRotating = false;
    this.rotationBuffer = [];
    this.options = {
      cleanupStrategy: options.cleanupStrategy ?? "rotation",
      maxFileSize: options.maxFileSize ?? 250000000,
      trimSize: options.trimSize ?? 1000000,
      onNewFile: options.onNewFile
    };
    setInterval(() => {
      if ("rotation" === this.options.cleanupStrategy) {
        this.rotate();
      } else {
        this.trim();
      }
    }, 600000);
    this.createWriteStream();
  }

  write(data, withTimestamp = true) {
    let line = "string" != typeof data ? JSON.stringify(data) : data;
    if (!line.endsWith("\n")) {
      line += "\n";
    }
    if (withTimestamp) {
      line = `[${new Date().toISOString()}] ${line}`;
    }
    if (this.isRotating) {
      this.rotationBuffer.push(line);
    } else {
      this.writeStream.write(line, err => {
        if (err) {
          if ("ENOSPC" === err.code || "EDQUOT" === err.code) {
            Logger.warn(`${err.message} - Is your disk full?`);
          } else {
            Logger.warn(`Write error: ${err.message}`);
          }
        }
      });
    }
  }

  createWriteStream() {
    const existed = fs.existsSync(this.path);
    this.writeStream = fs.createWriteStream(this.path, {
      flags: "a"
    });
    this.writeStream.on("error", err => {
      if ("ENOSPC" === err.code || "EDQUOT" === err.code) {
        Logger.warn(`${err.message} - Is your disk full?`);
      } else {
        Logger.warn(`WriteStream error: ${err.message}`);
      }
    });
    if (this.options.onNewFile && !existed) {
      this.options.onNewFile(this);
    }
  }

  rotate() {
    const path = this.path;
    Logger.debug("Checking if logs need to be rotated");
    fs.stat(path, (statErr, stats) => {
      if (statErr) {
        if ("ENOENT" == statErr.code) {
          Logger.debug("File does not exist, creating new log file");
          this.createWriteStream();
          return;
        }
        console.error(statErr);
        return;
      }
      if (stats.size < this.options.maxFileSize) {
        return;
      }
      const rotatedPath = `${path}.rotated`;
      this.isRotating = true;
      this.writeStream.end(() => {
        if (fs.existsSync(rotatedPath)) {
          fs.unlinkSync(rotatedPath);
          Logger.debug("Deleted existing rotated logs");
        } else {
          Logger.debug("Rotated file doesnt exist");
        }
        fs.rename(path, rotatedPath, renameErr => {
          if (renameErr) {
            console.error(renameErr);
          } else {
            Logger.info("Rotated logs successfully");
            this.createWriteStream();
            this.isRotating = false;
            // NOTE: rotationBuffer is not cleared after rotation (unlike trim()); preserved as-is.
            this.rotationBuffer.forEach(line => {
              this.writeStream.write(line);
            });
          }
        });
      });
    });
  }

  trim() {
    const path = this.path;
    Logger.debug("Checking if logs need to be trimmed");
    fs.stat(path, (statErr, stats) => {
      if (statErr) {
        if ("ENOENT" === statErr.code) {
          Logger.debug("File does not exist");
          return;
        }
        console.error(statErr);
        return;
      }
      const size = stats.size;
      if (size < this.options.maxFileSize) {
        Logger.debug(`File size: ${(size / 1024 / 1024).toFixed(2)} MB - no trim needed`);
        return;
      }
      Logger.debug(`File size: ${(size / 1024 / 1024).toFixed(2)} MB - trimming needed`);
      this.isRotating = true;
      this.writeStream.end(() => {
        try {
          const content = fs.readFileSync(path, "utf8");
          let trimSize = this.options.trimSize;
          const nextNewline = content.indexOf("\n", trimSize);
          if (-1 !== nextNewline) {
            trimSize = nextNewline + 1;
          }
          const remaining = content.substring(trimSize);
          fs.writeFileSync(path, remaining);
          const newSize = Buffer.byteLength(remaining, "utf8");
          Logger.debug(`Trimmed log file: ${(size / 1024 / 1024).toFixed(2)} MB -> ${(newSize / 1024 / 1024).toFixed(2)} MB`);
          this.createWriteStream();
          this.isRotating = false;
          this.rotationBuffer.forEach(line => {
            this.writeStream.write(line);
          });
          this.rotationBuffer = [];
        } catch (err) {
          Logger.debug("Error during trim", err);
          this.createWriteStream();
          this.isRotating = false;
        }
      });
    });
  }
};
