/**
 * Server-side entity registry: tracks entity creation/removal, owner and
 * creating resource resolution, and indexes entities by id, plate, resource,
 * population type and player.
 */
// NOTE: EventsModule is part of a require cycle with this module; `.default` is read lazily at call time.
const EventsModule = require("../events/Events");
const Logger = require("../util/Logger").default;
const { Profiler } = require("../util/Profiler");
const RemoteState = require("../state/RemoteState").default;
const { tickStamp, tickCached } = require("../util/TickCache");

/** TypeScript `__decorate` helper (kept for the method decorators below). */
function __decorate(decorators, target, key, desc) {
  const argc = arguments.length;
  let result = argc < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc;
  if (typeof Reflect == "object" && typeof Reflect.decorate == "function") {
    result = Reflect.decorate(decorators, target, key, desc);
  } else {
    for (let i = decorators.length - 1; i >= 0; i--) {
      const decorator = decorators[i];
      if (decorator) {
        result = (argc < 3 ? decorator(result) : argc > 3 ? decorator(target, key, result) : decorator(target, key)) || result;
      }
    }
  }
  if (argc > 3 && result) {
    Object.defineProperty(target, key, result);
  }
  return result;
}

/** TypeScript `__metadata` helper. */
function __metadata(key, value) {
  if (typeof Reflect == "object" && typeof Reflect.metadata == "function") {
    return Reflect.metadata(key, value);
  }
}

exports.Entity = exports.Entities = exports.ENTITY_LOG_HOLD_MS = undefined;
exports.ENTITY_LOG_HOLD_MS = 1000;

/** Map of key -> Set of values. */
class SetIndex {
  constructor() {
    this._idx = new Map();
  }

  add(key, value) {
    if (!this._idx.has(key)) {
      this._idx.set(key, new Set());
    }
    this._idx.get(key).add(value);
  }

  get(key) {
    return this._idx.get(key);
  }

  remove(key, value) {
    const set = this._idx.get(key);
    if (set) {
      set.delete(value);
      if (set.size === 0) {
        this._idx.delete(key);
      }
    }
  }
}

class Entities {
  static isCreating(entity) {
    return Entities.creatingEntity === entity;
  }

