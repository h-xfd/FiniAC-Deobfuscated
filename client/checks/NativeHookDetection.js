"use strict";

const Scheduler = require("../util/Scheduler").default;
const Config = require("../config/Config").default;
const Natives = require("../natives/Natives");

/**
 * Natives probed through two different hashes (universal / variant) that
 * should return the same value. A mismatch means one of them is hooked.
 */
const PROBES = [
  {
    id: "n1",
    hashes: [[1760418344, 2778164487], [3234269559, 2093877007]],
    args: () => [],
  },
  {
    id: "n2",
    hashes: [[775520210, 3973282951], [2905007083, 1443101084]],
    args: () => [PlayerId()],
  },
  {
    id: "n3",
    hashes: [[968217009, 58978504], [1506654785, 2114637955]],
    args: () => [],
  },
  {
    id: "n4",
    hashes: [[1379203569, 152693434], [4067668945, 4215712024]],
    args: () => [],
  },
  {
    id: "n5",
    hashes: [[349631847, 2374966071], [3575466157, 2688443079]],
    args: () => [Natives._rv],
  },
  {
    id: "n6",
    hashes: [[1694603088, 2687648051], [2671355104, 2334203507]],
    args: () => [],
  },
  {
    id: "n7",
    hashes: [[1072658189, 1083575642], [3206222597, 2119244196]],
    args: () => [Natives._PlayerPedId(), Natives._rv],
  },
];

/** Deep equality with a 0.0001 tolerance for numbers. */
const resultsMatch = (a, b) => {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, index) => resultsMatch(value, b[index]));
  }
  if (typeof a === "number" && typeof b === "number") {
    return Math.abs(a - b) <= 0.0001;
  }
  return a === b;
};

const formatResult = (value) => (Array.isArray(value) ? `[${value.map(formatResult).join(", ")}]` : String(value));

/**
 * Every 10 s probe the next native; after 3 consecutive mismatches report
 * type 91 (secret) once per probe. Errors are reported as type 91 too.
 * Enabled by "AntiNativeHook" (default true).
 */
exports.nativeHookDetection = (clientAC) => {
  if (!Config.get("AntiNativeHook", true)) {
    return;
  }
  const reported = new Set();
  const mismatchCounts = {};
  let probeIndex = 0;
  Scheduler.schedule("nhs", () => {
    try {
      const probe = PROBES[probeIndex];
      probeIndex = (probeIndex + 1) % PROBES.length;
      if (reported.has(probe.id)) {
        return;
      }
      const args = probe.args();
      const universal = Natives.default.invoke(probe.hashes[0], ...args);
      const variant = Natives.default.invoke(probe.hashes[1], ...args);
      if (resultsMatch(universal, variant)) {
        mismatchCounts[probe.id] = 0;
        return;
      }
      mismatchCounts[probe.id] = (mismatchCounts[probe.id] ?? 0) + 1;
      if (mismatchCounts[probe.id] < 3) {
        return;
      }
      reported.add(probe.id);
      clientAC.pushDetection({
        type: 91,
        debugData: [`native(${probe.id})`, `universal(${formatResult(universal)})`, `variant(${formatResult(variant)})`],
        secret: true,
      });
    } catch (err) {
      clientAC.pushDetection({
        type: 91,
        debugData: [`err(${err})`],
        secret: true,
      });
    }
  }, 10000);
};
