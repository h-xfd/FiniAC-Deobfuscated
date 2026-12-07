/** Logs givePedScriptedTaskEvent network events with details about the target entity. */
const { Entities } = require("../entities/Entities");
const Players = require("../player/Players").default;
// NOTE: ServerChecksModule is part of a require cycle with this module; `.default` is read lazily at call time.
const ServerChecksModule = require("../core/ServerChecks");

exports.onScriptedTask = function (playerId, event) {
  const player = Players.get(playerId);
  if (!player) {
    return;
  }
  let data = {
    taskId: event.taskId,
    entityId: event.entityNetId
  };
  const entity = Entities.getById(event.entityNetId);
  if (entity) {
    data = {
      ...data,
      model: entity.model,
      entityPopType: entity.popType,
      entityType: entity.type,
      script: entity.resource,
      isCollisionDisabled: entity.isCollisionDisabled(),
      isVisible: entity.isVisible(),
      isPositionFrozen: entity.isPositionFrozen(),
      driver: entity.driver(),
      velocity: entity.velocity()
    };
  }
  ServerChecksModule.default.handleEventLog({
    type: "givePedScriptedTaskEvent",
    player,
    owner: entity?.playerId,
    pos: entity?.position(),
    data
  });
};
