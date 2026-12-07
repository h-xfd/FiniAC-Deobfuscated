/**
 * Admin actions executed on behalf of an admin (teleport, revive, freeze,
 * routing-bucket isolation, kick/ban, vehicle and entity tools, streaming).
 * Client-side effects are performed by sending small JS snippets via
 * the player's Comms "ClientExecute" channel.
 */
const fetch = require("node-fetch");
// NOTE: PlayersModule is part of a require cycle with this module; `.default` is read lazily at call time.
const PlayersModule = require("../player/Players");
const Logger = require("../util/Logger").default;
const { RandomStr } = require("../util/Helpers");
const { Entities } = require("../entities/Entities");
const DetectionFeed = require("./DetectionFeed").default;

class AdminActions {
  static ped(player) {
    const playerPed = GetPlayerPed(player.Id);
    if (!playerPed || !DoesEntityExist(playerPed)) {
      throw new Error(`${player.Identifiers?.name ?? player.Id} has no ped`);
    }
    return playerPed;
  }

  static coords(player) {
    const entityCoords = GetEntityCoords(this.ped(player));
    return [entityCoords[0], entityCoords[1], entityCoords[2]];
  }

  /** Runs `code` on the player's client, wrapped in a try/catch that logs with `tag`. */
  static execOn(player, code, tag) {
    if (!player.Comms) {
      throw new Error(`${player.Identifiers?.name ?? player.Id} is not connected to FiniAC`);
    }
    const wrapped = `(function(){ try { ${code} } catch (e) { console.log('[FiniAC admin ${tag}]', e); } })()`;
    if (!player.Comms.send("ClientExecute", wrapped)) {
      throw new Error(`Could not reach ${player.Identifiers?.name ?? player.Id}'s client`);
    }
  }

  static findFreeSeat(vehicle) {
    for (let seat = -1; seat <= 6; seat++) {
      if (GetPedInVehicleSeat(vehicle, seat) === 0) {
        return seat;
      }
    }
    return null;
  }

  static isFrozen(player) {
    return player.isAdminFrozen();
  }

  /** Teleports `admin` to `target`, warping into a free seat if the target is in a vehicle. */
  static teleportTo(admin, target) {
    const [x, y, z] = this.coords(target);
    const vehicle = GetVehiclePedIsIn(this.ped(target), false);
    const seat = vehicle ? this.findFreeSeat(vehicle) : null;
    const targetNet = vehicle && seat !== null ? NetworkGetNetworkIdFromEntity(vehicle) : 0;
    const adminBucket = admin.getRoutingBucket();
    const targetBucket = target.getRoutingBucket();
    if (adminBucket !== targetBucket) {
      Logger.debug(`admin tp: moving ${admin} from bucket ${adminBucket} to ${targetBucket}`);
      admin.setRoutingBucket(targetBucket);
    }
    this.execOn(admin, `
      var ped = PlayerPedId();
      var curVeh = GetVehiclePedIsIn(ped, false);
      var mover = curVeh && curVeh !== 0 ? curVeh : ped;
      var tx = ${x}, ty = ${y}, tz = ${z};
      var targetNet = ${targetNet}, seat = ${seat === null ? "null" : seat};
      if (!targetNet || seat === null || (curVeh && curVeh !== 0)) {
        SetEntityCoords(mover, tx, ty, tz, false, false, false, false);
        return;
      }
      SetEntityCoords(ped, tx, ty, tz - 50.0, false, false, false, false);
      FreezeEntityPosition(ped, true);
      SetEntityCollision(ped, false, false);
      var tries = 0;
      var tick = function () {
        var veh = NetworkDoesEntityExistWithNetworkId(targetNet) ? NetworkGetEntityFromNetworkId(targetNet) : 0;
        if (veh && veh !== 0) {
          FreezeEntityPosition(ped, false);
          SetEntityCollision(ped, true, true);
          TaskWarpPedIntoVehicle(ped, veh, seat);
          return;
        }
        if (++tries < 60) { setTimeout(tick, 50); return; }
        FreezeEntityPosition(ped, false);
        SetEntityCollision(ped, true, true);
        SetEntityCoords(ped, tx, ty, tz, false, false, false, false);
      };
      setTimeout(tick, 50);
      `, "teleport");
  }