  static init() {
    EventsModule.default.on("entityCreating", entityId => {
      if (entityId === this.lastEntityId) {
        return;
      }
      Profiler.enter("ent.entityCreating");
      this.lastEntityId = entityId;
      const firstOwner = NetworkGetFirstEntityOwner(entityId);
      const owner = NetworkGetEntityOwner(entityId);
      if (firstOwner !== owner) {
        Logger.debug(`entityCreating owner mismatch, cancelling: entity(${entityId}) firstOwner(${firstOwner}) owner(${owner})`);
        CancelEvent();
        Profiler.exit();
        return;
      }
      const timeCreated = Date.now();
      const playerId = owner.toString();
      const model = GetEntityModel(entityId);
      const type = GetEntityType(entityId);
      const vehicleType = (type === 2 && GetVehicleType(entityId)) || null;
      const popType = GetEntityPopulationType(entityId);
      const creatingEntity = new Entity({
        entityId,
        playerId,
        model,
        timeCreated,
        type,
        vehicleType,
        popType
      });
      this.creatingEntity = creatingEntity;
      try {
        for (const callback of this.creatingCallbacks) {
          try {
            callback(creatingEntity);
          } catch (err) {
            Logger.warn("Entity onCreating callback error", err.message);
          }
        }
        if (popType !== 7 && popType !== 0) {
          creatingEntity.resourceResolved = true;
        } else {
          this.pendingResource.add(creatingEntity);
        }
        this.idIndex.set(entityId, creatingEntity);
        creatingEntity.resolveCallbacks();
        if (creatingEntity.resource) {
          this.resourceIndex.add(creatingEntity.resource, creatingEntity);
        }
        this.popTypeIndex.add(creatingEntity.popType, creatingEntity);
        this.playerIndex.add(creatingEntity.playerId, creatingEntity);
      } finally {
        this.creatingEntity = null;
      }
      if (creatingEntity.removal?.action === "cancel") {
        this.pendingResource.delete(creatingEntity);
        this.handleEntityCleanup(creatingEntity);
        creatingEntity.status = "removed";
      }
      Profiler.exit();
    });

    EventsModule.default.on("serverEntityCreated", entityId => {
      if (this.idIndex.has(entityId)) {
        return;
      }
      Profiler.enter("ent.serverEntityCreated");
      try {
        const type = GetEntityType(entityId);
        const entity = new Entity({
          entityId,
          playerId: null,
          model: GetEntityModel(entityId),
          timeCreated: Date.now(),
          type,
          vehicleType: (type === 2 && GetVehicleType(entityId)) || null,
          popType: GetEntityPopulationType(entityId)
        });
        entity.serverCreated = true;
        this.idIndex.set(entityId, entity);
        this.popTypeIndex.add(entity.popType, entity);
        this.pendingResource.add(entity);
        this.pendingOwner.add(entity);
      } catch (err) {
        Logger.debug("serverEntityCreated error", err.message);
      }
      Profiler.exit();
    });

    EventsModule.default.on("entityCreated", entityId => {
      const entity = this.idIndex.get(entityId);
      if (entity) {
        entity.status = "created";
      }
    });

    EventsModule.default.on("entityRemoved", entityId => {
      const entity = this.idIndex.get(entityId);
      if (!entity) {
        return;
      }
      let posRemoved = null;
      try {
        posRemoved = GetEntityCoords(entityId);
      } catch (err) {
        Logger.debug("Error in entityRemoved event, consider upgrading fxserver artifacts to +12168", err.message);
      }
      if (!entity.removal) {
        entity.recordRemoval("removed-by-other", "delete", {
          detected: false
        });
      }
      entity.status = "removed";
      const lastTimeRemoved = this.removedEntities.length ? this.removedEntities[this.removedEntities.length - 1].timeRemoved : 0;
      // keep removedEntities sorted by timeRemoved
      entity.timeRemoved = Math.max(Date.now(), lastTimeRemoved);
      entity.posRemoved = posRemoved;
      this.removedEntities.push(entity);
    });

    setInterval(() => this.tick(), 0);
  }

