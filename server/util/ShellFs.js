/**
 * File read/write through a child shell (PowerShell on Windows, /bin/sh
 * elsewhere), transferring the content base64-encoded. The path is passed
 * in the `P` environment variable.
 */
const { spawn, spawnSync } = require("child_process");
const Logger = require("./Logger").default;

const isWindows = process.platform === "win32";
const POWERSHELL_ARGS = ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command"];
const MAX_BUFFER = 268435456;

function getReadCommand() {
  return isWindows ? {
    cmd: "powershell.exe",
    args: [...POWERSHELL_ARGS, "[Convert]::ToBase64String([IO.File]::ReadAllBytes($env:P))"]
  } : {
    cmd: "/bin/sh",
    args: ["-c", "base64 -- \"$P\""]
  };
}

function getWriteCommand() {
  if (isWindows) {
    return {
      cmd: "powershell.exe",
      args: [...POWERSHELL_ARGS, "[IO.File]::WriteAllBytes($env:P, [Convert]::FromBase64String([Console]::In.ReadToEnd()))"]
    };
  }
  return {
    cmd: "/bin/sh",
    args: ["-c", "base64 -d > \"$P\""]
  };
}

function decodeBase64Output(output) {
  return Buffer.from(output.replace(new RegExp("\\s+", "g"), ""), "base64");
}

/** Reads a file; resolves to a Buffer or null on failure. */
exports.shellReadFile = function (filePath) {
  return new Promise(resolve => {
    const { cmd, args } = getReadCommand();
    let child;
    try {
      child = spawn(cmd, args, {
        env: {
          P: filePath
        },
        windowsHide: true
      });
    } catch (err) {
      Logger.warn(`shellReadFile spawn failed for ${filePath}: ${err.message}`);
      resolve(null);
      return;
    }
    const stdout = [];
    const stderr = [];
    let received = 0;
    let done = false;
    const fail = reason => {
      if (!done) {
        done = true;
        Logger.warn(`shellReadFile failed for ${filePath}: ${reason}`);
        resolve(null);
      }
    };
    child.stdout.on("data", chunk => {
      received += chunk.length;
      if (received > MAX_BUFFER) {
        child.kill();
        fail("output exceeded max buffer");
        return;
      }
      stdout.push(chunk);
    });
    child.stderr.on("data", chunk => stderr.push(chunk));
    child.on("error", err => fail(err.message));
    child.on("close", code => {
      if (done) {
        return;
      }
      if (code === 0) {
        done = true;
        try {
          resolve(decodeBase64Output(Buffer.concat(stdout).toString()));
        } catch (err) {
          Logger.warn(`shellReadFile decode failed for ${filePath}: ${err.message}`);
          resolve(null);
        }
      } else {
        fail(`exit code ${code}: ${Buffer.concat(stderr).toString().trim()}`);
      }
    });
  });
};

/** Synchronous variant of shellReadFile; returns a Buffer or null. */
exports.shellReadFileSync = function (filePath) {
  try {
    const { cmd, args } = getReadCommand();
    const result = spawnSync(cmd, args, {
      env: {
        P: filePath
      },
      windowsHide: true,
      maxBuffer: MAX_BUFFER
    });
    if (result.error) {
      Logger.warn(`fs read failed for ${filePath}: ${result.error.message}`);
      return null;
    }
    if (result.status !== 0) {
      Logger.warn(`fs read failed for ${filePath}: exit code ${result.status}: ${result.stderr?.toString().trim()}`);
      return null;
    }
    return decodeBase64Output(result.stdout.toString());
  } catch (err) {
    Logger.warn(`fs read failed for ${filePath}: ${err.message}`);
    return null;
  }
};

/** Writes `content` to a file; resolves to true on success. */
exports.shellWriteFile = function (filePath, content) {
  return new Promise(resolve => {
    const { cmd, args } = getWriteCommand();
    let child;
    try {
      child = spawn(cmd, args, {
        env: {
          P: filePath
        },
        windowsHide: true
      });
    } catch (err) {
      Logger.warn(`fs write failed for ${filePath}: ${err.message}`);
      resolve(false);
      return;
    }
    const stderr = [];
    let done = false;
    const fail = reason => {
      if (!done) {
        done = true;
        Logger.warn(`fs write failed for ${filePath}: ${reason}`);
        resolve(false);
      }
    };
    child.stderr.on("data", chunk => stderr.push(chunk));
    child.on("error", err => fail(err.message));
    child.on("close", code => {
      if (done) {
        return;
      }
      if (code === 0) {
        done = true;
        resolve(true);
      } else {
        fail(`exit code ${code}: ${Buffer.concat(stderr).toString().trim()}`);
      }
    });
    child.stdin.on("error", err => fail(`stdin: ${err.message}`));
    child.stdin.end(Buffer.from(content).toString("base64"));
  });
};