  static teleportToCoords(player, [x, y, z]) {
    this.execOn(player, `
      var ped = PlayerPedId();
      var veh = GetVehiclePedIsIn(ped, false);
      SetEntityCoords(veh && veh !== 0 ? veh : ped, ${x}, ${y}, ${z}, false, false, false, false);
      `, "teleport");
  }

  /** Moves `admin` into `target`'s routing bucket and returns the target's position. */
  static positionFor(admin, target) {
    const bucket = target.getRoutingBucket();
    if (admin.getRoutingBucket() !== bucket) {
      admin.setRoutingBucket(bucket);
    }
    return {
      position: this.coords(target),
      bucket
    };
  }

  static revive(player) {
    ExecuteCommand(`revive ${player.Id}`);
    this.execOn(player, `
      var ped = PlayerPedId();
      if (IsEntityDead(ped) || GetEntityHealth(ped) <= 100) {
        var c = GetEntityCoords(ped);
        NetworkResurrectLocalPlayer(c[0], c[1], c[2], GetEntityHeading(ped), true, false);
        SetEntityHealth(ped, GetEntityMaxHealth(ped));
        ClearPedBloodDamage(ped);
      }
      `, "revive");
  }

  static freeze(player, adminFrozen) {
    player.adminFrozen = adminFrozen;
    const on = adminFrozen ? "true" : "false";
    this.execOn(player, `
      var g = globalThis;
      var apply = function (on) {
        var ped = PlayerPedId();
        var veh = GetVehiclePedIsIn(ped, false);
        FreezeEntityPosition(ped, on);
        if (veh && veh !== 0) FreezeEntityPosition(veh, on);
      };
      if (g.__finiAdminFreeze) { clearInterval(g.__finiAdminFreeze); g.__finiAdminFreeze = null; }
      apply(${on});
      if (${on}) {
        g.__finiAdminFreeze = setInterval(function () { apply(true); }, 500);
      }
      `, "freeze");
  }

  static setBucket(player, bucketInput) {
    const bucket = Math.round(Number(bucketInput));
    if (!Number.isFinite(bucket) || bucket < 0 || bucket > this.MAX_BUCKET) {
      throw new Error(`Routing bucket must be between 0 and ${this.MAX_BUCKET}`);
    }
    player.adminIsolatedFrom = null;
    player.setRoutingBucket(bucket);
    return bucket;
  }

  /** Moves `target` (and optionally `admin`) into a random unused routing bucket. */
  static isolate(admin, target, includeAdmin) {
    const usedBuckets = new Set(Object.values(PlayersModule.default.list()).map(player => player.getRoutingBucket()));
    let bucket = 0;
    for (let attempt = 0; attempt < 50 && !bucket; attempt++) {
      const candidate = this.ISOLATE_BUCKET_MIN + Math.floor(Math.random() * (this.ISOLATE_BUCKET_MAX - this.ISOLATE_BUCKET_MIN + 1));
      if (!usedBuckets.has(candidate)) {
        bucket = candidate;
      }
    }
    if (!bucket) {
      throw new Error("Could not find a free routing bucket");
    }
    if (target.adminIsolatedFrom === null) {
      target.adminIsolatedFrom = target.getRoutingBucket();
    }
    target.setRoutingBucket(bucket);
    if (includeAdmin) {
      if (admin.adminIsolatedFrom === null) {
        admin.adminIsolatedFrom = admin.getRoutingBucket();
      }
      admin.setRoutingBucket(bucket);
    }
    return bucket;
  }

  static unisolate(admin, target) {
    if (target.adminIsolatedFrom === null) {
      // NOTE: "q\t2b" looks like an obfuscation artefact (probably meant `name`); kept verbatim.
      throw new Error(`${target.Identifiers?.["q\t2b"] ?? target.Id} is not isolated`);
    }
    const isolatedBucket = target.getRoutingBucket();
    const adminIsolatedFrom = target.adminIsolatedFrom;
    target.adminIsolatedFrom = null;
    target.setRoutingBucket(adminIsolatedFrom);
    if (admin.adminIsolatedFrom !== null && admin.getRoutingBucket() === isolatedBucket) {
      admin.setRoutingBucket(admin.adminIsolatedFrom);
      admin.adminIsolatedFrom = null;
    }
    return adminIsolatedFrom;
  }

