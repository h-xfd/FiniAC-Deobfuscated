"use strict";

const { RandomStr } = require("../util/Utils");
const Config = require("../config/Config").default;
const { waitForNuiBundle } = require("./NuiBundle");

/** Interval handle of the active heartbeat watchdog (one at a time). */
let heartbeatWatchdog = null;

/**
 * Send a "FiniAC:<action>" message to the NUI page and resolve with the JSON
 * body it posts back to a one-off raw callback.
 */
function fetchNui(action, data = null) {
  return new Promise((resolve, reject) => {
    const callbackUrl = RandomStr(24);
    SendNUIMessage(
      Object.assign(
        {
          callbackUrl,
          type: `FiniAC:${action}`,
        },
        data != null ? data : {}
      )
    );
    RegisterRawNuiCallback(callbackUrl, (request, respond) => {
      respond({ success: true });
      try {
        const body = JSON.parse(request.body);
        resolve(body);
      } catch (err) {
        reject(err);
      }
    });
  });
}

/** Chained string hash used by the heartbeat (two 32-bit lanes, base36 output). */
function chainHash(input) {
  let lane1 = 2654435769;
  let lane2 = 2135587861;
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    lane1 = (lane1 ^ code) + ((lane1 << 5) | (lane1 >>> 27));
    lane2 = (lane2 + code) ^ ((lane2 << 7) | (lane2 >>> 25));
    lane1 >>>= 0;
    lane2 >>>= 0;
  }
  return ((lane1 ^ lane2) >>> 0).toString(36) + ((lane1 + lane2) >>> 0).toString(36);
}

/** Apply chainHash `times` times. */
function hashTimes(value, times) {
  let result = value;
  for (let i = 0; i < times; i++) {
    result = chainHash(result);
  }
  return result;
}

/**
 * Register the heartbeat callback: the page must post `{seq, hash}` where
 * hash = chainHash applied (seq - lastSeq) times to the previous hash
 * (starting from `seed`). Failures ("invalid", "replay", "mismatch",
 * "timeout") are reported once through `options.onFailure`.
 */
function startHeartbeat(options) {
  if (heartbeatWatchdog !== null) {
    clearInterval(heartbeatWatchdog);
  }
  const seed = RandomStr(16);
  const intervalMs = options.intervalMs ?? 15000;
  const timeoutMs = options.timeoutMs ?? 180000;
  const callbackUrl = RandomStr(24);
  let lastSeq = 0;
  let lastHash = seed;
  let lastReceived = Date.now();
  let failed = false;
  let devToolsReported = false;
  let lastMem = null;

  const fail = (reason) => {
    if (!failed) {
      failed = true;
      options.onFailure(reason, {
        lastSeq,
        lastReceived,
        now: Date.now(),
        lastMem,
      });
    }
  };

  RegisterRawNuiCallback(callbackUrl, (request, respond) => {
    respond({ success: true });
    try {
      const body = JSON.parse(request.body);
      if (!Number.isInteger(body.seq) || typeof body.hash !== "string") {
        fail("invalid");
        return;
      }
      if (body.seq <= lastSeq) {
        fail("replay");
        return;
      }
      const expectedHash = hashTimes(lastHash, body.seq - lastSeq);
      if (expectedHash !== body.hash) {
        fail("mismatch");
        return;
      }
      lastSeq = body.seq;
      lastHash = expectedHash;
      lastReceived = Date.now();
      if (body.mem && body.mem.limit > 0) {
        lastMem = Object.assign(Object.assign({}, body.mem), {
          pct: body.mem.used / body.mem.limit,
        });
      }
      if (body.dt && !devToolsReported) {
        devToolsReported = true;
        options.onDevTools({
          // NOTE: "mxO" looks like an obfuscation artefact (probably "heartbeat"); kept verbatim.
          phase: "mxO",
          dtAt: body.dtAt ?? null,
        });
      }
    } catch (err) {
      fail("invalid");
    }
  });

  heartbeatWatchdog = setInterval(() => {
    if (Date.now() - lastReceived > timeoutMs) {
      fail("timeout");
    }
  }, intervalMs);

  return { seed, callbackUrl, intervalMs };
}

exports.fetchNui = fetchNui;

/**
 * Boot the NUI page (waiting for it to load, rejecting if devtools are open),
 * then start the heartbeat and send it the seed/callback.
 * Returns null on boot failure (after calling `options.onFailure`).
 */
exports.initNui = async function (options) {
  const runtimeToken = Config.get("RuntimeToken", "");
  const bootTimeoutMs = Config.get("NuiBootTimeoutMs", 60000);
  const boot = await waitForNuiBundle(runtimeToken, bootTimeoutMs, (reply) => {
    if (reply.dt) {
      options.onDevTools({
        phase: "boot",
        dtAt: reply.dtAt ?? null,
      });
    }
    return !reply.dt;
  });
  if (!boot.loaded) {
    options.onFailure(boot.last.dt ? "boot_devtools" : "boot_timeout", {
      sitreps: boot.sitreps,
      answers: boot.answers,
      boot: boot.last.boot ?? null,
      err: boot.last.err ?? null,
      dtAt: boot.last.dtAt ?? null,
    });
    return null;
  }
  const { seed, callbackUrl, intervalMs } = startHeartbeat(options);
  // NOTE: the action name "\ngJ#" looks like an obfuscation artefact; kept verbatim.
  return fetchNui("\ngJ#", {
    seed,
    heartbeatCallbackUrl: callbackUrl,
    intervalMs,
    constantRewind: !!options.constantRewind,
  });
};
