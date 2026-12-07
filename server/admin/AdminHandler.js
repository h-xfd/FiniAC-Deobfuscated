"use strict";

const Logger = require("../util/Logger").default;
const Config = require("../config/Config").default;
const DetectionFeed = require("./DetectionFeed").default;
const AdminProtocol = require("./AdminProtocol");
// Circular dependencies: referenced through their module objects and resolved lazily.
const PlayersModule = require("../player/Players");
const EntitiesModule = require("../entities/Entities");
const FrameworksModule = require("../framework/FrameworkManager");
const AdminCredentialsModule = require("./AdminCredentials");
const AdminActionsModule = require("./AdminActions");
const AdminAuditLogModule = require("./AdminAudit");

/** RPCs that are logged to the console and recorded in the audit log. */
const AUDITED_RPCS = new Set(["admin.player.goto", "admin.player.bring", "admin.player.revive", "admin.player.freeze", "admin.player.bucket", "admin.player.isolate", "admin.player.unisolate", "admin.player.message", "admin.player.pedmenu", "admin.player.screenshot", "admin.player.kick", "admin.player.ban", "admin.vehicle.fix", "admin.vehicle.refuel", "admin.vehicle.clean", "admin.vehicle.flip", "admin.entity.delete", "admin.entity.destroy", "admin.entity.clear", "admin.stream.request"]);

/**
 * Server side of the in-game admin menu for one player: dispatches admin RPCs,
 * pushes session/grant updates and streams the detection feed.
 */
class AdminHandler {
  constructor(player) {
    this.player = player;
    this.lastMenu = null;
    this.handlers = {
      "admin.session": async () => {
        await this.creds.ensure();
        return this.session();
      },
      "admin.server.status": () => this.serverStatus(),
      "admin.players": () => {
        const myCoords = this.myCoords();
        return Object.values(PlayersModule.default.list()).map(target => this.summarize(target, myCoords));
      },
      "admin.player": ({ id }) => {
        // NOTE: `dxd` does not exist on Players (likely obfuscation artefact for `get`); preserved as-is.
        const target = PlayersModule.default.dxd(String(id));
        return target ? this.detail(target) : null;
      },
      "admin.player.logs": ({ id }) => DetectionFeed.forPlayer(this.target(id)),
      "admin.logs": params => {
        return DetectionFeed.since(Math.max(0, params?.after ?? 0), Math.min(500, Math.max(1, params?.limit ?? 200)));
      },
      "admin.player.goto": ({ id }) => AdminActionsModule.default.teleportTo(this.player, this.target(id, false)),
      "admin.player.bring": ({ id }) => AdminActionsModule.default.teleportTo(this.target(id, false), this.player),
      "admin.player.revive": ({ id }) => AdminActionsModule.default.revive(this.target(id)),
      "admin.player.freeze": ({ id, frozen }) => AdminActionsModule.default.freeze(this.target(id, false), !!frozen),
      "admin.player.message": ({ id, text }) => AdminActionsModule.default.message(this.target(id), String(text ?? "")),
      "admin.player.pedmenu": ({ id }) => AdminActionsModule.default.pedmenu(this.target(id)),
      "admin.player.position": ({ id }) => AdminActionsModule.default.positionFor(this.player, this.target(id, false)),
      "admin.player.screenshot": async ({ id }) => {
        this.requirePermission(this.creds.grants().screenshot, "APOLLO.SCREENSHOT");
        return {
          url: await AdminActionsModule.default.screenshot(this.target(id))
        };
      },
      "admin.player.kick": ({ id, reason }) => AdminActionsModule.default.kick(this.target(id, false), String(reason ?? "")),
      "admin.player.ban": async ({ id, reason, kickMessage }) => {
        const creds = await this.creds.ensure();
        this.requirePermission(!!creds && this.creds.grants().ban, "BANS.ADD");
        return {
          banId: await AdminActionsModule.default.ban(this.target(id, false), creds, String(reason ?? ""), String(kickMessage ?? ""))
        };
      },
      "admin.player.bucket": ({ id, bucket }) => {
        return {
          bucket: AdminActionsModule.default.setBucket(this.target(id), Number(bucket))
        };
      },
      "admin.player.isolate": ({ id, withAdmin }) => {
        return {
          bucket: AdminActionsModule.default.isolate(this.player, this.target(id, false), !!withAdmin)
        };
      },
      "admin.player.unisolate": ({ id }) => {
        return {
          bucket: AdminActionsModule.default.unisolate(this.player, this.target(id, false))
        };
      },
      "admin.vehicle.fix": () => AdminActionsModule.default.fixVehicle(this.player),
      "admin.vehicle.refuel": () => AdminActionsModule.default.refuelVehicle(this.player),
      "admin.vehicle.clean": () => AdminActionsModule.default.cleanVehicle(this.player),
      "admin.vehicle.flip": () => AdminActionsModule.default.flipVehicle(this.player),
      "admin.entity.info": params => AdminActionsModule.default.entityInfo(params ?? {}, this.player),
      "admin.entity.delete": params => AdminActionsModule.default.deleteEntity(params ?? {}),
      "admin.entity.destroy": params => AdminActionsModule.default.destroyEntity(params ?? {}),
      "admin.entity.recent": params => {
        return this.recentEntities(Math.min(200, Math.max(1, params?.limit ?? 60)), params?.playerId ? Number(params.playerId) : undefined);
      },
      "admin.entity.clear": ({ radius, types }) => {
        return {
          removed: AdminActionsModule.default.clearEntities(this.player, null == radius ? null : Math.max(1, Number(radius)), Array.isArray(types) ? types.map(Number) : [1, 2, 3])
        };
      },
      "admin.stream.request": async ({ id }) => {
        this.requirePermission(this.creds.grants().stream, "APOLLO.STREAM");
        return AdminActionsModule.default.streamRequest(this.target(id, false));
      },
      "admin.stream.start": async ({ id, data }) => {
        this.requirePermission(this.creds.grants().stream, "APOLLO.STREAM");
        await AdminActionsModule.default.streamStart(this.target(id, false), data);
      },
      "admin.client.audit": ({ action, detail }) => {
        const actionName = String(action ?? "").slice(0, 64);
        if (actionName) {
          AdminAuditLogModule.default.record(this.player, `client.${actionName}`, detail, true, undefined, "client");
        }
      }
    };
    this.creds = new AdminCredentialsModule.default(player);
    const comms = this.player.Comms;
    if (!comms) {
      Logger.warn(`AdminHandler attached to ${player} without a comms channel`);
      return;
    }
    comms.onMessage(AdminProtocol.ADMIN_RPC_MESSAGE, (sender, requestId, method, params) => {
      this.dispatch(requestId, method, params);
    });
    const unsubscribe = DetectionFeed.subscribe(entry => {
      if (this.player.isConnected()) {
        if (this.creds.menuAllowedCached()) {
          this.player.Comms?.send(AdminProtocol.ADMIN_LOG_MESSAGE, entry);
        }
      } else {
        unsubscribe();
      }
    });
    this.pushSession();
    const pollInterval = setInterval(() => {
      if (this.player.isConnected()) {
        if (this.creds.menuAllowed() !== this.lastMenu) {
          this.sendSession();
        }
      } else {
        clearInterval(pollInterval);
      }
    }, AdminHandler.GRANT_POLL_MS);
  }