  static message(player, text) {
    const message = text.replace(new RegExp("[\\r\\n]+", "g"), " ").trim().slice(0, 240);
    if (!message) {
      throw new Error("Message is empty");
    }
    TriggerClientEvent("chat:addMessage", player.Id, {
      color: [237, 136, 93],
      multiline: true,
      args: ["Admin", message]
    });
  }

  static pedmenu(player) {
    ExecuteCommand(`pedmenu ${player.Id}`);
  }

  static async screenshot(player) {
    const url = await player.screenCapture("screenshot", 10000);
    if (!url || !new RegExp("^https?:\\/\\/", "").test(url)) {
      throw new Error(url ? `Capture failed: ${url}` : "Capture failed");
    }
    return url;
  }

  static kick(player, reason) {
    DropPlayer(player.Id, reason?.trim() || "You were kicked by an admin");
  }

  /** Bans the player through the Fini API and drops them; returns the ban id (or null). */
  static async ban(player, credentials, reasonInput, dropMessage) {
    const license = player.Identifiers?.license;
    if (!license) {
      throw new Error("Player has no license identifier");
    }
    const reason = reasonInput.trim();
    if (!reason) {
      throw new Error("Ban reason is required");
    }
    const response = await fetch(`${this.BAN_ENDPOINT}/${encodeURIComponent(license)}`, {
      method: "POST",
      headers: {
        ["Content-Type"]: "application/json",
        ["X-Fini-AccessKey"]: credentials.accessKey,
        ["X-Fini-SecretKey"]: credentials.secretKey
      },
      body: JSON.stringify({
        reason,
        severity: 3
      })
    });
    let body = {};
    try {
      body = await response.json();
    } catch {}
    if (!response.ok || !body.success) {
      throw new Error(body.message || `Ban request failed (${response.status})`);
    }
    DropPlayer(player.Id, dropMessage?.trim() || "You have been banned");
    return body.ban_id ?? null;
  }

  static fixVehicle(player) {
    this.runOnVehicleOwner(player, `
      SetVehicleFixed(v);
      SetVehicleUndriveable(v, false);
      SetVehicleEngineHealth(v, 1000.0);
      SetVehicleBodyHealth(v, 1000.0);
      SetVehiclePetrolTankHealth(v, 1000.0);
      SetVehicleDirtLevel(v, 0.0);
      SetVehicleEngineOn(v, true, true, false);
      `);
  }

  static refuelVehicle(player) {
    this.runOnVehicleOwner(player, `
      SetVehicleFuelLevel(v, 100.0);
      if (typeof DecorSetFloat !== 'undefined') {
        try { DecorSetFloat(v, 'fuel', 100.0); } catch (e) {}
        try { DecorSetFloat(v, '_fuel_level', 100.0); } catch (e) {}
      }
      var sb = Entity(v).state;
      if (sb) {
        try { sb.set('fuel', 100.0, true); } catch (e) {}
        try { sb.set('fuelLevel', 100.0, true); } catch (e) {}
      }
      `);
  }

  static cleanVehicle(player) {
    this.runOnVehicleOwner(player, "SetVehicleDirtLevel(v, 0.0); WashDecalsFromVehicle(v, 1.0);");
  }

  static flipVehicle(player) {
    this.runOnVehicleOwner(player, "SetVehicleOnGroundProperly(v);");
  }

