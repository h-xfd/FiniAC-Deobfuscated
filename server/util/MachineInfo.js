"use strict";

/**
 * Host machine information (cached) including a derived hardware id.
 */
const os = require("os");
const { createHash } = require("crypto");

/** Returns the sorted list of unique, non-internal MAC addresses. */
const getMacAddresses = () => {
  const macs = new Set();
  for (const ifaces of Object.values(os.networkInterfaces())) {
    for (const iface of ifaces ?? []) {
      if (!iface.internal && iface.mac && iface.mac !== "00:00:00:00:00:00") {
        macs.add(iface.mac);
      }
    }
  }
  return [...macs].sort();
};

let cachedInfo = null;

/**
 * Returns information about the host machine. Computed once and cached.
 */
exports.getMachineInfo = () => {
  if (cachedInfo) {
    return cachedInfo;
  }
  const cpus = os.cpus();
  const cpu = (cpus[0]?.model ?? "unknown").replace(new RegExp("\\s+", "g"), " ").trim();
  const cores = cpus.length;
  const memoryGb = Math.round(os.totalmem() / 1024 ** 3);
  const hostname = os.hostname();
  cachedInfo = {
    hostname: hostname,
    os: `${os.version()} ${os.release()}`.trim(),
    platform: process.platform,
    arch: os.arch(),
    cpu: cpu,
    cores: cores,
    memoryGb: memoryGb,
    hwid: createHash("sha256").update([hostname, cpu, cores, memoryGb, ...getMacAddresses()].join("|")).digest("hex")
  };
  return cachedInfo;
};
