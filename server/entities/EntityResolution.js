/**
 * Asks connected clients to resolve unknown entity model hashes to names and
 * persists the results in the "entityNames" store.
 */
const RemoteState = require("../state/RemoteState").default;
const Players = require("../player/Players").default;
const Logger = require("../util/Logger").default;
const NetEvents = require("../comms/CommsV3").default;

/** netId -> entity awaiting resolution */
const pendingResolution = new Map();
/** models currently queued */
const queuedModels = new Set();
/** netId -> time the request was sent */
const sentAt = new Map();
/** model -> resolved name, not yet persisted */
const resolvedNames = {};

/** Drops requests that have been outstanding for 60s or more. */
function expireStaleRequests() {
  const now = Date.now();
  for (const [netId, time] of sentAt) {
    if (now - time < 60000) {
      continue;
    }
    sentAt.delete(netId);
    const entity = pendingResolution.get(netId);
    if (entity) {
      queuedModels.delete(entity.model);
      pendingResolution.delete(netId);
    }
  }
}

exports.queueEntityResolution = function (entity) {
  if (queuedModels.has(entity.model)) {
    return;
  }
  if (entity.model in resolvedNames) {
    return;
  }
  const netId = entity.networkId();
  pendingResolution.set(netId, entity);
  queuedModels.add(entity.model);
};

exports.initEntityResolution = function () {
  NetEvents.onAll("entityResolution", (player, result) => {
    for (const netId of [...(result.missing ?? []), ...(result.mismatched ?? []), ...(result.err ?? [])]) {
      sentAt.delete(netId);
      const entity = pendingResolution.get(netId);
      if (entity) {
        queuedModels.delete(entity.model);
        pendingResolution.delete(netId);
      }
    }
    const resolved = result.resolved ?? {};
    Logger.debug("entityResolution: resolved", JSON.stringify(result, null, 2));
    for (const [netIdStr, name] of Object.entries(resolved)) {
      const netId = Number(netIdStr);
      const entity = pendingResolution.get(netId);
      sentAt.delete(netId);
      pendingResolution.delete(netId);
      Logger.debug(`entityResolution: ${entity?.model} resolved to ${name}`);
      if (entity) {
        queuedModels.delete(entity.model);
        resolvedNames[entity.model] = name || "";
      }
    }
    Logger.debug(`entityResolution: ${Object.keys(resolved).length} resolved, ${result.missing?.length} missing, ${result.mismatched?.length} mismatched, ${result.err?.length} errors`);
  });

  setInterval(() => {
    if (pendingResolution.size === 0) {
      return;
    }
    expireStaleRequests();
    const batches = new Map();
    for (const [netId, entity] of pendingResolution) {
      if (sentAt.has(netId)) {
        continue;
      }
      const playerId = entity.playerId;
      const player = Players.get(playerId);
      if (!player || !player.Comms?.IsEstablished) {
        continue;
      }
      let batch = batches.get(player);
      if (!batch) {
        batch = [];
        batches.set(player, batch);
      }
      batch.push({
        netId,
        model: entity.model
      });
    }
    const now = Date.now();
    for (const [player, batch] of batches) {
      player.Comms.send("entityResolution", batch);
      for (const { netId } of batch) {
        sentAt.set(netId, now);
      }
      Logger.debug(`entityResolution: ${batch.length} entities sent to ${player} for resolution, pendingResolution: ${pendingResolution.size}`);
    }
  }, 5000);

  setInterval(async () => {
    expireStaleRequests();
    const models = Object.keys(resolvedNames);
    if (models.length !== 0) {
      try {
        const existing = (await RemoteState.get("entityNames")) ?? {};
        RemoteState.update("entityNames", {
          ...existing,
          ...resolvedNames
        });
        for (const model of models) {
          delete resolvedNames[Number(model)];
        }
      } catch {}
    }
  }, 60000);
};