  /** Runs `code` (with `v` = the vehicle) on the client owning the player's current vehicle. */
  static runOnVehicleOwner(player, code) {
    const vehicle = GetVehiclePedIsIn(this.ped(player), false);
    if (!vehicle) {
      throw new Error("You are not in a vehicle");
    }
    const netId = NetworkGetNetworkIdFromEntity(vehicle);
    const ownerId = NetworkGetEntityOwner(vehicle);
    const owner = (ownerId >= 0 ? PlayersModule.default.get(String(ownerId)) : null) ?? player;
    const executor = owner.Comms ? owner : player;
    this.execOn(executor, `
      var v = ${netId} && NetworkDoesEntityExistWithNetworkId(${netId}) ? NetworkGetEntityFromNetworkId(${netId}) : 0;
      if (!v || v === 0) { v = GetVehiclePedIsIn(PlayerPedId(), false); }
      if (!v || v === 0) return;
      NetworkRequestControlOfEntity(v);
      ${code}
      `, "vehicle");
  }

  /** Resolves `{ entityId, netId }` to an existing entity handle, or 0. */
  static resolveEntity(ref) {
    const entityId = Number(ref?.entityId ?? 0);
    if (entityId && DoesEntityExist(entityId)) {
      return entityId;
    }
    const netId = Number(ref?.netId ?? 0);
    if (!netId) {
      return 0;
    }
    const entity = NetworkGetEntityFromNetworkId(netId);
    return entity && DoesEntityExist(entity) ? entity : 0;
  }

  static distanceFrom(player, entity) {
    try {
      const [x, y, z] = this.coords(player);
      const entityCoords = GetEntityCoords(entity);
      return Math.round(10 * Math.hypot(entityCoords[0] - x, entityCoords[1] - y, entityCoords[2] - z)) / 10;
    } catch {
      return null;
    }
  }

  static entityInfo(ref, admin) {
    const handle = this.resolveEntity(ref);
    const exists = handle !== 0;
    const netId = Number(ref?.netId ?? 0) || (exists ? NetworkGetNetworkIdFromEntity(handle) : 0);
    const entity = exists ? Entities.getById(handle) : undefined;
    if (!entity) {
      return {
        found: false,
        exists,
        netId,
        entityId: exists ? handle : undefined,
        distance: exists ? this.distanceFrom(admin, handle) : null
      };
    }
    const players = PlayersModule.default.list();
    const owner = entity.playerId && players[entity.playerId] != null ? players[entity.playerId] : null;
    const creatorId = Number(entity.firstPlayerId ?? entity.playerId ?? 0) || 0;
    let creator = null;
    if (creatorId) {
      const creatorPlayer = players[String(creatorId)];
      if (creatorPlayer) {
        creator = {
          id: creatorId,
          name: creatorPlayer.Identifiers?.name ?? null,
          license: creatorPlayer.Identifiers?.license,
          online: true
        };
      } else {
        const history = DetectionFeed.resolve(creatorId, entity.timeCreated);
        creator = {
          id: creatorId,
          name: history?.name ?? null,
          license: history?.license,
          online: false
        };
      }
    }
    return {
      found: true,
      exists,
      netId,
      entityId: entity.entityId,
      distance: this.distanceFrom(admin, handle),
      playerId: entity.playerId ? Number(entity.playerId) : null,
      playerName: owner?.Identifiers?.name || (entity.playerId ? `ID ${entity.playerId}` : "Server"),
      creator,
      status: entity.status,
      timeCreated: entity.timeCreated,
      resource: entity.resource,
      popType: entity.popType,
      type: entity.type,
      model: entity.model,
      vehicleType: entity.vehicleType,
      position: entity.position(),
      plate: entity.type === 2 ? entity.plate() : null
    };
  }

  static guardedHandle(ref) {
    const handle = this.resolveEntity(ref);
    if (!handle) {
      throw new Error("Entity no longer exists");
    }
    if (GetEntityType(handle) === 1 && IsPedAPlayer(handle)) {
      throw new Error("That is a player. Use the Players screen.");
    }
    return handle;
  }

  static deleteEntity(ref) {
    DeleteEntity(this.guardedHandle(ref));
  }