  async pushSession() {
    this.sendSession();
    await this.creds.ensure();
    this.sendSession();
  }

  sendSession() {
    const session = this.session();
    this.lastMenu = session.grants.menu;
    this.player.Comms?.send(AdminProtocol.ADMIN_SESSION_MESSAGE, session);
  }

  session() {
    const identifiers = this.player.Identifiers;
    const current = this.creds.current;
    return {
      selfId: Number(this.player.Id),
      name: identifiers?.name ?? `ID ${this.player.Id}`,
      license: identifiers?.license ?? "",
      grants: this.creds.grants(),
      permissions: this.creds.permissions,
      credentialsExpireAt: current ? 1000 * current.expiresAt : null,
      credentialsError: current ? null : this.creds.lastError,
      server: {
        name: GetConvar("sv_hostname", "FiveM server").replace(new RegExp("\\^\\d", "g"), "").trim() || "FiveM server",
        maxClients: GetConvarInt("sv_maxclients", 32),
        game: "rdr3" === Config.get("Game") ? "rdr3" : "gta5",
        resource: GetCurrentResourceName()
      }
    };
  }

  requirePermission(granted, permissionName) {
    if (!granted) {
      throw new Error(`Your FiniAC account lacks the ${permissionName} permission`);
    }
  }

  async dispatch(requestId, method, params) {
    let response;
    const audited = AUDITED_RPCS.has(method);
    try {
      const handler = this.handlers[method];
      if (!handler) {
        throw new Error(`Unknown admin RPC '${String(method)}'`);
      }
      if ("admin.session" !== method && !this.creds.menuAllowed()) {
        throw new Error("Your account lacks the finiadmin.menu permission");
      }
      if (audited) {
        Logger.info(`[admin] ${this.player.getNameString()} → ${method} ${params ? JSON.stringify(params) : ""}`);
      }
      response = AdminProtocol.ok(await handler.call(this, params));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      Logger.debug(`[admin] ${this.player.getNameString()} ${method} failed: ${message}`);
      response = AdminProtocol.err(message);
    }
    if (audited) {
      AdminAuditLogModule.default.record(this.player, method, params, response.ok, false === response.ok ? response.error : undefined);
    }
    this.player.Comms?.send(AdminProtocol.ADMIN_RPC_MESSAGE, requestId, response);
  }

  /** Resolves a target player by id; optionally forbids targeting yourself. */
  target(id, allowSelf = true) {
    const target = PlayersModule.default.get(String(id));
    if (!target) {
      throw new Error("Player not found");
    }
    if (!allowSelf && target.Id === this.player.Id) {
      throw new Error("You cannot do that to yourself");
    }
    return target;
  }