  static tick() {
    Profiler.enter("ent.tick");
    const now = Date.now();
    if (now - this.lastResourceCheck > 500) {
      this.lastResourceCheck = now;
      Profiler.enter("ent.tick.pendingResource");
      for (const entity of this.pendingResource) {
        if (!entity.exists()) {
          entity.status = "removed";
          this.pendingResource.delete(entity);
          continue;
        }
        const entityScript = GetEntityScript(entity.entityId);
        if (entityScript) {
          entity.resource = entityScript;
          this.resourceIndex.add(entityScript, entity);
          this.pendingResource.delete(entity);
          entity.resolveCallbacks();
        } else if (entity.age > 2000) {
          entity.resourceResolved = true;
          this.pendingResource.delete(entity);
          entity.resolveCallbacks();
        }
      }
      Profiler.exit();
    }
    if (now - this.lastOwnerCheck > 500) {
      this.lastOwnerCheck = now;
      Profiler.enter("ent.tick.pendingOwner");
      for (const entity of this.pendingOwner) {
        if (!entity.exists()) {
          entity.status = "removed";
          this.pendingOwner.delete(entity);
          continue;
        }
        const owner = NetworkGetEntityOwner(entity.entityId);
        if (owner > 0) {
          const playerId = owner.toString();
          entity.playerId = playerId;
          entity.firstPlayerId = playerId;
          this.playerIndex.add(playerId, entity);
          this.pendingOwner.delete(entity);
        }
      }
      Profiler.exit();
    }
    if (now - this.lastRemovedCheck > 10000) {
      Profiler.enter("ent.tick.removedEntities");
      const cutoff = now - 60000;
      this.lastRemovedCheck = now;
      // binary search for the first entity removed at/after the cutoff
      let low = 0;
      let high = this.removedEntities.length;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (this.removedEntities[mid].timeRemoved < cutoff) {
          low = mid + 1;
        } else {
          high = mid;
        }
      }
      if (low > 0) {
        for (let i = 0; i < low; i++) {
          this.handleEntityCleanup(this.removedEntities[i]);
        }
        this.removedEntities.splice(0, low);
      }
      Profiler.exit();
    }
    Profiler.exit();
  }

  static handleEntityCleanup(entity) {
    if (this.idIndex.get(entity.entityId) === entity) {
      this.idIndex.delete(entity.entityId);
    }
    if (entity.isPlateSet) {
      const plate = entity.plate();
      if (this.plateIndex.get(plate) === entity) {
        this.plateIndex.delete(entity.plate());
      }
    }
    if (entity.resource) {
      this.resourceIndex.remove(entity.resource, entity);
    }
    this.popTypeIndex.remove(entity.popType, entity);
    if (entity.playerId !== null) {
      this.playerIndex.remove(entity.playerId, entity);
    }
    this.pendingOwner.delete(entity);
  }

  static index(entity, field, value) {
    if (field === "plate") {
      this.plateIndex.set(value, entity);
    }
  }

  static onCreating(callback) {
    this.creatingCallbacks.push(callback);
  }

  static getById(entityId) {
    return this.idIndex.get(entityId);
  }

  static count() {
    return this.idIndex.size;
  }

  /** Most recently added entities, newest first. */
  static recent(limit) {
    const result = [];
    const all = Array.from(this.idIndex.values());
    for (let i = all.length - 1; i >= 0 && result.length < limit; i--) {
      result.push(all[i]);
    }
    return result;
  }

  static getByResource(resource) {
    return this.resourceIndex.get(resource);
  }

  static getByPopType(popType) {
    return this.popTypeIndex.get(popType);
  }

  static getByPlayerId(playerId) {
    return this.playerIndex.get(playerId);
  }

  static getByPlate(plate) {
    return this.plateIndex.get(plate);
  }

  /** Entities removed within the last `maxAgeMs`, newest first. */
  static getRemovedEntities(maxAgeMs) {
    const cutoff = Date.now() - maxAgeMs;
    const result = [];
    for (let i = this.removedEntities.length - 1; i >= 0; i--) {
      const entity = this.removedEntities[i];
      if (entity.timeRemoved < cutoff) {
        break;
      }
      result.push(entity);
    }
    return result;
  }
}

// NOTE: the bundle referenced undeclared identifiers `entities` / `s` / `entity` for these classes
// (declared as `entities2` / `t` / `entity2`; obfuscator artefact); the classes are clearly what was meant.
exports.Entities = Entities;
Entities.idIndex = new Map();
Entities.plateIndex = new Map();
Entities.resourceIndex = new SetIndex();
Entities.popTypeIndex = new SetIndex();
Entities.playerIndex = new SetIndex();
Entities.pendingResource = new Set();
Entities.pendingOwner = new Set();
Entities.removedEntities = [];
Entities.creatingCallbacks = [];
Entities.lastEntityId = 0;
Entities.creatingEntity = null;
Entities.lastRemovedCheck = 0;
Entities.lastOwnerCheck = 0;
Entities.lastResourceCheck = 0;

/** A tracked game entity. */
class Entity {
  set resource(resource) {
    this._resource = resource;
    this._resourceResolved = true;
    this._resolved.push("resource");
  }

  get resource() {
    return this._resource;
  }

  set resourceResolved(resourceResolved) {
    this._resourceResolved = resourceResolved;
    if (resourceResolved) {
      this._resolved.push("resource");
    }
  }

  get resourceResolved() {
    return this._resourceResolved;
  }

  get age() {
    return Date.now() - this.timeCreated;
  }

  /** Cancels the creation event if still creating, otherwise deletes the entity. */
  remove(reason, options) {
    if (this.removal) {
      return;
    }
    const creating = Entities.isCreating(this);
    this.recordRemoval(reason, creating ? "cancel" : "delete", options);
    if (creating) {
      CancelEvent();
    } else {
      DeleteEntity(this.entityId);
    }
  }

  recordRemoval(removalReason, removalAction, options) {
    if (this.removal) {
      return;
    }
    this.removal = {
      reason: removalReason,
      action: removalAction,
      detail: options?.detail,
      detected: options?.detected ?? false,
      at: Date.now()
    };
    if (this.logRecord) {
      this.logRecord.removal_reason = removalReason;
      this.logRecord.removal_action = removalAction;
      this.logRecord.removal_detected = this.removal.detected;
      if (this.removal.detail) {
        this.logRecord.removal_detail = this.removal.detail;
      }
    }
  }