  /** Explodes vehicles / kills peds via their owning client; objects (or unowned) are deleted. */
  static destroyEntity(ref) {
    const handle = this.guardedHandle(ref);
    const entityType = GetEntityType(handle);
    const ownerId = NetworkGetEntityOwner(handle);
    const ownerPlayer = ownerId >= 0 ? PlayersModule.default.list()[String(ownerId)] : undefined;
    const owner = ownerId >= 0 && ownerPlayer != null ? ownerPlayer : null;
    if (entityType === 3 || !owner?.Comms) {
      DeleteEntity(handle);
      return;
    }
    const netId = NetworkGetNetworkIdFromEntity(handle);
    this.execOn(owner, `
      var e = NetworkDoesEntityExistWithNetworkId(${netId}) ? NetworkGetEntityFromNetworkId(${netId}) : 0;
      if (!e || e === 0) return;
      NetworkRequestControlOfEntity(e);
      if (GetEntityType(e) === 2) {
        NetworkExplodeVehicle(e, true, false, false);
      } else {
        SetEntityHealth(e, 0);
      }
      `, "destroy");
  }

  /** Deletes non-player peds / unoccupied vehicles / objects of the given types within `radius` (null = global). */
  static clearEntities(admin, radius, types) {
    const adminPed = this.ped(admin);
    const [x, y, z] = GetEntityCoords(adminPed);
    const adminVehicle = GetVehiclePedIsIn(adminPed, false);
    const groups = [
      [1, types.includes(1) ? GetAllPeds() : []],
      [2, types.includes(2) ? GetAllVehicles() : []],
      [3, types.includes(3) ? GetAllObjects() : []]
    ];
    let cleared = 0;
    for (const [type, handles] of groups) {
      for (const handle of handles) {
        if (!handle || !DoesEntityExist(handle) || (type === 1 && IsPedAPlayer(handle))) {
          continue;
        }
        if (type === 2) {
          if (handle === adminVehicle) {
            continue;
          }
          let hasPlayer = false;
          for (let seat = -1; seat <= 6 && !hasPlayer; seat++) {
            const pedInVehicleSeat = GetPedInVehicleSeat(handle, seat);
            hasPlayer = !!pedInVehicleSeat && IsPedAPlayer(pedInVehicleSeat);
          }
          if (hasPlayer) {
            continue;
          }
        }
        if (radius !== null) {
          const entityCoords = GetEntityCoords(handle);
          if (Math.hypot(entityCoords[0] - x, entityCoords[1] - y, entityCoords[2] - z) > radius) {
            continue;
          }
        }
        DeleteEntity(handle);
        cleared++;
      }
    }
    Logger.info(`[admin] ${admin.getNameString()} cleared ${cleared} entities (radius ${radius ?? "global"}, types ${types.join(",")})`);
    return cleared;
  }

  static streamRequest(player) {
    return this.roundTrip(player, "FiniAC:stream-request");
  }

  static streamStart(player, options) {
    return this.roundTrip(player, "FiniAC:stream-start", options);
  }

  /** Sends `event` with a random request id and resolves with the client's reply. */
  static roundTrip(player, event, ...args) {
    const comms = player.Comms;
    if (!comms) {
      return Promise.reject(new Error("Player is not connected to FiniAC (still loading, or an admin?)"));
    }
    const requestId = RandomStr(8);
    return new Promise((resolve, reject) => {
      let settled = false;
      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error("Player did not answer in time"));
        }
      }, this.STREAM_TIMEOUT_MS);
      comms.onMessage(`${event}:${requestId}`, (sender, response) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timeout);
        if (!response) {
          reject(new Error("Empty stream response"));
        } else if (response.success === false) {
          reject(new Error(response.message || "Stream request refused"));
        } else {
          const { success, message, data, ...rest } = response;
          resolve(data && typeof data == "object" ? data : rest);
        }
      });
      if (!comms.send(event, requestId, ...args)) {
        settled = true;
        clearTimeout(timeout);
        reject(new Error("Could not reach the player"));
      }
    });
  }
}
AdminActions.BAN_ENDPOINT = "https://fini.dev/api/v3/bans";
AdminActions.STREAM_TIMEOUT_MS = 12000;
AdminActions.ISOLATE_BUCKET_MIN = 10000;
AdminActions.ISOLATE_BUCKET_MAX = 59999;
AdminActions.MAX_BUCKET = 65535;

// NOTE: the bundle referenced an undeclared identifier `r` for the class here (obfuscator renamed
// only the class declaration); the class is clearly what was meant.
exports.default = AdminActions;