  myCoords() {
    const ped = GetPlayerPed(this.player.Id);
    if (!ped || !DoesEntityExist(ped)) {
      return null;
    }
    const coords = GetEntityCoords(ped);
    return [coords[0], coords[1], coords[2]];
  }

  distanceTo(target, fromCoords) {
    if (!fromCoords || target.Id === this.player.Id) {
      return null;
    }
    const ped = GetPlayerPed(target.Id);
    if (!ped || !DoesEntityExist(ped)) {
      return null;
    }
    const coords = GetEntityCoords(ped);
    return Math.round(Math.hypot(coords[0] - fromCoords[0], coords[1] - fromCoords[1], coords[2] - fromCoords[2]));
  }

  summarize(target, myCoords = this.myCoords()) {
    const identifiers = target.Identifiers;
    const state = target.State;
    const trust = state.trustScore ?? "off";
    return {
      id: Number(target.Id),
      name: identifiers?.name ?? `ID ${target.Id}`,
      isAdmin: target.isAdmin(),
      trust: trust,
      trustNumber: state.trustScoreNumber ?? 0,
      ping: GetPlayerPing(target.Id) || 0,
      entities: target.Entities.size,
      logs: DetectionFeed.countForPlayer(target),
      playtime: target.TimeInitialised ? Math.floor((Date.now() - target.TimeInitialised) / 60000) : 0,
      bucket: target.getRoutingBucket(),
      initialised: target.Initialised,
      distance: this.distanceTo(target, myCoords),
      frozen: target.isAdminFrozen(),
      isolated: null !== target.adminIsolatedFrom,
      identifiers: {
        license: identifiers?.license,
        license2: identifiers?.license2,
        live: identifiers?.live,
        xbl: identifiers?.xbl,
        discord: identifiers?.discord,
        fivem: identifiers?.fivem,
        ip: identifiers?.ip
      }
    };
  }

  detail(target) {
    const summary = this.summarize(target);
    const ped = GetPlayerPed(target.Id);
    let position = null;
    let vehicle = null;
    if (ped && DoesEntityExist(ped)) {
      const coords = GetEntityCoords(ped);
      position = [Math.round(10 * coords[0]) / 10, Math.round(10 * coords[1]) / 10, Math.round(10 * coords[2]) / 10];
      const vehicleHandle = GetVehiclePedIsIn(ped, false);
      if (vehicleHandle) {
        let seat = -2;
        for (let seatIndex = -1; seatIndex <= 6; seatIndex++) {
          if (GetPedInVehicleSeat(vehicleHandle, seatIndex) === ped) {
            seat = seatIndex;
            break;
          }
        }
        vehicle = {
          netId: NetworkGetNetworkIdFromEntity(vehicleHandle),
          model: GetEntityModel(vehicleHandle),
          plate: GetVehicleNumberPlateText(vehicleHandle)?.trim() || null,
          seat: seat
        };
      }
    }
    return {
      ...summary,
      money: FrameworksModule.default.getMoney(target.Id),
      position: position,
      vehicle: vehicle,
      recentLogs: DetectionFeed.forPlayer(target, 40)
    };
  }

  serverStatus() {
    const players = Object.values(PlayersModule.default.list());
    let admins = 0;
    let lowTrust = 0;
    for (const target of players) {
      if (target.isAdmin()) {
        admins++;
      }
      const trustScore = target.State.trustScore;
      if (trustScore && "off" !== trustScore && (target.State.trustScoreNumber ?? 5) <= 1) {
        lowTrust++;
      }
    }
    return {
      players: players.length,
      maxClients: GetConvarInt("sv_maxclients", 32),
      entities: EntitiesModule.Entities.count(),
      uptime: Math.floor(process.uptime()),
      admins: admins,
      lowTrust: lowTrust
    };
  }

  recentEntities(limit, playerId) {
    const players = PlayersModule.default.list();
    const source = playerId ? Array.from(EntitiesModule.Entities.getByPlayerId(String(playerId)) ?? []).sort((a, b) => b.timeCreated - a.timeCreated) : EntitiesModule.Entities.recent(2 * limit);
    return source.filter(entity => "removed" !== entity.status && DoesEntityExist(entity.entityId)).slice(0, limit).map(entity => {
      const owner = entity.playerId ? players[entity.playerId] ?? null : null;
      const formerOwner = !owner && entity.playerId ? DetectionFeed.resolve(Number(entity.playerId), entity.timeCreated) : null;
      let netId = 0;
      try {
        netId = entity.networkId();
      } catch {
        netId = 0;
      }
      return {
        netId: netId,
        entityId: entity.entityId,
        model: entity.model,
        type: entity.type,
        popType: entity.popType,
        resource: entity.resource,
        playerId: entity.playerId ? Number(entity.playerId) : null,
        playerName: owner?.Identifiers?.name ?? formerOwner?.name ?? null,
        timeCreated: entity.timeCreated,
        status: entity.status,
        vehicleType: entity.vehicleType
      };
    });
  }
}

AdminHandler.GRANT_POLL_MS = 10000;
exports.default = AdminHandler;