  exists() {
    if (this.status === "removed") {
      return false;
    }
    const existsStamp = tickStamp();
    if (this._existsStamp === existsStamp) {
      return true;
    }
    if (DoesEntityExist(this.entityId)) {
      this._existsStamp = existsStamp;
      return true;
    }
    this.status = "removed";
    return false;
  }

  position() {
    return this.exists() ? GetEntityCoords(this.entityId) : null;
  }

  driver() {
    if (this.type !== 2) {
      return 0;
    }
    return this.exists() ? GetPedInVehicleSeat(this.entityId, -1) : 0;
  }

  velocity() {
    return this.exists() ? GetEntityVelocity(this.entityId) : null;
  }

  health() {
    return this.exists() ? GetEntityHealth(this.entityId) : null;
  }

  isCollisionDisabled() {
    return !!this.exists() && GetEntityCollisionDisabled(this.entityId);
  }

  isPositionFrozen() {
    return !!this.exists() && IsEntityPositionFrozen(this.entityId);
  }

  isVisible() {
    return !!this.exists() && IsEntityVisible(this.entityId);
  }

  plate() {
    if (this._plate) {
      return this._plate;
    }
    if (this.type !== 2) {
      return null;
    }
    if (!this.exists()) {
      return null;
    }
    const plateText = GetVehicleNumberPlateText(this.entityId);
    if (plateText) {
      Entities.index(this, "plate", plateText);
      this._plate = plateText;
      this._isPlateSet = true;
    }
    return this._plate;
  }

  networkId() {
    if (this._networkId === null) {
      this._networkId = this.exists() ? NetworkGetNetworkIdFromEntity(this.entityId) : 0;
    }
    return this._networkId;
  }

  async name() {
    try {
      const names = (await RemoteState.get("entityNames")) ?? {};
      return this.model in names ? names[this.model] : null;
    } catch {
      return null;
    }
  }

  get isPlateSet() {
    return this._isPlateSet;
  }

  constructor(data) {
    this.callbacks = new Set();
    this.firstPlayerId = null;
    this.serverCreated = false;
    this.timeRemoved = null;
    this.status = "creating";
    this.posCreated = null;
    this.posRemoved = null;
    this.removal = null;
    this.logRecord = null;
    this._resolved = [];
    this._resourceResolved = false;
    this._resource = null;
    this._plate = null;
    this._isPlateSet = false;
    this._networkId = null;
    this._existsStamp = -1;
    this.entityId = data.entityId;
    this.playerId = data.playerId;
    this.firstPlayerId = data.playerId;
    this.model = data.model;
    this.timeCreated = data.timeCreated;
    this.type = data.type;
    this.vehicleType = data.vehicleType;
    this.popType = data.popType;
  }

  /** Registers `fn` to run once all `fields` (e.g. ["resource"]) are resolved. */
  onResolved(fields, fn) {
    this.callbacks.add({
      fields,
      fn
    });
  }

  resolveCallbacks() {
    for (const callback of this.callbacks) {
      const { fields, fn } = callback;
      if (fields.every(field => this._resolved.includes(field))) {
        Profiler.enter("ent.cb");
        try {
          fn(this);
        } catch (err) {
          Logger.warn("Entity onResolved callback error", err.message);
        }
        this.callbacks.delete(callback);
        Profiler.exit();
      }
    }
  }
}
exports.Entity = Entity;
__decorate([tickCached, __metadata("design:type", Function), __metadata("design:paramtypes", []), __metadata("design:returntype", Array)], Entity.prototype, "position", null);
__decorate([tickCached, __metadata("design:type", Function), __metadata("design:paramtypes", []), __metadata("design:returntype", Number)], Entity.prototype, "driver", null);
__decorate([tickCached, __metadata("design:type", Function), __metadata("design:paramtypes", []), __metadata("design:returntype", Array)], Entity.prototype, "velocity", null);
