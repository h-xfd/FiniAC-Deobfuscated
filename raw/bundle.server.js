var a, b, c;
function d() {
  var f = [function () {
      return globalThis;
    }, function () {
      return global;
    }, function () {
      return window;
    }, function () {
      return new Function("return this")();
    }],
    g,
    h,
    i;
  g = void 0x0;
  h = [];
  try {
    g = Object;
    h.push("".__proto__.constructor.name);
  } catch (k) {}
  cp: for (i = 0x0; i < f.length; i++) try {
    var j;
    g = f[i]();
    for (j = 0x0; j < h.length; j++) if (typeof g[h[j]] === "undefined") continue cp;
    return g;
  } catch (k) {}
  return g || this;
}
a = d() || {};
b = a.String || String;
c = a.Array || Array;
(function () {
  var f = new c(0x80),
    g,
    h;
  g = b.fromCodePoint || b.fromCharCode;
  h = [];
  return function (i) {
    var j, k;
    j = void 0x0;
    k = (() => {
      var l = {};
      l.cq = i.length;
      h.length = 0x0;
      for (l.cr = 0x0; l.cr < l.cq;) {
        l.cs = i[l.cr++];
        l.cs <= 0x7f ? l.ct = l.cs : l.cs <= 0xdf ? l.ct = (l.cs & 0x1f) << 0x6 | i[l.cr++] & 0x3f : l.cs <= 0xef ? l.ct = (l.cs & 0xf) << 0xc | (i[l.cr++] & 0x3f) << 0x6 | i[l.cr++] & 0x3f : b.fromCodePoint ? l.ct = (l.cs & 0x7) << 0x12 | (i[l.cr++] & 0x3f) << 0xc | (i[l.cr++] & 0x3f) << 0x6 | i[l.cr++] & 0x3f : (l.ct = 0x3f, l.cr += 0x3);
        h.push(f[l.ct] || (f[l.ct] = g(l.ct)));
      }
      return j = true, h.join("");
    })();
    if (j) {
      return k;
    }
  };
})();
function e(f, g = 0x1) {
  var h, i;
  h = void 0x0;
  i = (() => {
    Object.defineProperty(f, "length", {
      value: g,
      configurable: false
    });
    return h = true, f;
  })();
  if (h) {
    return i;
  }
}
(() => {
  "use strict";

  var f = {
      [0x186c]: function (h, i, j) {
        var k;
        k = this && this.__importDefault || function (s) {
          return s && s.__esModule ? s : {
            default: s
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x1085)),
          m = k(j(0xea5)),
          n = k(j(0x1272)),
          o = j(0x1f49),
          p = j(0x1810),
          q = k(j(0x6af));
        class s {
          static ped(t) {
            var u, v;
            v = void 0x0;
            const playerPed = GetPlayerPed(t.Id);
            if (!playerPed || !DoesEntityExist(playerPed)) {
              throw new Error("" + (null !== (v = null === (u = t.Identifiers) || void 0x0 === u ? void 0x0 : u.name) && void 0x0 !== v ? v : t.Id) + " has no ped");
            }
            return playerPed;
          }
          static coords(t) {
            const entityCoords = GetEntityCoords(this.ped(t));
            return [entityCoords[0x0], entityCoords[0x1], entityCoords[0x2]];
          }
          static execOn(t, u, v) {
            var w, x, y, z;
            w = void 0x0;
            x = void 0x0;
            y = void 0x0;
            z = void 0x0;
            if (!t.Comms) {
              throw new Error("" + (null !== (x = null === (w = t.Identifiers) || void 0x0 === w ? void 0x0 : w.name) && void 0x0 !== x ? x : t.Id) + " is not connected to FiniAC");
            }
            const aa = "(function(){ try { " + u + " } catch (e) { console.log('[FiniAC admin " + v + "]', e); } })()";
            if (!t.Comms.send("ClientExecute", aa)) {
              throw new Error("Could not reach " + (null !== (z = null === (y = t.Identifiers) || void 0x0 === y ? void 0x0 : y.name) && void 0x0 !== z ? z : t.Id) + "'s client");
            }
          }
          static findFreeSeat(t) {
            for (let u = -0x1; u <= 0x6; u++) if (0x0 === GetPedInVehicleSeat(t, u)) {
              return u;
            }
            return null;
          }
          static isFrozen(t) {
            return t.isAdminFrozen();
          }
          static teleportTo(t, u) {
            const [v, w, x] = this.coords(u),
              vehiclePedIsIn = GetVehiclePedIsIn(this.ped(u), false),
              y = vehiclePedIsIn ? this.findFreeSeat(vehiclePedIsIn) : null,
              z = vehiclePedIsIn && null !== y ? NetworkGetNetworkIdFromEntity(vehiclePedIsIn) : 0x0,
              aa = t.getRoutingBucket(),
              ab = u.getRoutingBucket();
            aa !== ab && (n.default.debug("admin tp: moving " + t + " from bucket " + aa + " to " + ab), t.setRoutingBucket(ab));
            this.execOn(t, "\n      var ped = PlayerPedId();\n      var curVeh = GetVehiclePedIsIn(ped, false);\n      var mover = curVeh && curVeh !== 0 ? curVeh : ped;\n      var tx = " + v + ", ty = " + w + ", tz = " + x + ";\n      var targetNet = " + z + ", seat = " + (null === y ? "null" : y) + ";\n      if (!targetNet || seat === null || (curVeh && curVeh !== 0)) {\n        SetEntityCoords(mover, tx, ty, tz, false, false, false, false);\n        return;\n      }\n      SetEntityCoords(ped, tx, ty, tz - 50.0, false, false, false, false);\n      FreezeEntityPosition(ped, true);\n      SetEntityCollision(ped, false, false);\n      var tries = 0;\n      var tick = function () {\n        var veh = NetworkDoesEntityExistWithNetworkId(targetNet) ? NetworkGetEntityFromNetworkId(targetNet) : 0;\n        if (veh && veh !== 0) {\n          FreezeEntityPosition(ped, false);\n          SetEntityCollision(ped, true, true);\n          TaskWarpPedIntoVehicle(ped, veh, seat);\n          return;\n        }\n        if (++tries < 60) { setTimeout(tick, 50); return; }\n        FreezeEntityPosition(ped, false);\n        SetEntityCollision(ped, true, true);\n        SetEntityCoords(ped, tx, ty, tz, false, false, false, false);\n      };\n      setTimeout(tick, 50);\n      ", "teleport");
          }
          static teleportToCoords(t, [u, v, w]) {
            this.execOn(t, "\n      var ped = PlayerPedId();\n      var veh = GetVehiclePedIsIn(ped, false);\n      SetEntityCoords(veh && veh !== 0 ? veh : ped, " + u + ", " + v + ", " + w + ", false, false, false, false);\n      ", "teleport");
          }
          static positionFor(t, u) {
            const v = u.getRoutingBucket();
            return t.getRoutingBucket() !== v && t.setRoutingBucket(v), {
              position: this.coords(u),
              bucket: v
            };
          }
          static revive(t) {
            ExecuteCommand("revive " + t.Id);
            this.execOn(t, "\n      var ped = PlayerPedId();\n      if (IsEntityDead(ped) || GetEntityHealth(ped) <= 100) {\n        var c = GetEntityCoords(ped);\n        NetworkResurrectLocalPlayer(c[0], c[1], c[2], GetEntityHeading(ped), true, false);\n        SetEntityHealth(ped, GetEntityMaxHealth(ped));\n        ClearPedBloodDamage(ped);\n      }\n      ", "revive");
          }
          static freeze(t, adminFrozen) {
            t.adminFrozen = adminFrozen;
            const u = adminFrozen ? "true" : "false";
            this.execOn(t, "\n      var g = globalThis;\n      var apply = function (on) {\n        var ped = PlayerPedId();\n        var veh = GetVehiclePedIsIn(ped, false);\n        FreezeEntityPosition(ped, on);\n        if (veh && veh !== 0) FreezeEntityPosition(veh, on);\n      };\n      if (g.__finiAdminFreeze) { clearInterval(g.__finiAdminFreeze); g.__finiAdminFreeze = null; }\n      apply(" + u + ");\n      if (" + u + ") {\n        g.__finiAdminFreeze = setInterval(function () { apply(true); }, 500);\n      }\n      ", "freeze");
          }
          static setBucket(t, u) {
            const v = Math.round(Number(u));
            if (!Number.isFinite(v) || v < 0x0 || v > this.MAX_BUCKET) {
              throw new Error("Routing bucket must be between 0 and " + this.MAX_BUCKET);
            }
            return t.adminIsolatedFrom = null, t.setRoutingBucket(v), v;
          }
          static isolate(t, u, v) {
            const w = new Set(Object.values(m.default.list()).map(y => {
              return y.getRoutingBucket();
            }));
            let x = 0x0;
            for (let y = 0x0; y < 0x32 && !x; y++) {
              const z = this.ISOLATE_BUCKET_MIN + Math.floor(Math.random() * (this.ISOLATE_BUCKET_MAX - this.ISOLATE_BUCKET_MIN + 0x1));
              w.has(z) || (x = z);
            }
            if (!x) {
              throw new Error("Could not find a free routing bucket");
            }
            return null === u.adminIsolatedFrom && (u.adminIsolatedFrom = u.getRoutingBucket()), u.setRoutingBucket(x), v && (null === t.adminIsolatedFrom && (t.adminIsolatedFrom = t.getRoutingBucket()), t.setRoutingBucket(x)), x;
          }
          static unisolate(t, u) {
            var v, w;
            v = void 0x0;
            w = void 0x0;
            if (null === u.adminIsolatedFrom) {
              throw new Error("" + (null !== (w = null === (v = u.Identifiers) || void 0x0 === v ? void 0x0 : v["q\t2b"]) && void 0x0 !== w ? w : u.Id) + " is not isolated");
            }
            const x = u.getRoutingBucket(),
              adminIsolatedFrom = u.adminIsolatedFrom;
            return u.adminIsolatedFrom = null, u.setRoutingBucket(adminIsolatedFrom), null !== t.adminIsolatedFrom && t.getRoutingBucket() === x && (t.setRoutingBucket(t.adminIsolatedFrom), t.adminIsolatedFrom = null), adminIsolatedFrom;
          }
          static message(t, u) {
            const v = u.replace(new RegExp("[\\r\\n]+", "g"), " ").trim().slice(0x0, 0xf0);
            if (!v) {
              throw new Error("Message is empty");
            }
            TriggerClientEvent("chat:addMessage", t.Id, {
              color: [0xed, 0x88, 0x5d],
              multiline: true,
              args: ["Admin", v]
            });
          }
          static pedmenu(t) {
            ExecuteCommand("pedmenu " + t.Id);
          }
          static async screenshot(t) {
            const u = await t.screenCapture("screenshot", 0x2710);
            if (!u || !new RegExp("^https?:\\/\\/", "").test(u)) {
              throw new Error(u ? "Capture failed: " + u : "Capture failed");
            }
            return u;
          }
          static kick(t, u) {
            DropPlayer(t.Id, (null == u ? void 0x0 : u.trim()) || "You were kicked by an admin");
          }
          static async ban(t, u, v, w) {
            var x, y;
            x = void 0x0;
            y = void 0x0;
            const z = null === (x = t.Identifiers) || void 0x0 === x ? void 0x0 : x.license;
            if (!z) {
              throw new Error("Player has no license identifier");
            }
            const aa = v.trim();
            if (!aa) {
              throw new Error("Ban reason is required");
            }
            const ab = await (0x0, l.default)("" + this.BAN_ENDPOINT + "/" + encodeURIComponent(z), {
              method: "POST",
              headers: {
                ["Content-Type"]: "application/json",
                ["X-Fini-AccessKey"]: u.accessKey,
                ["X-Fini-SecretKey"]: u.secretKey
              },
              body: JSON.stringify({
                reason: aa,
                severity: 0x3
              })
            });
            let ac = {};
            try {
              ac = await ab.json();
            } catch {}
            if (!ab.ok || !ac.success) {
              throw new Error(ac.message || "Ban request failed (" + ab.status + ")");
            }
            return DropPlayer(t.Id, (null == w ? void 0x0 : w.trim()) || "You have been banned"), null !== (y = ac.ban_id) && void 0x0 !== y ? y : null;
          }
          static fixVehicle(t) {
            this.runOnVehicleOwner(t, "\n      SetVehicleFixed(v);\n      SetVehicleUndriveable(v, false);\n      SetVehicleEngineHealth(v, 1000.0);\n      SetVehicleBodyHealth(v, 1000.0);\n      SetVehiclePetrolTankHealth(v, 1000.0);\n      SetVehicleDirtLevel(v, 0.0);\n      SetVehicleEngineOn(v, true, true, false);\n      ");
          }
          static refuelVehicle(t) {
            this.runOnVehicleOwner(t, "\n      SetVehicleFuelLevel(v, 100.0);\n      if (typeof DecorSetFloat !== 'undefined') {\n        try { DecorSetFloat(v, 'fuel', 100.0); } catch (e) {}\n        try { DecorSetFloat(v, '_fuel_level', 100.0); } catch (e) {}\n      }\n      var sb = Entity(v).state;\n      if (sb) {\n        try { sb.set('fuel', 100.0, true); } catch (e) {}\n        try { sb.set('fuelLevel', 100.0, true); } catch (e) {}\n      }\n      ");
          }
          static cleanVehicle(t) {
            this.runOnVehicleOwner(t, "SetVehicleDirtLevel(v, 0.0); WashDecalsFromVehicle(v, 1.0);");
          }
          static flipVehicle(t) {
            this.runOnVehicleOwner(t, "SetVehicleOnGroundProperly(v);");
          }
          static runOnVehicleOwner(t, u) {
            var v;
            v = void 0x0;
            const vehiclePedIsIn = GetVehiclePedIsIn(this.ped(t), false);
            if (!vehiclePedIsIn) {
              throw new Error("You are not in a vehicle");
            }
            const getNetworkIdFromEntity = NetworkGetNetworkIdFromEntity(vehiclePedIsIn),
              getEntityOwner = NetworkGetEntityOwner(vehiclePedIsIn),
              w = null !== (v = getEntityOwner >= 0x0 ? m.default.get(String(getEntityOwner)) : null) && void 0x0 !== v ? v : t,
              x = w.Comms ? w : t;
            this.execOn(x, "\n      var v = " + getNetworkIdFromEntity + " && NetworkDoesEntityExistWithNetworkId(" + getNetworkIdFromEntity + ") ? NetworkGetEntityFromNetworkId(" + getNetworkIdFromEntity + ") : 0;\n      if (!v || v === 0) { v = GetVehiclePedIsIn(PlayerPedId(), false); }\n      if (!v || v === 0) return;\n      NetworkRequestControlOfEntity(v);\n      " + u + "\n      ", "vehicle");
          }
          static resolveEntity(t) {
            var u, v;
            u = void 0x0;
            v = void 0x0;
            const w = Number(null !== (u = null == t ? void 0x0 : t.entityId) && void 0x0 !== u ? u : 0x0);
            if (w && DoesEntityExist(w)) {
              return w;
            }
            const x = Number(null !== (v = null == t ? void 0x0 : t.netId) && void 0x0 !== v ? v : 0x0);
            if (!x) {
              return 0x0;
            }
            const getEntityFromNetworkId = NetworkGetEntityFromNetworkId(x);
            return getEntityFromNetworkId && DoesEntityExist(getEntityFromNetworkId) ? getEntityFromNetworkId : 0x0;
          }
          static distanceFrom(t, u) {
            try {
              const [v, w, x] = this.coords(t),
                entityCoords = GetEntityCoords(u);
              return Math.round(0xa * Math.hypot(entityCoords[0x0] - v, entityCoords[0x1] - w, entityCoords[0x2] - x)) / 0xa;
            } catch {
              return null;
            }
          }
          static entityInfo(t, u) {
            var v, w, x, y, z, aa, ab, ac, ad;
            v = void 0x0;
            w = void 0x0;
            x = void 0x0;
            y = void 0x0;
            z = void 0x0;
            aa = void 0x0;
            ab = void 0x0;
            ac = void 0x0;
            ad = void 0x0;
            const ae = this.resolveEntity(t),
              af = 0x0 !== ae,
              ag = Number(null !== (v = null == t ? void 0x0 : t.netId) && void 0x0 !== v ? v : 0x0) || (af ? NetworkGetNetworkIdFromEntity(ae) : 0x0),
              ah = af ? p.Entities.getById(ae) : void 0x0;
            if (!ah) {
              return {
                found: false,
                exists: af,
                netId: ag,
                entityId: af ? ae : void 0x0,
                distance: af ? this.distanceFrom(u, ae) : null
              };
            }
            const ai = m.default.list(),
              aj = ah.playerId && null !== (w = ai[ah.playerId]) && void 0x0 !== w ? w : null,
              ak = Number(null !== (y = null !== (x = ah.firstPlayerId) && void 0x0 !== x ? x : ah.playerId) && void 0x0 !== y ? y : 0x0) || 0x0;
            let al = null;
            if (ak) {
              const am = ai[String(ak)];
              if (am) {
                al = {
                  id: ak,
                  name: null !== (aa = null === (z = am.Identifiers) || void 0x0 === z ? void 0x0 : z.name) && void 0x0 !== aa ? aa : null,
                  license: null === (ab = am.Identifiers) || void 0x0 === ab ? void 0x0 : ab.license,
                  online: true
                };
              } else {
                const an = q.default.resolve(ak, ah.timeCreated);
                al = {
                  id: ak,
                  name: null !== (ac = null == an ? void 0x0 : an.name) && void 0x0 !== ac ? ac : null,
                  license: null == an ? void 0x0 : an.license,
                  online: false
                };
              }
            }
            return {
              found: true,
              exists: af,
              netId: ag,
              entityId: ah.entityId,
              distance: this.distanceFrom(u, ae),
              playerId: ah.playerId ? Number(ah.playerId) : null,
              playerName: (null === (ad = null == aj ? void 0x0 : aj.Identifiers) || void 0x0 === ad ? void 0x0 : ad.name) || (ah.playerId ? "ID " + ah.playerId : "Server"),
              creator: al,
              status: ah.status,
              timeCreated: ah.timeCreated,
              resource: ah.resource,
              popType: ah.popType,
              type: ah.type,
              model: ah.model,
              vehicleType: ah.vehicleType,
              position: ah.position(),
              plate: 0x2 === ah.type ? ah.plate() : null
            };
          }
          static guardedHandle(t) {
            const u = this.resolveEntity(t);
            if (!u) {
              throw new Error("Entity no longer exists");
            }
            if (0x1 === GetEntityType(u) && IsPedAPlayer(u)) {
              throw new Error("That is a player. Use the Players screen.");
            }
            return u;
          }
          static deleteEntity(t) {
            DeleteEntity(this.guardedHandle(t));
          }
          static destroyEntity(t) {
            var u;
            u = void 0x0;
            const v = this.guardedHandle(t),
              entityType = GetEntityType(v),
              getEntityOwner = NetworkGetEntityOwner(v),
              w = getEntityOwner >= 0x0 && null !== (u = m.default.list()[String(getEntityOwner)]) && void 0x0 !== u ? u : null;
            if (0x3 === entityType || !(null == w ? void 0x0 : w.Comms)) {
              return void DeleteEntity(v);
            }
            const getNetworkIdFromEntity = NetworkGetNetworkIdFromEntity(v);
            this.execOn(w, "\n      var e = NetworkDoesEntityExistWithNetworkId(" + getNetworkIdFromEntity + ") ? NetworkGetEntityFromNetworkId(" + getNetworkIdFromEntity + ") : 0;\n      if (!e || e === 0) return;\n      NetworkRequestControlOfEntity(e);\n      if (GetEntityType(e) === 2) {\n        NetworkExplodeVehicle(e, true, false, false);\n      } else {\n        SetEntityHealth(e, 0);\n      }\n      ", "destroy");
          }
          static clearEntities(t, u, v) {
            const w = this.ped(t),
              [x, y, z] = GetEntityCoords(w),
              vehiclePedIsIn = GetVehiclePedIsIn(w, false),
              aa = [[0x1, v.includes(0x1) ? GetAllPeds() : []], [0x2, v.includes(0x2) ? GetAllVehicles() : []], [0x3, v.includes(0x3) ? GetAllObjects() : []]];
            let ab = 0x0;
            for (const [ac, ad] of aa) for (const ae of ad) if (ae && DoesEntityExist(ae) && (0x1 !== ac || !IsPedAPlayer(ae))) {
              if (0x2 === ac) {
                if (ae === vehiclePedIsIn) {
                  continue;
                }
                let af = false;
                for (let ag = -0x1; ag <= 0x6 && !af; ag++) {
                  const pedInVehicleSeat = GetPedInVehicleSeat(ae, ag);
                  af = !!pedInVehicleSeat && IsPedAPlayer(pedInVehicleSeat);
                }
                if (af) {
                  continue;
                }
              }
              if (null !== u) {
                const entityCoords = GetEntityCoords(ae);
                if (Math.hypot(entityCoords[0x0] - x, entityCoords[0x1] - y, entityCoords[0x2] - z) > u) {
                  continue;
                }
              }
              DeleteEntity(ae);
              ab++;
            }
            return n.default.info("[admin] " + t.getNameString() + " cleared " + ab + " entities (radius " + (null != u ? u : "global") + ", types " + v.join(",") + ")"), ab;
          }
          static streamRequest(t) {
            return this.roundTrip(t, "FiniAC:stream-request");
          }
          static streamStart(t, u) {
            return this.roundTrip(t, "FiniAC:stream-start", u);
          }
          static roundTrip(t, u, ...v) {
            const comms = t.Comms;
            if (!comms) {
              return Promise.reject(new Error("Player is not connected to FiniAC (still loading, or an admin?)"));
            }
            const w = (0x0, o.RandomStr)(0x8);
            return new Promise((x, y) => {
              let z = false;
              const aa = setTimeout(() => {
                z || (z = true, y(new Error("Player did not answer in time")));
              }, this.STREAM_TIMEOUT_MS);
              comms.onMessage("" + u + ":" + w, (ab, ac) => {
                if (!z) {
                  if (z = true, clearTimeout(aa), ac) {
                    if (false === ac.success) {
                      y(new Error(ac.message || "Stream request refused"));
                    } else {
                      const {
                        success: ad,
                        message: ae,
                        data: af,
                        ...ag
                      } = ac;
                      x(af && "object" == typeof af ? af : ag);
                    }
                  } else {
                    y(new Error("Empty stream response"));
                  }
                }
              });
              comms.send(u, w, ...v) || (z = true, clearTimeout(aa), y(new Error("Could not reach the player")));
            });
          }
        }
        r.BAN_ENDPOINT = "https://fini.dev/api/v3/bans";
        r.STREAM_TIMEOUT_MS = 0x2ee0;
        r.ISOLATE_BUCKET_MIN = 0x2710;
        r.ISOLATE_BUCKET_MAX = 0xea5f;
        r.MAX_BUCKET = 0xffff;
        i.default = r;
      },
      [0xf15]: function (h, i, j) {
        var k;
        k = this && this.__importDefault || function (x) {
          return x && x.__esModule ? x : {
            default: x
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0xea5)),
          m = k(j(0x1272)),
          n = k(j(0x8c0)),
          o = j(0x1810),
          p = k(j(0x1894)),
          q = k(j(0x2049)),
          r = k(j(0x186c)),
          s = k(j(0x6af)),
          t = k(j(0x1830)),
          u = j(0x145c),
          v = new Set(["admin.player.goto", "admin.player.bring", "admin.player.revive", "admin.player.freeze", "admin.player.bucket", "admin.player.isolate", "admin.player.unisolate", "admin.player.message", "admin.player.pedmenu", "admin.player.screenshot", "admin.player.kick", "admin.player.ban", "admin.vehicle.fix", "admin.vehicle.refuel", "admin.vehicle.clean", "admin.vehicle.flip", "admin.entity.delete", "admin.entity.destroy", "admin.entity.clear", "admin.stream.request"]);
        class x {
          constructor(player) {
            this.player = player;
            this.lastMenu = null;
            this.handlers = {
              ["admin.session"]: async () => {
                return await this.creds.ensure(), this.session();
              },
              ["admin.server.status"]: () => {
                return this.serverStatus();
              },
              ["admin.players"]: () => {
                const aa = this.myCoords();
                return Object.values(l.default.list()).map(ab => {
                  return this.summarize(ab, aa);
                });
              },
              ["admin.player"]: ({
                id: aa
              }) => {
                const ab = l.default.dxd(String(aa));
                return ab ? this.detail(ab) : null;
              },
              ["admin.player.logs"]: ({
                id: aa
              }) => {
                return s.default.forPlayer(this.target(aa));
              },
              ["admin.logs"]: aa => {
                var ab, ac;
                ab = void 0x0;
                ac = void 0x0;
                return s.default.since(Math.max(0x0, null !== (ab = null == aa ? void 0x0 : aa.after) && void 0x0 !== ab ? ab : 0x0), Math.min(0x1f4, Math.max(0x1, null !== (ac = null == aa ? void 0x0 : aa.limit) && void 0x0 !== ac ? ac : 0xc8)));
              },
              ["admin.player.goto"]: ({
                id: aa
              }) => {
                return r.default.teleportTo(this.player, this.target(aa, false));
              },
              ["admin.player.bring"]: ({
                id: aa
              }) => {
                return r.default.teleportTo(this.target(aa, false), this.player);
              },
              ["admin.player.revive"]: ({
                id: aa
              }) => {
                return r.default.revive(this.target(aa));
              },
              ["admin.player.freeze"]: ({
                id: aa,
                frozen: ab
              }) => {
                return r.default.freeze(this.target(aa, false), !!ab);
              },
              ["admin.player.message"]: ({
                id: aa,
                text: ab
              }) => {
                return r.default.message(this.target(aa), String(null != ab ? ab : ""));
              },
              ["admin.player.pedmenu"]: ({
                id: aa
              }) => {
                return r.default.pedmenu(this.target(aa));
              },
              ["admin.player.position"]: ({
                id: aa
              }) => {
                return r.default.positionFor(this.player, this.target(aa, false));
              },
              ["admin.player.screenshot"]: async ({
                id: aa
              }) => {
                return this.requirePermission(this.creds.grants().screenshot, "APOLLO.SCREENSHOT"), {
                  url: await r.default.screenshot(this.target(aa))
                };
              },
              ["admin.player.kick"]: ({
                id: aa,
                reason: ab
              }) => {
                return r.default.kick(this.target(aa, false), String(null != ab ? ab : ""));
              },
              ["admin.player.ban"]: async ({
                id: aa,
                reason: ab,
                kickMessage: ac
              }) => {
                const ad = await this.creds.ensure();
                this.requirePermission(!!ad && this.creds.grants().ban, "BANS.ADD");
                return {
                  banId: await r.default.ban(this.target(aa, false), ad, String(null != ab ? ab : ""), String(null != ac ? ac : ""))
                };
              },
              ["admin.player.bucket"]: ({
                id: aa,
                bucket: ab
              }) => {
                return {
                  bucket: r.default.setBucket(this.target(aa), Number(ab))
                };
              },
              ["admin.player.isolate"]: ({
                id: aa,
                withAdmin: ab
              }) => {
                return {
                  bucket: r.default.isolate(this.player, this.target(aa, false), !!ab)
                };
              },
              ["admin.player.unisolate"]: ({
                id: aa
              }) => {
                return {
                  bucket: r.default.unisolate(this.player, this.target(aa, false))
                };
              },
              ["admin.vehicle.fix"]: () => {
                return r.default.fixVehicle(this.player);
              },
              ["admin.vehicle.refuel"]: () => {
                return r.default.refuelVehicle(this.player);
              },
              ["admin.vehicle.clean"]: () => {
                return r.default.cleanVehicle(this.player);
              },
              ["admin.vehicle.flip"]: () => {
                return r.default.flipVehicle(this.player);
              },
              ["admin.entity.info"]: aa => {
                return r.default.entityInfo(null != aa ? aa : {}, this.player);
              },
              ["admin.entity.delete"]: aa => {
                return r.default.deleteEntity(null != aa ? aa : {});
              },
              ["admin.entity.destroy"]: aa => {
                return r.default.destroyEntity(null != aa ? aa : {});
              },
              ["admin.entity.recent"]: aa => {
                var ab;
                ab = void 0x0;
                return this.recentEntities(Math.min(0xc8, Math.max(0x1, null !== (ab = null == aa ? void 0x0 : aa.limit) && void 0x0 !== ab ? ab : 0x3c)), (null == aa ? void 0x0 : aa.playerId) ? Number(aa.playerId) : void 0x0);
              },
              ["admin.entity.clear"]: ({
                radius: aa,
                types: ab
              }) => {
                return {
                  removed: r.default.clearEntities(this.player, null == aa ? null : Math.max(0x1, Number(aa)), Array.isArray(ab) ? ab.map(Number) : [0x1, 0x2, 0x3])
                };
              },
              ["admin.stream.request"]: async ({
                id: aa
              }) => {
                return this.requirePermission(this.creds.grants().stream, "APOLLO.STREAM"), r.default.streamRequest(this.target(aa, false));
              },
              ["admin.stream.start"]: async ({
                id: aa,
                data: ab
              }) => {
                this.requirePermission(this.creds.grants().stream, "APOLLO.STREAM");
                await r.default.streamStart(this.target(aa, false), ab);
              },
              ["admin.client.audit"]: ({
                action: aa,
                detail: ab
              }) => {
                const ac = String(null != aa ? aa : "").slice(0x0, 0x40);
                ac && t.default.record(this.player, "client." + ac, ab, true, void 0x0, "client");
              }
            };
            this.creds = new q.default(player);
            const comms = this.player.Comms;
            if (!comms) {
              return void m.default.warn("AdminHandler attached to " + player + " without a comms channel");
            }
            comms.onMessage(u.ADMIN_RPC_MESSAGE, (aa, ab, ac, ad) => {
              this.dispatch(ab, ac, ad);
            });
            const y = s.default.subscribe(aa => {
              var ab;
              this.player.isConnected() ? this.creds.menuAllowedCached() && (null === (ab = this.player.Comms) || void 0x0 === ab || ab.send(u.ADMIN_LOG_MESSAGE, aa)) : y();
            });
            this.pushSession();
            const z = setInterval(() => {
              this.player.isConnected() ? this.creds.menuAllowed() !== this.lastMenu && this.sendSession() : clearInterval(z);
            }, w.GRANT_POLL_MS);
          }
          async pushSession() {
            this.sendSession();
            await this.creds.ensure();
            this.sendSession();
          }
          sendSession() {
            var y;
            y = void 0x0;
            const z = this.session();
            this.lastMenu = z.grants.menu;
            null === (y = this.player.Comms) || void 0x0 === y || y.send(u.ADMIN_SESSION_MESSAGE, z);
          }
          session() {
            var y, z;
            y = void 0x0;
            z = void 0x0;
            const identifiers = this.player.Identifiers,
              current = this.creds.current;
            return {
              selfId: Number(this.player.Id),
              name: null !== (y = null == identifiers ? void 0x0 : identifiers.name) && void 0x0 !== y ? y : "ID " + this.player.Id,
              license: null !== (z = null == identifiers ? void 0x0 : identifiers.license) && void 0x0 !== z ? z : "",
              grants: this.creds.grants(),
              permissions: this.creds.permissions,
              credentialsExpireAt: current ? 0x3e8 * current.expiresAt : null,
              credentialsError: current ? null : this.creds.lastError,
              server: {
                name: GetConvar("sv_hostname", "FiveM server").replace(new RegExp("\\^\\d", "g"), "").trim() || "FiveM server",
                maxClients: GetConvarInt("sv_maxclients", 0x20),
                game: "rdr3" === n.default.get("Game") ? "rdr3" : "gta5",
                resource: GetCurrentResourceName()
              }
            };
          }
          requirePermission(y, z) {
            if (!y) {
              throw new Error("Your FiniAC account lacks the " + z + " permission");
            }
          }
          async dispatch(y, z, aa) {
            var ab;
            let ac;
            const ad = v.has(z);
            try {
              const ae = this.handlers[z];
              if (!ae) {
                throw new Error("Unknown admin RPC '" + String(z) + "'");
              }
              if ("admin.session" !== z && !this.creds.menuAllowed()) {
                throw new Error("Your account lacks the finiadmin.menu permission");
              }
              ad && m.default.info("[admin] " + this.player.getNameString() + " → " + z + " " + (aa ? JSON.stringify(aa) : ""));
              ac = (0x0, u.ok)(await ae.call(this, aa));
            } catch (ae) {
              const af = ae instanceof Error ? ae.message : String(ae);
              m.default.debug("[admin] " + this.player.getNameString() + " " + z + " failed: " + af);
              ac = (0x0, u.err)(af);
            }
            ad && t.default.record(this.player, z, aa, ac.ok, false === ac.ok ? ac.error : void 0x0);
            null === (ab = this.player.Comms) || void 0x0 === ab || ab.send(u.ADMIN_RPC_MESSAGE, y, ac);
          }
          target(y, z = true) {
            const aa = l.default.get(String(y));
            if (!aa) {
              throw new Error("Player not found");
            }
            if (!z && aa.Id === this.player.Id) {
              throw new Error("You cannot do that to yourself");
            }
            return aa;
          }
          myCoords() {
            const playerPed = GetPlayerPed(this.player.Id);
            if (!playerPed || !DoesEntityExist(playerPed)) {
              return null;
            }
            const entityCoords = GetEntityCoords(playerPed);
            return [entityCoords[0x0], entityCoords[0x1], entityCoords[0x2]];
          }
          distanceTo(y, z) {
            if (!z || y.Id === this.player.Id) {
              return null;
            }
            const playerPed = GetPlayerPed(y.Id);
            if (!playerPed || !DoesEntityExist(playerPed)) {
              return null;
            }
            const entityCoords = GetEntityCoords(playerPed);
            return Math.round(Math.hypot(entityCoords[0x0] - z[0x0], entityCoords[0x1] - z[0x1], entityCoords[0x2] - z[0x2]));
          }
          summarize(y, z = this.myCoords()) {
            var aa, ab, ac;
            ab = void 0x0;
            ac = void 0x0;
            const identifiers = y.Identifiers,
              state = y.State,
              ad = null !== (aa = state.trustScore) && void 0x0 !== aa ? aa : "off";
            return {
              id: Number(y.Id),
              name: null !== (ab = null == identifiers ? void 0x0 : identifiers.name) && void 0x0 !== ab ? ab : "ID " + y.Id,
              isAdmin: y.isAdmin(),
              trust: ad,
              trustNumber: null !== (ac = state.trustScoreNumber) && void 0x0 !== ac ? ac : 0x0,
              ping: GetPlayerPing(y.Id) || 0x0,
              entities: y.Entities.size,
              logs: s.default.countForPlayer(y),
              playtime: y.TimeInitialised ? Math.floor((Date.now() - y.TimeInitialised) / 0xea60) : 0x0,
              bucket: y.getRoutingBucket(),
              initialised: y.Initialised,
              distance: this.distanceTo(y, z),
              frozen: y.isAdminFrozen(),
              isolated: null !== y.adminIsolatedFrom,
              identifiers: {
                license: null == identifiers ? void 0x0 : identifiers.license,
                license2: null == identifiers ? void 0x0 : identifiers.license2,
                live: null == identifiers ? void 0x0 : identifiers.live,
                xbl: null == identifiers ? void 0x0 : identifiers.xbl,
                discord: null == identifiers ? void 0x0 : identifiers.discord,
                fivem: null == identifiers ? void 0x0 : identifiers.fivem,
                ip: null == identifiers ? void 0x0 : identifiers.ip
              }
            };
          }
          detail(y) {
            var z;
            const aa = this.summarize(y),
              playerPed = GetPlayerPed(y.Id);
            let ab = null,
              ac = null;
            if (playerPed && DoesEntityExist(playerPed)) {
              const entityCoords = GetEntityCoords(playerPed);
              ab = [Math.round(0xa * entityCoords[0x0]) / 0xa, Math.round(0xa * entityCoords[0x1]) / 0xa, Math.round(0xa * entityCoords[0x2]) / 0xa];
              const vehiclePedIsIn = GetVehiclePedIsIn(playerPed, false);
              if (vehiclePedIsIn) {
                let ad = -0x2;
                for (let ae = -0x1; ae <= 0x6; ae++) if (GetPedInVehicleSeat(vehiclePedIsIn, ae) === playerPed) {
                  ad = ae;
                  break;
                }
                ac = {
                  netId: NetworkGetNetworkIdFromEntity(vehiclePedIsIn),
                  model: GetEntityModel(vehiclePedIsIn),
                  plate: (null === (z = GetVehicleNumberPlateText(vehiclePedIsIn)) || void 0x0 === z ? void 0x0 : z.trim()) || null,
                  seat: ad
                };
              }
            }
            return {
              ...aa,
              money: p.default.getMoney(y.Id),
              position: ab,
              vehicle: ac,
              recentLogs: s.default.forPlayer(y, 0x28)
            };
          }
          serverStatus() {
            var y;
            const z = Object.values(l.default.list());
            let aa = 0x0,
              ab = 0x0;
            for (const ac of z) {
              ac.isAdmin() && aa++;
              const trustScore = ac.State.trustScore;
              trustScore && "off" !== trustScore && (null !== (y = ac.State.trustScoreNumber) && void 0x0 !== y ? y : 0x5) <= 0x1 && ab++;
            }
            return {
              players: z.length,
              maxClients: GetConvarInt("sv_maxclients", 0x20),
              entities: o.Entities.count(),
              uptime: Math.floor(process.uptime()),
              admins: aa,
              lowTrust: ab
            };
          }
          recentEntities(y, z) {
            var aa;
            const ab = l.default.list();
            return (z ? Array.from(null !== (aa = o.Entities.getByPlayerId(String(z))) && void 0x0 !== aa ? aa : []).sort((ac, ad) => {
              return ad.timeCreated - ac.timeCreated;
            }) : o.Entities.recent(0x2 * y)).filter(ac => {
              return "removed" !== ac.status && DoesEntityExist(ac.entityId);
            }).slice(0x0, y).map(ac => {
              var ad, ae, af, ag;
              ad = void 0x0;
              ae = void 0x0;
              af = void 0x0;
              ag = void 0x0;
              const ah = ac.playerId && null !== (ad = ab[ac.playerId]) && void 0x0 !== ad ? ad : null,
                ai = !ah && ac.playerId ? s.default.resolve(Number(ac.playerId), ac.timeCreated) : null;
              let aj = 0x0;
              try {
                aj = ac.networkId();
              } catch {
                aj = 0x0;
              }
              return {
                netId: aj,
                entityId: ac.entityId,
                model: ac.model,
                type: ac.type,
                popType: ac.popType,
                resource: ac.resource,
                playerId: ac.playerId ? Number(ac.playerId) : null,
                playerName: null !== (ag = null !== (af = null === (ae = null == ah ? void 0x0 : ah.Identifiers) || void 0x0 === ae ? void 0x0 : ae.name) && void 0x0 !== af ? af : null == ai ? void 0x0 : ai.name) && void 0x0 !== ag ? ag : null,
                timeCreated: ac.timeCreated,
                status: ac.status,
                vehicleType: ac.vehicleType
              };
            });
          }
        }
        w.GRANT_POLL_MS = 0x2710;
        i.default = w;
      },
      [0x1830]: function (h, i, j) {
        var k, l, m, n, o;
        k = void 0x0;
        l = this && this.__createBinding || (Object.create ? function (u, v, w, x) {
          var y;
          void 0x0 === x && (x = w);
          y = Object.getOwnPropertyDescriptor(v, w);
          y && !("get" in y ? !v.__esModule : y.writable || y.configurable) || (y = {
            enumerable: true,
            get: function () {
              return v[w];
            }
          });
          Object.defineProperty(u, x, y);
        } : function (u, v, w, x) {
          void 0x0 === x && (x = w);
          u[x] = v[w];
        });
        m = this && this.__setModuleDefault || (Object.create ? function (u, v) {
          Object.defineProperty(u, "default", {
            enumerable: true,
            value: v
          });
        } : function (u, v) {
          u.default = v;
        });
        n = this && this.__importStar || (k = function (u) {
          return k = Object.getOwnPropertyNames || function (v) {
            var w = [],
              x;
            for (x in v) {
              Object.prototype.hasOwnProperty.call(v, x) && (w[w.length] = x);
            }
            return w;
          }, k(u);
        }, function (u) {
          var v;
          if (u && u.__esModule) {
            return u;
          }
          v = {};
          if (null != u) {
            for (var w = k(u), x = 0x0; x < w.length; x++) "default" !== w[x] && l(v, u, w[x]);
          }
          return m(v, u), v;
        });
        o = this && this.__importDefault || function (u) {
          return u && u.__esModule ? u : {
            default: u
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const p = n(j(0x1b10)),
          q = o(j(0x1d25)),
          r = o(j(0xea5)),
          s = o(j(0x1272));
        class u {
          static get log() {
            return this.logger || (this.logger = new q.default(p.join(GetResourcePath(GetCurrentResourceName()), "admin-audit.log"))), this.logger;
          }
          static record(v, w, x, y, error, z = "rpc") {
            try {
              const aa = {
                  admin: this.who(v),
                  action: w,
                  source: z,
                  ok: y
                },
                ab = this.targetId(x);
              if (null !== ab && ab !== Number(v.Id)) {
                const ac = r.default.list()[String(ab)];
                aa.target = ac ? this.who(ac) : {
                  id: ab,
                  name: "ID " + ab
                };
              }
              null != x && (aa.payload = this.compact(x));
              error && (aa.error = error);
              this.log.write(aa);
            } catch (aa) {
              s.default.warn("admin audit: could not write " + w + ": " + (aa instanceof Error ? aa.message : String(aa)));
            }
          }
          static who(v) {
            var w;
            const identifiers = v.Identifiers,
              x = {
                id: Number(v.Id),
                name: null !== (w = null == identifiers ? void 0x0 : identifiers.name) && void 0x0 !== w ? w : "ID " + v.Id
              };
            return (null == identifiers ? void 0x0 : identifiers.license) && (x.license = identifiers.license), x;
          }
          static targetId(v) {
            if (!v || "object" != typeof v) {
              return null;
            }
            const w = v.id;
            return "number" == typeof w && Number.isFinite(w) ? w : null;
          }
          static compact(v) {
            return JSON.parse(JSON.stringify(v, (w, x) => {
              return "string" == typeof x && x.length > 0x190 ? "" + x.slice(0x0, 0x190) + "… (" + x.length + " chars)" : x;
            }));
          }
        }
        t.logger = null;
        i.default = t;
      },
      [0x2049]: function (h, i, j) {
        var k;
        k = this && this.__importDefault || function (o) {
          return o && o.__esModule ? o : {
            default: o
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x25d5)),
          m = k(j(0x1272));
        class o {
          constructor(player) {
            this.player = player;
            this.creds = null;
            this.error = null;
            this.inflight = null;
            this.menuCache = false;
            this.menuCacheAt = 0x0;
          }
          get current() {
            return this.creds && 0x3e8 * this.creds.expiresAt - Date.now() < 0xea60 && (this.creds = null), this.creds;
          }
          get lastError() {
            return this.error;
          }
          get permissions() {
            var p, q;
            q = void 0x0;
            return null !== (q = null === (p = this.current) || void 0x0 === p ? void 0x0 : p.permissions) && void 0x0 !== q ? q : [];
          }
          has(p) {
            return this.permissions.includes(p);
          }
          ace(p) {
            try {
              return IsPlayerAceAllowed(this.player.Id, p);
            } catch {
              return false;
            }
          }
          menuAllowed() {
            return this.menuCache = this.ace("finiadmin.menu"), this.menuCacheAt = Date.now(), this.menuCache;
          }
          menuAllowedCached() {
            return Date.now() - this.menuCacheAt < n.MENU_CACHE_MS ? this.menuCache : this.menuAllowed();
          }
          grants() {
            return {
              menu: this.menuAllowed(),
              ban: this.has("BANS.ADD"),
              stream: this.has("APOLLO.STREAM"),
              screenshot: this.has("APOLLO.SCREENSHOT"),
              debug: this.ace("finiadmin.debug") || this.ace("command")
            };
          }
          async ensure() {
            const current = this.current;
            return current || (this.inflight || (this.inflight = this.request().finally(() => {
              this.inflight = null;
            })), this.inflight);
          }
          async request() {
            var p, q, r;
            q = void 0x0;
            r = void 0x0;
            const s = null === (p = this.player.Identifiers) || void 0x0 === p ? void 0x0 : p.discord;
            if (!s) {
              return this.error = "No Discord identifier on this account", m.default.debug("Admin " + this.player + " has no Discord ID, skipping API credentials"), null;
            }
            let t = null;
            const u = await l.default.socketSend("admin:credentials", s, w => {
              t = w;
            });
            if (!u || !t) {
              return this.error = "Credential request timed out", m.default.warn("API credentials request timed out for admin " + this.player), null;
            }
            const v = t;
            return v.success && v.accessKey && v.secretKey ? (this.error = null, this.creds = {
              accessKey: v.accessKey,
              secretKey: v.secretKey,
              permissions: Array.isArray(v.permissions) ? v.permissions : [],
              expiresAt: null !== (q = v.expiresAt) && void 0x0 !== q ? q : Math.floor(Date.now() / 0x3e8) + 0xa8c0,
              serverIp: null !== (r = v.serverIp) && void 0x0 !== r ? r : ""
            }, this.creds) : (this.error = v.message || "Credential request failed", m.default.debug("Failed to get API credentials for admin " + this.player + ": " + this.error), null);
          }
        }
        n.MENU_CACHE_MS = 0x1388;
        i.default = n;
      },
      [0x6af]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        class k {
          static subscribe(l) {
            return this.listeners.add(l), () => {
              return this.listeners.delete(l);
            };
          }
          static record(l, m, n) {
            var o, p, q;
            p = void 0x0;
            q = void 0x0;
            if (!l || !n || n.secret || this.seen.has(n)) {
              return;
            }
            this.seen.add(n);
            const identifiers = l.Identifiers;
            this.remember(l);
            const r = {
              seq: ++this.seq,
              at: Date.now(),
              type: n.type,
              name: null !== (o = n.typeName) && void 0x0 !== o ? o : String(n.type),
              file: m,
              player: {
                id: Number(l.Id),
                name: null !== (p = null == identifiers ? void 0x0 : identifiers.name) && void 0x0 !== p ? p : "ID " + l.Id,
                license: null == identifiers ? void 0x0 : identifiers.license,
                discord: null == identifiers ? void 0x0 : identifiers.discord
              }
            };
            (null === (q = n.data) || void 0x0 === q ? void 0x0 : q.length) && (r.data = n.data.slice(0x0, this.DATA_ITEMS).map(s => {
              return "string" == typeof s ? s.slice(0x0, this.DATA_CHARS) : s;
            }));
            n.screenshot && new RegExp("^https?:\\/\\/", "").test(n.screenshot) && (r.screenshot = n.screenshot);
            this.entries.unshift(r);
            this.entries.length > this.MAX && (this.entries.length = this.MAX);
            for (const s of this.listeners) try {
              s(r);
            } catch {}
          }
          static remember(l) {
            var m;
            const n = Number(l.Id),
              identifiers = l.Identifiers;
            if (!n || !(null == identifiers ? void 0x0 : identifiers.name)) {
              return;
            }
            const o = null !== (m = this.directory.get(n)) && void 0x0 !== m ? m : [],
              p = o[o.length - 0x1];
            p && p.license === identifiers.license && p.name === identifiers.name || (p && p.license === identifiers.license ? p.name = identifiers.name : (o.push({
              name: identifiers.name,
              license: identifiers.license,
              since: l.TimeInitialised || Date.now()
            }), o.length > this.DIRECTORY_DEPTH && o.shift(), this.directory.set(n, o)));
          }
          static resolve(l, m) {
            const n = this.directory.get(l);
            if (!(null == n ? void 0x0 : n.length)) {
              return null;
            }
            let o = null;
            for (const p of n) p.since <= m + 0x1388 && (!o || p.since > o.since) && (o = p);
            return null != o ? o : n[n.length - 0x1];
          }
          static since(l, m) {
            const n = [];
            for (const o of this.entries) {
              if (o.seq <= l || n.length >= m) {
                break;
              }
              n.push(o);
            }
            return {
              entries: n,
              latest: this.seq
            };
          }
          static forPlayer(l, m = 0x1e) {
            var n;
            const o = null === (n = l.Identifiers) || void 0x0 === n ? void 0x0 : n.license,
              p = Number(l.Id),
              q = [];
            for (const r of this.entries) {
              if (q.length >= m) {
                break;
              }
              (o && r.player.license === o || r.player.id === p) && q.push(r);
            }
            return q;
          }
          static countForPlayer(l) {
            var m;
            const n = null === (m = l.Identifiers) || void 0x0 === m ? void 0x0 : m.license,
              o = Number(l.Id);
            let p = 0x0;
            for (const q of this.entries) (n && q.player.license === n || q.player.id === o) && p++;
            return p;
          }
        }
        j.MAX = 0x1f4;
        j.DATA_ITEMS = 0x8;
        j.DATA_CHARS = 0xa0;
        j.entries = [];
        j.seq = 0x0;
        j.seen = new WeakSet();
        j.directory = new Map();
        j.DIRECTORY_DEPTH = 0x4;
        j.listeners = new Set();
        i.default = j;
      },
      [0xdec]: function (h, i, j) {
        var k = this && this.__importDefault || function (r) {
          return r && r.__esModule ? r : {
            default: r
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.AntiCrash = void 0x0;
        const l = k(j(0x8c0)),
          m = k(j(0xea5)),
          n = k(j(0x25d5));
        function o(r, s) {
          const t = r[0x0] - s[0x0],
            u = r[0x1] - s[0x1],
            v = r[0x2] - s[0x2];
          return Math.sqrt(t * t + u * u + v * v);
        }
        function p(r) {
          return [Math.round(r[0x0]), Math.round(r[0x1]), Math.round(r[0x2])];
        }
        function q(r, s) {
          const t = r.slice(0x0, s).join(", "),
            u = r.length - s;
          return u > 0x0 ? "" + t + ", +" + u + " more" : t;
        }
        class antiCrash2 {
          static onDropped(r, s) {
            if (!s.includes("Game crashed:")) {
              return;
            }
            const t = function (u) {
              if (new RegExp("attachmentextension pool full", "i").test(u)) {
                return "attachment";
              }
              if (new RegExp("rage error", "i").test(u)) {
                return "rage";
              }
              const v = u.match(new RegExp("([\\w.-]+)\\+([0-9a-fA-F]+)", ""));
              if (v) {
                const x = parseInt(v[0x2], 0x10);
                if (!isNaN(x)) {
                  return "" + v[0x1] + ":" + Math.floor(x / 0x100000);
                }
              }
              const w = u.match(new RegExp("0x([0-9a-fA-F]+)", ""));
              if (w) {
                const x = parseInt(w[0x1], 0x10);
                if (!isNaN(x)) {
                  return "raw:" + Math.floor(x / 0x100000);
                }
              }
              return null;
            }(s);
            if (!t) {
              return;
            }
            const position = r.Position;
            if (!position) {
              return;
            }
            const eventStartedAt = Date.now();
            antiCrash.ledger.push({
              time: eventStartedAt,
              player: r,
              pos: position,
              bucket: r.getRoutingBucket(),
              region: t,
              rawReason: s,
              nearby: antiCrash.snapshotNearby(r, position),
              handled: false
            });
            antiCrash.expire(eventStartedAt);
            0x0 === antiCrash.eventStartedAt && (antiCrash.eventStartedAt = eventStartedAt);
            antiCrash.arm(eventStartedAt);
          }
          static snapshotNearby(r, s) {
            const t = [];
            for (const u of Object.values(m.default.list())) {
              if (u === r) {
                continue;
              }
              const position = u.Position;
              if (!position) {
                continue;
              }
              const v = o(position, s);
              v > 0xc8 || t.push({
                player: u,
                pos: position,
                bucket: u.getRoutingBucket(),
                dist: v
              });
            }
            return t;
          }
          static expire(r) {
            const s = r - 0x1b7740;
            antiCrash.ledger = antiCrash.ledger.filter(t => {
              return t.time >= s;
            });
          }
          static arm(r) {
            antiCrash.settleTimer && clearTimeout(antiCrash.settleTimer);
            const s = 0x3a98 - (r - antiCrash.eventStartedAt),
              t = Math.max(0x0, Math.min(0x1388, s));
            antiCrash.settleTimer = setTimeout(() => {
              return antiCrash.evaluate();
            }, t);
          }
          static evaluate() {
            antiCrash.settleTimer = null;
            antiCrash.eventStartedAt = 0x0;
            const r = Date.now();
            antiCrash.expire(r);
            const s = new Map();
            for (const t of antiCrash.ledger) {
              if (t.handled) {
                continue;
              }
              const u = s.get(t.region);
              u ? u.push(t) : s.set(t.region, [t]);
            }
            for (const t of s.values()) for (const u of antiCrash.buildEvents(t)) antiCrash.evaluateEvent(u);
          }
          static buildEvents(r) {
            const s = r.slice().sort((u, v) => {
                return u.time - v.time;
              }),
              t = [];
            for (const u of s) {
              let v = false;
              for (const w of t) if (w.some(x => {
                return o(x.pos, u.pos) <= 0xc8 && Math.abs(x.time - u.time) <= 0x1388;
              })) {
                w.push(u);
                v = true;
                break;
              }
              v || t.push([u]);
            }
            return t;
          }
          static evaluateEvent(r) {
            const s = new Set(r.map(aa => {
                return aa.player;
              })),
              size = s.size;
            if (size < 0x3) {
              return;
            }
            const t = antiCrash.modalBucket(r),
              u = new Map();
            for (const aa of r) {
              const ab = new Set();
              for (const ac of aa.nearby) {
                if (s.has(ac.player) || ab.has(ac.player)) {
                  continue;
                }
                ab.add(ac.player);
                const ad = u.get(ac.player);
                ad ? (ad.present += 0x1, ad.bucket = ac.bucket, ad.pos = ac.pos, ad.dist = Math.min(ad.dist, ac.dist)) : u.set(ac.player, {
                  player: ac.player,
                  present: 0x1,
                  bucket: ac.bucket,
                  pos: ac.pos,
                  dist: ac.dist
                });
              }
            }
            const v = [...u.values()].filter(aa => {
                return aa.bucket === t;
              }),
              w = v.length,
              x = size / (size + w),
              y = size >= 0x5,
              z = x >= 0.7;
            if (y || z) {
              antiCrash.report(r, {
                crashedCount: size,
                victimBucket: t,
                survivorCount: w,
                killRatio: x,
                agg: u,
                inBucket: v,
                gate: y && z ? "both" : y ? "count" : "ratio"
              });
              for (const aa of r) aa.handled = true;
            }
          }
          static modalBucket(r) {
            var s;
            const t = new Map();
            for (const w of r) t.set(w.bucket, (null !== (s = t.get(w.bucket)) && void 0x0 !== s ? s : 0x0) + 0x1);
            let u = 0x0,
              v = -0x1;
            for (const [w, x] of t) x > v && (v = x, u = w);
            return u;
          }
          static report(r, s) {
            var t, u;
            u = void 0x0;
            const v = r.slice().sort((al, am) => {
                return al.time - am.time;
              }),
              time = v[0x0].time,
              time2 = v[v.length - 0x1].time,
              w = [0x0, 0x0, 0x0];
            for (const al of r) {
              w[0x0] += al.pos[0x0];
              w[0x1] += al.pos[0x1];
              w[0x2] += al.pos[0x2];
            }
            w[0x0] /= r.length;
            w[0x1] /= r.length;
            w[0x2] /= r.length;
            let x = time;
            const y = v.map(al => {
                var am, an;
                an = void 0x0;
                const identifiers = al.player.Identifiers,
                  ao = {
                    id: al.player.Id,
                    name: null !== (am = null == identifiers ? void 0x0 : identifiers.name) && void 0x0 !== am ? am : al.player.Id,
                    license: null !== (an = null == identifiers ? void 0x0 : identifiers.license) && void 0x0 !== an ? an : null,
                    pos: p(al.pos),
                    bucket: al.bucket,
                    region: al.region,
                    reason: al.rawReason,
                    msSinceFirst: al.time - time,
                    msSincePrev: al.time - x
                  };
                return x = al.time, ao;
              }),
              z = s.inBucket.filter(al => {
                return al.present / r.length >= 0.6;
              }).map(al => {
                return {
                  agg: al,
                  row: antiCrash.describeSurvivor(al, r.length, w)
                };
              }).sort((al, am) => {
                var an, ao;
                ao = void 0x0;
                return am.row.coverage - al.row.coverage || al.row.trustScoreNumber - am.row.trustScoreNumber || (null !== (an = al.row.playtimeMs) && void 0x0 !== an ? an : Infinity) - (null !== (ao = am.row.playtimeMs) && void 0x0 !== ao ? ao : Infinity);
              }),
              aa = z.map(al => {
                return al.row;
              }),
              ab = new Set(aa.map(al => {
                return al.license;
              })),
              ac = [...s.agg.values()].filter(al => {
                return al.bucket !== s.victimBucket || al.present / r.length < 0.6;
              }).map(al => {
                return {
                  ...antiCrash.describeSurvivor(al, r.length, w),
                  reason: al.bucket !== s.victimBucket ? "wrong-bucket" : "low-coverage"
                };
              }).filter(al => {
                return !ab.has(al.license);
              }),
              ad = null !== (u = null !== (t = s.inBucket.find(al => {
                var am;
                return al.player.Id === (null === (am = aa[0x0]) || void 0x0 === am ? void 0x0 : am.id);
              })) && void 0x0 !== t ? t : [...s.inBucket].sort((al, am) => {
                return al.dist - am.dist;
              })[0x0]) && void 0x0 !== u ? u : [...s.agg.values()].sort((al, am) => {
                return al.dist - am.dist;
              })[0x0];
            if (!ad) {
              return;
            }
            const ae = {
                region: r[0x0].region,
                gate: s.gate,
                crashCount: s.crashedCount,
                crashObservations: r.length,
                survivorCount: s.survivorCount,
                killRatio: Number(s.killRatio.toFixed(0x3)),
                victimBucket: s.victimBucket,
                bucketDist: antiCrash.bucketDistribution(r),
                firstCrash: time,
                lastCrash: time2,
                durationMs: time2 - time,
                avgPos: p(w),
                spread: antiCrash.spread(r, w)
              },
              af = {
                CRASH_WINDOW_MS: 0x1388,
                MAX_EVENT_MS: 0x3a98,
                CRASH_RADIUS: 0xc8,
                MIN_CRASHES: 0x5,
                KILL_RATIO: 0.7,
                COVERAGE_MIN: 0.6,
                REGION_DIVISOR: 0x100000
              },
              ag = [...new Set(v.map(al => {
                return al.player;
              }))],
              ah = v[0x0].rawReason.replace(new RegExp("^Game crashed:\\s*", "i"), "").slice(0x0, 0x78),
              ai = Math.max(0x1, Math.round((time2 - time) / 0x3e8)),
              aj = ["" + ag.length + " players crashed within " + ai + " s", "Crash: " + ah];
            z.length && aj.push("Most likely: " + q(z.map(al => {
              return "" + al.agg.player + " (near " + al.agg.present + " of " + r.length + " crashes)";
            }), 0x5));
            aj.push("Crashed: " + q(ag.map(al => {
              return "" + al;
            }), 0xf));
            const ak = l.default.get("AntiCrash", false) && z.length > 0x0;
            n.default.addClientDetection(ad.player.Id, {
              type: 0x3d,
              data: aj,
              debugData: ["?Y41\"]" + JSON.stringify(ae) + ")", "crashed(" + JSON.stringify(y) + ")", "suspects(" + JSON.stringify(aa) + ")", "excluded(" + JSON.stringify(ac) + ")", "tuning(" + JSON.stringify(af) + ")"],
              secret: !ak
            }, ak);
          }
          static describeSurvivor(r, s, t) {
            var u, v, w, x;
            v = void 0x0;
            w = void 0x0;
            x = void 0x0;
            const identifiers = r.player.Identifiers,
              y = r.player.TimeInitialised ? Date.now() - r.player.TimeInitialised : null;
            return {
              id: r.player.Id,
              name: null !== (u = null == identifiers ? void 0x0 : identifiers.name) && void 0x0 !== u ? u : r.player.Id,
              license: null !== (v = null == identifiers ? void 0x0 : identifiers.license) && void 0x0 !== v ? v : null,
              coverage: Number((r.present / s).toFixed(0x3)),
              crashesNearCount: r.present,
              trustScore: null !== (w = r.player.State.trustScore) && void 0x0 !== w ? w : "unknown",
              trustScoreNumber: null !== (x = r.player.State.trustScoreNumber) && void 0x0 !== x ? x : -0x1,
              playtimeMs: y,
              bucket: r.bucket,
              pos: p(r.pos),
              distToAvg: Math.round(o(r.pos, t)),
              isAdmin: r.player.isAdmin()
            };
          }
          static bucketDistribution(r) {
            var s;
            const t = {};
            for (const u of r) t[u.bucket] = (null !== (s = t[u.bucket]) && void 0x0 !== s ? s : 0x0) + 0x1;
            return t;
          }
          static spread(r, s) {
            let t = Infinity,
              u = Infinity,
              v = -0x1 / 0x0,
              w = -0x1 / 0x0,
              x = 0x0;
            for (const y of r) {
              t = Math.min(t, y.pos[0x0]);
              u = Math.min(u, y.pos[0x1]);
              v = Math.max(v, y.pos[0x0]);
              w = Math.max(w, y.pos[0x1]);
              const z = o(y.pos, s);
              x += z * z;
            }
            return {
              bbox: [Math.round(t), Math.round(u), Math.round(v), Math.round(w)],
              radialStdDev: Math.round(Math.sqrt(x / r.length))
            };
          }
        }
        i.AntiCrash = antiCrash;
        antiCrash.ledger = [];
        antiCrash.settleTimer = null;
        antiCrash.eventStartedAt = 0x0;
      },
      [0xf4c]: function (h, i, j) {
        var k = this && this.__importDefault || function (u) {
          return u && u.__esModule ? u : {
            default: u
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0xea5)),
          m = k(j(0x109a)),
          n = k(j(0x1272)),
          o = k(j(0x6c8)),
          p = j(0x1f49),
          q = k(j(0x1b10)),
          r = k(j(0x26a8)),
          s = k(j(0x1085)),
          t = k(j(0x25d5));
        i.default = class {
          constructor(socket, token) {
            this.socket = socket;
            this.token = token;
          }
          send(u) {
            this.socket.emit("rpc", this.token, u);
          }
          async handle(u, v) {
            var w;
            try {
              switch (u) {
                case "get:players":
                  this.getPlayers();
                  break;
                case "get:player:trail":
                  this.getPlayerTrail(v);
                  break;
                case "get:status":
                  this.getStatus();
                  break;
                case "get:ep:list":
                  this.getEpList();
                  break;
                case "post:ep:install":
                  await this.postEpInstall(v);
                  break;
                case "post:ep:uninstall":
                  await this.postEpUninstall(v);
                  break;
                case "post:apollo:exec":
                  await this.postApolloExec(v);
                  break;
                case "post:stream:request":
                  this.postStreamRequest(v);
                  break;
                case "post:stream:start":
                  this.postStreamStart(v);
                  break;
                case "post:screenshot":
                  await this.postScreenshot(v);
                  break;
                case "post:diagnostics:upload":
                  await this.postDiagnosticsUpload(v);
                  break;
                case "get:console:logs":
                  this.getConsoleLogs();
                  break;
                default:
                  this.send({
                    success: false,
                    message: "Invalid event"
                  });
              }
            } catch (x) {
              n.default.debug("Error handling event: " + u, null !== (w = null == x ? void 0x0 : x.message) && void 0x0 !== w ? w : x);
              this.send({
                success: false,
                message: x.message
              });
            }
          }
          getPlayers() {
            const u = l.default.list(),
              v = x => {
                const y = [];
                for (const [, z] of Object.entries(u)) x.Position && z.Position && m.default.getDistance(...x.Position, ...z.Position) < 0x32 && z.Id != x.Id && y.push(z.Id);
                return y;
              },
              w = {};
            for (const [x, y] of Object.entries(u)) w[x] = {
              ...y.Identifiers,
              position: y.Position,
              is_admin: null == y ? void 0x0 : y.isAdmin(),
              nearby_players: v(y),
              join_time: y.PositionHistoryStart || null,
              rewind_recording: y.shouldRewindRecord()
            };
            this.send({
              success: true,
              players: w
            });
          }
          getPlayerTrail(u) {
            const v = null == u ? void 0x0 : u.src;
            if (null == v) {
              return void this.send({
                success: false,
                message: "Missing src"
              });
            }
            const w = l.default.get(v);
            if (!w) {
              return void this.send({
                success: false,
                message: "Player not found"
              });
            }
            const x = w.getPositionTrail();
            this.send({
              success: true,
              src: v.toString(),
              start: x.start,
              interval: x.interval,
              positions: x.positions
            });
          }
          getStatus() {
            this.send({
              success: true,
              status: {
                online: true,
                players: l.default.list().length,
                max_players: GetConvarInt("sv_maxclients", -0x1)
              }
            });
          }
          getEpResourceList() {
            const u = o.default.getAllResources(),
              v = o.default.listInstalledResouces(),
              w = [];
            for (const x of u) w.push({
              name: x,
              installed: v.includes(x)
            });
            return w;
          }
          getEpList() {
            this.send({
              success: true,
              resources: this.getEpResourceList()
            });
          }
          async postEpInstall({
            resource: u
          }) {
            await o.default.injectResource(u);
            this.send({
              success: true,
              resources: this.getEpResourceList(),
              message: "Event protection installed for " + u
            });
          }
          async postEpUninstall({
            resource: u
          }) {
            await o.default.uninstallResource(u);
            this.send({
              success: true,
              resources: this.getEpResourceList(),
              message: "Event protection uninstalled for " + u
            });
          }
          async postApolloExec({
            script: u
          }) {
            n.default.debug("Apollo request:", u);
            try {
              u.trim().startsWith("screenshot") && !u.includes("return") && (u = "return " + u);
              let v = Function(u)();
              "object" == typeof v && "function" == typeof v.then && (v = await v);
              this.send({
                success: true,
                exception: false,
                returnValue: this.serializeExecResult(v)
              });
            } catch (v) {
              this.send({
                success: true,
                exception: true,
                message: v.message
              });
            }
          }
          serializeExecResult(u) {
            if (null == u) {
              return "nil";
            }
            if ("object" == typeof u) {
              try {
                return JSON.stringify(u, null, 0x2);
              } catch {
                return u.toString();
              }
            }
            return u.toString();
          }
          postStreamRequest({
            playerUid: u
          }) {
            const v = l.default.getPlayerByLicense(u);
            if (!v) {
              throw new Error("Player not found");
            }
            const comms = v.Comms;
            if (!comms) {
              throw new Error("Player not initialized, are they still loading in or an admin?");
            }
            const w = (0x0, p.RandomStr)(0x8);
            comms.send("FiniAC:stream-request", w);
            comms.onMessage("FiniAC:stream-request:" + w, (x, y) => {
              if (!y) {
                throw new Error("Invalid stream request response");
              }
              this.send({
                success: true,
                ...y
              });
            });
          }
          postStreamStart({
            playerUid: u,
            data: v
          }) {
            const w = l.default.getPlayerByLicense(u);
            if (!w) {
              throw new Error("Player not found");
            }
            const comms = w.Comms;
            if (!comms) {
              throw new Error("Player not initialized, are they still loading in or an admin?");
            }
            const x = (0x0, p.RandomStr)(0x8);
            comms.send("FiniAC:stream-start", x, v);
            comms.onMessage("FiniAC:stream-start:" + x, (y, z) => {
              if (!z) {
                throw new Error("Invalid stream start response");
              }
              this.send({
                success: true,
                ...z
              });
            });
          }
          async postScreenshot({
            playerUid: u
          }) {
            const v = l.default.getPlayerByLicense(u);
            if (!v) {
              throw new Error("Player not found");
            }
            const w = await v.screenCapture("screenshot");
            emit("FiniAC:ClientScreenshot", v.Id, w);
            this.send({
              success: true,
              data: w
            });
          }
          async postDiagnosticsUpload({
            filename: u
          }) {
            const resourcePath = GetResourcePath(GetCurrentResourceName()),
              v = q.default.join(resourcePath, u);
            if (!r.default.existsSync(v)) {
              throw new Error("File not found: " + u);
            }
            const w = await new Promise(aa => {
              r.default.readFile(v, (ab, ac) => {
                if (ab) {
                  return n.default.debug("Error reading file for diagnostics:", ab.message), void aa(null);
                }
                aa(ac);
              });
            });
            if (!w) {
              throw new Error("Failed to read file");
            }
            const x = new (j(0x901))();
            x.append("file", w, {
              filename: q.default.basename(u),
              contentType: "application/octet-stream"
            });
            const y = await (0x0, s.default)("https://fini-diagnostics.fini.workers.dev/api/v1/upload", {
                method: "POST",
                body: x
              }),
              z = await y.json();
            if (!y.ok || !z.success) {
              throw new Error(z.error || "HTTP " + y.status);
            }
            this.send({
              success: true,
              data: z
            });
          }
          getConsoleLogs() {
            this.send({
              success: true,
              logs: t.default.ConsoleLogs
            });
          }
        };
      },
      [0x6a0]: function (h, i, j) {
        var k = this && this.__importDefault || function (v) {
          return v && v.__esModule ? v : {
            default: v
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0xea5)),
          m = k(j(0x25d5)),
          n = k(j(0x8c0)),
          o = k(j(0x4e)),
          p = k(j(0x1272)),
          q = k(j(0x109a)),
          r = j(0x1a21),
          s = v => {
            return "number" == typeof v && Number.isFinite(v) ? v.toFixed(0x1) : "bad";
          },
          t = v => {
            return Array.isArray(v) && 0x3 === v.length ? v.map(s).join(", ") : "bad";
          };
        class v {
          constructor(player) {
            this.player = player;
            this.seenNonces = new Set();
            this.weaponDetCount = 0x0;
            this.susMoneyBaseline = null;
            this.lastMoneyAppendAt = 0x0;
            this.lastMoneyCid = null;
            this.susMoneyCid = null;
            this.lastLaunchReportAt = 0x0;
            this.setupKickHandler();
            this.setupWeaponSpoofingDetection();
            this.setupHeartbeatHandler();
            this.setupLaunchHandler();
            this.setupSecurityHandlers();
            this.setupFingerprintCollection();
            this.setupSusMoneyDetection();
            this.setupMoneySeries();
          }
          setupMoneySeries() {
            this.player.State.subscribe("money", (w, x) => {
              var y;
              if (!n.default.get("MoneyTracking", false) || !x) {
                return;
              }
              const z = null === (y = this.player.Identifiers) || void 0x0 === y ? void 0x0 : y.license;
              if (!z) {
                return;
              }
              const lastMoneyCid = "string" == typeof x.cid && x.cid.length > 0x0 ? x.cid.slice(0x0, 0x40) : null,
                lastMoneyAppendAt = Date.now(),
                aa = n.default.get("MoneyTrackingIntervalMs", 0x493e0);
              if (!(lastMoneyCid === this.lastMoneyCid && lastMoneyAppendAt - this.lastMoneyAppendAt < aa) && (this.lastMoneyAppendAt = lastMoneyAppendAt, this.lastMoneyCid = lastMoneyCid, this.player.FiniState.append("money", {
                timestamp: lastMoneyAppendAt,
                cash: x.cash,
                bank: x.bank
              }, n.default.get("MoneyTrackingMaxLength", 0x3e8), null != lastMoneyCid ? lastMoneyCid : void 0x0), lastMoneyCid)) {
                const ab = "string" == typeof x.name && x.name.length > 0x0 ? x.name.slice(0x0, 0x32) : null;
                this.updateKnownCharacters(z, lastMoneyCid, ab, lastMoneyAppendAt);
              }
            });
          }
          updateKnownCharacters(w, x, y, z) {
            (async () => {
              var aa;
              try {
                const ab = "characters:" + w,
                  ac = (null !== (aa = await o.default.get(ab)) && void 0x0 !== aa ? aa : []).filter(ae => {
                    return ae && "string" == typeof ae.cid;
                  }),
                  ad = ac.findIndex(ae => {
                    return ae.cid === x;
                  });
                ad >= 0x0 ? ac[ad] = {
                  cid: x,
                  name: null != y ? y : ac[ad].name,
                  last_played: z
                } : ac.push({
                  cid: x,
                  name: y,
                  last_played: z
                });
                ac.sort((ae, af) => {
                  return af.last_played - ae.last_played;
                });
                o.default.update(ab, ac.slice(0x0, 0xa));
              } catch (ab) {
                p.default.debug("updateKnownCharacters failed", ab);
              }
            })();
          }
          setupSusMoneyDetection() {
            this.player.State.subscribe("money", (w, x) => {
              const y = n.default.get("SusMoneyLimit", 0x0);
              if (y <= 0xc350 || !x) {
                return;
              }
              const z = x.cash + x.bank;
              if (0x0 === z) {
                return;
              }
              const aa = Date.now(),
                susMoneyCid = "string" == typeof x.cid ? x.cid : null;
              if (susMoneyCid !== this.susMoneyCid) {
                return this.susMoneyCid = susMoneyCid, void (this.susMoneyBaseline = {
                  time: aa,
                  money: z
                });
              }
              if (!this.susMoneyBaseline) {
                return void (this.susMoneyBaseline = {
                  time: aa,
                  money: z
                });
              }
              const {
                  time: ab,
                  money: ac
                } = this.susMoneyBaseline,
                ad = z - ac,
                ae = aa - ab;
              ad > y ? (m.default.addClientDetection(this.player.Id, {
                type: 0x3b,
                data: ["startingMoney(" + ac + ")", "cash(" + x.cash + ")", "bank(" + x.bank + ")", "diff(" + ad + ")", "timeDiff(" + Math.floor(ae / 0x3e8) + "s)"]
              }), this.susMoneyBaseline = {
                time: aa,
                money: z
              }) : ae > 0x36ee80 && (this.susMoneyBaseline = {
                time: aa,
                money: z
              });
            });
          }
          setupKickHandler() {
            this.player.on("kicked", () => {
              if (n.default.get("DeletePlayerEntitiesOnKick", true)) {
                p.default.debug("Player " + this.player.getNameString() + " was kicked, deleting " + this.player.Entities.size + " entities");
                for (const w of this.player.Entities) {
                  const entityId = w.entityId;
                  DoesEntityExist(entityId) && DeleteEntity(entityId);
                }
              }
            });
          }
          setupWeaponSpoofingDetection() {
            const hashKey = GetHashKey("WEAPON_UNARMED");
            this.player.on("updated", w => {
              const x = n.default.get("AntiClientWeaponSpoofing", false);
              if (x && parseInt(x)) {
                if ((null == w ? void 0x0 : w.weapon) === hashKey) {
                  const playerPed = GetPlayerPed(this.player.Id),
                    vehiclePedIsIn = GetVehiclePedIsIn(playerPed, false);
                  if (0x0 !== vehiclePedIsIn) {
                    return;
                  }
                  const playerPed2 = GetPlayerPed(this.player.Id),
                    selectedPedWeapon = GetSelectedPedWeapon(playerPed2);
                  selectedPedWeapon !== hashKey && 0x0 !== selectedPedWeapon ? (this.weaponDetCount++, this.weaponDetCount >= 0x2 && (m.default.addClientDetection(this.player.Id, {
                    type: 0x38,
                    data: ["client_server_mismatch", "client(" + (r.WeaponList[w.weapon] || w.weapon) + ")", "server(" + (r.WeaponList[selectedPedWeapon] || selectedPedWeapon) + ")", "vehicle(" + vehiclePedIsIn + ")", "enabled(" + x + ", " + typeof x + ")"],
                    secret: true
                  }), this.weaponDetCount = 0x0)) : this.weaponDetCount = 0x0;
                } else {
                  this.weaponDetCount = 0x0;
                }
              }
            });
          }
          setupLaunchHandler() {
            this.player.Comms.onMessage("launch", (w, x) => {
              if (!n.default.get("AntiRemoteAttach", false) || "number" != typeof (null == x ? void 0x0 : x.attacker)) {
                return;
              }
              const lastLaunchReportAt = Date.now();
              if (lastLaunchReportAt - this.lastLaunchReportAt < 0x2710) {
                return;
              }
              this.lastLaunchReportAt = lastLaunchReportAt;
              const y = l.default.get(x.attacker);
              if (!y || y === w) {
                return;
              }
              const z = ["rise(" + s(x.rise) + "m)", "dist(" + s(x.dist) + "m)", "attackerPos(" + t(x.attackerPos) + ")", "victimPos(" + t(x.victimPos) + ")", "victimVel(" + t(x.victimVel) + ")"],
                playerPed = GetPlayerPed(w.Id),
                playerPed2 = GetPlayerPed(y.Id);
              if (!playerPed || !playerPed2 || GetEntityAttachedTo(playerPed2) !== playerPed) {
                return void m.default.addClientDetection(w.Id, {
                  type: 0x65,
                  secret: true,
                  data: ["unverified", "attacker(" + y + ")"],
                  debugData: z
                });
              }
              const position = w.Position,
                entityCoords = GetEntityCoords(playerPed),
                entityCoords2 = GetEntityCoords(playerPed2),
                aa = position ? entityCoords[0x2] - position[0x2] : null,
                ab = q.default.getDistance(...entityCoords2, ...entityCoords, true),
                ac = "number" == typeof x.dist && Math.abs(x.dist - 0x5a) <= 0x2 && ab > 0xa;
              m.default.addClientDetection(y.Id, {
                type: 0x65,
                secret: !ac,
                data: ["victim(" + w + ")", "rise(" + s(x.rise) + "m)", "dist(" + s(x.dist) + "m)"],
                debugData: ["serverRise(" + (null === aa ? "n/a" : s(aa)) + "m)", "serverDist(" + s(ab) + "m)", "attackerServerPos(" + t(entityCoords2) + ")", "victimServerPos(" + t(entityCoords) + ")", ...z]
              });
            });
          }
          setupHeartbeatHandler() {
            this.player.Comms.onMessage("heartbeat", (w, x) => {
              var y, z, aa;
              z = void 0x0;
              aa = void 0x0;
              const detections = x.detections;
              if (null !== (null == detections ? void 0x0 : detections.length)) {
                for (const ab of detections) {
                  const ac = "skipped_burst" === (null == ab ? void 0x0 : ab.captureStatus) || "busy" === (null == ab ? void 0x0 : ab.captureStatus) || "string" == typeof (null == ab ? void 0x0 : ab.screenshot) && (ab.screenshot.includes("already_recording") || ab.screenshot.includes("already_requested"));
                  m.default.addClientDetection(w.Id, ab, !ac);
                }
                if (n.default.get("EnableHeartbeatVerification", true)) {
                  const nonce = x.nonce;
                  if (this.seenNonces.has(nonce)) {
                    return void m.default.addClientDetection(this.player.Id, {
                      type: 0x24,
                      data: ["Duplicate heartbeat nonce", nonce]
                    });
                  }
                  this.seenNonces.add(nonce);
                  const time = x.time,
                    ab = GetGameTimer() - time;
                  ab > 0x2bf20 && n.default.get("HeartbeatTimerCheck", false) && m.default.addClientDetection(this.player.Id, {
                    type: 0x24,
                    data: ["Heartbeat time invalid, server/client difference: " + ab + "ms"]
                  });
                }
                this.player.markHeartbeat();
                this.player.updatePlayer({
                  pos: null === (y = null == x ? void 0x0 : x.player) || void 0x0 === y ? void 0x0 : y.pos,
                  weapon: null === (z = null == x ? void 0x0 : x.player) || void 0x0 === z ? void 0x0 : z.weapon
                });
                (null === (aa = x.shots) || void 0x0 === aa ? void 0x0 : aa.length) && this.handleShots(x.shots);
              } else {
                p.default.warn("Empty heartbeat from " + this.player.getNameString());
              }
            });
          }
          handleShots(w) {
            var x, y, z;
            x = void 0x0;
            y = void 0x0;
            z = void 0x0;
            if (!(null === (x = this.player.Identifiers) || void 0x0 === x ? void 0x0 : x.license)) {
              return;
            }
            const aa = n.default.get("ShotTrackingMaxLength", 0xbb8),
              ab = Math.min(w.length, u.MAX_SHOTS_PER_HEARTBEAT);
            for (let ac = 0x0; ac < ab; ac++) {
              const ad = w[ac];
              if (!ad || !Array.isArray(ad.shooterPos) || !Array.isArray(ad.victimPos)) {
                continue;
              }
              const ae = null === (z = null === (y = l.default.get(ad.victimServerId)) || void 0x0 === y ? void 0x0 : y.Identifiers) || void 0x0 === z ? void 0x0 : z.license;
              if (!ae) {
                continue;
              }
              const crosshairDist = ad.crosshairDist,
                af = "number" == typeof crosshairDist && Number.isFinite(crosshairDist) && crosshairDist >= 0x0 && crosshairDist <= 0x7d0 ? Math.round(crosshairDist) : null,
                ag = {
                  timestamp: ad.timestamp,
                  bone: ad.bone,
                  weapon: ad.weapon,
                  shooterPos: ad.shooterPos,
                  victimPos: ad.victimPos,
                  distance: Math.round(q.default.getDistance(...ad.shooterPos, ...ad.victimPos, true)),
                  victimLicense: ae,
                  crosshairDist: af
                };
              this.player.FiniState.append("shots", ag, aa);
            }
          }
          setupSecurityHandlers() {
            this.player.Comms.onMessage("nuidt", (w, x) => {
              var y, z;
              z = void 0x0;
              m.default.addLog(w, "connection.log", {
                type: 0x12,
                debugData: ["phase(" + (null !== (y = null == x ? void 0x0 : x.phase) && void 0x0 !== y ? y : "unknown") + ")", "at(" + (null !== (z = null == x ? void 0x0 : x.dtAt) && void 0x0 !== z ? z : "unknown") + ")"]
              });
              l.default.kick(w.Id, "NUI DevTools are not allowed on this server.");
            });
          }
          setupFingerprintCollection() {
            this.player.Comms.onMessage("clientinit", async (w, x) => {
              var y;
              const z = null === (y = this.player.Identifiers) || void 0x0 === y ? void 0x0 : y.license;
              if (!z) {
                return void p.default.debug("Invalid license, skipping fingerprints");
              }
              const aa = n.default.get("NuiPrinting", false),
                ab = {
                  session: null == x ? void 0x0 : x.sess,
                  nuifp: aa ? null == x ? void 0x0 : x.fp : void 0x0,
                  timings: (null == x ? void 0x0 : x.timings) ? JSON.stringify(x.timings) : void 0x0
                };
              p.default.debug("Sent fingerprints for " + z);
              await l.default.sendFingerprints(this.player, ab);
            });
          }
        }
        u.MAX_SHOTS_PER_HEARTBEAT = 0x200;
        i.default = u;
      },
      [0xd0d]: function (h, i, j) {
        var k = this && this.__importDefault || function (s) {
          return s && s.__esModule ? s : {
            default: s
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x12a0)),
          m = k(j(0x1272)),
          n = k(j(0x6c8)),
          o = k(j(0xea5)),
          p = k(j(0x25d5)),
          q = j(0x241b);
        class s {
          static init() {
            const t = {
              eventprotection: {
                install: {
                  all: r.EventProtectionInstallAll,
                  ["command.any"]: r.EventProtectionInstallAny
                },
                uninstall: {
                  all: r.EventProtectionUninstallAll,
                  ["command.any"]: r.EventProtectionUninstallAny
                },
                i: {
                  all: r.EventProtectionInstallAll,
                  ["command.any"]: r.EventProtectionInstallAny
                },
                list: r.EventProtectionList
              },
              ep: {
                install: {
                  all: r.EventProtectionInstallAll,
                  ["command.any"]: r.EventProtectionInstallAny
                },
                uninstall: {
                  all: r.EventProtectionUninstallAll,
                  ["command.any"]: r.EventProtectionUninstallAny
                },
                i: {
                  all: r.EventProtectionInstallAll,
                  ["command.any"]: r.EventProtectionInstallAny
                },
                list: r.EventProtectionList
              },
              entities: {
                record: r.EntitiesRecord,
                show: r.EntitiesList
              },
              detect: {
                ["command.any"]: r.Detect
              },
              zone: {
                ["command.any"]: r.WhitelistZone
              }
            };
            RegisterCommand("fini", function (u, v, w) {
              if (0x0 != u) {
                return void m.default.error("Invalid command source for '" + w + "'");
              }
              let x = t;
              for (let y = 0x0; y < v.length; y++) {
                const z = x;
                let aa = z[v[y].toLowerCase()],
                  ab = false;
                if (!aa) {
                  if (!z["command.any"]) {
                    break;
                  }
                  ab = true;
                  aa = z["command.any"];
                }
                if (x = aa, "function" == typeof x) {
                  return void x(...v.slice(y + (ab ? 0x0 : 0x1)));
                }
              }
              m.default.warn("Command not found, possible options: " + Object.keys(x).map(y => {
                return "command.any" != y ? y : "[argument]";
              }).join(", "));
            }, true);
          }
          static async EventProtectionInstallAll() {
            await n.default.injectAllResources();
            m.default.info("Event protection install finished.");
          }
          static async EventProtectionInstallAny(...t) {
            const u = t[0x0],
              numResources = GetNumResources();
            for (let v = 0x0; v < numResources; v++) {
              const resourceByFindIndex = GetResourceByFindIndex(v);
              if (resourceByFindIndex.toLowerCase() == u.toLowerCase()) {
                try {
                  await n.default.injectResource(resourceByFindIndex);
                  m.default.info("Event protection installed for " + u);
                } catch (w) {
                  m.default.error(w.message);
                }
                return;
              }
            }
            m.default.warn("No resources found with name \"" + u + "\"");
          }
          static async EventProtectionUninstallAll() {
            await n.default.uninstallAllResources();
            m.default.info("Event protection uninstall finished.");
          }
          static async EventProtectionUninstallAny(...t) {
            const u = t[0x0],
              numResources = GetNumResources();
            for (let v = 0x0; v < numResources; v++) {
              const resourceByFindIndex = GetResourceByFindIndex(v);
              if (resourceByFindIndex.toLowerCase() == u.toLowerCase()) {
                try {
                  await n.default.uninstallResource(resourceByFindIndex);
                  m.default.info("Event protection uninstalled for " + u);
                } catch (w) {
                  m.default.error(w.message);
                }
                return;
              }
            }
          }
          static EventProtectionList() {
            const t = n.default.listInstalledResouces();
            if (t.length) {
              m.default.info("Event protection is installed for:");
              for (const u of t) m.default.info("- " + u);
            } else {
              m.default.info("Event protection is not installed for any resources");
            }
          }
          static EntitiesRecord() {
            m.default.info("Started recording entities, use 'fini entities show' to view them");
            l.default.EntityRecordingStarted = Date.now();
          }
          static EntitiesList() {
            const t = Date.now() - l.default.EntityRecordingStarted,
              u = Array.from(l.default.SpawnedEntities);
            m.default.info("Recorded " + u.length + " entities in " + Math.round(t / 0x3e8) + "s");
            new q.Hastebin(JSON.stringify(u, null, 0x2)).save().then(v => {
              m.default.info("Entity list: " + v);
            }).catch(v => {
              m.default.error("Failed to create upload entity list: " + v);
            });
          }
          static Detect(...t) {
            const u = t.shift();
            if (!u) {
              return void m.default.error("Invalid source or license");
            }
            const v = o.default.getPlayerByLicense(u);
            if (!v) {
              return void m.default.error("Player " + u + " not found, maybe they are an admin or still loading in?");
            }
            if (!v.isConnected()) {
              return void m.default.error("Player " + u + " is not connected");
            }
            const w = p.default.CommandDetectionTypesWithVideos.has(t[0x0]);
            p.default.addClientDetection(v.Id, {
              type: 0x2d,
              data: t,
              video: w
            });
          }
          static WhitelistZone(...t) {
            const u = t.shift();
            if (!u) {
              return void m.default.error("Invalid source or license");
            }
            const v = o.default.getPlayerByLicense(u);
            if (!v) {
              return void m.default.error("Player " + u + " not found, maybe they are an admin or still loading in?");
            }
            let w = [];
            const x = t.shift();
            if (!x) {
              return m.default.info("You must provide a zone type for whitelisting. Valid options: \"AntiFly, AntiFreecam, AntiGodMode, AntiInvisible, AntiSpectate, MaxDamageModifier, MenuDetection, Explosion, Props\""), void m.default.info("Command example usage: fini zone 16 Props,Explosion,MenuDetection");
            }
            w = x.split(",");
            const playerPed = GetPlayerPed(v.Id);
            if (!playerPed) {
              return void m.default.error("Player " + u + " is not connected");
            }
            const y = GetEntityCoords(playerPed).map(z => {
              return Math.round(z);
            });
            m.default.info("Whitelisting zone for " + v);
            new q.Hastebin(JSON.stringify({
              position: y,
              radius: 0x4b,
              whitelist: w
            }, null, 0x4)).save().then(z => {
              m.default.info("Whitelisting zone: " + z);
            }).catch(z => {
              m.default.error("Failed to upload whitelisting zone: " + z);
            });
          }
        }
        i.default = r;
      },
      [0x224d]: function (h, i, j) {
        var k, l, m, n, o;
        l = this && this.__createBinding || (Object.create ? function (ad, ae, af, ag) {
          var ah;
          void 0x0 === ag && (ag = af);
          ah = Object.getOwnPropertyDescriptor(ae, af);
          ah && !("get" in ah ? !ae.__esModule : ah.writable || ah.configurable) || (ah = {
            enumerable: true,
            get: function () {
              return ae[af];
            }
          });
          Object.defineProperty(ad, ag, ah);
        } : function (ad, ae, af, ag) {
          void 0x0 === ag && (ag = af);
          ad[ag] = ae[af];
        });
        m = this && this.__setModuleDefault || (Object.create ? function (ad, ae) {
          Object.defineProperty(ad, "default", {
            enumerable: true,
            value: ae
          });
        } : function (ad, ae) {
          ad.default = ae;
        });
        n = this && this.__importStar || (k = function (ad) {
          return k = Object.getOwnPropertyNames || function (ae) {
            var af = [],
              ag;
            for (ag in ae) Object.prototype.hasOwnProperty.call(ae, ag) && (af[af.length] = ag);
            return af;
          }, k(ad);
        }, function (ad) {
          var ae;
          if (ad && ad.__esModule) {
            return ad;
          }
          ae = {};
          if (null != ad) {
            for (var af = k(ad), ag = 0x0; ag < af.length; ag++) "default" !== af[ag] && l(ae, ad, af[ag]);
          }
          return m(ae, ad), ae;
        });
        o = this && this.__importDefault || function (ad) {
          return ad && ad.__esModule ? ad : {
            default: ad
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const p = n(j(0x1b46)),
          q = o(j(0x1272)),
          r = o(j(0xea5)),
          s = o(j(0x25d5)),
          t = j(0x1862),
          u = j(0xc82),
          v = j(0x1ed),
          w = j(0x994),
          x = j(0x1558),
          y = j(0x178c),
          z = j(0x16f8),
          aa = (0x0, u.getServerCipher)();
        class ad {
          static onAll(ae, af) {
            ab.globalCallbacks[ae] || (ab.globalCallbacks[ae] = []);
            ab.globalCallbacks[ae].push(af);
          }
          static get(ae) {
            return ab.clients[ae];
          }
          static remove(ae) {
            const af = ab.clients[ae];
            af && (af.cancelPendingHandshake(), delete ab.clients[ae]);
          }
          static onIncomingHandshake(ae, af) {
            let ag = ab.clients[ae];
            if (!ag) {
              const ah = r.default.get(ae);
              if (!ah) {
                return;
              }
              ag = new ab(ah);
            }
            ag.handleHandshake(af);
          }
          static onIncomingFrame(ae, af) {
            const ag = ab.clients[ae];
            ag && ag.handleFrame(af);
          }
          constructor(player) {
            this.player = player;
            this.status = "idle";
            this.session = null;
            this.pending = null;
            this.messageCallbacks = {};
            this.channelEstablishedCallback = null;
            this.decryptFailures = [];
            ab.clients[player.Id] = this;
            player.setCommsV3(this);
          }
          send(ae, ...af) {
            if ("established" !== this.status || !this.session) {
              return q.default.debug("commsv3: " + this.player + " send('" + ae + "') dropped (channel not established, status=" + this.status + ")"), false;
            }
            t.Profiler.enter("commsv3:send");
            try {
              const ag = JSON.stringify({
                  name: ae,
                  body: af
                }),
                ah = Buffer.from(ag, "utf8"),
                ai = this.session.outboundSeq.take(),
                aj = (0x0, v.encodeFrame)(aa, this.session.key, this.session.sid, ai, new Uint8Array(ah.buffer, ah.byteOffset, ah.byteLength), ac);
              return TriggerClientEvent(x.EVENT_FRAME, this.player.Id, (0x0, y.toAB)(aj)), q.default.debug("commsv3: " + this.player + " sent '" + ae + "' seq=" + ai.toString() + " (" + aj.length + " bytes)"), true;
            } finally {
              t.Profiler.exit();
            }
          }
          onMessage(ae, af) {
            this.messageCallbacks[ae] || (this.messageCallbacks[ae] = []);
            this.messageCallbacks[ae].push(af);
          }
          onChannelEstablished(channelEstablishedCallback) {
            this.channelEstablishedCallback = channelEstablishedCallback;
            "established" === this.status && channelEstablishedCallback();
          }
          get IsEstablished() {
            return "established" === this.status;
          }
          getDebugInfo() {
            var ae, af, ag, ah;
            af = void 0x0;
            ag = void 0x0;
            ah = void 0x0;
            const ai = Date.now();
            return {
              status: this.status,
              pendingRole: null !== (af = null === (ae = this.pending) || void 0x0 === ae ? void 0x0 : ae.role) && void 0x0 !== af ? af : null,
              pendingRetries: null !== (ah = null === (ag = this.pending) || void 0x0 === ag ? void 0x0 : ag.retries) && void 0x0 !== ah ? ah : 0x0,
              hasSession: !!this.session,
              sid: this.session ? (0x0, x.sidToHex)(this.session.sid).slice(0x0, 0x8) : null,
              decryptFailuresInWindow: this.decryptFailures.filter(aj => {
                return ai - aj < x.DECRYPT_FAIL_WINDOW_MS;
              }).length
            };
          }
          initiateFromServer() {
            var ae;
            "established" !== this.status && ("handshaking" === this.status && "initiator" === (null === (ae = this.pending) || void 0x0 === ae ? void 0x0 : ae.role) || this.startHandshakeAsInitiator(0x0));
          }
          sendHandshake(ae) {
            TriggerClientEvent(x.EVENT_HANDSHAKE, this.player.Id, (0x0, y.encodeHandshakeForWire)(ae));
          }
          startHandshakeAsInitiator(ae) {
            this.cancelPendingHandshake();
            const af = ac(x.SESSION_ID_BYTES),
              ag = ac(x.SALT_BYTES);
            q.default.debug("commsv3: " + this.player + " starting initiator handshake sid=" + (0x0, x.sidToHex)(af).slice(0x0, 0x8) + " retry=" + ae);
            const ah = (0x0, z.generateEphemeralKeypair)();
            this.status = "handshaking";
            this.pending = {
              sid: af,
              salt: ag,
              ourKeypair: ah,
              role: "initiator",
              retries: ae,
              timeout: null
            };
            ah.then(ai => {
              var aj;
              (null === (aj = this.pending) || void 0x0 === aj ? void 0x0 : aj.sid) === af && (q.default.debug("commsv3: " + this.player + " initiator keypair ready, pub=" + (0x0, y.shortHex)(ai.publicKeyRaw) + " -> sending Hello"), this.sendHandshake({
                t: "hello",
                sid: af,
                pub: ai.publicKeyRaw,
                salt: ag
              }));
            }).catch(ai => {
              q.default.error("keypair gen failed for " + this.player + ":", ai);
              this.scheduleHandshakeRetryOrDie();
            });
            this.armHandshakeTimeout();
          }
          handleHandshake(ae) {
            "hello" === ae.t ? this.handleHello(ae) : "helloack" === ae.t && this.handleHelloAck(ae);
          }
          handleHello(ae) {
            var af;
            if ((null === (af = ae.sid) || void 0x0 === af ? void 0x0 : af.length) === x.SESSION_ID_BYTES) {
              if (q.default.debug("commsv3: " + this.player + " received Hello sid=" + (0x0, x.sidToHex)(ae.sid).slice(0x0, 0x8) + " status=" + this.status), "established" === this.status && this.session) {
                if (0x0 === (0x0, x.compareSid)(ae.sid, this.session.sid) && this.session.helloAckSent) {
                  return q.default.debug("commsv3: " + this.player + " resending cached HelloAck for same-sid retry sid=" + (0x0, x.sidToHex)(ae.sid).slice(0x0, 0x8)), void this.sendHandshake(this.session.helloAckSent);
                }
                q.default.debug("commsv3: " + this.player + " rekeying on Hello over established session");
                this.session = null;
                this.status = "idle";
              }
              if ("handshaking" === this.status && this.pending) {
                if (0x0 === (0x0, x.compareSid)(ae.sid, this.pending.sid)) {
                  return void q.default.debug("commsv3: " + this.player + " same-sid Hello while handshaking, ignoring (HelloAck pending)");
                }
                q.default.debug("commsv3: " + this.player + " newer Hello supersedes pending (old=" + (0x0, x.sidToHex)(this.pending.sid).slice(0x0, 0x8) + " new=" + (0x0, x.sidToHex)(ae.sid).slice(0x0, 0x8) + ")");
                this.cancelPendingHandshake();
              }
              this.status = "handshaking";
              this.pending = {
                sid: ae.sid,
                salt: ae.salt,
                ourKeypair: (0x0, z.generateEphemeralKeypair)(),
                role: "responder",
                retries: 0x0,
                timeout: null
              };
              this.armHandshakeTimeout();
              this.finalizeHandshake("responder", ae.pub);
            } else {
              q.default.debug("commsv3: " + this.player + " dropping malformed Hello (bad sid length)");
            }
          }
          handleHelloAck(ae) {
            "handshaking" === this.status && this.pending ? "initiator" === this.pending.role ? 0x0 === (0x0, x.compareSid)(ae.sid, this.pending.sid) ? (q.default.debug("commsv3: " + this.player + " received HelloAck sid=" + (0x0, x.sidToHex)(ae.sid).slice(0x0, 0x8) + " peerPub=" + (0x0, y.shortHex)(ae.pub)), this.finalizeHandshake("initiator", ae.pub)) : q.default.debug("commsv3: " + this.player + " dropping HelloAck for stale sid (got=" + (0x0, x.sidToHex)(ae.sid).slice(0x0, 0x8) + " ours=" + (0x0, x.sidToHex)(this.pending.sid).slice(0x0, 0x8) + ")") : q.default.debug("commsv3: " + this.player + " dropping HelloAck (we are responder)") : q.default.debug("commsv3: " + this.player + " dropping HelloAck (status=" + this.status + ")");
          }
          finalizeHandshake(ae, af) {
            const pending = this.pending;
            if (!pending) {
              return;
            }
            const {
              sid: ag,
              salt: ah,
              ourKeypair: ai
            } = pending;
            ai.then(aj => {
              var ak;
              ak = void 0x0;
              if ((null === (ak = this.pending) || void 0x0 === ak ? void 0x0 : ak.sid) !== ag) {
                return;
              }
              let al;
              try {
                al = (0x0, z.deriveSessionKey)(aj.privateKey, af, ah);
              } catch (an) {
                return q.default.warn("derive failed for " + this.player + ":", an), void this.scheduleHandshakeRetryOrDie();
              }
              q.default.debug("commsv3: " + this.player + " " + ae + " derived key=" + (0x0, y.shortHex)(al) + ("responder" === ae ? " -> sending HelloAck" : ""));
              let am = null;
              "responder" === ae && (am = {
                t: "helloack",
                sid: ag,
                pub: aj.publicKeyRaw
              }, this.sendHandshake(am));
              this.activate(ag, al, am);
            }).catch(aj => {
              q.default.error("keypair gen failed for " + this.player + ":", aj);
              this.scheduleHandshakeRetryOrDie();
            });
          }
          activate(ae, af, ag) {
            if (this.cancelHandshakeTimeout(), this.pending = null, this.status = "established", this.session = {
              sid: ae,
              key: af,
              outboundSeq: new w.OutboundSeq(),
              inboundReplay: new w.ReplayWindow(),
              helloAckSent: ag
            }, this.decryptFailures = [], q.default.debug("commsv3: channel ESTABLISHED for " + this.player + " sid=" + (0x0, x.sidToHex)(ae).slice(0x0, 0x8) + " key=" + (0x0, y.shortHex)(af)), this.channelEstablishedCallback) {
              try {
                this.channelEstablishedCallback();
              } catch (ah) {
                q.default.error("onChannelEstablished callback threw for " + this.player + ":", ah);
              }
            }
          }
          handleFrame(ae) {
            var af;
            if ("established" !== this.status || !this.session) {
              return void q.default.debug("commsv3: " + this.player + " dropping inbound frame (no session, status=" + this.status + ")");
            }
            const ag = (0x0, v.readFrameSid)(ae);
            if (!ag || 0x0 !== (0x0, x.compareSid)(ag, this.session.sid)) {
              return void q.default.debug("commsv3: " + this.player + " dropping frame for stale sid=" + (ag ? (0x0, x.sidToHex)(ag).slice(0x0, 0x8) : "<null>"));
            }
            let ah;
            t.Profiler.enter("commsv3:recv");
            try {
              ah = (0x0, v.decodeFrame)(aa, this.session.key, ae);
            } catch (am) {
              return t.Profiler.exit(), void this.recordDecryptFailure("decodeFrame: " + (am instanceof Error ? am.message : am));
            }
            if (!this.session.inboundReplay.accept(ah.seq)) {
              return t.Profiler.exit(), void q.default.debug("commsv3: " + this.player + " dropping replayed/old frame seq=" + ah.seq.toString());
            }
            let ai = null;
            try {
              const am = (0x0, y.trimTrailingZeros)(ah.plaintext),
                an = Buffer.from(am.buffer, am.byteOffset, am.byteLength).toString("utf8");
              ai = JSON.parse(an);
            } catch {
              return t.Profiler.exit(), void this.recordDecryptFailure("json_parse");
            }
            if (t.Profiler.exit(), !(null == ai ? void 0x0 : ai.name)) {
              return;
            }
            this.decryptFailures = [];
            const aj = null !== (af = ai.body) && void 0x0 !== af ? af : [],
              ak = ab.globalCallbacks[ai.name];
            if (null == ak ? void 0x0 : ak.length) {
              for (const am of ak) try {
                am(this.player.Id, ...aj);
              } catch (an) {
                q.default.debug("commsv3: global callback for '" + ai.name + "' threw:", an);
              }
            }
            const al = this.messageCallbacks[ai.name];
            if (null == al ? void 0x0 : al.length) {
              for (const am of al) try {
                am(this.player, ...aj);
              } catch (an) {
                q.default.debug("commsv3: callback for '" + ai.name + "' threw:", an);
              }
            }
          }
          recordDecryptFailure(ae) {
            const af = Date.now();
            this.decryptFailures = this.decryptFailures.filter(ag => {
              return af - ag < x.DECRYPT_FAIL_WINDOW_MS;
            });
            this.decryptFailures.push(af);
            this.decryptFailures.length >= x.DECRYPT_FAIL_THRESHOLD && (q.default.warn("" + x.DECRYPT_FAIL_THRESHOLD + " decrypt failures for " + this.player + " (last: " + ae + "), rekeying"), this.decryptFailures = [], this.requestRekey());
          }
          requestRekey() {
            q.default.debug("commsv3: " + this.player + " requestRekey - dropping session, nudging client reinit");
            this.cancelPendingHandshake();
            this.session = null;
            this.status = "idle";
            TriggerClientEvent(x.EVENT_REINIT, this.player.Id);
          }
          armHandshakeTimeout() {
            this.pending && (this.pending.timeout && clearTimeout(this.pending.timeout), this.pending.timeout = setTimeout(() => {
              this.scheduleHandshakeRetryOrDie();
            }, x.HANDSHAKE_TIMEOUT_MS));
          }
          scheduleHandshakeRetryOrDie() {
            var ae, af, ag;
            af = void 0x0;
            ag = void 0x0;
            const ah = null === (ae = this.pending) || void 0x0 === ae ? void 0x0 : ae.role,
              ai = null !== (ag = null === (af = this.pending) || void 0x0 === af ? void 0x0 : af.retries) && void 0x0 !== ag ? ag : 0x0;
            if (this.cancelPendingHandshake(), ai >= x.MAX_HANDSHAKE_RETRIES - 0x1) {
              return q.default.debug("commsv3: " + this.player + " handshake exhausted (retries=" + ai + ", role=" + ah + ")"), void this.die("handshake_retries_exhausted");
            }
            "initiator" === ah ? (q.default.debug("commsv3: " + this.player + " handshake retry #" + (ai + 0x1)), this.startHandshakeAsInitiator(ai + 0x1)) : (q.default.debug("commsv3: " + this.player + " responder handshake timed out, going idle (waiting for re-Hello)"), this.status = "idle");
          }
          die(ae) {
            "dead" !== this.status && (this.status = "dead", q.default.warn("Failed to complete handshake for " + this.player), s.default.addClientDetection(this.player.Id, {
              type: 0x4b,
              debugData: ["commsv3:die:" + ae],
              secret: true
            }), DropPlayer(this.player.Id, "Failed to complete network loading, rejoin."), ab.remove(this.player.Id));
          }
          cancelHandshakeTimeout() {
            var ae;
            (null === (ae = this.pending) || void 0x0 === ae ? void 0x0 : ae.timeout) && (clearTimeout(this.pending.timeout), this.pending.timeout = null);
          }
          cancelPendingHandshake() {
            this.cancelHandshakeTimeout();
            this.pending = null;
          }
        }
        function ac(ae) {
          const af = Buffer.alloc(ae);
          return p.randomFillSync(af), new Uint8Array(af.buffer, af.byteOffset, af.byteLength);
        }
        ab.clients = {};
        ab.globalCallbacks = {};
        i.default = ab;
      },
      [0x1f1a]: function (h, i, j) {
        var k = this && this.__importDefault || function (t) {
          return t && t.__esModule ? t : {
            default: t
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x1272)),
          m = k(j(0x21da)),
          n = k(j(0xea5)),
          o = j(0x1558),
          p = j(0x178c),
          q = k(j(0x224d)),
          r = new Map();
        function s(t) {
          if (Array.isArray(t)) {
            const u = t[0x1];
            return "string" == typeof u ? {
              src: u,
              rawMsg: t[0x0]
            } : null;
          }
          if (t && "object" == typeof t) {
            const u = t;
            return "string" == typeof u.src ? {
              src: u.src,
              rawMsg: u.msg
            } : null;
          }
          return null;
        }
        i.default = class {
          static init() {
            m.default.onNet(o.EVENT_HANDSHAKE, t => {
              var u;
              const v = null === (u = global.source) || void 0x0 === u ? void 0x0 : u.toString();
              if (!v) {
                return;
              }
              if (function (x) {
                const y = Date.now(),
                  z = r.get(x);
                if (z && y - z < 0x3e8) {
                  return true;
                }
                if (r.set(x, y), r.size > 0x100) {
                  for (const [aa, ab] of r) y - ab > 0xfa0 && r.delete(aa);
                }
                return false;
              }(v)) {
                return;
              }
              const w = (0x0, p.normalizeHandshake)(t);
              w ? (l.default.debug("commsv3: net handshake from " + v + " type=" + w.t + " (sid+" + w.sid.length + "B pub+" + w.pub.length + "B[" + (0x0, p.hexHead)(w.pub, 0x4) + "]" + ("hello" === w.t ? " salt+" + w.salt.length + "B" : "") + ") wire=" + (0x0, p.describeShape)(t)), q.default.onIncomingHandshake(v, w)) : l.default.debug("commsv3: malformed handshake from " + v + " (got " + (0x0, p.describeShape)(t) + ")");
            });
            m.default.onNet(o.EVENT_FRAME, t => {
              var u;
              const v = null === (u = global.source) || void 0x0 === u ? void 0x0 : u.toString();
              if (!v) {
                return;
              }
              const w = (0x0, p.coerceBytes)(t);
              w ? q.default.onIncomingFrame(v, w) : l.default.debug("commsv3: net frame from " + v + " dropped (got " + (0x0, p.describeShape)(t) + ")");
            });
            m.default.onNet(o.EVENT_REINIT, t => {
              var u;
              const v = null === (u = global.source) || void 0x0 === u ? void 0x0 : u.toString();
              if (!v) {
                return;
              }
              l.default.debug("commsv3: reinit reply from " + v + " state=" + String(t));
              const w = n.default.get(v);
              if (w) {
                const x = String(t).replace(new RegExp("[^a-z]", "gi"), "");
                w.ReinitEchoAt = Date.now();
                w.ReinitEchoState = x.slice(0x0, 0x10);
              }
            });
            l.default.debug("commsv3: initialised (events: " + o.EVENT_HANDSHAKE + ", " + o.EVENT_FRAME + ")");
            (function () {
              const t = globalThis,
                finiACPendingV3Hellos = t.FiniACPendingV3Hellos;
              if (!(null == finiACPendingV3Hellos ? void 0x0 : finiACPendingV3Hellos.length)) {
                return;
              }
              const u = new Map();
              for (const v of finiACPendingV3Hellos) {
                const w = s(v);
                w && u.set(w.src, w.rawMsg);
              }
              t.FiniACPendingV3Hellos = [];
              l.default.debug("commsv3: draining " + finiACPendingV3Hellos.length + " buffered Hello(s) -> " + u.size + " source(s) (latest each)");
              for (const [v, w] of u) {
                const x = (0x0, p.normalizeHandshake)(w);
                x ? (r.set(v, Date.now()), q.default.onIncomingHandshake(v, x)) : l.default.debug("commsv3: dropping malformed buffered handshake from " + v + " (got " + (0x0, p.describeShape)(w) + ")");
              }
            })();
          }
          static initiateFromServer(t) {
            l.default.debug("commsv3: initiateFromServer called for " + t);
            let u = q.default.get(t.Id);
            u || (u = new q.default(t));
            u.initiateFromServer();
          }
          static onPlayerDisconnect(t) {
            q.default.remove(t);
          }
          static debugDedupSize() {
            return r.size;
          }
          static onAll(t, u) {
            q.default.onAll(t, u);
          }
        };
      },
      [0x16f8]: function (h, i, j) {
        var k, l, m, n;
        l = this && this.__createBinding || (Object.create ? function (t, u, v, w) {
          var x;
          void 0x0 === w && (w = v);
          x = Object.getOwnPropertyDescriptor(u, v);
          x && !("get" in x ? !u.__esModule : x.writable || x.configurable) || (x = {
            enumerable: true,
            get: function () {
              return u[v];
            }
          });
          Object.defineProperty(t, w, x);
        } : function (t, u, v, w) {
          void 0x0 === w && (w = v);
          t[w] = u[v];
        });
        m = this && this.__setModuleDefault || (Object.create ? function (t, u) {
          Object.defineProperty(t, "default", {
            enumerable: true,
            value: u
          });
        } : function (t, u) {
          t.default = u;
        });
        n = this && this.__importStar || (k = function (t) {
          return k = Object.getOwnPropertyNames || function (u) {
            var v = [],
              w;
            for (w in u) Object.prototype.hasOwnProperty.call(u, w) && (v[v.length] = w);
            return v;
          }, k(t);
        }, function (t) {
          var u;
          if (t && t.__esModule) {
            return t;
          }
          u = {};
          if (null != t) {
            for (var v = k(t), w = 0x0; w < v.length; w++) "default" !== v[w] && l(u, t, v[w]);
          }
          return m(u, t), u;
        });
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.generateEphemeralKeypair = function () {
          return new Promise((t, u) => {
            o.generateKeyPair("ec", {
              namedCurve: "prime256v1"
            }, (v, w, x) => {
              if (v) {
                return void u(v);
              }
              const y = w.export({
                  format: "jwk"
                }),
                z = r(y.x),
                aa = r(y.y),
                ab = new Uint8Array(0x1 + z.length + aa.length);
              ab[0x0] = 0x4;
              ab.set(z, 0x1);
              ab.set(aa, 0x1 + z.length);
              t({
                publicKeyRaw: ab,
                privateKey: x
              });
            });
          });
        };
        i.deriveSessionKey = function (t, u, v) {
          if (0x41 !== u.length || 0x4 !== u[0x0]) {
            throw new Error("peer public key must be 65-byte uncompressed P-256 point");
          }
          const w = function (z) {
              const aa = z.slice(0x1, 0x21),
                ab = z.slice(0x21, 0x41);
              return q.createPublicKey({
                key: {
                  kty: "EC",
                  crv: "P-256",
                  x: s(aa),
                  y: s(ab)
                },
                format: "jwk"
              });
            }(u),
            x = q.diffieHellman({
              privateKey: t,
              publicKey: w
            }),
            y = q.hkdfSync("sha256", x, Buffer.from(v), Buffer.from(p.HKDF_INFO, "utf8"), p.KEY_BYTES);
          return new Uint8Array(y);
        };
        const o = n(j(0x1b46)),
          p = j(0x1558),
          q = o;
        function r(t) {
          const u = t.length % 0x4 == 0x0 ? "" : "=".repeat(0x4 - t.length % 0x4),
            v = t.replace(new RegExp("-", "g"), "+").replace(new RegExp("_", "g"), "/") + u;
          return new Uint8Array(Buffer.from(v, "base64"));
        }
        function s(t) {
          return Buffer.from(t).toString("base64").replace(new RegExp("\\+", "g"), "-").replace(new RegExp("\\/", "g"), "_").replace(new RegExp("=+$", ""), "");
        }
      },
      [0x263f]: function (h, i, j) {
        var k = this && this.__importDefault || function (r) {
          return r && r.__esModule ? r : {
            default: r
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.externalHooksMiddleware = i.aceBypassMiddleware = i.BYPASS_ACE_ROOT = void 0x0;
        i.computeBypassedDetections = function (r) {
          const s = new Set(),
            t = new Map(),
            u = v => {
              let w = t.get(v);
              if (void 0x0 === w) {
                try {
                  w = IsPlayerAceAllowed(r, "" + i.BYPASS_ACE_ROOT + "." + v);
                } catch {
                  w = false;
                }
                t.set(v, w);
              }
              return w;
            };
          for (const v of n) {
            const w = l.LogTypeServer[v];
            if (w === l.LogTypeServer.InvalidNatives) {
              continue;
            }
            const x = v.toLowerCase();
            (u(x) || u(x.replace(new RegExp("v\\d+$", ""), ""))) && s.add(w);
          }
          return s;
        };
        i.addExternalHook = function (r) {
          if ("function" != typeof r) {
            return void m.default.error("AddDetectionHook called without a function");
          }
          p.push(r);
        };
        const l = j(0x5d1),
          m = k(j(0x1272));
        i.BYPASS_ACE_ROOT = "finiac";
        const n = Object.keys(l.LogTypeServer).filter(r => {
          return isNaN(Number(r));
        });
        class r {
          static addMiddleware(s) {
            this.middlewares.push(s);
          }
          static run(s, t) {
            let u = t;
            for (const v of this.middlewares) {
              const w = v(s, u);
              if (null === w) {
                return null;
              }
              w && (u = w);
            }
            return u;
          }
        }
        o.middlewares = [];
        i.default = o;
        i.aceBypassMiddleware = (s, t) => {
          return s.getBypassedDetections().has(t.type) ? null : t;
        };
        const p = [];
        function q(s) {
          if (!s || "object" != typeof s) {
            return false;
          }
          const {
            type: t,
            data: u
          } = s;
          return "string" == typeof t && isNaN(Number(t)) && t in l.LogTypeServer && Array.isArray(u) && u.every(v => {
            return "string" == typeof v || "number" == typeof v;
          });
        }
        i.externalHooksMiddleware = (s, t) => {
          var u;
          if (t.secret || 0x0 === p.length) {
            return t;
          }
          const v = {
            source: Number(s.Id),
            name: null !== (u = s.IdentifiersRef.name) && void 0x0 !== u ? u : "",
            identifiers: s.Identifiers
          };
          for (const w of p) {
            let x;
            try {
              x = w(v, {
                type: l.LogTypeServer[t.type],
                data: t.data ? [...t.data] : []
              });
            } catch (y) {
              m.default.error("Custom detection hook threw an error, processing the detection as is:", y);
              continue;
            }
            if (false === x) {
              return null;
            }
            null != x && (q(x) ? (t.type = l.LogTypeServer[x.type], t.typeName = x.type, t.data = x.data) : m.default.error("Custom detection hook returned an invalid detection, processing the detection as is:", x));
          }
          return t;
        };
      },
      [0x1810]: function (h, i, j) {
        var k = this && this.__decorate || function (t, u, v, w) {
            var x, y, z;
            y = arguments.length;
            z = y < 0x3 ? u : null === w ? w = Object.getOwnPropertyDescriptor(u, v) : w;
            if ("object" == typeof Reflect && "function" == typeof Reflect.decorate) {
              z = Reflect.decorate(t, u, v, w);
            } else {
              var aa;
              for (aa = t.length - 0x1; aa >= 0x0; aa--) (x = t[aa]) && (z = (y < 0x3 ? x(z) : y > 0x3 ? x(u, v, z) : x(u, v)) || z);
            }
            return y > 0x3 && z && Object.defineProperty(u, v, z), z;
          },
          l,
          m;
        l = this && this.__metadata || function (t, u) {
          if ("object" == typeof Reflect && "function" == typeof Reflect.metadata) {
            return Reflect.metadata(t, u);
          }
        };
        m = this && this.__importDefault || function (t) {
          return t && t.__esModule ? t : {
            default: t
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.Entity = i.Entities = i.ENTITY_LOG_HOLD_MS = void 0x0;
        const n = m(j(0x21da)),
          o = m(j(0x1272)),
          p = j(0x1862),
          q = m(j(0x4e)),
          r = j(0x370);
        i.ENTITY_LOG_HOLD_MS = 0x3e8;
        class t {
          constructor() {
            this._idx = new Map();
          }
          add(u, v) {
            this._idx.has(u) || this._idx.set(u, new Set());
            this._idx.get(u).add(v);
          }
          get(u) {
            return this._idx.get(u);
          }
          remove(u, v) {
            const w = this._idx.get(u);
            w && (w.delete(v), 0x0 === w.size && this._idx.delete(u));
          }
        }
        class entities2 {
          static isCreating(u) {
            return entities.creatingEntity === u;
          }
          static init() {
            n.default.on("entityCreating", lastEntityId => {
              var u;
              if (lastEntityId === this.lastEntityId) {
                return;
              }
              p.Profiler.enter("ent.entityCreating");
              this.lastEntityId = lastEntityId;
              const getFirstEntityOwner = NetworkGetFirstEntityOwner(lastEntityId),
                getEntityOwner = NetworkGetEntityOwner(lastEntityId);
              if (getFirstEntityOwner !== getEntityOwner) {
                return o.default.debug("entityCreating owner mismatch, cancelling: entity(" + lastEntityId + ") firstOwner(" + getFirstEntityOwner + ") owner(" + getEntityOwner + ")"), CancelEvent(), void p.Profiler.exit();
              }
              const v = Date.now(),
                w = getEntityOwner.toString(),
                entityModel = GetEntityModel(lastEntityId),
                entityType = GetEntityType(lastEntityId),
                x = 0x2 === entityType && GetVehicleType(lastEntityId) || null,
                entityPopulationType = GetEntityPopulationType(lastEntityId),
                creatingEntity = new entity({
                  entityId: lastEntityId,
                  playerId: w,
                  model: entityModel,
                  timeCreated: v,
                  type: entityType,
                  vehicleType: x,
                  popType: entityPopulationType
                });
              this.creatingEntity = creatingEntity;
              try {
                for (const y of this.creatingCallbacks) try {
                  y(creatingEntity);
                } catch (z) {
                  o.default.warn("Entity onCreating callback error", z.message);
                }
                0x7 !== entityPopulationType && 0x0 !== entityPopulationType ? creatingEntity.resourceResolved = true : this.pendingResource.add(creatingEntity);
                this.idIndex.set(lastEntityId, creatingEntity);
                creatingEntity.resolveCallbacks();
                creatingEntity.resource && this.resourceIndex.add(creatingEntity.resource, creatingEntity);
                this.popTypeIndex.add(creatingEntity.popType, creatingEntity);
                this.playerIndex.add(creatingEntity.playerId, creatingEntity);
              } finally {
                this.creatingEntity = null;
              }
              "cancel" === (null === (u = creatingEntity.removal) || void 0x0 === u ? void 0x0 : u.action) && (this.pendingResource.delete(creatingEntity), this.handleEntityCleanup(creatingEntity), creatingEntity.status = "removed");
              p.Profiler.exit();
            });
            n.default.on("serverEntityCreated", u => {
              if (!this.idIndex.has(u)) {
                p.Profiler.enter("ent.serverEntityCreated");
                try {
                  const entityType = GetEntityType(u),
                    v = new entity({
                      entityId: u,
                      playerId: null,
                      model: GetEntityModel(u),
                      timeCreated: Date.now(),
                      type: entityType,
                      vehicleType: 0x2 === entityType && GetVehicleType(u) || null,
                      popType: GetEntityPopulationType(u)
                    });
                  v.serverCreated = true;
                  this.idIndex.set(u, v);
                  this.popTypeIndex.add(v.popType, v);
                  this.pendingResource.add(v);
                  this.pendingOwner.add(v);
                } catch (v) {
                  o.default.debug("serverEntityCreated error", v.message);
                }
                p.Profiler.exit();
              }
            });
            n.default.on("entityCreated", u => {
              const v = this.idIndex.get(u);
              v && (v.status = "created");
            });
            n.default.on("entityRemoved", u => {
              const v = this.idIndex.get(u);
              if (!v) {
                return;
              }
              let posRemoved = null;
              try {
                posRemoved = GetEntityCoords(u);
              } catch (x) {
                o.default.debug("Error in entityRemoved event, consider upgrading fxserver artifacts to +12168", x.message);
              }
              v.removal || v.recordRemoval("removed-by-other", "delete", {
                detected: false
              });
              v.status = "removed";
              const w = this.removedEntities.length ? this.removedEntities[this.removedEntities.length - 0x1].timeRemoved : 0x0;
              v.timeRemoved = Math.max(Date.now(), w);
              v.posRemoved = posRemoved;
              this.removedEntities.push(v);
            });
            setInterval(() => {
              return this.tick();
            }, 0x0);
          }
          static tick() {
            p.Profiler.enter("ent.tick");
            const lastResourceCheck = Date.now();
            if (lastResourceCheck - this.lastResourceCheck > 0x1f4) {
              this.lastResourceCheck = lastResourceCheck;
              p.Profiler.enter("ent.tick.pendingResource");
              for (const u of this.pendingResource) {
                if (!u.exists()) {
                  u.status = "removed";
                  this.pendingResource.delete(u);
                  continue;
                }
                const entityScript = GetEntityScript(u.entityId);
                entityScript ? (u.resource = entityScript, this.resourceIndex.add(entityScript, u), this.pendingResource.delete(u), u.resolveCallbacks()) : u.age > 0x7d0 && (u.resourceResolved = true, this.pendingResource.delete(u), u.resolveCallbacks());
              }
              p.Profiler.exit();
            }
            if (lastResourceCheck - this.lastOwnerCheck > 0x1f4) {
              this.lastOwnerCheck = lastResourceCheck;
              p.Profiler.enter("ent.tick.pendingOwner");
              for (const u of this.pendingOwner) {
                if (!u.exists()) {
                  u.status = "removed";
                  this.pendingOwner.delete(u);
                  continue;
                }
                const getEntityOwner = NetworkGetEntityOwner(u.entityId);
                if (getEntityOwner > 0x0) {
                  const playerId = getEntityOwner.toString();
                  u.playerId = playerId;
                  u.firstPlayerId = playerId;
                  this.playerIndex.add(playerId, u);
                  this.pendingOwner.delete(u);
                }
              }
              p.Profiler.exit();
            }
            if (lastResourceCheck - this.lastRemovedCheck > 0x2710) {
              p.Profiler.enter("ent.tick.removedEntities");
              const u = lastResourceCheck - 0xea60;
              this.lastRemovedCheck = lastResourceCheck;
              let v = 0x0,
                w = this.removedEntities.length;
              for (; v < w;) {
                const x = v + w >> 0x1;
                this.removedEntities[x].timeRemoved < u ? v = x + 0x1 : w = x;
              }
              if (v > 0x0) {
                for (let x = 0x0; x < v; x++) this.handleEntityCleanup(this.removedEntities[x]);
                this.removedEntities.splice(0x0, v);
              }
              p.Profiler.exit();
            }
            p.Profiler.exit();
          }
          static handleEntityCleanup(u) {
            if (this.idIndex.get(u.entityId) === u && this.idIndex.delete(u.entityId), u.isPlateSet) {
              const v = u.plate();
              this.plateIndex.get(v) === u && this.plateIndex.delete(u.plate());
            }
            u.resource && this.resourceIndex.remove(u.resource, u);
            this.popTypeIndex.remove(u.popType, u);
            null !== u.playerId && this.playerIndex.remove(u.playerId, u);
            this.pendingOwner.delete(u);
          }
          static index(u, v, w) {
            "plate" === v && this.plateIndex.set(w, u);
          }
          static onCreating(u) {
            this.creatingCallbacks.push(u);
          }
          static getById(u) {
            return this.idIndex.get(u);
          }
          static count() {
            return this.idIndex.size;
          }
          static recent(u) {
            const v = [],
              w = Array.from(this.idIndex.values());
            for (let x = w.length - 0x1; x >= 0x0 && v.length < u; x--) v.push(w[x]);
            return v;
          }
          static getByResource(u) {
            return this.resourceIndex.get(u);
          }
          static getByPopType(u) {
            return this.popTypeIndex.get(u);
          }
          static getByPlayerId(u) {
            return this.playerIndex.get(u);
          }
          static getByPlate(u) {
            return this.plateIndex.get(u);
          }
          static getRemovedEntities(u) {
            const v = Date.now() - u,
              w = [];
            for (let x = this.removedEntities.length - 0x1; x >= 0x0; x--) {
              const y = this.removedEntities[x];
              if (y.timeRemoved < v) {
                break;
              }
              w.push(y);
            }
            return w;
          }
        }
        i.Entities = entities;
        entities.idIndex = new Map();
        entities.plateIndex = new Map();
        entities.resourceIndex = new s();
        entities.popTypeIndex = new s();
        entities.playerIndex = new s();
        entities.pendingResource = new Set();
        entities.pendingOwner = new Set();
        entities.removedEntities = [];
        entities.creatingCallbacks = [];
        entities.lastEntityId = 0x0;
        entities.creatingEntity = null;
        entities.lastRemovedCheck = 0x0;
        entities.lastOwnerCheck = 0x0;
        entities.lastResourceCheck = 0x0;
        class entity2 {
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
            resourceResolved && this._resolved.push("resource");
          }
          get resourceResolved() {
            return this._resourceResolved;
          }
          get age() {
            return Date.now() - this.timeCreated;
          }
          remove(u, v) {
            if (this.removal) {
              return;
            }
            const w = entities.isCreating(this);
            this.recordRemoval(u, w ? "cancel" : "delete", v);
            w ? CancelEvent() : DeleteEntity(this.entityId);
          }
          recordRemoval(removalReason, removalAction, u) {
            var v;
            this.removal || (this.removal = {
              reason: removalReason,
              action: removalAction,
              detail: null == u ? void 0x0 : u.detail,
              detected: null !== (v = null == u ? void 0x0 : u.detected) && void 0x0 !== v && v,
              at: Date.now()
            }, this.logRecord && (this.logRecord.removal_reason = removalReason, this.logRecord.removal_action = removalAction, this.logRecord.removal_detected = this.removal.detected, this.removal.detail && (this.logRecord.removal_detail = this.removal.detail)));
          }
          exists() {
            if ("removed" === this.status) {
              return false;
            }
            const existsStamp = (0x0, r.tickStamp)();
            if (this._existsStamp === existsStamp) {
              return true;
            }
            return DoesEntityExist(this.entityId) ? (this._existsStamp = existsStamp, true) : (this.status = "removed", false);
          }
          position() {
            return this.exists() ? GetEntityCoords(this.entityId) : null;
          }
          driver() {
            return 0x2 !== this.type ? 0x0 : this.exists() ? GetPedInVehicleSeat(this.entityId, -0x1) : 0x0;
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
            if (0x2 !== this.type) {
              return null;
            }
            if (!this.exists()) {
              return null;
            }
            const vehicleNumberPlateText = GetVehicleNumberPlateText(this.entityId);
            return vehicleNumberPlateText && (entities.index(this, "plate", vehicleNumberPlateText), this._plate = vehicleNumberPlateText, this._isPlateSet = true), this._plate;
          }
          networkId() {
            return null !== this._networkId || (this.exists() ? this._networkId = NetworkGetNetworkIdFromEntity(this.entityId) : this._networkId = 0x0), this._networkId;
          }
          async name() {
            var u;
            try {
              const v = null !== (u = await q.default.get("entityNames")) && void 0x0 !== u ? u : {};
              return this.model in v ? v[this.model] : null;
            } catch {
              return null;
            }
          }
          get isPlateSet() {
            return this._isPlateSet;
          }
          constructor(u) {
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
            this._existsStamp = -0x1;
            this.entityId = u.entityId;
            this.playerId = u.playerId;
            this.firstPlayerId = u.playerId;
            this.model = u.model;
            this.timeCreated = u.timeCreated;
            this.type = u.type;
            this.vehicleType = u.vehicleType;
            this.popType = u.popType;
          }
          onResolved(u, v) {
            this.callbacks.add({
              fields: u,
              fn: v
            });
          }
          resolveCallbacks() {
            for (const u of this.callbacks) {
              const {
                fields: v,
                fn: w
              } = u;
              if (v.every(x => {
                return this._resolved.includes(x);
              })) {
                p.Profiler.enter("ent.cb");
                try {
                  w(this);
                } catch (x) {
                  o.default.warn("Entity onResolved callback error", x.message);
                }
                this.callbacks.delete(u);
                p.Profiler.exit();
              }
            }
          }
        }
        i.Entity = entity;
        k([r.tickCached, l("design:type", Function), l("design:paramtypes", []), l("design:returntype", Array)], entity.prototype, "position", null);
        k([r.tickCached, l("design:type", Function), l("design:paramtypes", []), l("design:returntype", Number)], entity.prototype, "driver", null);
        k([r.tickCached, l("design:type", Function), l("design:paramtypes", []), l("design:returntype", Array)], entity.prototype, "velocity", null);
      },
      [0x440]: function (h, i, j) {
        var k = this && this.__importDefault || function (r) {
          return r && r.__esModule ? r : {
            default: r
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x21da)),
          m = k(j(0xea5)),
          n = k(j(0x25d5)),
          o = k(j(0x1c19)),
          p = k(j(0x1272));
        class r {
          static init() {
            this.initialised || (this.initialised = true, l.default.onNet("FiniAC:ErrReport", (s, t) => {
              const source = global.source;
              if (!source || source <= 0x0) {
                return;
              }
              const u = String(source);
              if (this.counter.isExceeded(u, 0x1e)) {
                return;
              }
              const v = this.coerceString(s, 0x40),
                w = this.coerceString(t, 0x4000);
              if (!v) {
                return;
              }
              this.counter.increment(u);
              p.default.debug("ErrReport: " + v + " " + w);
              const x = this.buildClientEnvelope(u, v, w);
              this.forward(x);
            }), process.on("uncaughtException", s => {
              this.reportServer("uncaught", s);
            }), process.on("unhandledRejection", s => {
              this.reportServer("unhandled", s);
            }), p.default.debug("ErrorReporter initialised"));
          }
          static reportServer(s, t) {
            if (!this.initialised) {
              return;
            }
            if (this.counter.isExceeded("server", 0x64)) {
              return;
            }
            const u = this.coerceString(s, 0x40);
            if (!u) {
              return;
            }
            this.counter.increment("server");
            const v = {
              side: "server",
              ts: Date.now(),
              source: u,
              body: this.stackOf(t),
              serverContext: {
                initialised: true === globalThis.FiniACServerInited
              }
            };
            this.forward(v);
          }
          static buildClientEnvelope(s, t, u) {
            const v = {
              side: "client",
              ts: Date.now(),
              source: t,
              body: u,
              serverContext: {
                initialised: true === globalThis.FiniACServerInited
              }
            };
            try {
              const w = m.default.get(s);
              if (w) {
                const x = w.Identifiers || {};
                v.player = {
                  src: s,
                  license: x.license,
                  discord: x.discord,
                  fivem: x.fivem,
                  name: w.getNameString()
                };
              } else {
                v.player = {
                  src: s,
                  name: "Unknown/" + s
                };
              }
            } catch {
              v.player = {
                src: s,
                name: "Unknown/" + s
              };
            }
            return v;
          }
          static forward(s) {
            try {
              n.default.socketSend("errors:report", s);
            } catch {}
          }
          static coerceString(s, t) {
            return "string" != typeof s ? "" : s.length > t ? s.slice(0x0, t) : s;
          }
          static stackOf(s) {
            try {
              if (s && "object" == typeof s) {
                const u = s;
                if ("string" == typeof u.stack && u.stack.length) {
                  return u.stack.length > 0x4000 ? u.stack.slice(0x0, 0x4000) : u.stack;
                }
                if ("string" == typeof u.message && u.message.length) {
                  return u.message;
                }
              }
              const t = String(s);
              return t.length > 0x4000 ? t.slice(0x0, 0x4000) : t;
            } catch {
              return "";
            }
          }
        }
        q.initialised = false;
        q.counter = new o.default(0xea60);
        i.default = q;
      },
      [0x6c8]: function (h, i, j) {
        var k = this && this.__importDefault || function (z) {
          return z && z.__esModule ? z : {
            default: z
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x25d5)),
          m = k(j(0x8c0)),
          n = k(j(0x1272)),
          o = k(j(0xea5)),
          p = j(0x1f49),
          q = k(j(0x1d25)),
          r = k(j(0x1b10)),
          s = k(j(0x26a8)),
          t = j(0x9e0),
          u = j(0x1862),
          v = k(j(0x12a0)),
          w = j(0x14e8),
          x = k(j(0x21da));
        class z {
          static setHoneypotTriggers(aa) {
            if (y.installedHoneypots) {
              for (const [ab, ac] of Object.entries(y.installedHoneypots)) removeEventListener(ab, ac);
            }
            y.installedHoneypots = {};
            for (const ab of aa) {
              const ac = (...ad) => {
                source ? l.default.addClientDetection(null === source || void 0x0 === source ? void 0x0 : source.toString(), {
                  type: 0x25,
                  data: [ab, JSON.stringify(ad).substring(0x0, 0x3e8)]
                }) : n.default.warn("Honeypot trigger (" + ab + ") called without source");
              };
              y.installedHoneypots[ab] = ac;
              addEventListener(ab, ac, true);
            }
          }
          static getAllResources() {
            const aa = [GetCurrentResourceName(), "monitor", "chat", "_cfx_internal", "interact-sound"],
              ab = [],
              numResources = GetNumResources();
            for (let ac = 0x0; ac < numResources; ac++) {
              const resourceByFindIndex = GetResourceByFindIndex(ac);
              aa.includes(resourceByFindIndex) || ab.push(resourceByFindIndex);
            }
            return ab;
          }
          static getManifestData(aa) {
            let fxmanifestLua = "fxmanifest.lua",
              ab = LoadResourceFile(aa, fxmanifestLua);
            if (!(null == ab ? void 0x0 : ab.length) && (fxmanifestLua = "__resource.lua", ab = LoadResourceFile(aa, fxmanifestLua), !(null == ab ? void 0x0 : ab.length))) {
              throw new Error("Couldn't find manifest file in \"" + aa + "\"");
            }
            return [fxmanifestLua, ab];
          }
          static async injectAllResources() {
            const aa = y.getAllResources();
            for (const ab of aa) try {
              await y.injectResource(ab);
              n.default.info("EventProtection installed for " + ab);
            } catch (ac) {
              n.default.warn(ac.message);
            }
          }
          static async uninstallAllResources() {
            const aa = y.getAllResources();
            for (const ab of aa) try {
              await y.uninstallResource(ab);
              n.default.info("EventProtection uninstalled for " + ab);
            } catch (ac) {
              n.default.warn(ac.message);
            }
          }
          static listInstalledResouces() {
            const aa = [],
              ab = y.getAllResources();
            for (const ac of ab) try {
              const [, ad] = y.getManifestData(ac);
              y.files.map(ae => {
                return ae.name;
              }).filter(ae => {
                return ad.includes(ae);
              }).length && aa.push(ac);
            } catch (ad) {
              n.default.warn(ad.message);
            }
            return aa;
          }
          static async injectResource(aa) {
            const [ab, ac] = y.getManifestData(aa),
              ad = [];
            let ae = 0x0;
            for (const ah of y.files) if (ac.includes(ah.search)) {
              ae++;
              const ai = ah.name;
              if (ac.includes(ai)) {
                continue;
              }
              ad.push(ah);
            }
            if (!ae) {
              throw new Error("No lua or js files found in '" + aa + "'");
            }
            if (!ad.length) {
              throw new Error("Event protection already installed for '" + aa + "'");
            }
            const af = "shared_scripts { " + ad.map(ah => {
                return "'" + ah.name + "'";
              }).join(", ") + " }\n\n" + ac,
              resourcePath = GetResourcePath(aa),
              ag = r.default.join(resourcePath, ab);
            if (!(await (0x0, t.shellWriteFile)(ag, af))) {
              throw new Error("Failed to write manifest for '" + aa + "' - Have you added 'add_unsafe_child_process_permission " + GetCurrentResourceName() + "' to your server.cfg?");
            }
          }
          static async uninstallResource(aa) {
            const [ab, ac] = y.getManifestData(aa),
              ad = y.files.map(ag => {
                return ag.name;
              }).filter(ag => {
                return ac.includes(ag);
              });
            if (!ad.length) {
              throw new Error("Uninstall event protection for \"" + aa + "\" failed, no manifest changes found");
            }
            let ae = ac;
            for (let ag of ad) {
              ag = ag.replace(".", "\\.");
              for (const ah of ["'", "\""]) ae = ae.replace(new RegExp("" + ah + ag + ah + "\\s*,?"), "");
            }
            ae = ae.replace(new RegExp("shared_scripts\\s*\\{\\s*\\}\\n?", ""), "");
            const resourcePath = GetResourcePath(aa),
              af = r.default.join(resourcePath, ab);
            if (!(await (0x0, t.shellWriteFile)(af, ae))) {
              throw new Error("Failed to write manifest for '" + aa + "' - Have you added 'add_unsafe_child_process_permission " + GetCurrentResourceName() + "' to your server.cfg?");
            }
          }
          static init() {
            const aa = () => {
              y.statsLogger || (y.statsLogger = new q.default(r.default.join(GetResourcePath(GetCurrentResourceName()), "events.stats.csv"), {
                onNewFile: ab => {
                  ab.write("timestamp,eventName,count", false);
                }
              }));
            };
            m.default.get("EPLogEventStats", false) && aa();
            y.enableEventValidation();
            x.default.onAllNet(y.eventReceived);
            setInterval(() => {
              try {
                if (!m.default.get("EPLogEventStats", false)) {
                  return;
                }
                aa();
                const stats = y.stats;
                y.stats = {};
                const ab = new Date().toISOString(),
                  ac = Object.keys(stats).sort();
                for (const ad of ac) {
                  const ae = stats[ad];
                  ae && y.statsLogger.write("" + ab + "," + ad + "," + ae, false);
                }
                n.default.debug("Event stats logged");
              } catch (ab) {
                n.default.debug("Error logging event stats", ab);
              }
            }, 0xea60);
          }
          static configChanges() {
            const aa = m.default.get("EPBlockEvents", false);
            SetConvar("FiniAC:EPCancelEvents", aa.toString());
            const ab = m.default.get("EPLogAllEvents", false);
            SetConvar("FiniAC:EPLogEvents", ab.toString());
            const ac = m.default.get("EPDoExtraChecks", false);
            SetConvar("FiniAC:EPExtraChecks", ac.toString());
            const ad = m.default.get("BlacklistedEvents", []);
            y.setHoneypotTriggers(ad);
            let ae = m.default.get("EPWhitelistedEvents", {});
            ae = {
              ...ae,
              ...["playerDropped", "playerConnecting", "playerJoining", "respawnPlayerPedEvent", "gameEventTriggered", "populationPedCreating", "rconCommand", "__cfx_internal:httpResponse", "__cfx_internal:commandFallback", "__cfx_internal:serverPrint", "__cfx_internal:pbRlScSession", "FiniAC:AP", "FiniAC:ClientStarted", "FiniAC:Init", "iYLAvlOt", "FRXFZXat", "InteractSound_SV:PlayOnSource", "baseevents:enteringVehicle", "baseevents:leftVehicle", "FiniAC:RequestInitialisation", "FiniAC:V3:H", "FiniAC:V3"].reduce((ag, ah) => {
                return ag[ah] = true, ag;
              }, {})
            };
            m.default.set("EPWhitelistedEvents", ae);
            const af = Object.keys(ae);
            emit("FiniAC:EPWhitelistedEvents", [...af]);
          }
          static enableEventValidation() {
            const eventValidators = w.EventValidators;
            for (const [aa, ab] of Object.entries(eventValidators)) x.default.onNet(aa, (...ac) => {
              const ad = source.toString();
              if (m.default.get("EPV3EventValidation", true) && ad) {
                for (const ae of ab) try {
                  ae(ac) && l.default.addClientDetection(ad, {
                    type: 0x47,
                    data: [aa, JSON.stringify(ac)],
                    secret: false
                  });
                } catch (af) {
                  n.default.debug("Error validating event", aa, af);
                }
              }
            });
          }
          static eventReceived(aa, ab, ac) {
            var ad;
            if (ab.startsWith("FiniAC")) {
              return;
            }
            if (u.Profiler.enter("eventReceived:" + ab), m.default.get("EPLogEventStats", false) && (y.stats[ab] = (null !== (ad = y.stats[ab]) && void 0x0 !== ad ? ad : 0x0) + 0x1), m.default.get("EPLogAllEvents", false)) {
              u.Profiler.enter("logEvent");
              if (![new RegExp("FiniAC.*", "")].some(af => {
                return af.test(ab);
              })) {
                const af = m.default.get("EPLogAllArgs", false);
                let ag = false;
                if (ac.length > 0x0) {
                  const ai = ac[ac.length - 0x1];
                  "string" == typeof ai && ai.startsWith("bApg") && (ag = true);
                }
                const ah = af && ag ? ac : ac.slice(0x0, -0x1);
                v.default.TriggerLogger.write({
                  sender: aa,
                  ["?Y41\"c-=y"]: ab,
                  args: ah
                });
              }
              u.Profiler.exit();
            }
            if (m.default.get("EPV3AntiCodeInject", false) && y.isPotentialCodeInject(ab, ac) && (l.default.addClientDetection(aa, {
              type: 0x59,
              data: ["eventName(" + ab + ")", "args(" + JSON.stringify(ac) + ")"]
            }), CancelEvent()), !m.default.get("EPV3EventAI", false)) {
              return void u.Profiler.exit();
            }
            const ae = o.default.get(aa);
            if (ae) {
              try {
                if (m.default.get("EPV3EventAIWhitelist", []).includes(ab)) {
                  return void u.Profiler.exit();
                }
                const af = ar => {
                    return new RegExp("(\\b|_)" + ar + "(\\b|_)");
                  },
                  ag = [new RegExp("weapon_", ""), new RegExp("ammo_", ""), af("money"), af("cash"), af("gold"), af("jewel"), new RegExp("diamond", ""), new RegExp("platinum", "")];
                m.default.get("EnterpriseSpecialMode", false) && ag.push(new RegExp("markedbills", ""), af("drug"), af("meth"), af("weed"), new RegExp("packagedcoca", ""), new RegExp("coke_brick", ""), af("crack"), new RegExp("ecstasy", ""), af("shroom"), af("baggy"));
                const ah = [new RegExp(".*config.*\\.lua", "i"), new RegExp("crafting.lua", "i")],
                  ai = [new RegExp("bApg.*", "")],
                  aj = ar => {
                    return "string" == typeof ar && !ai.some(as => {
                      return as.test(ar);
                    }) && ag.some(as => {
                      return as.test(ar.toLowerCase());
                    });
                  },
                  ak = [new RegExp("inventory:server:GiveItem", ""), new RegExp("jim-shops:GetItem", ""), new RegExp("nextgenfivem_crafting.*", ""), new RegExp("rev-core:cb:server:rev-crafting:server:craftItem", ""), new RegExp("core_inventory:server:giveItem", ""), new RegExp("cb-businesses:server:CraftItem", ""), new RegExp("QBCore:Player:SetPlayerData", ""), new RegExp("dreams_crafting:craftItem", ""), new RegExp("cfx-trj-school-core:AddItem", ""), new RegExp("op_advancedrobberies:server:giveItem", ""), new RegExp("unionheist:server:reward", ""), new RegExp("cdev_lib:TriggerServerCallback:cdev_pets:inventory:addItem", ""), new RegExp("drc_storerobbery:takeReward", "")];
                if (![new RegExp(".*giveItem.*", "i"), new RegExp(".*addItem.*", "i"), new RegExp(".*getItem.*", "i"), new RegExp(".*toggleItem.*", "i"), new RegExp(".*craftItem.*", "i"), new RegExp(".*giveReward.*", "i"), new RegExp(".*reward.*", "i")].some(ar => {
                  return ar.test(ab);
                }) || ak.some(ar => {
                  return ar.test(ab);
                })) {
                  return void u.Profiler.exit();
                }
                u.Profiler.enter("checkBadItems");
                const al = ac.filter(ar => {
                    return "string" == typeof ar || Array.isArray(ar);
                  }),
                  am = [];
                for (const ar of al) {
                  if ("string" == typeof ar && aj(ar)) {
                    am.push(ar);
                    break;
                  }
                  if (Array.isArray(ar)) {
                    for (const as of ar) if ("string" == typeof as && aj(as)) {
                      am.push(as);
                      break;
                    }
                  }
                }
                if (u.Profiler.exit(), !am.length) {
                  return void u.Profiler.exit();
                }
                const an = ar => {
                  y.resourceNameCache || (y.resourceNameCache = new Set(y.getAllResources()));
                  const as = ar.split(":")[0x0];
                  if (y.resourceNameCache.has(as)) {
                    return as;
                  }
                  const at = as.toLowerCase();
                  if (y.resourceNameCache.has(at)) {
                    return at;
                  }
                  const au = as.replace("_", "-");
                  if (y.resourceNameCache.has(au)) {
                    return au;
                  }
                  const av = as.replace("-", "_");
                  return y.resourceNameCache.has(av) ? av : null;
                };
                let ao = null;
                if (y.eventNameToResourceCache[ab]) {
                  ao = y.eventNameToResourceCache[ab];
                } else {
                  if (u.Profiler.enter("getResourceName"), ao = an(ab), u.Profiler.exit(), !ao) {
                    return void u.Profiler.exit();
                  }
                  y.eventNameToResourceCache[ab] = ao;
                }
                const ap = () => {
                  const resourcePath = GetResourcePath(ao);
                  if (!resourcePath) {
                    return [];
                  }
                  const ar = as => {
                    const at = [];
                    try {
                      const au = s.default.readdirSync(as);
                      for (const av of au) {
                        const aw = r.default.join(as, av),
                          ax = s.default.statSync(aw);
                        if (ax.isDirectory()) {
                          at.push(...ar(aw));
                        } else {
                          if (ax.isFile()) {
                            const ay = av.toLowerCase();
                            if (ah.some(az => {
                              return az.test(ay);
                            })) {
                              try {
                                const az = s.default.readFileSync(aw, "utf8");
                                at.push({
                                  filename: av,
                                  contents: az
                                });
                              } catch (az) {
                                n.default.debug("Could not read config file: " + aw + " - " + az);
                              }
                            }
                          }
                        }
                      }
                    } catch (au) {
                      n.default.debug("Could not access directory: " + as + " - " + au);
                    }
                    return at;
                  };
                  return ar(resourcePath);
                };
                y.configFileCache[ao] || (u.Profiler.enter("getResourceFiles"), y.configFileCache[ao] = ap(), u.Profiler.exit());
                const aq = y.configFileCache[ao];
                if (!aq.length) {
                  return void u.Profiler.exit();
                }
                u.Profiler.enter("cmpContents");
                for (const ar of am) for (const as of aq) if (as.contents.toLowerCase().includes(ar.toLowerCase())) {
                  return u.Profiler.exit(), void u.Profiler.exit();
                }
                if (u.Profiler.exit(), y.eventAiNumber++, y.eventAiNumber > 0x3e8) {
                  return void u.Profiler.exit();
                }
                l.default.addClientDetection(ae.Id, {
                  type: 0x48,
                  data: ["eventName(" + ab + ")", "args(" + JSON.stringify(ac) + ")"],
                  debugData: ["resource(" + ao + ")", "badItemsFound(" + JSON.stringify(am) + ")", "configPaths(" + JSON.stringify(aq.map(ar => {
                    return ar.filename;
                  })) + ")"]
                });
              } catch (af) {
                n.default.debug("Error in eventReceived", af);
              }
              u.Profiler.exit();
            } else {
              u.Profiler.exit();
            }
          }
          static isPotentialCodeInject(aa, ab) {
            if (["kub_trucking:server:setUserProfileURL"].includes(aa)) {
              return false;
            }
            const ac = [new RegExp("<script\\b.*(>|$)", "gim"), new RegExp("<img\\b.*(>|$)", "gim"), new RegExp("<a\\b.*(>|$)", "gim"), new RegExp("<iframe\\b.*(>|$)", "gim"), new RegExp("<meta\\b.*(>|$)", "gim"), new RegExp("function\\s+\\w+\\s*\\(.*\\)", "gi"), new RegExp("SELECT\\s+.*\\s+FROM\\s+", "gi"), new RegExp("UPDATE\\s+.{1,40}\\s+SET\\s+", "gi"), new RegExp("DELETE\\s+FROM\\s+.{1,40}", "gi")],
              ad = ab.filter(ae => {
                return "string" == typeof ae || Array.isArray(ae);
              });
            for (const ae of ad) {
              const af = JSON.stringify(ae);
              if (ac.some(ag => {
                return ag.test(af);
              })) {
                return true;
              }
            }
            return false;
          }
          static isNewPlayerOrAdmin(aa) {
            if (!aa) {
              return true;
            }
            if (aa.isAdmin()) {
              return true;
            }
            const timeInitialised = aa.TimeInitialised;
            if (!timeInitialised) {
              return true;
            }
            return Date.now() - timeInitialised < m.default.get("EPNewPlayerTimeout", 0x61a8);
          }
          static detect(aa, ab, ac, ad) {
            const {
              sender: ae
            } = ac;
            let args = ac.args;
            "object" != typeof args || Array.isArray(args) || (args = Object.values(args));
            n.default.debug("ServerEP " + aa + " from " + ae + ": detected " + ab);
            let af = "";
            try {
              af = JSON.stringify(args);
            } catch (ai) {
              af = "<cannot stringify, length: " + args.length + ">";
            }
            const ag = ["toResource(" + ac.resource + ")"];
            ac.senderResource && ag.push("fromResource(" + ac.senderResource + ")");
            const ah = ["eventName(" + aa + ")", "detectionReason(" + ab + ")", ...ag, "args(" + af + ")"];
            ad && ah.push("whitelistName(" + ad + ")");
            l.default.addClientDetection(ae, {
              type: 0x21,
              data: ah
            });
          }
          static isFxap(aa) {
            if (y.fxapResources.has(aa)) {
              return true;
            }
            const resourcePath = GetResourcePath(aa);
            return !(!resourcePath || !s.default.existsSync(r.default.join(resourcePath, ".fxap"))) && (y.fxapResources.add(aa), true);
          }
          static handleServerEP(aa, ab) {
            const {
              sender: ac,
              from: ad
            } = ab;
            let {
              args: ae
            } = ab;
            if (!ac || ["FiniAC:V3:H", "FiniAC:V3"].includes(aa)) {
              return {
                passed: true,
                stripToken: false
              };
            }
            emit("FiniAC:EPv2:EventReceived", ac, aa, ae);
            "object" != typeof ae || Array.isArray(ae) || (ae = Object.values(ae));
            const af = ae[ae.length - 0x1],
              ag = m.default.get("EPWhitelistedEvents", {}),
              ah = aa in ag || ab.resource in ag,
              ai = !af || "string" != typeof af || !af.startsWith("bApg"),
              aj = o.default.get(ac);
            if (ai) {
              const ay = y.isNewPlayerOrAdmin(aj);
              if (!ah && !ay) {
                if (y.EventValidatorEvents.has(aa) && "js" === ab.from) {
                  return {
                    passed: true,
                    stripToken: false
                  };
                }
                y.detect(aa, "missing-token", ab);
              }
              return {
                passed: ah || ay,
                stripToken: false
              };
            }
            if (ah) {
              return {
                passed: true,
                stripToken: true
              };
            }
            const ak = af.split(":"),
              [al, am, an] = ak,
              ao = "" + al + ":" + am;
            if (Math.floor((0x0, p.HashString)(ao) + (0x0, p.HashString)(aa)) !== parseInt(an)) {
              return y.detect(aa, "invalid-token", ab), {
                passed: false,
                stripToken: true
              };
            }
            const ap = y.decryptToken(am, [0x7b, 0x2d, 0x3c, 0x5e, 0x2a, 0x3, 0x7d, 0x26]).split(":"),
              [aq, ar, senderResource, as, at, au] = ap;
            ab.senderResource = senderResource;
            const av = "" + aq + ab.resource + ab.from;
            if (y.seenNonces[av]) {
              return y.detect(aa, "reused-token", ab), {
                passed: false,
                stripToken: true
              };
            }
            y.seenNonces[av] = true;
            const aw = 0x1 & ~parseInt(as) ? "js" : "lua",
              ax = !(0x2 & ~parseInt(as));
            if (m.default.get("EPV2DoExtraChecks", true) && "lua" == aw) {
              if (ax) {
                return y.detect(aa, "missing-token-2", ab), {
                  passed: false,
                  stripToken: true
                };
              }
              if (!at || "string" != typeof at || !au) {
                return y.detect(aa, "invalid-token-1", ab), {
                  passed: false,
                  stripToken: true
                };
              }
              const ay = at.split("@");
              if (0x2 !== ay.length) {
                const be = y.isFxap(senderResource);
                return be && "?" == at && "-1" == au && m.default.get("EPAutoAllowFxap", true) ? (n.default.debug("ServerEP fxap event allowed", aa, senderResource, "isFxap(" + be + ")"), {
                  passed: true,
                  stripToken: true
                }) : "/scripting/lua/scheduler.lua#nui" == at && "4" == au ? {
                  passed: true,
                  stripToken: true
                } : (n.default.debug("ServerEP invalid file", aa, senderResource, at, au), y.detect(aa, "invalid-token-2", ab), {
                  passed: false,
                  stripToken: true
                });
              }
              const az = ay[0x1].split("/")[0x0],
                ba = at.substring(az.length + 0x2),
                bb = "" + aa + "@" + az + "/" + ba + ":" + au;
              if (bb in ag) {
                return n.default.debug("ServerEP " + aa + " from " + ac + ": " + bb + " is whitelisted"), {
                  passed: true,
                  stripToken: true
                };
              }
              if (n.default.debug("ServerEP checking " + aa + " from " + ac + ": " + bb), bb in y.fxapCheckedEvents) {
                return {
                  passed: true,
                  stripToken: true
                };
              }
              const resourcePath = GetResourcePath(az);
              if (!resourcePath) {
                return n.default.debug("ServerEP invalid resource", aa, senderResource), y.detect(aa, "invalid-resource", ab), {
                  passed: false,
                  stripToken: true
                };
              }
              const bc = r.default.join(resourcePath, ba);
              if (!s.default.existsSync(bc)) {
                return n.default.debug("ServerEP invalid file path", aa, bc), y.detect(aa, "invalid-token-3", ab, bb), {
                  passed: false,
                  stripToken: true
                };
              }
              const bd = s.default.readFileSync(bc, "utf8").split("\n")[parseInt(au) - 0x1];
              if (!bd) {
                return n.default.debug("ServerEP invalid line", aa, bc, au, bd), y.detect(aa, "invalid-token-4", ab, bb), {
                  passed: false,
                  stripToken: true
                };
              }
              if (!["TriggerServerEvent", "emitNet"].some(be => {
                return bd.includes(be);
              })) {
                return n.default.debug("ServerEP invalid call", aa, bc, au, bd), y.detect(aa, "invalid-token-5", ab, bb), {
                  passed: false,
                  stripToken: true
                };
              }
              y.fxapCheckedEvents[bb] = true;
            }
            return {
              passed: true,
              stripToken: true
            };
          }
          static ServerEP(aa, ab) {
            u.Profiler.enter("EPv2:" + aa);
            const ac = y.handleServerEP(aa, ab);
            return u.Profiler.exit(), m.default.get("EPBlockEvents", false) || (ac.passed = true), ac;
          }
        }
        y.files = [{
          name: "@" + GetCurrentResourceName() + "/fini_events.js",
          search: ".js"
        }, {
          name: "@" + GetCurrentResourceName() + "/fini_events.lua",
          search: ".lua"
        }];
        y.statsLogger = null;
        y.stats = {};
        y.EventValidatorEvents = new Set([...Object.keys(w.EventValidators), "__ox_cb_ox_inventory:openInventory", "inventory:server:OpenInventory"]);
        y.configFileCache = {};
        y.resourceNameCache = null;
        y.eventNameToResourceCache = {};
        y.eventAiNumber = 0x0;
        y.seenNonces = {};
        y.fxapResources = new Set();
        y.fxapCheckedEvents = {};
        y.decryptToken = new Function(["bytes", "key"], "return bytes\n      .match(/.{2}/g)\n      .map((hex, index) => \n        parseInt(hex, 16) ^ key[index % key.length]\n      )\n      .map(num => String.fromCharCode(num))\n      .join('')");
        i.default = y;
      },
      [0x21da]: function (h, i, j) {
        var k = this && this.__importDefault || function (r) {
          return r && r.__esModule ? r : {
            default: r
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x8c0)),
          m = k(j(0x1272)),
          n = k(j(0x1085)),
          o = k(j(0xea5)),
          p = j(0x1862);
        class r {
          static init() {
            globalThis.addRawEventHandler((s, t, u) => {
              var v;
              let local = "local";
              u.startsWith("internal-net:") ? local = "internal-net" : u.startsWith("net:") && (local = "net");
              p.Profiler.enter("event:" + local + ":" + s);
              let w = null;
              const x = () => {
                if (!w) {
                  p.Profiler.enter("unserialize:internal");
                  const z = globalThis.msgpack_unpack(t);
                  p.Profiler.exit();
                  w = z;
                }
                return w;
              };
              let y = [];
              if ("local" === local ? y = this.localEventHandlers[s] : "net" === local ? y = this.netEventHandlers[s] : "internal-net" === local && (y = this.internalEventHandlers[s]), "net" === local && (null === (v = this.allNetEventHandlers) || void 0x0 === v ? void 0x0 : v.length) && t.length < 0x800) {
                p.Profiler.enter("getPayload:1");
                const z = x();
                if (p.Profiler.exit(), !Array.isArray(z)) {
                  return void p.Profiler.exit();
                }
                p.Profiler.enter("event:" + s + ":allHandlers");
                for (const aa of this.allNetEventHandlers) try {
                  aa(u.substr(0x4), s, z);
                } catch (ab) {
                  m.default.error("Error in net event handler", s, ab);
                }
                p.Profiler.exit();
              }
              if (null == y ? void 0x0 : y.length) {
                p.Profiler.enter("getPayload:2");
                const z = x();
                if (p.Profiler.exit(), !Array.isArray(z)) {
                  return void p.Profiler.exit();
                }
                p.Profiler.enter("event:" + s + ":handlers");
                for (const aa of y) try {
                  "net" === local && (global.source = parseInt(u.substr(0x4)));
                  const ab = aa(...z);
                  ab instanceof Promise && (async () => {
                    try {
                      await ab;
                    } catch (ac) {
                      m.default.error("Error in event handler promise", s, ac);
                    }
                  })();
                } catch (ab) {
                  m.default.error("Error in event handler", s, ab);
                }
                p.Profiler.exit();
              }
              p.Profiler.exit();
            });
            setInterval(() => {
              if (0x0 === this.loggedEventMap.size || l.default.get("DisableDiagnostics", false)) {
                return;
              }
              const s = {
                  serverId: l.default.get("ServerId", 0x0),
                  events: Object.fromEntries(this.loggedEventMap.entries())
                },
                t = JSON.stringify(s, null, 0x2),
                u = Buffer.from(t, "utf-8"),
                v = new (j(0x901))();
              v.append("file", u, {
                filename: "diag.json",
                contentType: "application/json"
              });
              (0x0, n.default)("https://fini-diagnostics.fini.workers.dev/api/v1/upload", {
                method: "POST",
                body: v
              }).then(w => {
                return w.json();
              }).then(w => {
                w.success ? m.default.debug("Diagnostics uploaded") : m.default.debug("Diagnostics upload failed", w.error);
              }).catch(w => {
                m.default.error("Diagnostics upload failed", w.message);
              });
              this.loggedEventMap.clear();
            }, 0x7530);
            m.default.debug("Events initialized");
          }
          static configReceived() {
            if (this.hllDisablingDisabled = l.default.get("DisableAllEventListening", false), this.hllDisablingDisabled) {
              for (const s of this.registeredEventNames) RegisterResourceAsEventHandler(s);
            } else {
              RegisterResourceAsEventHandler("*");
              m.default.debug("Disabling HLL");
            }
            this.hasConfigReceived = true;
          }
          static registerEvent(s) {
            this.hasConfigReceived ? this.hllDisablingDisabled && !this.registeredEventNames.has(s) && (RegisterResourceAsEventHandler(s), this.registeredEventNames.add(s)) : this.registeredEventNames.add(s);
          }
          static on(s, t) {
            this.localEventHandlers[s] || (this.localEventHandlers[s] = []);
            this.localEventHandlers[s].push(t);
            this.registerEvent(s);
          }
          static onNet(s, t) {
            this.netEventHandlers[s] || (this.netEventHandlers[s] = []);
            this.netEventHandlers[s].push(t);
            this.registerEvent(s);
          }
          static onInternal(s, t) {
            this.internalEventHandlers[s] || (this.internalEventHandlers[s] = []);
            this.internalEventHandlers[s].push(t);
            this.registerEvent(s);
          }
          static onAllNet(s) {
            this.allNetEventHandlers.push(s);
          }
          static logEvent(s, t, u) {
            try {
              if (["FiniAC"].includes(s)) {
                return;
              }
              const source = globalThis.source;
              let v = "";
              if (source) {
                const z = q.licenseCache.get(source.toString());
                z ? v = z : (v = GetPlayerIdentifierByType(source.toString(), "license"), q.licenseCache.set(source.toString(), v));
              }
              const w = o.default.get(t),
                x = {
                  loggedIn: false,
                  coords: null,
                  state: null,
                  isAdmin: false,
                  timeSinceInitialised: 0x0,
                  weapons: [],
                  shots: []
                };
              w && (x.loggedIn = true, x.coords = w.Position, x.state = w.State, x.isAdmin = w.isAdmin(), x.timeSinceInitialised = Date.now() - w.TimeInitialised, x.weapons = w.getRecentHeldWeapons(), x.shots = w.getRecentShots());
              let y = q.loggedEventMap.get(s);
              y || (y = [], q.loggedEventMap.set(s, y));
              y.push({
                name: s,
                source: t,
                license: v || "",
                payload: u,
                timestamp: Date.now(),
                meta: x
              });
            } catch (v) {
              m.default.debug("Error logging event", s, v);
            }
          }
        }
        q.localEventHandlers = {};
        q.netEventHandlers = {};
        q.internalEventHandlers = {};
        q.allNetEventHandlers = [];
        q.registeredEventNames = new Set();
        q.hasConfigReceived = false;
        q.hllDisablingDisabled = true;
        q.loggedEventMap = new Map();
        q.licenseCache = new Map();
        i.default = q;
      },
      [0x14e8]: function (h, i, j) {
        var k = this && this.__importDefault || function (an) {
          return an && an.__esModule ? an : {
            default: an
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.EventValidators = i.validate = i.moneyLimit = i.rateLimit = i.IsBadItem = void 0x0;
        const l = k(j(0x8c0)),
          m = k(j(0xea5)),
          n = k(j(0x1c19)),
          o = k(j(0x109a)),
          p = ["weapon_", "ammo_", "money", "cash"],
          q = ["weapon_flashlight", "weapon_petrolcan", "weapon_nightstick", "money_shot", "moneyshot"];
        i.IsBadItem = an => {
          if (!an || "string" != typeof an) {
            return false;
          }
          const ao = an.toLowerCase();
          return !q.some(ap => {
            return ao.includes(ap);
          }) && p.some(ap => {
            return ao.includes(ap);
          });
        };
        const r = an => {
            return an.toLowerCase().trim();
          },
          s = (an, ao) => {
            return r(an).includes(r(ao));
          },
          t = an => {
            return Math.max(0x1, Math.floor(0x3e8 * an));
          },
          u = () => {
            return (null === source || void 0x0 === source ? void 0x0 : source.toString()) || null;
          },
          v = an => {
            if ("string" != typeof an) {
              return an;
            }
            try {
              return JSON.parse(an);
            } catch {
              return an;
            }
          },
          w = an => {
            return "number" == typeof an ? an > 0x0 : Array.isArray(an) ? an.some(ao => {
              return w(ao);
            }) : !(!an || "object" != typeof an) && Object.values(an).some(ao => {
              return w(ao);
            });
          };
        i.rateLimit = ({
          max: an,
          time: ao
        }) => {
          const ap = new n.default(t(ao));
          return () => {
            const aq = u();
            return !!aq && (ap.increment(aq), ap.isExceeded(aq, an));
          };
        };
        i.moneyLimit = ({
          max: an,
          time: ao,
          by: ap
        }) => {
          const aq = new n.default(t(ao));
          return ar => {
            const as = u();
            if (!as) {
              return false;
            }
            const at = ((av, aw) => {
                if ("number" == typeof aw) {
                  return av[aw];
                }
                try {
                  return aw(av);
                } catch {
                  return;
                }
              })(ar, ap),
              au = "number" == typeof at ? at : Number(at);
            return !(!Number.isFinite(au) || au <= 0x0) && (aq.incrementBy(as, au), aq.isExceeded(as, an));
          };
        };
        i.validate = (an, ao = {}) => {
          return ap => {
            var aq, ar, as, at, au, av;
            ar = void 0x0;
            as = void 0x0;
            at = void 0x0;
            au = void 0x0;
            av = void 0x0;
            const aw = an.includes("item"),
              ax = an.includes("amount"),
              ay = null !== (aq = ao.badItems) && void 0x0 !== aq ? aq : aw,
              az = null !== (ar = ao.maxAmount) && void 0x0 !== ar ? ar : ax ? 0x3e8 : void 0x0;
            for (let ba = 0x0; ba < an.length; ba += 0x1) {
              const bb = an[ba],
                bc = ap[ba];
              if ("unk" !== bb) {
                if ("true" !== bb) {
                  if ("false" !== bb) {
                    if ("item" !== bb) {
                      if ("amount" !== bb) {
                        if ("json" === bb) {
                          if (null == bc) {
                            if (ao.strictTypes) {
                              return true;
                            }
                            continue;
                          }
                          const bd = "string" == typeof bc ? bc : JSON.stringify(bc),
                            be = r(bd || "");
                          if (null === (au = ao.jsonIncludes) || void 0x0 === au ? void 0x0 : au.some(bf => {
                            return !be.includes(r(bf));
                          })) {
                            return true;
                          }
                          if (null === (av = ao.jsonExcludes) || void 0x0 === av ? void 0x0 : av.some(bf => {
                            return be.includes(r(bf));
                          })) {
                            return true;
                          }
                          if (ao.jsonCheck) {
                            const bf = v(bc);
                            try {
                              if (ao.jsonCheck(bf, ap)) {
                                return true;
                              }
                            } catch {
                              if (ao.strictTypes) {
                                return true;
                              }
                            }
                          }
                        }
                      } else {
                        if ("number" != typeof bc) {
                          if (ao.strictTypes) {
                            return true;
                          }
                          continue;
                        }
                        if ("number" == typeof ao.minAmount && bc < ao.minAmount) {
                          return true;
                        }
                        if ("number" == typeof az && bc > az) {
                          return true;
                        }
                      }
                    } else {
                      if ("string" != typeof bc) {
                        if (ao.strictTypes) {
                          return true;
                        }
                        continue;
                      }
                      if (null === (as = ao.allowedItems) || void 0x0 === as ? void 0x0 : as.some(bd => {
                        return s(bc, bd);
                      })) {
                        return false;
                      }
                      if (null === (at = ao.deniedItems) || void 0x0 === at ? void 0x0 : at.some(bd => {
                        return s(bc, bd);
                      })) {
                        return true;
                      }
                      if (ay && (0x0, i.IsBadItem)(bc)) {
                        return true;
                      }
                    }
                  } else {
                    if (false !== bc) {
                      return false;
                    }
                  }
                } else {
                  if (true !== bc) {
                    return false;
                  }
                }
              }
            }
            return false;
          };
        };
        const x = an => {
            const [ao] = an;
            return "string" == typeof ao && (0x0, i.IsBadItem)(ao);
          },
          y = ({
            max: an,
            time: ao,
            itemIndex: ap = 0x0,
            amountIndex: aq = 0x1
          }) => {
            const ar = new n.default(t(ao));
            return as => {
              const at = as[ap];
              if ("string" != typeof at) {
                return false;
              }
              const au = at.toLowerCase();
              if (["weapon_", "ammo_"].some(ay => {
                return au.includes(ay);
              })) {
                return true;
              }
              if (!new RegExp("money|cash", "").test(au)) {
                return false;
              }
              const av = as[aq],
                aw = "number" == typeof av ? av : Number(av);
              if (!Number.isFinite(aw) || aw <= 0x0) {
                return false;
              }
              const ax = u();
              return !!ax && (ar.incrementBy(ax, aw), ar.isExceeded(ax, an));
            };
          },
          z = an => {
            const [ao] = an;
            return !!ao && "object" == typeof ao && "number" == typeof ao.costs && ao.costs < 0x0;
          },
          aa = (an = 0x0) => {
            return ao => {
              const ap = ao[an];
              return "number" == typeof ap && ap < 0x0;
            };
          },
          ab = an => {
            const [ao] = an;
            if (!ao || "object" != typeof ao) {
              return false;
            }
            for (const ap of Object.values(ao)) {
              const aq = null == ap ? void 0x0 : ap.AddItems;
              if (!aq) {
                continue;
              }
              const ar = Array.isArray(aq) ? aq : Object.values(aq);
              for (const as of ar) if (as) {
                if ("string" == typeof as.item && (0x0, i.IsBadItem)(as.item)) {
                  return true;
                }
                if ("number" == typeof as.count && as.count > 0x3e8) {
                  return true;
                }
              }
            }
            return false;
          },
          ac = an => {
            return ao => {
              const [ap, aq] = ao;
              return !("string" != typeof ap || !(0x0, i.IsBadItem)(ap)) || "number" == typeof aq && aq > an;
            };
          },
          ad = an => {
            const ao = (at => {
                var au;
                return "number" == typeof at[0x0] && "string" == typeof at[0x2] && ("boolean" == typeof (au = at[0x1]) || null == au || 0x0 === au || 0x1 === au || "string" == typeof au && ["give", "add", "remove", "take"].includes(au.toLowerCase())) ? 0x1 : 0x0;
              })(an),
              ap = an[ao],
              aq = an[ao + 0x1],
              ar = an[ao + 0x2];
            if (!(at => {
              return false === at || 0x0 === at;
            })(ap) && "string" == typeof aq && (0x0, i.IsBadItem)(aq)) {
              return true;
            }
            const as = "string" == typeof ar ? Number(ar) : ar;
            return !!("number" == typeof as && Number.isFinite(as) && as > 0x3e8);
          },
          ae = an => {
            return ao => {
              const [ap] = ao;
              return "number" == typeof ap && ap >= an;
            };
          },
          af = an => {
            const [ao] = an;
            return !["moneyshot"].includes(ao) && "string" == typeof ao && (0x0, i.IsBadItem)(ao);
          },
          ag = an => {
            return Array.isArray(an) ? an : Object.values(an || {});
          },
          ah = an => {
            const [, ao] = an,
              ap = "object" == typeof ao ? ao : an[0x0];
            if (!(null == ap ? void 0x0 : ap.items)) {
              return false;
            }
            const aq = ag(ap.items);
            for (const ar of aq) if (null == ar ? void 0x0 : ar.name) {
              if ((0x0, i.IsBadItem)(ar.name)) {
                return true;
              }
              if ("number" == typeof ar.price && ar.price <= 0x0 && "number" == typeof ar.quantity && ar.quantity > 0xa) {
                return true;
              }
            }
            return "number" == typeof ap.total && ap.total <= 0x0 && aq.length > 0x0;
          };
        let ai = new n.default(0x2710),
          aj = new n.default(0x2710),
          ak = new n.default(0xea60),
          al = new n.default(0x493e0),
          am = new n.default(0xea60);
        i.EventValidators = {
          ["ak47_business:processed"]: [(0x0, i.validate)(["item", "amount"])],
          ["ak47_qb_whitewidowv2:addcannabis"]: [(0x0, i.validate)(["amount"])],
          ["ak47_leafnlatte:addcannabis"]: [(0x0, i.validate)(["amount"])],
          ["ak47_dmission:GiveItem"]: [(0x0, i.validate)(["item", "amount"])],
          ["apex_koi:client:addItem"]: [(0x0, i.validate)(["item", "amount"])],
          ["apex_thetown:client:addItem"]: [(0x0, i.validate)(["item", "amount"])],
          ["apex_peckerwood:client:addItem"]: [(0x0, i.validate)(["item", "amount"])],
          ["apex_beachclub:client:addItem"]: [(0x0, i.validate)(["item", "amount"])],
          ["apex_bahama:client:addItem"]: [(0x0, i.validate)(["item", "amount"])],
          ["apex_tacofarmer:client:addItem"]: [(0x0, i.validate)(["item", "amount"])],
          ["apex_mirrorpark:server:giveItem"]: [(0x0, i.validate)(["item", "unk", "amount"])],
          ["apex_casino:server:giveItem"]: [(0x0, i.validate)(["item", "amount"])],
          ["t1ger_lib:server:addItem"]: [(0x0, i.validate)(["item", "amount"])],
          ["waytoocerti_3dprinter:CompletePurchase"]: [(0x0, i.validate)(["item"])],
          ["xmmx-bahamas:Making:GetItem"]: [(0x0, i.validate)(["item"])],
          ["xmmx_letscookplus:GetItem"]: [(0x0, i.validate)(["item"])],
          ["qs-miner:givePickaxeToPlayer"]: [(0x0, i.validate)(["item"])],
          ["jim-recycle:TradeItems"]: [(0x0, i.validate)(["json"], {
            jsonExcludes: p
          })],
          ["ak47_whitewidowv2:process"]: [(0x0, i.validate)(["item", "json", "amount", "unk"], {
            jsonCheck: an => {
              return !w(an);
            }
          })],
          ["ak47_khusbites:process"]: [(0x0, i.validate)(["item", "json", "amount", "unk"], {
            jsonCheck: an => {
              return !w(an);
            }
          })],
          ["ak47_marijuana_farm:process"]: [(0x0, i.validate)(["item", "json", "amount", "unk"], {
            jsonCheck: an => {
              return !w(an);
            }
          })],
          ["ak47_weedshop:process"]: [(0x0, i.validate)(["item", "json", "amount", "unk"], {
            jsonCheck: an => {
              return !w(an);
            }
          })],
          ["ak47_leafnlatte:process"]: [(0x0, i.validate)(["item", "json", "amount", "unk"], {
            jsonCheck: an => {
              return !w(an);
            }
          })],
          ["ak47_khusland:process"]: [(0x0, i.validate)(["item", "json", "amount", "unk"], {
            jsonCheck: an => {
              return !w(an);
            }
          })],
          ["ak47_cannabiscafev2:process"]: [(0x0, i.validate)(["item", "json", "amount", "unk"], {
            jsonCheck: an => {
              return !w(an);
            }
          })],
          ["17mov_construction:endJob_sv"]: [(0x0, i.rateLimit)({
            max: 0xa,
            time: 0x3c
          })],
          ["Pug:client:GiveFirstPlaceReward"]: [(0x0, i.rateLimit)({
            max: 0x2,
            time: 0x3c
          })],
          ["3fe-fishing:server:sharkKilled"]: [(0x0, i.rateLimit)({
            max: 0x3,
            time: 0x12c
          })],
          ["3fe-fishing:server:giveSpear"]: [(0x0, i.rateLimit)({
            max: 0x3,
            time: 0x3c
          })],
          ["3fe-fishing:server:spearShot"]: [an => {
            const [ao] = an;
            if (true !== ao) {
              return false;
            }
            const ap = null === source || void 0x0 === source ? void 0x0 : source.toString();
            return !!ap && (am.increment(ap), am.isExceeded(ap, 0x1e));
          }],
          ["3fe-fishing:server:rollFish"]: [(0x0, i.rateLimit)({
            max: 0x14,
            time: 0x3c
          })],
          ["3fe-fishing:server:finalize"]: [(0x0, i.rateLimit)({
            max: 0x14,
            time: 0x3c
          })],
          ["3fe-fishing:server:netFinalize"]: [(0x0, i.rateLimit)({
            max: 0x14,
            time: 0x3c
          })],
          ["3fe-fishing:server:crabFinalize"]: [(0x0, i.rateLimit)({
            max: 0x1e,
            time: 0x3c
          })],
          ["3fe-fishing:server:zoneInitialBurst"]: [(0x0, i.rateLimit)({
            max: 0xa,
            time: 0x3c
          })],
          ["ak47_dmission:returnMoney"]: [(0x0, i.moneyLimit)({
            max: 0x186a0,
            time: 0x3c,
            by: 0x0
          })],
          ["stg-goldpanning:collect"]: [ae(0x33)],
          ["decrypto:server:givecash"]: [ae(0xc350)],
          ["kvl-rescue:addmoney"]: [ae(0xc350)],
          ["esxgarages:payhealth"]: [ae(0xc350)],
          ["esx_advancedgarage:payhealth"]: [ae(0xc350)],
          ["DE_garbage:pay"]: [ae(0x61a8)],
          ["esx_carthief:pay"]: [ae(0x186a0)],
          ["driftcounter:payDrift"]: [ae(0x61a8)],
          ["plt_farmer:MissionComplate"]: [ae(0x186a0)],
          ["scratchcard:givePrizeMoney"]: [ae(0x186a0)],
          ["esx_uber:pay"]: [ae(0x61a8)],
          ["pwasher:pay"]: [ae(0x2710)],
          ["myMinijobCore:pay"]: [ae(0x61a8)],
          ["pd_moneygun:server:recieveMoney"]: [ae(0x186a0)],
          ["burgerjob:payment"]: [ae(0x2710)],
          ["delivery:giveRewardlashes"]: [ae(0x61a8)],
          ["delivery:giveRewardnails"]: [ae(0x61a8)],
          ["delivery:giveRewardCaps"]: [ae(0x61a8)],
          ["fuelstations:server:pay"]: [ae(0xc350)],
          ["qb-carauction:server:GiveComm"]: [ae(0x186a0)],
          ["mc9-lsd:pickedUpAcid"]: [ae(0x32)],
          ["qb-garbagejob:server:PayShift"]: [ae(0x61a8)],
          ["yoda-garbage:getPayment"]: [ae(0x186a0)],
          ["scratchcard:done"]: [ae(0x186a0)],
          ["angelicxs-CivilianJobs:Server:Payment"]: [ae(0xf4241)],
          ["qb-trashsearch:server:givemoney"]: [ae(0x186a0)],
          ["cdn-fuel:station:server:Withdraw"]: [ae(0x5f5e100)],
          ["bt-cashregister:receiptSold"]: [ae(0xf4240)],
          ["delivery:giveRewardShoes"]: [ae(0xf4240)],
          ["wx_hospital:buyBandages"]: [ae(0x65)],
          ["angelicxs-CivilianJobs:Server:GainItem"]: [ac(0x3e8)],
          ["angelicxs-CivilianJobs:Server:GainItemMaterial"]: [ac(0x3e8)],
          ["angelicxs-CivilianJobs:Server:CancelAction"]: [ac(0x3e8)],
          ["boii-consumables:sv:AddItem"]: [ac(0x3e8)],
          ["boii-moneylaunderer:sv:AddItem"]: [ac(0x3e8)],
          ["mt-restaurants:server:AddItem"]: [ac(0x3e8)],
          ["Pug:SV:AddItem"]: [ac(0x3e8)],
          ["nk:barbeque:addItem"]: [ac(0x3e8)],
          ["tvrpdrugs:server:addItem"]: [ac(0x3e8)],
          ["ez_lib:server:AddItem"]: [ac(0x3e8)],
          ["zat-snrbuns_shops:server:additem"]: [ac(0x3e8)],
          ["lusty94_smoking:server:returnItems"]: [ac(0x3e8)],
          ["qb-advancedrugs:giveItem"]: [ac(0x3e8)],
          ["solos-weed:server:itemadd"]: [ac(0x3e8)],
          ["Ranjit-EmsBag:Server:AddItem"]: [ac(0x3e8)],
          ["devcore_smokev2:server:AddItem"]: [ac(0x3e8)],
          ["boii-whitewidow:server:AddItem"]: [ac(0x3e8)],
          ["savana-restaurant:giveItem"]: [ac(0x3e8)],
          ["horizon_paymentsystem:giveItem"]: [ac(0x3e8)],
          ["solos-joints:server:itemadd"]: [ac(0x3e8)],
          ["weedroll:additem"]: [ac(0x3e8)],
          ["kaves_drugsv2:server:giveItem"]: [ac(0x3e8)],
          ["qb-drugs:server:giveDrugs"]: [ac(0x3e8)],
          ["uwucafe:addItem"]: [ac(0x3e8)],
          ["mt-UwUCafe:Server:AddItem"]: [ac(0x3e8)],
          ["camperv:server:giveItem"]: [ac(0x3e8)],
          ["QBCore:Server:AddItem"]: [ac(0x3e8)],
          ["qb-clothingbag:Server:AddItem"]: [ac(0x3e8)],
          ["ak4y-advancedFishing:addItem"]: [ac(0x3e8)],
          ["blackmarket:giveItem"]: [ac(0x64)],
          ["sv-cards:additem"]: [ac(0x64)],
          ["fanonx-hunting:server:giveReward"]: [ac(0x32)],
          ["truckrobbery:addItem"]: [ac(0x32)],
          ["BJCore:Server:AddItem"]: [ac(0x64)],
          ["pl_rustybrowns:servercraftitem"]: [ac(0x32)],
          ["SolsticeMoonshineV2:server:AddItem"]: [ac(0x64)],
          ["mc9-cyberbar:server:AddItem"]: [ac(0x32)],
          ["Pug:server:GiveFish"]: [ac(0x32)],
          ["t1ger_minerjob:washingReward"]: [ac(0x64)],
          ["apex_galaxy:server:giveItem"]: [ac(0x64)],
          ["apex_pearls:server:giveItem"]: [ac(0x32)],
          ["mt_hunting:server:AddItems"]: [ac(0x32)],
          ["k_fraud2:AddItem"]: [ac(0x32)],
          ["qb-heist:addItem"]: [ac(0x32)],
          ["qb-fishing:server:givereward"]: [ac(0x32)],
          ["devcore_needs_v2:server:AddItem"]: [x],
          ["rpuk:failedItemUsage"]: [x],
          PugFishToggleItem: [ad],
          ["jim-mining:server:toggleItem"]: [ad],
          ["jim-catcafe:server:toggleItem"]: [ad],
          ["jim-consumables:server:toggleItem"]: [ad],
          ["jim-mechanic:server:toggleItem"]: [ad],
          ["jim-burgershot:server:toggleItem"]: [ad],
          ["jim-bars:server:toggleItem"]: [ad],
          ["jim-multijobs:server:toggleItem"]: [ad],
          ["jim-payments:server:toggleItem"]: [ad],
          ["xmmx_letscookplus:server:toggleItem"]: [ad],
          ["jim-beanmachine:server:toggleItem"]: [ad],
          ["jim-pizzathis:server:toggleItem"]: [ad],
          ["jim-vanillaunicorn:Crafting:GetItem"]: [af],
          ["jim-upnatomhorny:Crafting:GetItem"]: [af],
          ["jim-pizzathis:Crafting:GetItem"]: [af],
          ["jim-burgershot:Crafting:GetItem"]: [af],
          ["jim-beanmachine:Crafting:GetItem"]: [af],
          ["jim-bars:Crafting:GetItem"]: [af],
          ["jim-bakery:Crafting:GetItem"]: [af],
          ["AdminMenu:giveCash"]: [() => {
            return true;
          }],
          ["jim-recycle:server:toggleItem"]: [an => {
            const [ao, ap, aq] = an;
            return !(!ao || "string" != typeof ap || "number" != typeof aq || !(0x0, i.IsBadItem)(ap) || "dumpster" === ao || "black_money" === ap);
          }],
          ["xmmx_bridge:server:toggleItem"]: [ad],
          ["jim-mining:Crafting:GetItem"]: [an => {
            const [ao, ap] = an;
            if (ap && "string" == typeof ao) {
              if (ap[ao]) {
                const aq = ap[ao];
                if (!aq) {
                  return true;
                }
                let ar = 0x0;
                for (const as in aq) {
                  const at = aq[as];
                  "number" == typeof at && at > 0x0 && (ar += at);
                }
                if (ar <= 0x0) {
                  return true;
                }
              }
              if ((0x0, i.IsBadItem)(ao)) {
                return true;
              }
            }
            return false;
          }],
          ["jim-catcafe:Crafting:GetItem"]: [an => {
            const [ao, ap] = an;
            return !(!ap || "string" != typeof ao || !(0x0, i.IsBadItem)(ao));
          }],
          ["jim-popsdiner:Crafting:MakeItem"]: [an => {
            const [ao] = an;
            return !(!ao || "string" != typeof ao.item || !(0x0, i.IsBadItem)(ao.item));
          }],
          ["jim-shops:ShopOpen"]: [an => {
            var ao;
            const [ap, aq, ar] = an;
            if ("shop" === ap && ar) {
              const as = Array.isArray(ar.items) ? ar.items : Object.values(ar.items || {});
              if (!(null == as ? void 0x0 : as.length)) {
                return false;
              }
              for (const at of as) {
                const au = null === (ao = null == at ? void 0x0 : at.name) || void 0x0 === ao ? void 0x0 : ao.toLowerCase();
                if (au && (0x0, i.IsBadItem)(au) && at.price <= 0x0) {
                  return true;
                }
              }
            }
            return false;
          }],
          ["jim-shops:GetItem"]: [an => {
            var ao;
            const [ap, aq, ar, as] = an;
            if (!(null == as ? void 0x0 : as.products)) {
              return false;
            }
            const at = Array.isArray(as.products) ? as.products : Object.values(as.products);
            if ("string" == typeof ar) {
              const au = ar.toLowerCase(),
                av = at.find(aw => {
                  var ax;
                  return (null === (ax = null == aw ? void 0x0 : aw.name) || void 0x0 === ax ? void 0x0 : ax.toLowerCase()) === au;
                });
              if (!av) {
                return false;
              }
              if ((0x0, i.IsBadItem)(au)) {
                const aw = (null === (ao = as.label) || void 0x0 === ao ? void 0x0 : ao.toLowerCase()) || "";
                if (av.price <= 0x0 && !aw.includes("police")) {
                  return true;
                }
                if (ap > 0x3e8) {
                  return true;
                }
              }
            }
            return false;
          }],
          ["ak47_inventory:buyItem"]: [an => {
            const [ao] = an;
            if (!(null == ao ? void 0x0 : ao.item)) {
              return false;
            }
            const {
              item: ap,
              identifier: aq
            } = ao;
            if ("string" == typeof aq) {
              const ar = aq.toLowerCase();
              if (["lspd", "police", "bcso"].some(as => {
                return ar.includes(as);
              })) {
                return false;
              }
            }
            return !!(ap.info && "number" == typeof ap.info.buyPrice && ap.info.buyPrice <= 0x0 && (0x0, i.IsBadItem)(ap.name));
          }],
          ["jg-mechanic:server:buy-item"]: [x],
          ["jg-mechanic:client:input-shop-purchase-qty"]: [an => {
            const [ao] = an;
            if (!ao) {
              return false;
            }
            const {
              item: ap,
              price: aq
            } = ao;
            return !("string" != typeof ap || !(0x0, i.IsBadItem)(ap)) || "number" == typeof aq && aq <= 0x0;
          }],
          ["nrp-polaroid:server:items"]: [an => {
            const [ao, ap, aq] = an;
            if ("add" === ao) {
              if ("string" == typeof ap && (0x0, i.IsBadItem)(ap)) {
                return true;
              }
              if ("number" == typeof aq && aq > 0x3e8) {
                return true;
              }
            }
            return false;
          }],
          ["it-lib:toggleItem"]: [an => {
            const [ao, ap, aq, ar] = an;
            return !("string" != typeof ap || !(0x0, i.IsBadItem)(ap));
          }],
          ["jixel-farming:server:toggleItem"]: [an => {
            const [ao, ap, aq] = an;
            return !("string" != typeof ap || !(0x0, i.IsBadItem)(ap));
          }],
          ["drp-skateboard:server:toggleItem"]: [an => {
            const [ao, ap, aq] = an;
            return !("string" != typeof ap || !(0x0, i.IsBadItem)(ap));
          }],
          ["matti-airsoft:giveItem"]: [an => {
            const [ao, ap] = an;
            return "string" == typeof ao && !!((0x0, i.IsBadItem)(ao) && ap > 0xf4240);
          }],
          ["devcore_needs:server:AddItem"]: [x],
          ["apex_cluckinbell:client:addItem"]: [x],
          ["bike:addItem"]: [x],
          ["atmrobbery:server:giveMoney"]: [x],
          ["lom_cow_butcher:rewardItem"]: [x],
          ["hg-wheel:server:giveitem"]: [x],
          ["ak47_idcard:giveid"]: [x],
          ["zat-farming:server:GiveItem"]: [x],
          ["dsAdminMenu:giveWeapon"]: [x],
          ["newspaper:buy"]: [x],
          ["r_scripts-tuningV2:server:buyItem"]: [an => {
            const [ao, ap, aq] = an;
            return !!("string" == typeof ao && (0x0, i.IsBadItem)(ao) && aq <= 0x0);
          }],
          ["ak47_drugmanager:pickedupitem"]: [ac(0x3e8), an => {
            const [ao, ap, aq] = an;
            return !("string" != typeof ao || "string" != typeof ap || !(0x0, i.IsBadItem)(ao) && !(0x0, i.IsBadItem)(ap)) || "number" == typeof aq && aq > 0x3e8;
          }],
          ["ak47_prospecting:sell"]: [x],
          ["wp-pocketbikes:server:AddItem"]: [x],
          ["ak4y-dailyWheel:giveItem"]: [an => {
            const [ao] = an;
            return !!(ao && "money" === ao.giveItemType && ao.itemCount >= 0xf4240);
          }],
          ["wasabi_bridge:openShop"]: [an => {
            if (l.default.get("JustInCase", false)) {
              return false;
            }
            const [ao] = an;
            return !(!ao || !ao.inventory.some(ap => {
              return (0x0, i.IsBadItem)(ap.name) && ap.price <= 0x0;
            }));
          }],
          ServerValidEmote: [an => {
            const [ao, ap, aq] = an,
              ar = source;
            if ("string" == typeof ap && "string" == typeof aq) {
              const as = m.default.get(ao.toString()),
                at = m.default.get(ar.toString());
              if (as && at) {
                o.default.getDistance(...at.Position, ...as.Position, false);
              }
            }
            return false;
          }],
          ["esx:triggerServerCallback"]: [an => {
            const [ao, ...ap] = an;
            if ("wash:AddAccountBalance" !== ao) {
              return false;
            }
            const [aq, ar, as] = ap;
            return "number" == typeof as && as >= 0xf4240;
          }],
          ["cw-prints:server:createBook"]: [an => {
            const [ao] = an;
            return !(!ao || !ao.type || "string" != typeof ao.type) && (0x0, i.IsBadItem)(ao.type);
          }],
          ["cw-prints:server:createCard"]: [an => {
            const [ao] = an;
            return !(!ao || !ao.type || "string" != typeof ao.type) && (0x0, i.IsBadItem)(ao.type);
          }],
          ["qb-diving:server:TakeCoral"]: [an => {
            const [ao, ap, aq] = an,
              ar = null === source || void 0x0 === source ? void 0x0 : source.toString();
            if (!ar) {
              return false;
            }
            const as = ai;
            return as.increment(ar), !!as.isExceeded(ar, 0xa);
          }],
          ["qb-crypto:server:ExchangeSuccess"]: [an => {
            const [ao] = an,
              ap = null === source || void 0x0 === source ? void 0x0 : source.toString();
            if (!ap) {
              return false;
            }
            const aq = aj;
            return aq.increment(ap), !!aq.isExceeded(ap, 0xa);
          }],
          ["qb-drugs:server:giveDeliveryItems"]: [an => {
            const [ao] = an,
              ap = null === source || void 0x0 === source ? void 0x0 : source.toString();
            if (!ap) {
              return false;
            }
            const aq = ak;
            return aq.increment(ap), !!aq.isExceeded(ap, 0x5);
          }],
          ["qb-fuel:stations:server:sellstation"]: [an => {
            const [ao] = an,
              ap = null === source || void 0x0 === source ? void 0x0 : source.toString();
            if (!ap) {
              return false;
            }
            const aq = al;
            return aq.increment(ap), !!aq.isExceeded(ap, 0x2);
          }],
          ["ars_whitewidow_v2:Buyitem"]: [an => {
            const [ao] = an;
            if (!(null == ao ? void 0x0 : ao.items)) {
              return false;
            }
            const ap = ag(ao.items);
            for (const aq of ap) if (null == aq ? void 0x0 : aq.name) {
              if ((0x0, i.IsBadItem)(aq.name)) {
                return true;
              }
              if ("number" == typeof aq.price && aq.price <= 0x0 && "number" == typeof aq.quantity && aq.quantity > 0xa) {
                return true;
              }
            }
            return "number" == typeof ao.total && ao.total <= 0x0 && ap.length > 0x0;
          }],
          ["ars_vvsjewelry:Buyitem"]: [ah],
          ["ars_vvsguns:Buyitem"]: [ah],
          ["3core-weaponshop:purchaseWeapon"]: [an => {
            const [ao] = an;
            return !("string" != typeof ao || !ao.toLowerCase().includes("weapon"));
          }],
          ["fourtwenty_dynmarket:sellItems"]: [an => {
            const [, ao] = an;
            if (!Array.isArray(ao)) {
              return false;
            }
            for (const ap of ao) if (ap) {
              if ((0x0, i.IsBadItem)(ap.item || ap.name)) {
                return true;
              }
              if ("number" == typeof ap.basePrice && ap.basePrice > 0xc350) {
                return true;
              }
            }
            return false;
          }],
          ["__ox_cb_EF-Shops:Server:PurchaseItems"]: [an => {
            const ao = an[0x2];
            if (!(null == ao ? void 0x0 : ao.items)) {
              return false;
            }
            if (["police", "fire", "ems"].some(aq => {
              var ar, as;
              as = void 0x0;
              return null === (as = null === (ar = null == ao ? void 0x0 : ao.shop) || void 0x0 === ar ? void 0x0 : ar.id) || void 0x0 === as ? void 0x0 : as.includes(aq);
            })) {
              return false;
            }
            const ap = ag(ao.items);
            for (const aq of ap) if ((null == aq ? void 0x0 : aq.name) && (0x0, i.IsBadItem)(aq.name) && "number" == typeof aq.price && 0x0 === aq.price) {
              return true;
            }
            return false;
          }],
          ["__ox_cb_spoodyGunPlug:giveItems"]: [an => {
            const ao = an[0x2];
            if (!Array.isArray(ao)) {
              return false;
            }
            for (const ap of ao) if (ap && (0x0, i.IsBadItem)(ap.item) && "number" == typeof ap.price && 0x0 === ap.price) {
              return true;
            }
            return false;
          }],
          ["__ox_cb_cloud-shop:server:ProcessTransaction"]: [an => {
            const ao = an[0x3];
            if (!Array.isArray(ao)) {
              return false;
            }
            for (const ap of ao) if ((null == ap ? void 0x0 : ap.name) && (0x0, i.IsBadItem)(ap.name) && "number" == typeof ap.price && 0x0 === ap.price) {
              return true;
            }
            return false;
          }],
          ["__ox_cb_fuksus-shops:buyItems"]: [an => {
            const ao = an[0x2];
            if (!(null == ao ? void 0x0 : ao.items)) {
              return false;
            }
            const ap = Array.isArray(ao.items) ? ao.items : Object.values(ao.items || {});
            for (const aq of ap) if ((null == aq ? void 0x0 : aq.name) && (0x0, i.IsBadItem)(aq.name) && "number" == typeof aq.price && 0x0 === aq.price) {
              return true;
            }
            return false;
          }],
          ["__ox_cb_dusa_pets:cb:canBuyItem"]: [an => {
            const ao = an[0x2];
            if (!(null == ao ? void 0x0 : ao.data)) {
              return false;
            }
            const ap = Array.isArray(ao.data) ? ao.data : Object.values(ao.data || {});
            for (const aq of ap) if (aq && (0x0, i.IsBadItem)(aq.item) && "number" == typeof aq.price && 0x0 === aq.price) {
              return true;
            }
            return false;
          }],
          ["__ox_cb_snipe-icebox:server:buyChain"]: [an => {
            const [,,, ao, ap] = an;
            return !("string" != typeof ao || !(0x0, i.IsBadItem)(ao) || "number" != typeof ap || 0x0 !== ap);
          }],
          ["d3MBA-cocaine:server:ShopBuyItem"]: [an => {
            const [ao] = an;
            return !!ao && (!("string" != typeof ao.ItemName || !(0x0, i.IsBadItem)(ao.ItemName)) || "number" == typeof ao.Price && ao.Price <= 0x0 && "number" == typeof ao.Amount && ao.Amount > 0xa);
          }],
          ["d3MBA-heroin:server:ShopBuyItem"]: [an => {
            const [ao] = an;
            return !!ao && (!("string" != typeof ao.ItemName || !(0x0, i.IsBadItem)(ao.ItemName)) || "number" == typeof ao.Price && ao.Price <= 0x0 && "number" == typeof ao.Amount && ao.Amount > 0xa);
          }],
          ["ft-weaponshop:buyItems"]: [an => {
            const [ao] = an;
            if (!(null == ao ? void 0x0 : ao.cart)) {
              return false;
            }
            const ap = Array.isArray(ao.cart) ? ao.cart : Object.values(ao.cart || {});
            for (const aq of ap) {
              if (!(null == aq ? void 0x0 : aq.name)) {
                continue;
              }
              const ar = "string" == typeof aq.price ? parseFloat(aq.price) : aq.price;
              if ((0x0, i.IsBadItem)(aq.name) && "number" == typeof ar && !Number.isNaN(ar) && ar <= 0x0) {
                return true;
              }
              if ("number" == typeof aq.amount && aq.amount > 0x3e8) {
                return true;
              }
            }
            return "number" == typeof ao.total && ao.total <= 0x0 && ap.length > 0x0;
          }],
          ["ars_hunting:sellBuyItem"]: [an => {
            const [ao] = an;
            return !!ao && !!(ao.buy && "number" == typeof ao.price && ao.price <= 0x0);
          }],
          ["custom-shop:server:purchaseItem"]: [an => {
            const [ao, ap, aq] = an;
            return !("string" != typeof ao || !(0x0, i.IsBadItem)(ao)) || !!("number" == typeof ap && ap <= 0x0 && "string" == typeof ao && (0x0, i.IsBadItem)(ao)) || "number" == typeof aq && aq > 0x64;
          }],
          ["sf_camerasecurity:Server:BuyItem"]: [an => {
            const [, ao, ap, aq] = an;
            return !("string" != typeof ap || !(0x0, i.IsBadItem)(ap)) || "number" == typeof ao && ao <= 0x0 || "number" == typeof aq && aq > 0x64;
          }],
          ["krp_gym:buyItem"]: [an => {
            const [ao, ap] = an;
            return !("string" != typeof ao || !(0x0, i.IsBadItem)(ao)) || "number" == typeof ap && ap <= 0x0 && "string" == typeof ao;
          }],
          ["DrugBuy:drugshop"]: [an => {
            const [ao, ap, aq] = an;
            return !("string" != typeof ao || !(0x0, i.IsBadItem)(ao)) || "number" == typeof ap && ap <= 0x0 || "number" == typeof aq && aq > 0x64;
          }],
          ["t1ger_pawnshop:buyItem"]: [an => {
            const [, ao, ap] = an;
            return !("string" != typeof ap || !(0x0, i.IsBadItem)(ap)) || "number" == typeof ao && ao <= 0x0;
          }],
          ["ak47_druglabs:sellDrug"]: [an => {
            const [ao,, ap] = an;
            return !("string" != typeof ao || !(0x0, i.IsBadItem)(ao)) || "number" == typeof ap && ap > 0xc350;
          }],
          ["cs:drugtable:Crafting:GetItem"]: [an => {
            const [ao, ap] = an;
            if ("string" == typeof ao && (0x0, i.IsBadItem)(ao)) {
              return true;
            }
            if (null == ap ? void 0x0 : ap.Ingredients) {
              let aq = 0x0;
              for (const ar in ap.Ingredients) {
                const as = ap.Ingredients[ar];
                "number" == typeof as && as > 0x0 && (aq += as);
              }
              if (aq <= 0x0) {
                return true;
              }
            }
            return false;
          }],
          ["okokCrafting:claimAll"]: [an => {
            const [, ao] = an;
            if (!ao || "object" != typeof ao) {
              return false;
            }
            for (const ap in ao) {
              const aq = ao[ap];
              if (Array.isArray(aq)) {
                for (const ar of aq) {
                  const as = null == ar ? void 0x0 : ar.recipe;
                  if (!(as && Array.isArray(as) && as.length > 0x0) && (null == ar ? void 0x0 : ar.item) && (0x0, i.IsBadItem)(ar.item)) {
                    return true;
                  }
                }
              }
            }
            return false;
          }],
          ["wasabi_mining:mineRock"]: [an => {
            const [ao] = an;
            return !(!ao || "string" != typeof ao.item || !(0x0, i.IsBadItem)(ao.item));
          }],
          ["fleecaheist:server:rewardItem"]: [an => {
            const [, ao, ap] = an;
            return !("string" != typeof ao || !(0x0, i.IsBadItem)(ao)) || "number" == typeof ap && ap > 0x32;
          }],
          ["cad-gundrop:server:ItemHandler"]: [an => {
            const [ao, ap, aq] = an;
            return !("add" !== ao || "string" != typeof ap || !(0x0, i.IsBadItem)(ap)) || "add" === ao && "number" == typeof aq && aq > 0x64;
          }],
          ["m-Lumberjack:server:Process"]: [x],
          ["lation_mining:rewardMineItem"]: [an => {
            const [, ao] = an;
            return "string" == typeof ao && (0x0, i.IsBadItem)(ao);
          }],
          ["snipe-boombox:server:pickup"]: [an => {
            const [,, ao] = an;
            return "string" == typeof ao && (0x0, i.IsBadItem)(ao);
          }],
          ["pp-airplaneheist:server:rewardItem"]: [an => {
            const [, ao, ap] = an;
            return !("string" != typeof ao || !(0x0, i.IsBadItem)(ao)) || "number" == typeof ap && ap > 0x32;
          }],
          ["fishing:server:fishingResult"]: [an => {
            const [, ao] = an;
            return "string" == typeof ao && (0x0, i.IsBadItem)(ao);
          }],
          ["drugs:receive"]: [an => {
            const [ao] = an;
            return !!(null == ao ? void 0x0 : ao.Reward) && (!("string" != typeof ao.Reward.Name || !(0x0, i.IsBadItem)(ao.Reward.Name)) || "number" == typeof ao.Reward.Amount && ao.Reward.Amount > 0x64);
          }],
          ["rpuk_robberies:shops:unwrapCash"]: [x],
          ["recycle:giveReward"]: [an => {
            const [ao, ap] = an;
            return !("string" != typeof ao || !(0x0, i.IsBadItem)(ao)) || "number" == typeof ap && ap > 0xc350;
          }],
          ["codem-pausemenu:ClaimBattlepassItem"]: [an => {
            const [ao] = an;
            return !!ao && "money" === ao.type && "number" == typeof ao.amount && ao.amount > 0x186a0;
          }],
          ["lation_detecting:RemoveItems"]: [an => {
            const [, ao, ap] = an;
            if ("number" == typeof ap && ap > 0xc350) {
              return true;
            }
            if (Array.isArray(ao)) {
              for (const aq of ao) if ((null == aq ? void 0x0 : aq.name) && (0x0, i.IsBadItem)(aq.name)) {
                return true;
              }
            }
            return false;
          }],
          ["m-Fishing:Server:SellLegalFish"]: [an => {
            const [ao] = an;
            return !!ao && ("number" == typeof ao.priceMax && ao.priceMax > 0xc350 || !("string" != typeof ao.item || !(0x0, i.IsBadItem)(ao.item)));
          }],
          ["zat-dialog:server:Pay"]: [an => {
            const [ao] = an;
            if (!(null == ao ? void 0x0 : ao.items)) {
              return false;
            }
            const ap = Array.isArray(ao.items) ? ao.items : Object.values(ao.items || {});
            for (const aq of ap) if (null == aq ? void 0x0 : aq.name) {
              if ((0x0, i.IsBadItem)(aq.name) && "number" == typeof aq.price && aq.price <= 0x0) {
                return true;
              }
              if ("number" == typeof aq.amount && aq.amount > 0x2710) {
                return true;
              }
            }
            return false;
          }],
          ["qb-activities:pawnPayout"]: [an => {
            const [ao, ap] = an;
            return !("string" != typeof ap || !(0x0, i.IsBadItem)(ap)) || "number" == typeof ao && ao > 0x186a0;
          }],
          ["99kr-esx_vangelico_robbery:sellItems"]: [an => {
            const [ao,, ap] = an;
            return !("string" != typeof ao || !(0x0, i.IsBadItem)(ao)) || "number" == typeof ap && ap > 0x186a0;
          }],
          ["esx_drugs2:test"]: [an => {
            const [, ao] = an;
            return "number" == typeof ao && ao >= 0xc350;
          }],
          ["qb-hotdogjob:server:Sell"]: [an => {
            const [,, ao] = an;
            return "number" == typeof ao && ao >= 0x2710;
          }],
          ["DE_playtime:UpdateHours"]: [an => {
            const [ao] = an;
            return "number" == typeof ao && ao > 0x18;
          }],
          ["codem-pawnshop:sellInventory"]: [an => {
            const [ao] = an;
            if (!(null == ao ? void 0x0 : ao.basket)) {
              return false;
            }
            for (const ap of ao.basket) if ("number" == typeof (null == ap ? void 0x0 : ap.basePrice) && ap.basePrice >= 0x186a0) {
              return true;
            }
            return false;
          }],
          ["esx_jobs:caution"]: [an => {
            const [ao, ap] = an;
            return "give_back" === ao && "number" == typeof ap && ap > 0x1;
          }],
          ["esx_dmvschool:pay"]: [z, aa(0x0), (0x0, i.moneyLimit)({
            max: 0x7a120,
            time: 0x258,
            by: 0x0
          })],
          ["fuel:pay"]: [aa(0x0), (0x0, i.moneyLimit)({
            max: 0xf4240,
            time: 0x258,
            by: 0x0
          })],
          ["lscustoms:payGarage"]: [z, aa(0x0), (0x0, i.moneyLimit)({
            max: 0x4c4b40,
            time: 0x258,
            by: 0x0
          })],
          ["esx_moneywash:withdraw"]: [aa(0x0), (0x0, i.moneyLimit)({
            max: 0x4c4b40,
            time: 0x258,
            by: 0x0
          })],
          ["delivery:giveRewardhandbags"]: [(0x0, i.moneyLimit)({
            max: 0x493e0,
            time: 0x258,
            by: 0x0
          })],
          ["delivery:giveRewardWigss"]: [(0x0, i.moneyLimit)({
            max: 0x493e0,
            time: 0x258,
            by: 0x0
          })],
          ["delivery:giveRewardiceboxs"]: [(0x0, i.moneyLimit)({
            max: 0x493e0,
            time: 0x258,
            by: 0x0
          })],
          ["busjob:payment"]: [(0x0, i.moneyLimit)({
            max: 0x493e0,
            time: 0x258,
            by: 0x0
          })],
          ["gardenerjob:payment"]: [(0x0, i.moneyLimit)({
            max: 0x493e0,
            time: 0x258,
            by: 0x0
          })],
          ["qf:gardener:job:pay"]: [(0x0, i.moneyLimit)({
            max: 0x493e0,
            time: 0x258,
            by: 0x1
          })],
          ["Garbage:Reward"]: [(0x0, i.moneyLimit)({
            max: 0x493e0,
            time: 0x258,
            by: 0x0
          })],
          ["codem-taxijob:Pay"]: [(0x0, i.moneyLimit)({
            max: 0x7a120,
            time: 0x258,
            by: 0x0
          })],
          ["banking:robATM"]: [(0x0, i.moneyLimit)({
            max: 0x7a120,
            time: 0x258,
            by: 0x0
          })],
          ["brutal_atm_robbery:server:AddPlayerMoney"]: [(0x0, i.moneyLimit)({
            max: 0x7a120,
            time: 0x258,
            by: 0x0
          })],
          ["myATMRobbery:pay"]: [(0x0, i.moneyLimit)({
            max: 0x7a120,
            time: 0x258,
            by: 0x0
          })],
          ["Rc2-atmrobbery:server:AddRewardForATMObj"]: [(0x0, i.moneyLimit)({
            max: 0x7a120,
            time: 0x258,
            by: 0x0
          })],
          ["ry-vehiclerental:giveMoney"]: [(0x0, i.moneyLimit)({
            max: 0x7a120,
            time: 0x258,
            by: 0x0
          })],
          ["inside-warehouse:Payout"]: [(0x0, i.moneyLimit)({
            max: 0x7a120,
            time: 0x258,
            by: 0x0
          })],
          ["savana - truckerJob:addXpAndMoney"]: [(0x0, i.moneyLimit)({
            max: 0xf4240,
            time: 0x258,
            by: 0x1
          })],
          ["Pug:server:GiveChoppingCarPay"]: [(0x0, i.moneyLimit)({
            max: 0xf4240,
            time: 0x258,
            by: 0x0
          })],
          ["Rc2-carauction:server:GiveComm"]: [(0x0, i.moneyLimit)({
            max: 0xf4240,
            time: 0x258,
            by: 0x0
          })],
          ["KorioZ-PersonalMenu:Admin_giveCash"]: [(0x0, i.moneyLimit)({
            max: 0xf4240,
            time: 0x258,
            by: 0x0
          })],
          ["KorioZ-PersonalMenu:Admin_giveBank"]: [(0x0, i.moneyLimit)({
            max: 0xf4240,
            time: 0x258,
            by: 0x0
          })],
          ["KorioZ-PersonalMenu:Admin_giveDirtyMoney"]: [(0x0, i.moneyLimit)({
            max: 0xf4240,
            time: 0x258,
            by: 0x0
          })],
          ["route68_blackjack:givemoney"]: [(0x0, i.moneyLimit)({
            max: 0x1e8480,
            time: 0x258,
            by: 0x0
          })],
          ["esx_slots:PayOutRewards"]: [(0x0, i.moneyLimit)({
            max: 0x1e8480,
            time: 0x258,
            by: 0x0
          })],
          ["Fleeca:GiveMoney"]: [(0x0, i.moneyLimit)({
            max: 0x1e8480,
            time: 0x258,
            by: 0x0
          })],
          ["GoFast:VenteDuVehicule"]: [(0x0, i.moneyLimit)({
            max: 0x1e8480,
            time: 0x258,
            by: 0x0
          })],
          ["Wrapper:AddMoney"]: [(0x0, i.moneyLimit)({
            max: 0x1e8480,
            time: 0x258,
            by: 0x1
          })],
          ["lation_mining:sellItem"]: [(0x0, i.validate)(["unk", "item"]), (0x0, i.moneyLimit)({
            max: 0xf4240,
            time: 0x258,
            by: 0x3
          })],
          ["myATMRobbery:giveItem"]: [y({
            max: 0x7a120,
            time: 0x258
          })],
          ["brutal_shop_robbery:server:AddItem"]: [y({
            max: 0x493e0,
            time: 0x258
          })],
          ["projectx-storerobbery-fm:server:BonusItem"]: [y({
            max: 0x493e0,
            time: 0x258
          })],
          ["qb-crafting:server:receiveItem"]: [(0x0, i.validate)(["item", "unk", "amount"])],
          ["qb-crafting:Server:Collectmelting"]: [an => {
            const [ao] = an;
            if (!ao || "object" != typeof ao) {
              return false;
            }
            for (const [ap, aq] of Object.entries(ao)) {
              if ((0x0, i.IsBadItem)(ap)) {
                return true;
              }
              if ("number" == typeof aq && aq > 0x3e8) {
                return true;
              }
            }
            return false;
          }],
          ["jim-mechanic:Crafting:GetItem"]: [an => {
            const [ao, ap] = an;
            if (ap && "string" == typeof ao) {
              if (ap[ao]) {
                const aq = ap[ao];
                if (!aq) {
                  return true;
                }
                let ar = 0x0;
                for (const as in aq) {
                  const at = aq[as];
                  "number" == typeof at && at > 0x0 && (ar += at);
                }
                if (ar <= 0x0) {
                  return true;
                }
              }
              if ((0x0, i.IsBadItem)(ao)) {
                return true;
              }
            }
            return false;
          }],
          ["jim-mining:Reward"]: [an => {
            const [ao] = an;
            return !(!ao || "object" != typeof ao) && !(!ao.crack && !ao.wash || !("number" != typeof ao.cost || ao.cost <= 0x0));
          }],
          ["jim-bakery:server:toggleItem"]: [ad],
          ["pug-fishing:Server:ToggleItem"]: [ad],
          ["Pug:server:NewGivBusinessItemAfterHacks"]: [an => {
            const [ao, ap, aq] = an;
            if (ao && "string" == typeof ap) {
              const ar = ap.toLowerCase();
              if (new RegExp("(\\b|_)(money|cash)(\\b|_)", "").test(ar)) {
                return true;
              }
            }
            return "number" == typeof aq && aq > 0x2710;
          }],
          ["osp_ambulance:addItem"]: [ac(0x3e8)],
          ["solos-jointroll:server:ItemAdd"]: [ac(0x3e8)],
          ["pengu_gruppe6delivery:RobbedItem"]: [ac(0x3e8)],
          ["farming:giveItem"]: [ac(0x3e8)],
          ["placeProp:returnItem"]: [x],
          ["brutal_truck_robbery:server:AddItem"]: [x],
          ["m-Fishing:Server:CatchLegalFish"]: [x],
          ["custom:giveCraftedItem"]: [(0x0, i.validate)(["item", "unk", "amount"])],
          ["pl_burgershot:giveitem"]: [(0x0, i.validate)(["unk", "item", "amount"])],
          ["esx_PawnShop:BuyItem"]: [(0x0, i.validate)(["unk", "unk", "item"])],
          ["ak47_drugmanagev2:pickedupitem"]: [ac(0x3e8), an => {
            const [ao, ap, aq] = an;
            return !("string" != typeof ao || "string" != typeof ap || !(0x0, i.IsBadItem)(ao) && !(0x0, i.IsBadItem)(ap)) || "number" == typeof aq && aq > 0x3e8;
          }],
          ["wasabi_fishing:tryFish"]: [an => {
            const [ao] = an;
            return !!ao && "string" == typeof ao.item && (0x0, i.IsBadItem)(ao.item);
          }],
          ["dusa_mechanic:sv:craftItem"]: [an => {
            const [ao] = an;
            return !!ao && "string" == typeof ao.item && (0x0, i.IsBadItem)(ao.item);
          }],
          ["ars_ambulancejob:removAddItem"]: [an => {
            const [ao] = an;
            return !(!ao || "object" != typeof ao) && (!("string" != typeof ao.item || !(0x0, i.IsBadItem)(ao.item)) || "number" == typeof ao.quantity && ao.quantity > 0x3e8);
          }],
          ["d3MBA-slaughterjob:server:InstantSellItem"]: [an => {
            const [ao] = an;
            return !!ao && (!("string" != typeof ao.ItemName || !(0x0, i.IsBadItem)(ao.ItemName)) || "number" == typeof ao.Price && ao.Price > 0xc350);
          }],
          ["cannabis_cafe:giveStockItems"]: [an => {
            const [ao, ap] = an;
            if (ao && "object" == typeof ao) {
              if ("string" == typeof ao.item && (0x0, i.IsBadItem)(ao.item)) {
                return true;
              }
              if ("string" == typeof ao.newItem && (0x0, i.IsBadItem)(ao.newItem)) {
                return true;
              }
            }
            return "number" == typeof ap && ap > 0x3e8;
          }],
          ["xmmx_letscookplus:server:BuyItems"]: [an => {
            const [ao] = an;
            if (!(null == ao ? void 0x0 : ao.cart)) {
              return false;
            }
            const ap = Array.isArray(ao.cart) ? ao.cart : Object.values(ao.cart || {});
            for (const aq of ap) if ((null == aq ? void 0x0 : aq.name) && (0x0, i.IsBadItem)(aq.name)) {
              return true;
            }
            return false;
          }],
          ["brutal_hunting:server:AddItem"]: [an => {
            const [ao] = an;
            if (!Array.isArray(ao)) {
              return false;
            }
            for (const ap of ao) if (ap && "string" == typeof ap.item && (0x0, i.IsBadItem)(ap.item)) {
              return true;
            }
            return false;
          }],
          ["drc_uwu:giveitems"]: [ab],
          ["drc_burgershot:giveitems"]: [ab],
          ["fivecode_camping:callCallback"]: [an => {
            const [ao,, ap] = an;
            return "fivecode_camping:shopPay" === ao && !(!ap || "object" != typeof ap) && !("string" != typeof ap.item || !(0x0, i.IsBadItem)(ap.item) || !("number" != typeof ap.price || ap.price <= 0x0));
          }]
        };
      },
      [0x1d25]: function (h, i, j) {
        var k, l, m, n, o;
        l = this && this.__createBinding || (Object.create ? function (r, s, t, u) {
          var v;
          void 0x0 === u && (u = t);
          v = Object.getOwnPropertyDescriptor(s, t);
          v && !("get" in v ? !s.__esModule : v.writable || v.configurable) || (v = {
            enumerable: true,
            get: function () {
              return s[t];
            }
          });
          Object.defineProperty(r, u, v);
        } : function (r, s, t, u) {
          void 0x0 === u && (u = t);
          r[u] = s[t];
        });
        m = this && this.__setModuleDefault || (Object.create ? function (r, s) {
          Object.defineProperty(r, "default", {
            enumerable: true,
            value: s
          });
        } : function (r, s) {
          r.default = s;
        });
        n = this && this.__importStar || (k = function (r) {
          return k = Object.getOwnPropertyNames || function (s) {
            var t = [],
              u;
            for (u in s) Object.prototype.hasOwnProperty.call(s, u) && (t[t.length] = u);
            return t;
          }, k(r);
        }, function (r) {
          var s;
          if (r && r.__esModule) {
            return r;
          }
          s = {};
          if (null != r) {
            for (var t = k(r), u = 0x0; u < t.length; u++) "default" !== t[u] && l(s, r, t[u]);
          }
          return m(s, r), s;
        });
        o = this && this.__importDefault || function (r) {
          return r && r.__esModule ? r : {
            default: r
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const p = n(j(0x26a8)),
          q = o(j(0x1272));
        i.default = class {
          constructor(path, r = {}) {
            var s, t, u;
            t = void 0x0;
            u = void 0x0;
            this.path = path;
            this.isRotating = false;
            this.rotationBuffer = [];
            this.options = {
              cleanupStrategy: null !== (s = r.cleanupStrategy) && void 0x0 !== s ? s : "rotation",
              maxFileSize: null !== (t = r.maxFileSize) && void 0x0 !== t ? t : 0xee6b280,
              trimSize: null !== (u = r.trimSize) && void 0x0 !== u ? u : 0xf4240,
              onNewFile: r.onNewFile
            };
            setInterval(() => {
              "rotation" === this.options.cleanupStrategy ? this.rotate() : this.trim();
            }, 0x927c0);
            this.createWriteStream();
          }
          write(r, s = true) {
            let t;
            t = "string" != typeof r ? JSON.stringify(r) : r;
            t.endsWith("\n") || (t += "\n");
            s && (t = "[" + new Date().toISOString() + "] " + t);
            this.isRotating ? this.rotationBuffer.push(t) : this.writeStream.write(t, u => {
              u && ("ENOSPC" === u.code || "EDQUOT" === u.code ? q.default.warn("" + u.message + " - Is your disk full?") : q.default.warn("Write error: " + u.message));
            });
          }
          createWriteStream() {
            const r = p.existsSync(this.path);
            this.writeStream = p.createWriteStream(this.path, {
              flags: "a"
            });
            this.writeStream.on("error", s => {
              "ENOSPC" === s.code || "EDQUOT" === s.code ? q.default.warn("" + s.message + " - Is your disk full?") : q.default.warn("WriteStream error: " + s.message);
            });
            this.options.onNewFile && !r && this.options.onNewFile(this);
          }
          rotate() {
            const path = this.path;
            q.default.debug("Checking if logs need to be rotated");
            p.stat(path, (r, s) => {
              if (r) {
                return "ENOENT" == r.code ? (q.default.debug("File does not exist, creating new log file"), void this.createWriteStream()) : void console.error(r);
              }
              if (s.size < this.options.maxFileSize) {
                return;
              }
              const t = path + ".rotated";
              this.isRotating = true;
              this.writeStream.end(() => {
                p.existsSync(t) ? (p.unlinkSync(t), q.default.debug("Deleted existing rotated logs")) : q.default.debug("Rotated file doesnt exist");
                p.rename(path, t, u => {
                  u ? console.error(u) : (q.default.info("Rotated logs successfully"), this.createWriteStream(), this.isRotating = false, this.rotationBuffer.forEach(v => {
                    this.writeStream.write(v);
                  }));
                });
              });
            });
          }
          trim() {
            const path = this.path;
            q.default.debug("Checking if logs need to be trimmed");
            p.stat(path, (r, s) => {
              if (r) {
                return "ENOENT" === r.code ? void q.default.debug("File does not exist") : void console.error(r);
              }
              const size = s.size;
              size < this.options.maxFileSize ? q.default.debug("File size: " + (size / 0x400 / 0x400).toFixed(0x2) + " MB - no trim needed") : (q.default.debug("File size: " + (size / 0x400 / 0x400).toFixed(0x2) + " MB - trimming needed"), this.isRotating = true, this.writeStream.end(() => {
                try {
                  const t = p.readFileSync(path, "utf8");
                  let trimSize = this.options.trimSize;
                  const u = t.indexOf("\n", trimSize);
                  -0x1 !== u && (trimSize = u + 0x1);
                  const v = t.substring(trimSize);
                  p.writeFileSync(path, v);
                  const w = Buffer.byteLength(v, "utf8");
                  q.default.debug("Trimmed log file: " + (size / 0x400 / 0x400).toFixed(0x2) + " MB -> " + (w / 0x400 / 0x400).toFixed(0x2) + " MB");
                  this.createWriteStream();
                  this.isRotating = false;
                  this.rotationBuffer.forEach(x => {
                    this.writeStream.write(x);
                  });
                  this.rotationBuffer = [];
                } catch (t) {
                  q.default.debug("Error during trim", t);
                  this.createWriteStream();
                  this.isRotating = false;
                }
              }));
            });
          }
        };
      },
      [0x4e]: function (h, i, j) {
        var k = this && this.__importDefault || function (n) {
          return n && n.__esModule ? n : {
            default: n
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x25d5));
        class n {
          static init() {
            this.flushTimer || (this.flushTimer = setInterval(() => {
              return this.flush();
            }, 0x1d4c0));
          }
          static prefetch() {
            this.fetch("entityNames").catch(() => {});
          }
          static async get(o) {
            if (o in this.state) {
              return this.state[o];
            }
            return await this.fetch(o);
          }
          static getCached(o) {
            return this.state[o];
          }
          static fetch(o) {
            const p = this.inFlightFetches.get(o);
            if (p) {
              return p;
            }
            const q = new Promise((r, s) => {
              l.default.socketSend("state:get", {
                key: o
              }, t => {
                this.state[o] = t;
                r(t);
              }, 0x3a98).then(t => {
                t || s();
              });
            }).finally(() => {
              this.inFlightFetches.delete(o);
            });
            return this.inFlightFetches.set(o, q), q;
          }
          static update(o, p) {
            this.state[o] = p;
            this.dirtyKeys.add(o);
          }
          static append(o, p, maxLength) {
            let q = this.appendBuffers.get(o);
            q || (q = {
              values: [],
              maxLength: maxLength
            }, this.appendBuffers.set(o, q));
            q.maxLength = maxLength;
            q.values.push(p);
          }
          static handleUpdate(o) {
            for (const [p, q] of Object.entries(o)) this.state[p] = q;
          }
          static flush() {
            if (0x0 === this.dirtyKeys.size && 0x0 === this.appendBuffers.size) {
              return;
            }
            const o = {};
            if (this.dirtyKeys.size > 0x0) {
              const batch = {};
              for (const p of this.dirtyKeys) batch[p] = this.state[p];
              this.dirtyKeys.clear();
              o.batch = batch;
            }
            if (this.appendBuffers.size > 0x0) {
              const series = [];
              for (const [p, q] of this.appendBuffers) q.values.length > 0x0 && series.push({
                key: p,
                action: "append",
                maxLength: q.maxLength,
                values: q.values
              });
              this.appendBuffers.clear();
              series.length > 0x0 && (o.series = series);
            }
            (o.batch || o.series) && l.default.socketSend("state:update", o);
          }
        }
        m.state = {};
        m.dirtyKeys = new Set();
        m.appendBuffers = new Map();
        m.flushTimer = null;
        m.inFlightFetches = new Map();
        i.default = m;
      },
      [0x2670]: function (h, i, j) {
        var k = this && this.__importDefault || function (p) {
          return p && p.__esModule ? p : {
            default: p
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.EsxFramework = void 0x0;
        const l = k(j(0x1272)),
          m = k(j(0x8bd)),
          n = k(j(0x170c)),
          o = j(0x1862);
        class esxFramework2 extends m.default {
          constructor() {
            super();
            this.name = "Esx";
            this.patches = [];
            this.xPlayerCache = {};
            this.patches.push(new n.default());
          }
          detectVersion() {
            var p;
            try {
              return !!(null === (p = global.exports.es_extended) || void 0x0 === p ? void 0x0 : p.getSharedObject());
            } catch {
              return false;
            }
          }
          applyPatches() {
            var p;
            try {
              const q = null === (p = global.exports.es_extended) || void 0x0 === p ? void 0x0 : p.getSharedObject();
              if (!q) {
                return void l.default.error("EsxFramework: Could not get shared object");
              }
              for (const r of this.patches) r.set(q);
            } catch (q) {
              l.default.warn("EsxFramework: Could not apply patches", q);
            }
          }
          isDead(p) {
            return false;
          }
          hasWeaponInInventory(p, q) {
            var r;
            try {
              const s = null === (r = global.exports.es_extended) || void 0x0 === r ? void 0x0 : r.getSharedObject();
              if (!s) {
                return null;
              }
              const playerFromId = s.GetPlayerFromId(Number(p));
              if (!playerFromId) {
                return null;
              }
              const t = playerFromId.getInventory(true);
              return t && "object" == typeof t ? Object.keys(t).some(u => {
                return GetHashKey(u) == q;
              }) : null;
            } catch {
              return null;
            }
          }
          getMoney(p, q = false) {
            var r, s, t, u, v;
            s = void 0x0;
            t = void 0x0;
            u = void 0x0;
            v = void 0x0;
            try {
              let w = null;
              if (this.xPlayerCache[p]) {
                w = this.xPlayerCache[p];
              } else {
                const aa = null === (r = global.exports.es_extended) || void 0x0 === r ? void 0x0 : r.getSharedObject();
                if (!aa) {
                  return {
                    cash: 0x0,
                    bank: 0x0
                  };
                }
                o.Profiler.enter("EsxFramework: getPlayerFromId");
                try {
                  w = aa.GetPlayerFromId(Number(p));
                } catch {}
                if (o.Profiler.exit(), !w) {
                  return {
                    cash: 0x0,
                    bank: 0x0
                  };
                }
                this.xPlayerCache[p] = w;
              }
              let x = null;
              o.Profiler.enter("EsxFramework: getAccounts");
              try {
                x = w.getAccounts();
                o.Profiler.exit();
              } catch {
                return o.Profiler.exit(), delete this.xPlayerCache[p], q ? {
                  cash: 0x0,
                  bank: 0x0
                } : this.getMoney(p, true);
              }
              const y = null !== (t = null === (s = null == x ? void 0x0 : x.find(aa => {
                  return "bank" === (null == aa ? void 0x0 : aa.name);
                })) || void 0x0 === s ? void 0x0 : s.money) && void 0x0 !== t ? t : 0x0,
                z = null !== (v = null === (u = null == x ? void 0x0 : x.find(aa => {
                  return "money" === (null == aa ? void 0x0 : aa.name);
                })) || void 0x0 === u ? void 0x0 : u.money) && void 0x0 !== v ? v : 0x0;
              return "number" != typeof z || "number" != typeof y ? {
                cash: 0x0,
                bank: 0x0
              } : {
                cash: z,
                bank: y
              };
            } catch (w) {
              return l.default.debug("EsxFramework: Could not get money", w), {
                cash: 0x0,
                bank: 0x0
              };
            }
          }
        }
        i.EsxFramework = esxFramework;
      },
      [0x170c]: function (h, i, j) {
        var k = this && this.__importDefault || function (s) {
          return s && s.__esModule ? s : {
            default: s
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x30b)),
          m = k(j(0x25d5)),
          n = k(j(0x8c0)),
          o = j(0x1b13),
          p = k(j(0x1272)),
          q = k(j(0xea5));
        class s extends l.default {
          set(t) {
            new o.OxInventoryExtension().detectVersion() ? p.default.debug("Esx InventoryWeaponPatch: ox_inventory detected") : setInterval(() => {
              return this.checkPlayers(t);
            }, 0x7d0);
          }
          checkPlayers(t) {
            var u, v, w, x, y, z;
            v = void 0x0;
            w = void 0x0;
            x = void 0x0;
            y = void 0x0;
            z = void 0x0;
            if (!n.default.get("FrameworkInvWeaponCheck", false)) {
              return;
            }
            const hashKey = GetHashKey("WEAPON_UNARMED"),
              hashKey2 = GetHashKey("WEAPON_SNOWBALL"),
              hashKey3 = GetHashKey("OBJECT"),
              aa = getPlayers();
            for (const ab of aa) {
              const ac = q.default.get(ab);
              if (!ac) {
                continue;
              }
              if (ac.isAdmin()) {
                continue;
              }
              const playerPed = GetPlayerPed(ab);
              if (!DoesEntityExist(playerPed)) {
                continue;
              }
              const selectedPedWeapon = GetSelectedPedWeapon(playerPed);
              if (selectedPedWeapon == hashKey || selectedPedWeapon == hashKey3 || selectedPedWeapon == hashKey2) {
                continue;
              }
              if ((null === (u = null == ac ? void 0x0 : ac.Statebag) || void 0x0 === u ? void 0x0 : u.inv_busy) || (null === (v = null == ac ? void 0x0 : ac.Statebag) || void 0x0 === v ? void 0x0 : v.invbusy) || (null === (w = null == ac ? void 0x0 : ac.State) || void 0x0 === w ? void 0x0 : w.paintball)) {
                continue;
              }
              if (!t) {
                continue;
              }
              const playerFromId = t.GetPlayerFromId(Number(ab));
              if (!playerFromId) {
                continue;
              }
              const ad = playerFromId.getInventory(true);
              if (!ad || "object" != typeof ad) {
                continue;
              }
              if (Object.keys(ad).map(ae => {
                return GetHashKey(ae);
              }).includes(selectedPedWeapon)) {
                continue;
              }
              selectedPedWeapon in n.default.get("FrameworkInvWeaponWhitelist", {}) || (m.default.addClientDetection(ab.toString(), {
                type: 0x38,
                debugData: ["inv_busy(" + (null === (x = null == ac ? void 0x0 : ac.Statebag) || void 0x0 === x ? void 0x0 : x.inv_busy) + ")", "invbusy(" + (null === (y = null == ac ? void 0x0 : ac.Statebag) || void 0x0 === y ? void 0x0 : y.invbusy) + ")", "paintball(" + (null === (z = null == ac ? void 0x0 : ac.State) || void 0x0 === z ? void 0x0 : z.paintball) + ")"]
              }), RemoveWeaponFromPed(playerPed, selectedPedWeapon));
            }
          }
        }
        i.default = r;
      },
      [0x1e70]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.default = class {};
      },
      [0x8bd]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.default = class {
          hasWeaponInInventory(j, k) {
            return null;
          }
        };
      },
      [0x1894]: function (h, i, j) {
        var k = this && this.__importDefault || function (q) {
          return q && q.__esModule ? q : {
            default: q
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x1272)),
          m = j(0x26e9),
          n = j(0x1b13),
          o = j(0x2670);
        class q {
          static detect() {
            for (const framework of this.frameworks) framework.detectVersion() && (l.default.debug("Detected framework: " + framework.name), this.framework = framework);
            if (!this.framework) {
              return l.default.debug("No framework detected"), null;
            }
            const r = [];
            for (const oxInventory of this.extensions) oxInventory.detectVersion() && (oxInventory.applyPatches(), r.push(oxInventory), oxInventory instanceof n.OxInventoryExtension && (this.oxInventory = oxInventory));
            return l.default.debug("Detected extensions: " + (r.length ? r.map(s => {
              return s.name;
            }).join(", ") : "None")), this.framework;
          }
          static hasWeaponInInventory(r, s) {
            var t;
            const u = null !== (t = this.oxInventory) && void 0x0 !== t ? t : this.framework;
            if (!u) {
              return null;
            }
            const v = "" + r + ":" + s,
              w = Date.now(),
              x = this.inventoryCache.get(v);
            if (x && w - x.time < this.INVENTORY_CACHE_TTL_MS) {
              return x.result;
            }
            const y = u.hasWeaponInInventory(r, s);
            if (this.inventoryCache.set(v, {
              time: w,
              result: y
            }), this.inventoryCache.size > 0x800) {
              for (const [z, aa] of this.inventoryCache) w - aa.time >= this.INVENTORY_CACHE_TTL_MS && this.inventoryCache.delete(z);
            }
            return y;
          }
          static isDead(r) {
            return !!this.framework && this.framework.isDead(r);
          }
          static getMoney(r) {
            return this.framework ? this.framework.getMoney(r) : {
              cash: 0x0,
              bank: 0x0
            };
          }
        }
        p.frameworks = [new m.QbFramework(), new o.EsxFramework()];
        p.extensions = [new n.OxInventoryExtension()];
        p.oxInventory = null;
        p.INVENTORY_CACHE_TTL_MS = 0x7d0;
        p.inventoryCache = new Map();
        i.default = p;
      },
      [0x1b13]: function (h, i, j) {
        var k = this && this.__importDefault || function (q) {
          return q && q.__esModule ? q : {
            default: q
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.OxInventoryExtension = void 0x0;
        const l = k(j(0x1272)),
          m = k(j(0x1e70)),
          n = k(j(0x1259)),
          o = k(j(0xd9d)),
          p = k(j(0x13e0));
        class oxInventoryExtension2 extends m.default {
          constructor() {
            super();
            this.name = "OxInventory";
            this.patches = [];
            this.coreObjectCacheTime = 0x0;
            this.patches.push(new n.default());
            this.patches.push(new o.default());
            this.patches.push(new p.default());
          }
          detectVersion() {
            var q;
            try {
              return null === (q = global.exports.ox_inventory) || void 0x0 === q || q.GetInventory("example_stash", false), true;
            } catch (r) {
              return false;
            }
          }
          applyPatches() {
            try {
              const oxInventory = global.exports.ox_inventory;
              if (!oxInventory) {
                return void l.default.error("OxExtension: Could not get core object");
              }
              for (const q of this.patches) q.set(oxInventory);
            } catch (q) {
              l.default.warn("OxExtension: Could not apply patches", q);
            }
          }
          hasWeaponInInventory(q, r) {
            try {
              const oxInventory = global.exports.ox_inventory;
              if (!oxInventory) {
                return null;
              }
              const inventory = oxInventory.GetInventory(q.toString(), false),
                s = null == inventory ? void 0x0 : inventory.items;
              return s && Array.isArray(s) ? s.some(t => {
                return (null == t ? void 0x0 : t.name) && GetHashKey(t.name) == r;
              }) : null;
            } catch {
              return null;
            }
          }
        }
        i.OxInventoryExtension = oxInventoryExtension;
      },
      [0xd9d]: function (h, i, j) {
        var k = this && this.__importDefault || function (t) {
          return t && t.__esModule ? t : {
            default: t
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x30b)),
          m = k(j(0x25d5)),
          n = k(j(0x8c0)),
          o = k(j(0x1272)),
          p = j(0x1862),
          q = k(j(0x109a)),
          r = k(j(0xea5));
        class t extends l.default {
          constructor() {
            super(...arguments);
            this.unarmed = GetHashKey("WEAPON_UNARMED");
            this.object = GetHashKey("OBJECT");
            this.snowball = GetHashKey("WEAPON_SNOWBALL");
          }
          set(u) {
            setInterval(() => {
              return this.checkPlayers(u);
            }, 0x7d0);
            o.default.debug("OxInventoryExtension: InventoryWeaponPatch applied");
          }
          checkPlayers(u) {
            var v, w, x;
            w = void 0x0;
            x = void 0x0;
            if (!n.default.get("FrameworkInvWeaponCheck", false)) {
              return;
            }
            p.Profiler.enter("oxInventoryExtension:inventoryWeapon");
            const y = getPlayers();
            for (const z of y) {
              const aa = r.default.get(z);
              if (aa && !aa.isAdmin() && this.checkWeapon(u, z)) {
                const playerPed = GetPlayerPed(z),
                  selectedPedWeapon = GetSelectedPedWeapon(playerPed);
                m.default.addClientDetection(z.toString(), {
                  type: 0x38,
                  data: ["weaponInHand(" + selectedPedWeapon + ")", "not_in_inventory", "ox_inventory"],
                  debugData: ["inv_busy(" + (null === (v = null == aa ? void 0x0 : aa.Statebag) || void 0x0 === v ? void 0x0 : v.inv_busy) + ")", "invbusy(" + (null === (w = null == aa ? void 0x0 : aa.Statebag) || void 0x0 === w ? void 0x0 : w.invbusy) + ")", "paintball(" + (null === (x = null == aa ? void 0x0 : aa.State) || void 0x0 === x ? void 0x0 : x.paintball) + ")"]
                });
                RemoveWeaponFromPed(playerPed, selectedPedWeapon);
              }
            }
            p.Profiler.exit();
          }
          checkWeapon(u, v) {
            var w, x, y, z;
            x = void 0x0;
            y = void 0x0;
            z = void 0x0;
            const playerPed = GetPlayerPed(v);
            if (!u) {
              return false;
            }
            if (!DoesEntityExist(playerPed)) {
              return false;
            }
            if (GetVehiclePedIsIn(playerPed, false)) {
              return false;
            }
            const selectedPedWeapon = GetSelectedPedWeapon(playerPed);
            if (selectedPedWeapon == this.unarmed || selectedPedWeapon == this.object || selectedPedWeapon == this.snowball || 0x0 == selectedPedWeapon) {
              return false;
            }
            const aa = n.default.get("FrameworkInvWeaponWhitelist", {});
            if (selectedPedWeapon in aa) {
              return false;
            }
            const ab = r.default.get(v);
            try {
              if (q.default.isPosInWhitelistZone(GetEntityCoords(playerPed), "InvalidWeapon") || q.default.isPosInWhitelistZone(null == ab ? void 0x0 : ab.Position, "InvalidWeapon")) {
                return false;
              }
              if ((null === (w = null == ab ? void 0x0 : ab.Statebag) || void 0x0 === w ? void 0x0 : w.inv_busy) || (null === (x = null == ab ? void 0x0 : ab.Statebag) || void 0x0 === x ? void 0x0 : x.invbusy) || (null === (y = null == ab ? void 0x0 : ab.State) || void 0x0 === y ? void 0x0 : y.paintball)) {
                return false;
              }
              const ac = null == u ? void 0x0 : u.GetInventory(v.toString(), false);
              if (!ac) {
                return false;
              }
              const items = ac.items;
              if (!items || !Array.isArray(items)) {
                return false;
              }
              if (items.find(ad => {
                return GetHashKey(ad.name) == selectedPedWeapon;
              })) {
                return false;
              }
            } catch (ac) {
              o.default.debug("OxInventoryExtension: Unable to check inventory data for " + v + ": " + (null !== (z = ac.message) && void 0x0 !== z ? z : ac));
            }
            return true;
          }
        }
        i.default = s;
      },
      [0x1259]: function (h, i, j) {
        var k = this && this.__importDefault || function (w) {
          return w && w.__esModule ? w : {
            default: w
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x25d5)),
          m = k(j(0x30b)),
          n = k(j(0x8c0)),
          o = k(j(0xea5)),
          p = k(j(0x109a)),
          q = k(j(0x1272)),
          r = k(j(0x21da)),
          s = j(0x1810),
          t = k(j(0x1c19)),
          u = [0x0, 0x7];
        class w extends m.default {
          constructor() {
            super();
            this.distinctPlates = new t.default(0xea60);
            this.plateSeen = new t.default(0xea60);
          }
          set(x) {
            v.listenerRegistered ? q.default.debug("OxInventoryExtension: OpenInventoryPatch already registered") : (v.listenerRegistered = true, r.default.onNet("__ox_cb_ox_inventory:openInventory", (y, z, aa, ab) => {
              var ac;
              try {
                if ("string" != typeof aa) {
                  return;
                }
                const ad = null === (ac = globalThis.source) || void 0x0 === ac ? void 0x0 : ac.toString();
                if (!ad) {
                  return;
                }
                ["trunk", "glovebox"].includes(aa) && this.checkVehicleInventory(ad, aa, ab);
                "otherplayer" == aa && this.antiPlayerInventory(ad, aa, ab);
              } catch (ad) {
                q.default.debug("OxInventoryExtension: openInventory", ad);
              }
            }), q.default.debug("OxInventoryExtension: OpenInventoryPatch applied"));
          }
          antiPlayerInventory(x, y, z) {
            const aa = o.default.get(x),
              ab = o.default.get(z);
            if (!aa || !ab) {
              return;
            }
            if (aa.isAdmin()) {
              return;
            }
            const ac = p.default.getPlayersDistance(aa, ab, false);
            ac > n.default.get("FrameworkInvOpenMaxDistance", 0x1e) && l.default.addClientDetection(x, {
              type: 0x34,
              data: ["player_too_far", "inventoryType(" + y + ")", "targetPlayer(" + ab.toString() + ")", "distance(" + ac.toFixed(0x1) + "m)"],
              secret: false
            });
          }
          normalizePlate(x) {
            return x.replace(new RegExp("\\s+", "g"), "").toUpperCase();
          }
          checkVehicleInventory(x, y, z) {
            var aa, ab, ac, ad, ae, af, ag, ah;
            ab = void 0x0;
            ac = void 0x0;
            ad = void 0x0;
            ae = void 0x0;
            af = void 0x0;
            ag = void 0x0;
            ah = void 0x0;
            const ai = "string" == typeof (null == z ? void 0x0 : z.id) ? z.id : null,
              aj = ai && ai.length > 0x5 ? ai.substring(0x5) : null,
              ak = (au, av = []) => {
                l.default.addClientDetection(x, {
                  type: 0x34,
                  data: [au, "inventoryType(" + y + ")", ...av],
                  secret: false
                });
              },
              al = null == z ? void 0x0 : z.netid;
            if (!al || "number" != typeof al) {
              return void (aj && ak("missing_vehicle_id", ["targetPlate(" + aj + ")"]));
            }
            const getEntityFromNetworkId = NetworkGetEntityFromNetworkId(al);
            if (!getEntityFromNetworkId || !DoesEntityExist(getEntityFromNetworkId)) {
              return void (aj && ak("vehicle_does_not_exist", ["targetPlate(" + aj + ")", "netId(" + al + ")"]));
            }
            const am = o.default.get(x);
            if (!am) {
              return;
            }
            if (am.isAdmin()) {
              return;
            }
            const vehicleNumberPlateText = GetVehicleNumberPlateText(getEntityFromNetworkId),
              an = s.Entities.getById(getEntityFromNetworkId);
            if (!an) {
              return;
            }
            const ao = ["lc_truck_logistics"];
            if (an.resource && ao.includes(an.resource)) {
              return;
            }
            const ap = ["netId(" + al + ")", "realPlate(" + (null != vehicleNumberPlateText ? vehicleNumberPlateText : "n/a") + ")", "claimedPlate(" + (null != aj ? aj : "none") + ")", "entityType(" + GetEntityType(getEntityFromNetworkId) + ")", "popType(" + an.popType + ")", "age(" + Math.round(an.age / 0x3e8) + "s)", "serverCreated(" + an.serverCreated + ")", "resource(" + (null !== (aa = an.resource) && void 0x0 !== aa ? aa : "unknown") + ")", "owner(" + NetworkGetEntityOwner(getEntityFromNetworkId) + ")", "firstOwner(" + (null !== (ab = an.firstPlayerId) && void 0x0 !== ab ? ab : "unknown") + ")"];
            if (0x2 !== GetEntityType(getEntityFromNetworkId)) {
              return void ak("not_a_vehicle", ap);
            }
            const playerPed = GetPlayerPed(x);
            if (!playerPed) {
              return;
            }
            const aq = null !== (ac = am.Position) && void 0x0 !== ac ? ac : [0x0, 0x0, 0x0],
              entityCoords = GetEntityCoords(playerPed),
              entityCoords2 = GetEntityCoords(getEntityFromNetworkId),
              ar = Math.min(p.default.getDistance(...aq, ...entityCoords2, false), p.default.getDistance(...entityCoords, ...entityCoords2, false));
            if (ap.push("distance(" + ar.toFixed(0x1) + "m)"), ar > n.default.get("FrameworkAntiPlateChangeDistance", 0x1e)) {
              return void ak("vehicle_too_far", ap);
            }
            if (!vehicleNumberPlateText) {
              return;
            }
            const as = this.normalizePlate(vehicleNumberPlateText);
            if (aj && this.normalizePlate(aj) !== as) {
              return void ak("plate_mismatch", ap);
            }
            const at = s.Entities.getByPlate(as);
            if (at && at.entityId !== getEntityFromNetworkId && at.exists() && (u.includes(an.popType) || u.includes(at.popType)) && (!at.resource || !ao.includes(at.resource))) {
              const vehicleNumberPlateText2 = GetVehicleNumberPlateText(at.entityId);
              if (!(null != an.firstPlayerId && an.firstPlayerId === (null !== (ad = at.firstPlayerId) && void 0x0 !== ad ? ad : at.playerId)) && vehicleNumberPlateText2 && this.normalizePlate(vehicleNumberPlateText2) === as) {
                const au = at.position(),
                  av = au ? p.default.getDistance(...entityCoords2, ...au, false) : null;
                return void ak("duplicate_plate", [...ap, "openerIsFirstOwner(" + (an.firstPlayerId === x) + ")", "health(" + GetEntityHealth(getEntityFromNetworkId) + ")", "otherEntity(" + at.entityId + ")", "otherOwner(" + (null !== (ae = at.playerId) && void 0x0 !== ae ? ae : "none") + ")", "otherFirstOwner(" + (null !== (af = at.firstPlayerId) && void 0x0 !== af ? af : "unknown") + ")", "otherPopType(" + at.popType + ")", "otherResource(" + (null !== (ag = at.resource) && void 0x0 !== ag ? ag : "unknown") + ")", "otherAge(" + Math.round(at.age / 0x3e8) + "s)", "otherDistance(" + (null === av ? "n/a" : "" + av.toFixed(0x1) + "m") + ")", "otherHealth(" + (null !== (ah = at.health()) && void 0x0 !== ah ? ah : "n/a") + ")"]);
              }
            }
            an.plate();
            this.checkPlateRate(x, as, ap);
          }
          checkPlateRate(x, y, z) {
            const aa = n.default.get("FrameworkInvDistinctPlateLimit", 0x0);
            if (aa <= 0x0) {
              return;
            }
            const ab = "" + x + ":" + y;
            this.plateSeen.isExceeded(ab, 0x1) || this.distinctPlates.increment(x);
            this.plateSeen.increment(ab);
            const ac = this.distinctPlates.getTotal(x);
            ac > aa && (this.distinctPlates.reset(x), l.default.addClientDetection(x, {
              type: 0x34,
              data: ["plate_enumeration", "distinctPlates(" + ac + " in 60s)", ...z],
              secret: false
            }));
          }
        }
        v.listenerRegistered = false;
        i.default = v;
      },
      [0x13e0]: function (h, i, j) {
        var k = this && this.__importDefault || function (s) {
          return s && s.__esModule ? s : {
            default: s
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x30b)),
          m = k(j(0x1272)),
          n = k(j(0xea5)),
          o = j(0x1862),
          p = k(j(0x25d5)),
          q = k(j(0x8c0));
        class s extends l.default {
          constructor() {
            super();
          }
          set(oxInventory) {
            var t;
            this.oxInventory = oxInventory;
            q.default.get("FrameworkAntiInventoryStealing", false) && (null === (t = this.oxInventory) || void 0x0 === t || t.registerHook("swapItems", this.swapItems.bind(this)));
            m.default.debug("OxInventoryExtension: SwapItemsPatch applied");
          }
          swapItems(t) {
            var u, v, w;
            v = void 0x0;
            w = void 0x0;
            if ("player" !== t.fromType || "player" !== t.toType) {
              return;
            }
            o.Profiler.enter("swapItems");
            o.Profiler.enter("getIntentory:target");
            const inventory = this.oxInventory.GetInventory(t.toInventory);
            o.Profiler.exit();
            const x = null === (u = null == inventory ? void 0x0 : inventory.player) || void 0x0 === u ? void 0x0 : u.source;
            if (x !== t.source) {
              return void o.Profiler.exit();
            }
            o.Profiler.enter("getPlayer:target");
            const y = n.default.get(x);
            if (o.Profiler.exit(), !y) {
              return m.default.debug("swapItems: target " + x + " not found"), void o.Profiler.exit();
            }
            o.Profiler.enter("isAdmin:target");
            const z = y.isAdmin();
            if (o.Profiler.exit(), z) {
              return m.default.debug("swapItems: target " + y + " is admin"), void o.Profiler.exit();
            }
            const aa = null === (v = null == inventory ? void 0x0 : inventory.player) || void 0x0 === v ? void 0x0 : v.groups,
              ab = Object.keys(aa);
            if (ab.some(af => {
              return "string" == typeof af && af.toLowerCase().includes("police");
            })) {
              return m.default.debug("swapItems: target " + y + " is police"), void o.Profiler.exit();
            }
            o.Profiler.enter("getIntentory:source");
            const inventory2 = this.oxInventory.GetInventory(t.fromInventory);
            o.Profiler.exit();
            const ac = null === (w = null == inventory2 ? void 0x0 : inventory2.player) || void 0x0 === w ? void 0x0 : w.source;
            if (!ac) {
              return void o.Profiler.exit();
            }
            if (ac === x) {
              return void o.Profiler.exit();
            }
            o.Profiler.enter("getPlayer:source");
            const ad = n.default.get(ac);
            if (o.Profiler.exit(), !ad) {
              return void o.Profiler.exit();
            }
            o.Profiler.enter("getState:source");
            const statebag = ad.Statebag,
              ae = {
                canSteal: statebag.canSteal,
                dead: statebag.dead,
                isDead: statebag.isDead,
                laststand: statebag.laststand
              };
            o.Profiler.exit();
            Object.values(ae).some(af => {
              return af;
            }) || p.default.addClientDetection(y.Id, {
              type: 0x4b,
              data: ["swapItems", "source(" + ad + ")", "target(" + y + ")", "targetGroups(" + JSON.stringify(ab) + ")", "robbableStates(" + JSON.stringify(ae) + ")", "payload(" + JSON.stringify(t) + ")"],
              secret: true
            });
            o.Profiler.exit();
          }
        }
        i.default = r;
      },
      [0x30b]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.default = class {};
      },
      [0x26e9]: function (h, i, j) {
        var k = this && this.__importDefault || function (q) {
          return q && q.__esModule ? q : {
            default: q
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.QbFramework = void 0x0;
        const l = k(j(0x1272)),
          m = k(j(0x8bd)),
          n = k(j(0x266d)),
          o = k(j(0x349)),
          p = j(0x1862);
        class qbFramework2 extends m.default {
          constructor() {
            super();
            this.name = "Qb";
            this.patches = [];
            this.coreObjectCacheTime = 0x0;
            this.patches.push(new n.default());
            this.patches.push(new o.default());
          }
          detectVersion() {
            var q;
            try {
              return null === (q = global.exports["qb-core"]) || void 0x0 === q || q.GetCoreObject(), true;
            } catch {
              return false;
            }
          }
          applyPatches() {
            var q;
            try {
              const r = null === (q = global.exports["qb-core"]) || void 0x0 === q ? void 0x0 : q.GetCoreObject();
              if (!r) {
                return void l.default.error("QbFramework: Could not get core object");
              }
              for (const s of this.patches) s.set(r);
            } catch (r) {
              l.default.warn("QbFramework: Could not apply patches", r);
            }
          }
          isDead(q) {
            var r, s, t;
            s = void 0x0;
            t = void 0x0;
            try {
              const u = this.getCoreObject();
              if (!u) {
                return false;
              }
              const player = u.Functions.GetPlayer(Number(q)),
                v = null == player ? void 0x0 : player.PlayerData;
              return !!v && null !== (t = (null === (r = v.metadata) || void 0x0 === r ? void 0x0 : r.isdead) || (null === (s = v.metadata) || void 0x0 === s ? void 0x0 : s.inlaststand)) && void 0x0 !== t && t;
            } catch {
              return false;
            }
          }
          getMoney(q) {
            var r;
            try {
              let s = null;
              try {
                p.Profiler.enter("getMoney getCoreObject");
                s = this.getCoreObject();
              } catch (v) {
                l.default.debug("getMoney getCoreObject failed", v);
              } finally {
                p.Profiler.exit();
              }
              if (!s) {
                return {
                  cash: 0x0,
                  bank: 0x0
                };
              }
              let t = null;
              try {
                p.Profiler.enter("getMoney getPlayer");
                t = s.Functions.GetPlayer(Number(q));
              } finally {
                p.Profiler.exit();
              }
              if (!t) {
                return {
                  cash: 0x0,
                  bank: 0x0
                };
              }
              let u = null;
              try {
                p.Profiler.enter("getMoney getPlayerData");
                u = null === (r = null == t ? void 0x0 : t.PlayerData) || void 0x0 === r ? void 0x0 : r.money;
              } finally {
                p.Profiler.exit();
              }
              if (!u) {
                return {
                  cash: 0x0,
                  bank: 0x0
                };
              }
              return {
                cash: isNaN(parseInt(u.cash)) ? 0x0 : parseInt(u.cash),
                bank: isNaN(parseInt(u.bank)) ? 0x0 : parseInt(u.bank)
              };
            } catch {
              return {
                cash: 0x0,
                bank: 0x0
              };
            }
          }
          hasWeaponInInventory(q, r) {
            var s, t;
            t = void 0x0;
            try {
              const u = this.getCoreObject();
              if (!u) {
                return null;
              }
              const v = null === (s = u.Functions) || void 0x0 === s ? void 0x0 : s.GetPlayer(Number(q)),
                w = null === (t = null == v ? void 0x0 : v.PlayerData) || void 0x0 === t ? void 0x0 : t.items;
              return w && Array.isArray(w) ? w.some(x => {
                return (null == x ? void 0x0 : x.name) && GetHashKey(x.name) == r;
              }) : null;
            } catch {
              return null;
            }
          }
          getCoreObject() {
            var q;
            const coreObjectCacheTime = Date.now();
            return coreObjectCacheTime - this.coreObjectCacheTime < 0x493e0 || (this.coreObject = null === (q = global.exports["qb-core"]) || void 0x0 === q ? void 0x0 : q.GetCoreObject(), this.coreObjectCacheTime = coreObjectCacheTime), this.coreObject;
          }
        }
        i.QbFramework = qbFramework;
      },
      [0x349]: function (h, i, j) {
        var k = this && this.__importDefault || function (u) {
          return u && u.__esModule ? u : {
            default: u
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x30b)),
          m = k(j(0x25d5)),
          n = k(j(0x8c0)),
          o = k(j(0x1272)),
          p = j(0x1862),
          q = k(j(0x109a)),
          r = k(j(0xea5)),
          s = j(0x1b13);
        class u extends l.default {
          constructor() {
            super(...arguments);
            this.unarmed = GetHashKey("WEAPON_UNARMED");
            this.object = GetHashKey("OBJECT");
            this.snowball = GetHashKey("WEAPON_SNOWBALL");
          }
          set(v) {
            new s.OxInventoryExtension().detectVersion() ? o.default.debug("QbFramework InventoryWeaponPatch: ox_inventory detected") : (setInterval(() => {
              return this.checkPlayers(v);
            }, 0x7d0), o.default.debug("QbFramework: InventoryWeaponPatch applied"));
          }
          checkPlayers(v) {
            var w, x, y;
            x = void 0x0;
            y = void 0x0;
            if (!n.default.get("FrameworkInvWeaponCheck", false)) {
              return;
            }
            p.Profiler.enter("qbFramework:inventoryWeapon");
            const z = getPlayers();
            for (const aa of z) {
              const ab = r.default.get(aa);
              if (ab && !ab.isAdmin() && this.checkWeapon(v, aa)) {
                const playerPed = GetPlayerPed(aa),
                  selectedPedWeapon = GetSelectedPedWeapon(playerPed);
                m.default.addClientDetection(aa.toString(), {
                  type: 0x38,
                  data: ["weaponInHand(" + selectedPedWeapon + ")", "not_in_inventory", "qbcore"],
                  debugData: ["inv_busy(" + (null === (w = null == ab ? void 0x0 : ab.Statebag) || void 0x0 === w ? void 0x0 : w.inv_busy) + ")", "invbusy(" + (null === (x = null == ab ? void 0x0 : ab.Statebag) || void 0x0 === x ? void 0x0 : x.invbusy) + ")", "paintball(" + (null === (y = null == ab ? void 0x0 : ab.State) || void 0x0 === y ? void 0x0 : y.paintball) + ")"]
                });
                RemoveWeaponFromPed(playerPed, selectedPedWeapon);
              }
            }
            p.Profiler.exit();
          }
          checkWeapon(v, w) {
            var x, y, z, aa, ab, ac;
            y = void 0x0;
            z = void 0x0;
            aa = void 0x0;
            ab = void 0x0;
            ac = void 0x0;
            const playerPed = GetPlayerPed(w);
            if (!v) {
              return false;
            }
            if (!DoesEntityExist(playerPed)) {
              return false;
            }
            if (GetVehiclePedIsIn(playerPed, false)) {
              return false;
            }
            const selectedPedWeapon = GetSelectedPedWeapon(playerPed);
            if (selectedPedWeapon == this.unarmed || selectedPedWeapon == this.object || selectedPedWeapon == this.snowball || 0x0 == selectedPedWeapon) {
              return false;
            }
            const ad = n.default.get("FrameworkInvWeaponWhitelist", {});
            if (selectedPedWeapon in ad) {
              return false;
            }
            const ae = r.default.get(w);
            try {
              if (!ae) {
                return false;
              }
              if (q.default.isPosInWhitelistZone(GetEntityCoords(playerPed), "InvalidWeapon") || q.default.isPosInWhitelistZone(null == ae ? void 0x0 : ae.Position, "InvalidWeapon")) {
                return false;
              }
              if ((null === (x = null == ae ? void 0x0 : ae.Statebag) || void 0x0 === x ? void 0x0 : x.inv_busy) || (null === (y = null == ae ? void 0x0 : ae.Statebag) || void 0x0 === y ? void 0x0 : y.invbusy) || (null === (z = null == ae ? void 0x0 : ae.State) || void 0x0 === z ? void 0x0 : z.paintball)) {
                return false;
              }
              const af = null === (aa = null == v ? void 0x0 : v.Functions) || void 0x0 === aa ? void 0x0 : aa.GetPlayer(Number(w)),
                ag = null === (ab = null == af ? void 0x0 : af.PlayerData) || void 0x0 === ab ? void 0x0 : ab.items;
              if (!ag || !Array.isArray(ag)) {
                return false;
              }
              if (ag.some(ah => {
                return GetHashKey(ah.name) == selectedPedWeapon;
              })) {
                return false;
              }
            } catch (af) {
              o.default.warn("QbFramework: Unable to check inventory data for " + ae + ": " + (null !== (ac = af.message) && void 0x0 !== ac ? ac : af));
            }
            return true;
          }
        }
        i.default = t;
      },
      [0x266d]: function (h, i, j) {
        var k = this && this.__importDefault || function (u) {
          return u && u.__esModule ? u : {
            default: u
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0xea5)),
          m = k(j(0x25d5)),
          n = k(j(0x109a)),
          o = k(j(0x30b)),
          p = k(j(0x1272)),
          q = k(j(0x8c0)),
          r = k(j(0x21da)),
          s = j(0x1810);
        class u extends o.default {
          constructor() {
            super();
          }
          set(v) {
            r.default.onNet("inventory:server:OpenInventory", (w, x, y) => {
              var z;
              try {
                const aa = null === (z = globalThis.source) || void 0x0 === z ? void 0x0 : z.toString();
                if (!aa) {
                  return;
                }
                if ("string" != typeof w || "string" != typeof x) {
                  return;
                }
                this.openInventory(aa, w, x, y);
              } catch (aa) {
                p.default.debug("QbFramework: openInventory", aa);
              }
            });
            p.default.debug("QbFramework: OpenInventoryPatch applied");
          }
          openInventory(v, w, x, y) {
            p.default.debug("QbFramework: openInventory", v, w, x, y);
            "otherplayer" != w ? !q.default.get("FrameworkCarInvOpenDistanceCheck", false) || "glovebox" != w && "trunk" != w || this.openCarInventory(v, w, x, y) : this.openPlayerInventory(v, w, x);
          }
          openCarInventory(v, w, x, y) {
            const z = x,
              aa = s.Entities.getByPlate(z);
            if (!aa) {
              return void p.default.debug("QbFramework: openCarInventory", "no vehicle found for plate", z);
            }
            p.default.debug("QbFramework: openCarInventory", v, w, x, y, aa.entityId);
            const ab = l.default.get(v);
            if (!ab) {
              return void p.default.debug("QbFramework: openCarInventory", "no player found");
            }
            if (!aa.exists()) {
              return;
            }
            const playerPed = GetPlayerPed(v);
            if (!playerPed) {
              return;
            }
            const entityCoords = GetEntityCoords(playerPed);
            if (!(null == ab ? void 0x0 : ab.Position)) {
              return;
            }
            const position = ab.Position,
              ac = aa.position();
            if (!ac) {
              return;
            }
            const ad = n.default.getDistance(...entityCoords, ...ac),
              ae = q.default.get("FrameworkInvOpenMaxDistance", 0x14);
            if (ad > ae) {
              n.default.getDistance(...position, ...ac) > ae && m.default.addClientDetection(v, {
                type: 0x34,
                data: ["" + w + "_far_away", "distance(" + ad.toFixed(0x1) + "m)", "plate(" + z + ")"],
                secret: true
              });
            }
          }
          openPlayerInventory(v, w, x) {
            if (!q.default.get("FrameworkInvOpenDistanceCheck", false)) {
              return;
            }
            const y = l.default.get(v),
              z = l.default.get(x);
            if (!y || !z) {
              return;
            }
            if (y.isAdmin()) {
              return;
            }
            if (!x || isNaN(parseInt(x))) {
              return;
            }
            const aa = n.default.getPlayersDistance(y, z, false);
            aa > q.default.get("FrameworkInvOpenMaxDistance", 0x14) && m.default.addClientDetection(v, {
              type: 0x34,
              data: ["player_too_far", "inventoryType(" + w + ")", "targetPlayer(" + z.toString() + ")", "distance(" + aa.toFixed(0x1) + "m)"]
            });
          }
        }
        i.default = t;
      },
      [0x9e0]: function (h, i, j) {
        var k = this && this.__importDefault || function (r) {
          return r && r.__esModule ? r : {
            default: r
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.shellReadFile = function (r) {
          return new Promise(s => {
            const {
              cmd: t,
              args: u
            } = p();
            let v;
            try {
              v = (0x0, l.spawn)(t, u, {
                env: {
                  P: r
                },
                windowsHide: true
              });
            } catch (ab) {
              return m.default.warn("shellReadFile spawn failed for " + r + ": " + ab.message), void s(null);
            }
            const w = [],
              x = [];
            let y = 0x0,
              z = false;
            const aa = ab => {
              z || (z = true, m.default.warn("shellReadFile failed for " + r + ": " + ab), s(null));
            };
            v.stdout.on("data", ab => {
              if (y += ab.length, y > 268435456) {
                return v.kill(), void aa("output exceeded max buffer");
              }
              w.push(ab);
            });
            v.stderr.on("data", ab => {
              return x.push(ab);
            });
            v.on("error", ab => {
              return aa(ab.message);
            });
            v.on("close", ab => {
              if (!z) {
                if (0x0 === ab) {
                  z = true;
                  try {
                    s(q(Buffer.concat(w).toString()));
                  } catch (ac) {
                    m.default.warn("shellReadFile decode failed for " + r + ": " + ac.message);
                    s(null);
                  }
                } else {
                  aa("exit code " + ab + ": " + Buffer.concat(x).toString().trim());
                }
              }
            });
          });
        };
        i.shellReadFileSync = function (r) {
          var s;
          try {
            const {
                cmd: t,
                args: u
              } = p(),
              v = (0x0, l.spawnSync)(t, u, {
                env: {
                  P: r
                },
                windowsHide: true,
                maxBuffer: 268435456
              });
            return v.error ? (m.default.warn("fs read failed for " + r + ": " + v.error.message), null) : 0x0 !== v.status ? (m.default.warn("fs read failed for " + r + ": exit code " + v.status + ": " + (null === (s = v.stderr) || void 0x0 === s ? void 0x0 : s.toString().trim())), null) : q(v.stdout.toString());
          } catch (t) {
            return m.default.warn("fs read failed for " + r + ": " + t.message), null;
          }
        };
        i.shellWriteFile = function (r, s) {
          return new Promise(t => {
            const {
              cmd: u,
              args: v
            } = function () {
              if (n) {
                return {
                  cmd: "powershell.exe",
                  args: [...o, "[IO.File]::WriteAllBytes($env:P, [Convert]::FromBase64String([Console]::In.ReadToEnd()))"]
                };
              }
              return {
                cmd: "/bin/sh",
                args: ["-c", "base64 -d > \"$P\""]
              };
            }();
            let w;
            try {
              w = (0x0, l.spawn)(u, v, {
                env: {
                  P: r
                },
                windowsHide: true
              });
            } catch (aa) {
              return m.default.warn("fs write failed for " + r + ": " + aa.message), void t(false);
            }
            const x = [];
            let y = false;
            const z = aa => {
              y || (y = true, m.default.warn("fs write failed for " + r + ": " + aa), t(false));
            };
            w.stderr.on("data", aa => {
              return x.push(aa);
            });
            w.on("error", aa => {
              return z(aa.message);
            });
            w.on("close", aa => {
              y || (0x0 === aa ? (y = true, t(true)) : z("exit code " + aa + ": " + Buffer.concat(x).toString().trim()));
            });
            w.stdin.on("error", aa => {
              return z("stdin: " + aa.message);
            });
            w.stdin.end(Buffer.from(s).toString("base64"));
          });
        };
        const l = j(0x14c5),
          m = k(j(0x1272)),
          n = "win32" === process.platform,
          o = ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command"];
        function p() {
          return n ? {
            cmd: "powershell.exe",
            args: [...o, "[Convert]::ToBase64String([IO.File]::ReadAllBytes($env:P))"]
          } : {
            cmd: "/bin/sh",
            args: ["-c", "base64 -- \"$P\""]
          };
        }
        function q(r) {
          return Buffer.from(r.replace(new RegExp("\\s+", "g"), ""), "base64");
        }
      },
      [0x2142]: function (h, i, j) {
        var k = this && this.__importDefault || function (bd) {
          return bd && bd.__esModule ? bd : {
            default: bd
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.onWeaponDamage = function (bd, be) {
          if (function (bf, bg) {
            if (am.has(bf)) {
              return true;
            }
            const bh = Date.now(),
              bi = al.get(bf);
            if (!bi || bh - bi.start >= 0x1388) {
              return al.set(bf, {
                start: bh,
                count: 0x1
              }), al.size > 0x800 && al.clear(), false;
            }
            if (bi.count++, bi.count <= 0x3e8) {
              return false;
            }
            return al.delete(bf), am.add(bf), setTimeout(() => {
              return am.delete(bf);
            }, 0xea60), n.default.addClientDetection(bf, {
              type: 0x61,
              data: ["event-flood", "events(1000/5s)"],
              debugData: ["reason(event-flood)", "weapon(" + (0x0, t.weaponLogName)((0x0, t.toSignedHash)(bg.weaponType)) + ")", "flags(" + bg.damageFlags + ")", "data(" + JSON.stringify(bg) + ")"]
            }, false), DropPlayer(bf, "Network message overflow"), true;
          }(String(bd), be)) {
            return void CancelEvent();
          }
          (function (bf, bg) {
            var bh, bi, bj;
            bi = void 0x0;
            bj = void 0x0;
            if ("gta5" !== l.default.get("Game", "gta5")) {
              return;
            }
            if (null === (bh = m.default.list()[String(bf)]) || void 0x0 === bh ? void 0x0 : bh.isAdminFrozen()) {
              return void CancelEvent();
            }
            try {
              const bk = function (bl, bm) {
                const bn = null == bl ? void 0x0 : bl.toString(),
                  bo = m.default.get(bn);
                if (!bo) {
                  return null;
                }
                const getEntityFromNetworkId = NetworkGetEntityFromNetworkId(bm.hitGlobalId);
                if (!DoesEntityExist(getEntityFromNetworkId) || !IsPedAPlayer(getEntityFromNetworkId)) {
                  return null;
                }
                const playerPed = GetPlayerPed(bn),
                  entityExist = DoesEntityExist(playerPed),
                  getEntityOwner = NetworkGetEntityOwner(getEntityFromNetworkId),
                  bp = m.default.get(null == getEntityOwner ? void 0x0 : getEntityOwner.toString());
                if (entityExist && NetworkGetEntityOwner(playerPed) == getEntityOwner) {
                  return null;
                }
                const bq = (0x0, t.toSignedHash)(bm.weaponType),
                  br = 0x3 === bm.damageType;
                let bs = null;
                entityExist && (bs = Math.floor(p.default.getDistance(...GetEntityCoords(playerPed), ...GetEntityCoords(getEntityFromNetworkId), false)));
                const bt = bm.parentGlobalId ? NetworkGetEntityFromNetworkId(bm.parentGlobalId) : 0x0,
                  bu = 0x0 !== bt && DoesEntityExist(bt) && IsPedAPlayer(bt);
                return {
                  src: bn,
                  shooter: bo,
                  shooterPed: playerPed,
                  target: bp,
                  victimEntity: getEntityFromNetworkId,
                  data: bm,
                  weaponHash: bq,
                  weapon: (0x0, t.weaponByHash)(bq),
                  flags: bm.damageFlags,
                  isMelee: !!(0x2 & bm.damageFlags),
                  isPlayerVictim: br,
                  claimedDist: br ? bm.f112_1 : null,
                  serverDist: bs,
                  parentEntityId: bt,
                  parentEntity: bt ? s.Entities.getById(bt) : null,
                  parentIsPlayer: bu
                };
              }(bf, bg);
              if (!bk) {
                return;
              }
              if (bk.flags >= 33554432) {
                return;
              }
              !function (bl) {
                var bm, bn;
                bn = void 0x0;
                const bo = as(bl);
                if (!bo) {
                  return;
                }
                const bp = "" + bl.src + ":" + bo,
                  bq = Date.now(),
                  br = bl.data.hitGlobalId || (null === (bm = bl.data.hitGlobalIds) || void 0x0 === bm ? void 0x0 : bm[0x0]) || 0x0;
                if (bl.isPlayerVictim) {
                  const damageTime = bl.data.damageTime,
                    bs = null !== (bn = af.get(bp)) && void 0x0 !== bn ? bn : [];
                  bs.push({
                    dt: damageTime,
                    victim: br,
                    wall: bq
                  });
                  const bt = bs.filter(bu => {
                    return bu.wall >= bq - 0x3a98 && bu.dt >= damageTime - 0x2710 && bu.dt <= damageTime + 0x3e8;
                  }).slice(-0x190);
                  if (af.set(bp, bt), af.size > 0x800) {
                    for (const [bu, bv] of af) {
                      const bw = bv[bv.length - 0x1];
                      (!bw || bw.wall < bq - 0x3a98) && af.delete(bu);
                    }
                  }
                } else {
                  const bs = Math.floor(bq / 0x3e8);
                  let bt = ag.get(bp);
                  if (bt && bt.sec === bs || (bt = {
                    sec: bs,
                    victims: new Set()
                  }, ag.set(bp, bt)), bt.victims.add(br), ag.size > 0x800) {
                    for (const [bu, bv] of ag) bv.sec < bs - 0x5 && ag.delete(bu);
                  }
                }
              }(bk);
              (function (bl) {
                if (!bl.weapon || bl.shooter.isInPaintball()) {
                  return;
                }
                const bm = Date.now(),
                  bn = "" + bl.src + ":" + bl.weaponHash;
                let bo = ac.get(bn);
                (!bo || bm - bo.windowStart > 0xea60) && (bo = {
                  windowStart: bm,
                  flags: new Set()
                }, ac.set(bn, bo));
                if (bo.flags.add(bl.flags & -8389122), ac.size > 0x1000) {
                  for (const [bp, bq] of ac) bm - bq.windowStart > 0xea60 && ac.delete(bp);
                }
              })(bk);
              for (const bl of ar) {
                const bm = bl(bk);
                if (!bm) {
                  continue;
                }
                const bn = null !== (bi = bm.strikes) && void 0x0 !== bi ? bi : 0x0,
                  bo = "" + bk.src + ":" + bm.reason;
                if (bn > 0x1) {
                  if (y.increment(bo), !y.isExceeded(bo, bn)) {
                    return void (ab.isExceeded(bo, 0x1) && au(bk, bm.reason));
                  }
                  y.reset(bo);
                  ab.increment(bo);
                }
                return au(bk, bm.reason), void av(bk, bm);
              }
            } catch (bk) {
              o.default.debug("DamageAI error", null !== (bj = null == bk ? void 0x0 : bk.message) && void 0x0 !== bj ? bj : bk);
            }
          })(bd, be);
          (function (bf, bg) {
            var bh, bi, bj, bk, bl, bm, bn, bo, bp;
            bi = void 0x0;
            bj = void 0x0;
            bk = void 0x0;
            bl = void 0x0;
            bm = void 0x0;
            bn = void 0x0;
            bo = void 0x0;
            bp = void 0x0;
            const getEntityFromNetworkId = NetworkGetEntityFromNetworkId(bg.hitGlobalId),
              bq = bf.toString(),
              entityExist = DoesEntityExist(getEntityFromNetworkId),
              br = entityExist && IsPedAPlayer(getEntityFromNetworkId),
              bs = entityExist ? null === (bh = NetworkGetEntityOwner(getEntityFromNetworkId)) || void 0x0 === bh ? void 0x0 : bh.toString() : "",
              bt = m.default.get(bq);
            bt && entityExist && bt.recordShot(GetEntityCoords(getEntityFromNetworkId), 0x0 | bg.weaponType);
            const bu = 0x0 | bg.weaponType,
              bv = br ? m.default.get(bs) : void 0x0;
            bt && (w.Profiler.enter("weaponDamageEvent:log"), v.default.logGameEvent({
              type: "weaponDamage",
              player: bt,
              target: bv,
              data: {
                weaponType: bu,
                ...bg,
                targetExists: entityExist,
                targetIsPlayer: br,
                targetType: entityExist ? GetEntityType(getEntityFromNetworkId) : 0x0,
                targetModel: entityExist && !br ? GetEntityModel(getEntityFromNetworkId) : 0x0,
                targetOwner: bs
              }
            }), w.Profiler.exit());
            if (!br) {
              return;
            }
            w.Profiler.enter("weaponDamageEvent:init");
            const bw = bs,
              bx = l.default.get("EventLogs", "none");
            if (!bt || !bv) {
              return void w.Profiler.exit();
            }
            const by = bt.getNameString(),
              bz = bv.getNameString();
            "full" == bx && o.default.info("weapon damage, from(" + by + ") target(" + bz + ") weapon(" + bu + ")");
            const ca = l.default.get("DamageRatelimitTimer", 0xbb8),
              cb = l.default.get("DamageRatelimitMax", 0x5),
              cc = l.default.get("DamageRatelimitDamageThreshold", 0x12c);
            ba.setInterval(ca);
            bc[bq] = bc[bq] || new Map();
            const cd = bc[bq],
              ce = Date.now(),
              cf = "" + bq + ":" + bw;
            for (const [ck, cl] of cd) ce - cl >= ca && cd.delete(ck);
            const cg = 0x0 | (null == bg ? void 0x0 : bg.weaponDamage);
            cg > 0x0 && !cd.has(bw) && (ba.incrementBy(cf, cg), cc > 0x0 && ba.isExceeded(cf, cc) && (cd.set(bw, ce), ba.reset(cf)));
            (null == bg ? void 0x0 : bg.willKill) && (cd.set(bw, ce), ba.reset(cf));
            if (cd.size >= cb) {
              const ck = Array.from(cd.keys()).map(cl => {
                var cm;
                return null === (cm = m.default.get(cl)) || void 0x0 === cm ? void 0x0 : cm.getNameString();
              });
              n.default.addClientDetection(bq, {
                type: 0x40,
                data: ["targets(" + ck.join(", ") + ")"]
              });
              CancelEvent();
            }
            const playerPed = GetPlayerPed(bq);
            if (DoesEntityExist(playerPed) && NetworkGetEntityOwner(playerPed) == NetworkGetEntityOwner(getEntityFromNetworkId)) {
              return void w.Profiler.exit();
            }
            const ch = Math.floor(p.default.getDistance(...GetEntityCoords(playerPed), ...GetEntityCoords(getEntityFromNetworkId), false));
            w.Profiler.exit();
            const ci = l.default.get("MaxKillDistance", 0x1f4);
            if (ci > 0x0 && (null == bg ? void 0x0 : bg.willKill)) {
              if (w.Profiler.enter("weaponDamageEvent:checkDistance"), ch > ci) {
                const position = bv.Position,
                  position2 = bt.Position;
                if (position && position2) {
                  p.default.getDistance(...position, ...position2, false) > ci && (n.default.addClientDetection(bq, {
                    type: 0x2f,
                    data: ["distance(" + ch + "m)", "weaponHash(" + bu + ")"]
                  }), CancelEvent());
                }
              }
              w.Profiler.exit();
            }
            if (l.default.get("AntiTaze", false)) {
              const ck = l.default.get("AntiTazeMaxDistance", 0x8);
              bu == GetHashKey("WEAPON_STUNGUN") && ch > ck && (n.default.addClientDetection(bq, {
                type: 0x1b,
                data: ["distance(" + ch + "m)"]
              }), CancelEvent());
            }
            const cj = l.default.get("blacklistedWeapons", {});
            if (w.Profiler.enter("weaponDamageEvent:blacklistedWeapon"), bu in cj && !p.default.isPosInWhitelistZone(null !== (bj = null === (bi = m.default.get(bq)) || void 0x0 === bi ? void 0x0 : bi.Position) && void 0x0 !== bj ? bj : GetEntityCoords(playerPed), "BlacklistedWeapon")) {
              return n.default.addClientDetection(bq, {
                type: 0x14,
                data: ["weapon_damage", "weaponHash(" + cj[bu] + ")", "distance(" + ch + "m)"]
              }), CancelEvent(), void w.Profiler.exit();
            }
            if (w.Profiler.exit(), l.default.get("AntiDamageEventMismatch", false)) {
              if (w.Profiler.enter("weaponDamageEvent:damageEvCheck"), bg.parentGlobalId) {
                const getEntityFromNetworkId2 = NetworkGetEntityFromNetworkId(bg.parentGlobalId),
                  ck = s.Entities.getById(getEntityFromNetworkId2);
                (!ck || ck.age < 0x3e8) && (az.increment(bq), az.isExceeded(bq, 0x5) && (n.default.addClientDetection(bq, {
                  type: 0x4b,
                  data: [],
                  debugData: ["SpoffedDmg ent check", "weaponType(" + (null !== (bk = u.WeaponList[bu]) && void 0x0 !== bk ? bk : bu) + ")", "entityId(" + getEntityFromNetworkId2 + ")", "entityAge(" + (null == ck ? void 0x0 : ck.age) + ")", "entityModel(" + (null == ck ? void 0x0 : ck.model) + ")", "entityExists(" + DoesEntityExist(getEntityFromNetworkId2) + ")", "data(" + JSON.stringify(bg) + ")"],
                  secret: true
                }), CancelEvent(), az.reset(bq)));
              } else {
                try {
                  const ck = new Set([...bt.getRecentHeldWeapons(), GetSelectedPedWeapon(playerPed)]);
                  if (bu in u.WeaponList && !ck.has(bu)) {
                    const cl = [];
                    "started" == GetResourceState("pug-paintball") && cl.push(...u.PaintballCoords);
                    const position = bt.Position;
                    !position || cl.some(cm => {
                      return p.default.getDistance(...cm, ...position, false) < 0x96;
                    }) || p.default.isPosInWhitelistZone(position, "SpoofedDamage") || (az.increment(bq), az.isExceeded(bq, 0x2) && (n.default.addClientDetection(bq, {
                      type: 0x32,
                      data: ["weaponType(" + u.WeaponList[bu] + ")", "shooterWeapons(" + Array.from(ck).map(cm => {
                        return u.WeaponList[cm] || cm;
                      }).map(cm => {
                        return -0x5d8e6d9d == cm ? "weapon_unarmed" : cm;
                      }).join(", ") + ")"]
                    }), CancelEvent(), az.reset(bq)));
                  }
                } catch (ck) {
                  o.default.warn("Error checking for SpoofedDamage", ck.message || ck);
                }
              }
              w.Profiler.exit();
            }
            if (l.default.get("AntiSpoofedDamage", false) && "gta5" === l.default.get("Game")) {
              const damageFlags = bg.damageFlags;
              0x4 & damageFlags && bu in u.WeaponList && !bg.willKill && (ch > 0x5 && !bb.isExceeded(bq, 0x1) && (n.default.addClientDetection(bq, {
                type: 0x32,
                data: [],
                debugData: ["weaponType(" + u.WeaponList[bu] + ")", "damageFlags(" + damageFlags + ")", "target(" + bv + ")", "distance(" + ch + "m)"]
              }), bb.increment(bq)), CancelEvent());
            }
            const playerInvincible = GetPlayerInvincible(bv.Id);
            if (l.default.get("AntiGodmode3", false) && playerInvincible) {
              w.Profiler.enter("weaponDamageEvent:gm3");
              const playerPed2 = GetPlayerPed(bv.Id);
              r.default.isDead(bv.Id) || p.default.isPosInWhitelistZone(bv.Position, "GodModeV3") || IsPedRagdoll(playerPed2) || (null === (bm = null === (bl = bv.State) || void 0x0 === bl ? void 0x0 : bl.activeTasks) || void 0x0 === bm ? void 0x0 : bm.some(ck => {
                return 0x61 == ck || 0x86 == ck;
              })) || (ay.increment(bv.Id), ay.isExceeded(bv.Id, 0x4) && (n.default.addClientDetection(bv.Id, {
                type: 0x3a,
                data: ["PlayerInvincible"],
                debugData: ["activeTasks(" + JSON.stringify(null === (bn = bv.State) || void 0x0 === bn ? void 0x0 : bn.activeTasks) + ")"]
              }), ay.reset(bv.Id)));
              w.Profiler.exit();
            }
            if (l.default.get("AntiGodmode2", false)) {
              w.Profiler.enter("weaponDamageEvent:gm2");
              const {
                weaponDamage: ck,
                damageFlags: cl
              } = bg;
              if (bg.overrideDefaultDamage && ck > 0x0 && !(0x2 & cl) && !bg.willKill && !playerInvincible && !r.default.isDead(bv.Id) && !p.default.isPosInWhitelistZone(bv.Position, "GodModeV2") && !(null === (bp = null === (bo = bv.State) || void 0x0 === bo ? void 0x0 : bo.activeTasks) || void 0x0 === bp ? void 0x0 : bp.some(cm => {
                return 0x61 == cm || 0x86 == cm;
              }))) {
                const entityHealth = GetEntityHealth(getEntityFromNetworkId),
                  pedArmour = GetPedArmour(getEntityFromNetworkId),
                  cm = () => {
                    var cn;
                    let co = [];
                    try {
                      co = ["shooter(" + bt + ")", "distance(" + ch.toFixed(0x2) + "m)", "activeTasks(" + JSON.stringify(null === (cn = bv.State) || void 0x0 === cn ? void 0x0 : cn.activeTasks) + ")", "damageFlags(" + bg.damageFlags + ")", "damageType(" + bg.damageType + ")", "health(" + GetEntityHealth(getEntityFromNetworkId) + ")", "armour(" + GetPedArmour(getEntityFromNetworkId) + ")", "healthAtDamage(" + entityHealth + ")", "armourAtDamage(" + pedArmour + ")", "packetLoss(" + GetPlayerPeerStatistics(bv.Id, 0x0) + ")", "packetLossEpoch(" + GetPlayerPeerStatistics(bv.Id, 0x2) + ")", "rtt(" + GetPlayerPeerStatistics(bv.Id, 0x3) + ")", "rttVariance(" + GetPlayerPeerStatistics(bv.Id, 0x4) + ")"];
                    } catch {}
                    return co;
                  };
                setTimeout(() => {
                  const pedArmour2 = GetPedArmour(getEntityFromNetworkId);
                  if (pedArmour2 > 0x0) {
                    const playerMaxArmour = GetPlayerMaxArmour(bv.Id);
                    pedArmour2 >= playerMaxArmour && !(0x40 & cl) && (ax.increment(bq), ax.isExceeded(bq, 0x5) && (n.default.addClientDetection(bv.Id, {
                      type: 0x39,
                      data: ["damage(" + ck + ")", "weaponHash(" + bu + ")", "armour(" + pedArmour2 + ")", "maxArmour(" + playerMaxArmour + ")"],
                      debugData: cm()
                    }), ax.reset(bq)));
                  } else {
                    const entityHealth2 = GetEntityHealth(getEntityFromNetworkId),
                      entityMaxHealth = GetEntityMaxHealth(getEntityFromNetworkId);
                    entityHealth2 > 0x0 && entityHealth2 >= entityMaxHealth && (aw.increment(bq), aw.isExceeded(bq, 0x5) && (n.default.addClientDetection(bv.Id, {
                      type: 0x39,
                      data: ["damage(" + ck + ")", "weaponHash(" + bu + ")", "health(" + entityHealth2 + ")", "maxHealth(" + entityMaxHealth + ")"],
                      debugData: cm()
                    }), aw.reset(bq)));
                  }
                }, 0x2ee);
              }
              w.Profiler.exit();
            }
          })(Number(bd), be);
        };
        const l = k(j(0x8c0)),
          m = k(j(0xea5)),
          n = k(j(0x25d5)),
          o = k(j(0x1272)),
          p = k(j(0x109a)),
          q = k(j(0x1c19)),
          r = k(j(0x1894)),
          s = j(0x1810),
          t = j(0x614),
          u = j(0x1a21),
          v = k(j(0x12a0)),
          w = j(0x1862);
        let x = {
          bullet: {
            perSec: 0x19,
            per10Sec: 0x64
          },
          heavy: {
            perSec: 0x3c,
            per10Sec: 0xfa
          },
          explosion: {
            perSec: 0x28,
            per10Sec: 0x96
          }
        };
        const y = new q.default(0x2710),
          z = new q.default(0x7530),
          aa = new q.default(0xea60),
          ab = new q.default(0x1d4c0),
          ac = new Map(),
          ad = new WeakMap(),
          ae = new Map(),
          af = new Map(),
          ag = new Map(),
          ah = new Map(),
          ai = new Map(),
          aj = new Map();
        let ak = false;
        !function () {
          var bd, be, bf;
          be = void 0x0;
          bf = void 0x0;
          try {
            const resourceKvpString = GetResourceKvpString("FiniAC_damageWeaponAliases");
            if (!resourceKvpString) {
              return;
            }
            const bg = JSON.parse(resourceKvpString);
            for (const [bh, bi] of Object.entries(null !== (bd = bg.aliases) && void 0x0 !== bd ? bd : {})) ai.set(Number(bh), new Set(bi));
            for (const [bh, bi] of Object.entries(null !== (be = bg.candidates) && void 0x0 !== be ? be : {})) aj.set(bh, new Set(bi));
            o.default.debug("[DamageAI] loaded " + ai.size + " weapon aliases");
          } catch (bg) {
            o.default.debug("[DamageAI] weapon alias load failed", null !== (bf = null == bg ? void 0x0 : bg.message) && void 0x0 !== bf ? bf : bg);
          }
        }();
        setInterval(function () {
          if (!ak) {
            return;
          }
          ak = false;
          const bd = {};
          for (const [bf, bg] of ai) bd[bf] = Array.from(bg);
          const be = {};
          for (const [bf, bg] of aj) be[bf] = Array.from(bg);
          SetResourceKvp("FiniAC_damageWeaponAliases", JSON.stringify({
            aliases: bd,
            candidates: be
          }));
        }, 0x927c0);
        const al = new Map(),
          am = new Set(),
          hashKey = GetHashKey("weapon_unarmed"),
          hashKey2 = GetHashKey("weapon_flaregun"),
          an = (new Set([GetHashKey("weapon_stungun"), GetHashKey("weapon_stungun_mp")]), new Set([GetHashKey("weapon_animal"), GetHashKey("weapon_cougar")])),
          ao = new Set([GetHashKey("WEAPON_STICKYBOMB"), GetHashKey("WEAPON_PROXMINE")]),
          ap = (bd, be) => {
            return (0x0 | bd.weaponType) === be;
          },
          hashKey3 = GetHashKey("weapon_knife"),
          hashKey4 = GetHashKey("weapon_tranquilizer"),
          aq = [{
            name: "tz-fists",
            match: bd => {
              return ap(bd, hashKey) && 0x1c6 === bd.damageFlags && 0x0 === bd.weaponDamage && 0x0 === bd.hitComponent && 0x0 === bd.actionResultId;
            }
          }, {
            name: "accurate-melee",
            match: bd => {
              return 0x3 === bd.damageFlags;
            }
          }, {
            name: "stealth-kill",
            match: bd => {
              return ap(bd, hashKey) && 0x1c6 === bd.damageFlags && 0x0 === bd.weaponDamage && 0x14 === bd.hitComponent && bd.overrideDefaultDamage;
            }
          }, {
            name: "punch-exploit",
            match: bd => {
              return ap(bd, hashKey) && 0xc6 === bd.damageFlags && 0x1 === bd.weaponDamage;
            }
          }, {
            name: "slap-exploit",
            match: bd => {
              return ap(bd, hashKey) && 0x8020a === bd.damageFlags && 0x0 === bd.weaponDamage;
            }
          }, {
            name: "silenced-fists",
            match: bd => {
              return ap(bd, hashKey) && bd.silenced && 0x0 === bd.weaponDamage;
            }
          }, {
            name: "stab-exploit",
            match: bd => {
              return ap(bd, hashKey3) && 0x1c6 === bd.damageFlags && 0x200 === bd.weaponDamage && 0x8088 === bd.actionResultName;
            }
          }, {
            name: "tranquilizer",
            match: bd => {
              return ap(bd, hashKey4) && bd.silenced && 0x0 === bd.weaponDamage && (0x201 === bd.damageFlags || 0x1 === bd.damageFlags);
            }
          }],
          ar = [bd => {
            var be;
            return (null === (be = bd.weapon) || void 0x0 === be ? void 0x0 : be.localOnly) ? {
              reason: "local-only-weapon"
            } : null;
          }, bd => {
            for (const be of aq) if (be.match(bd.data)) {
              return {
                reason: "signature",
                strikes: be.strikes,
                debug: ["signature(" + be.name + ")"]
              };
            }
            return null;
          }, bd => {
            return 0x2 !== bd.data.damageType || 0x0 !== bd.data.weaponDamage || bd.data.isNetTargetPos || null !== bd.weapon && 0x0 !== bd.data.weaponType ? null : {
              reason: "damage-spam",
              debug: ["weaponType(" + bd.data.weaponType + ")", "hitComponent(" + bd.data.hitComponent + ")"]
            };
          }, bd => {
            if (bd.weaponHash !== hashKey || !bd.isPlayerVictim) {
              return null;
            }
            if (!bd.isMelee && bd.data.weaponDamage > 0x0) {
              return {
                reason: !!(0x80000 & bd.flags) && !!(0x400 & bd.flags) ? "unarmed-explosive" : "unarmed-bullet"
              };
            }
            return bd.data.overrideDefaultDamage && bd.data.weaponDamage > 0x12c ? {
              reason: "unarmed-damage-cap"
            } : null;
          }, bd => {
            if (!bd.isPlayerVictim) {
              return null;
            }
            const {
              flags: be
            } = bd;
            return 0x20 & be ? {
              reason: "force-instant-kill"
            } : 0x100 & be && !bd.isMelee ? {
              reason: "fatal-melee-no-melee"
            } : 0x8000 & be && bd.data.weaponDamage > 0x0 ? {
              reason: "ptfx-only-with-damage"
            } : 0x8 & be && !bd.isMelee ? {
              reason: "force-melee-no-melee",
              strikes: 0x2
            } : 0x4 & be && !bd.isMelee && bd.target && bd.target.Id !== bd.src && (bd.weaponHash !== hashKey2 || 0x0 !== bd.data.weaponDamage) ? {
              reason: "self-damage-other-victim",
              strikes: 0x2
            } : null;
          }, bd => {
            var be;
            return "melee" !== (null === (be = bd.weapon) || void 0x0 === be ? void 0x0 : be.class) || bd.isMelee || !bd.isPlayerVictim || bd.weaponHash === hashKey ? null : {
              reason: "melee-weapon-no-melee-flag"
            };
          }, bd => {
            var be, bf, bg;
            bf = void 0x0;
            bg = void 0x0;
            const bh = as(bd);
            if (!bh) {
              return null;
            }
            const bi = "" + bd.src + ":" + bh;
            let bj;
            if (bd.isPlayerVictim) {
              const damageTime = bd.data.damageTime,
                bk = new Set(),
                bl = new Set(),
                bm = new Set();
              let bn = 0x0;
              for (const bp of null !== (be = af.get(bi)) && void 0x0 !== be ? be : []) {
                bp.dt > damageTime - 0x2710 && bl.add(bp.dt);
                bp.dt > damageTime - 0x3e8 && (bk.add(bp.dt), bm.add(bp.victim), bn++);
              }
              const bo = function (bp, bq, br) {
                var bs;
                const bt = x[bq];
                if (null !== bp.weapon || "bullet" !== bq) {
                  return {
                    ...bt,
                    learned: false
                  };
                }
                let bu = ah.get(bp.weaponHash);
                bu || (bu = new Map(), ah.set(bp.weaponHash, bu), ah.size > 0x100 && ah.delete(ah.keys().next().value));
                if (bu.set(bp.src, Math.max(null !== (bs = bu.get(bp.src)) && void 0x0 !== bs ? bs : 0x0, br)), bu.size > 0x40) {
                  const value = bu.keys().next().value;
                  value !== bp.src && bu.delete(value);
                }
                const bv = Array.from(bu.entries()).filter(([by]) => {
                  return by !== bp.src;
                }).map(([, by]) => {
                  return by;
                }).sort((by, bz) => {
                  return by - bz;
                });
                if (bv.length < 0xa) {
                  return {
                    ...bt,
                    learned: false
                  };
                }
                const bw = bv[Math.min(bv.length - 0x1, Math.floor(.9 * bv.length))],
                  bx = Math.min(0x64, Math.max(bt.perSec, Math.round(bw * 1.5)));
                return {
                  perSec: bx,
                  per10Sec: Math.round(bt.per10Sec * bx / bt.perSec),
                  learned: true
                };
              }(bd, bh, bk.size);
              if (bk.size <= bo.perSec && bl.size <= bo.per10Sec) {
                return null;
              }
              bj = ["bucket(" + bh + ")", "clientTicks(" + bk.size + "/s)", "clientTicks10(" + bl.size + "/10s)", "events(" + bn + "/s)", "victims(" + bm.size + "/s)", "budget(" + bo.perSec + "/" + bo.per10Sec + ")", "learned(" + bo.learned + ")"];
            } else {
              const bk = null !== (bg = null === (bf = ag.get(bi)) || void 0x0 === bf ? void 0x0 : bf.victims.size) && void 0x0 !== bg ? bg : 0x0;
              if (bk < 0x5) {
                return null;
              }
              bj = ["bucket(" + bh + ")", "pedTyped(true)", "victims(" + bk + "/s)"];
            }
            return z.isExceeded(bd.src, 0x1) ? null : (z.increment(bd.src), {
              reason: "event-rate",
              debug: [...bj, "knownWeapon(" + (null !== bd.weapon) + ")"]
            });
          }, bd => {
            if (!bd.weapon || bd.shooter.isInPaintball()) {
              return null;
            }
            const be = "" + bd.src + ":" + bd.weaponHash,
              bf = ac.get(be);
            return bf && bf.flags.size >= 0x6 ? (ac.delete(be), {
              reason: "flags-churn",
              debug: ["distinctFlags(" + Array.from(bf.flags).join(", ") + ")"]
            }) : null;
          }, bd => {
            var be;
            if (!bd.isMelee || !bd.isPlayerVictim || null === bd.claimedDist) {
              return null;
            }
            if (0x100000 & bd.flags) {
              return null;
            }
            if (bd.weapon && "melee" !== bd.weapon.class) {
              return null;
            }
            if (an.has(bd.weaponHash)) {
              return null;
            }
            const bf = bd.weaponHash === hashKey ? 0xa : 0xf,
              position = bd.shooter.Position,
              bg = null === (be = bd.target) || void 0x0 === be ? void 0x0 : be.Position,
              bh = position && bg ? p.default.getDistance(...position, ...bg, false) : null;
            let bi = false;
            return bd.claimedDist <= bf && (bi = null !== bd.serverDist && bd.serverDist > 0x32 && null !== bh && bh > 0x32, !bi) || !bi && null !== bh && bh <= bf + 0x5 ? null : {
              reason: "melee-distance",
              strikes: 0x2,
              debug: ["paintball(" + bd.shooter.isInPaintball() + ")", "blatant(" + bi + ")", "heartbeatDist(" + (null === bh ? "null" : bh.toFixed(0x1)) + ")"]
            };
          }, bd => {
            var be;
            return bd.data.willKill && null !== bd.claimedDist && "bullet" === (null === (be = bd.weapon) || void 0x0 === be ? void 0x0 : be.class) ? "GROUP_SNIPER" === bd.weapon.group ? null : bd.claimedDist > 0xfa ? {
              reason: "kill-distance",
              strikes: 0x2
            } : null : null;
          }, bd => {
            var be, bf, bg, bh, bi;
            bf = void 0x0;
            bg = void 0x0;
            bh = void 0x0;
            bi = void 0x0;
            if (!bd.data.parentGlobalId) {
              return null;
            }
            if (bd.weapon && ["environmental", "vehicle"].includes(bd.weapon.class)) {
              return null;
            }
            if (bd.parentIsPlayer) {
              return null;
            }
            if (0x0 !== bd.parentEntityId && DoesEntityExist(bd.parentEntityId) && 0x2 === GetEntityType(bd.parentEntityId)) {
              return null;
            }
            if (!bd.parentEntity || bd.parentEntity.age < 0x3e8) {
              return CancelEvent(), aa.increment(bd.src), aa.isExceeded(bd.src, 0x5) ? (aa.reset(bd.src), {
                reason: "parent-entity-unknown",
                debug: ["parentEntityId(" + bd.parentEntityId + ")", "parentAge(" + (null === (be = bd.parentEntity) || void 0x0 === be ? void 0x0 : be.age) + ")", "parentModel(" + (null === (bf = bd.parentEntity) || void 0x0 === bf ? void 0x0 : bf.model) + ")", "parentExists(" + (null !== (bh = null === (bg = bd.parentEntity) || void 0x0 === bg ? void 0x0 : bg.exists()) && void 0x0 !== bh ? bh : DoesEntityExist(bd.parentEntityId)) + ")", "dropsInLastMinute(5)"]
              }) : null;
            }
            if (0x1 === bd.parentEntity.type && bd.parentEntity.exists() && "bullet" === (null === (bi = bd.weapon) || void 0x0 === bi ? void 0x0 : bi.class)) {
              const selectedPedWeapon = GetSelectedPedWeapon(bd.parentEntityId);
              if (selectedPedWeapon !== bd.weaponHash) {
                return {
                  reason: "parent-ped-weapon-mismatch",
                  strikes: 0x3,
                  debug: ["pedWeapon(" + (0x0, t.weaponLogName)(selectedPedWeapon) + ")", "parentModel(" + bd.parentEntity.model + ")", "parentResource(" + bd.parentEntity.resource + ")"]
                };
              }
            }
            return null;
          }, bd => {
            var be, bf;
            bf = void 0x0;
            if (bd.data.parentGlobalId || !bd.weapon) {
              return null;
            }
            if ("vehicle" === bd.weapon.class) {
              return DoesEntityExist(bd.shooterPed) && 0x0 === GetVehiclePedIsIn(bd.shooterPed, false) ? {
                reason: "vehicle-weapon-on-foot",
                strikes: 0x2
              } : null;
            }
            const bg = "explosive" === bd.weapon.class && "GROUP_HEAVY" === bd.weapon.group;
            if (!["bullet", "electric", "fire"].includes(bd.weapon.class) && !bg) {
              return null;
            }
            const bh = new Set([...bd.shooter.getRecentHeldWeapons(), DoesEntityExist(bd.shooterPed) ? GetSelectedPedWeapon(bd.shooterPed) : 0x0, bd.shooter.ClientWeapon]);
            if (bh.has(bd.weaponHash)) {
              return null;
            }
            const bi = Array.from(bh).filter(bj => {
              return 0x0 !== bj && null === (0x0, t.weaponByHash)(bj);
            });
            if (bi.length > 0x0) {
              if (bi.some(bl => {
                var bm;
                return null === (bm = ai.get(bl)) || void 0x0 === bm ? void 0x0 : bm.has(bd.weaponHash);
              })) {
                return null;
              }
              const bj = Date.now() - 0x3e8,
                bk = bd.shooter.getRecentShots("damage").find(bl => {
                  return bl.time >= bj && bi.includes(bl.weapon);
                });
              bk && function (bl, bm, bn) {
                const bo = "" + bl + ":" + bm;
                let bp = aj.get(bo);
                if (bp || (bp = new Set(), aj.set(bo, bp), aj.size > 0x200 && aj.delete(aj.keys().next().value)), !bp.has(bn) && (bp.add(bn), ak = true, bp.size >= 0x3)) {
                  let bq = ai.get(bl);
                  bq || (bq = new Set(), ai.set(bl, bq));
                  bq.add(bm);
                  o.default.debug("[DamageAI] weapon alias confirmed " + bl + " -> " + (0x0, t.weaponLogName)(bm));
                }
              }(bk.weapon, bd.weaponHash, null !== (bf = null === (be = bd.shooter.Identifiers) || void 0x0 === be ? void 0x0 : be.license) && void 0x0 !== bf ? bf : bd.src);
            }
            return bd.shooter.isInPaintball() || p.default.isPosInWhitelistZone(bd.shooter.Position, "SpoofedDamage") ? null : {
              reason: "weapon-not-held",
              strikes: 0x2,
              debug: ["held(" + Array.from(bh).map(bj => {
                return (0x0, t.weaponLogName)(bj);
              }).join(", ") + ")"]
            };
          }, bd => {
            var be;
            if (bd.data.parentGlobalId || "bullet" !== (null === (be = bd.weapon) || void 0x0 === be ? void 0x0 : be.class) || !l.default.get("FrameworkInvWeaponCheck", false)) {
              return null;
            }
            const bf = l.default.get("FrameworkInvWeaponWhitelist", {});
            if (bd.weaponHash in bf) {
              return null;
            }
            if (bd.shooter.isInPaintball()) {
              return null;
            }
            if (p.default.isPosInWhitelistZone(bd.shooter.Position, "InvalidWeapon")) {
              return null;
            }
            const bg = r.default.hasWeaponInInventory(bd.src, bd.weaponHash);
            return null === bg || bg ? null : {
              reason: "weapon-not-in-inventory",
              strikes: 0x2
            };
          }, bd => {
            var be;
            if (!(null === (be = bd.weapon) || void 0x0 === be ? void 0x0 : be.projectile) || bd.data.parentGlobalId) {
              return null;
            }
            if (!["explosive", "fire"].includes(bd.weapon.class)) {
              return null;
            }
            if (ao.has(bd.weaponHash)) {
              return null;
            }
            const bf = Date.now() - 0x3a98;
            if (bd.shooter.getRecentShots("projectile").some(bk => {
              return bk.time >= bf && bk.weapon === bd.weaponHash;
            })) {
              return null;
            }
            const bg = {
                reason: "explosive-no-projectile",
                strikes: 0x2
              },
              bh = "" + bd.src + ":" + bd.weaponHash,
              bi = Date.now(),
              bj = ae.get(bh);
            if (void 0x0 !== bj && bi - bj < 0x5dc) {
              return ab.isExceeded("" + bd.src + ":" + bg.reason, 0x1) ? bg : null;
            }
            if (ae.set(bh, bi), ae.size > 0x400) {
              for (const [bk, bl] of ae) bi - bl > 0x5dc && ae.delete(bk);
            }
            return bg;
          }, bd => {
            return bd.data.hitComponent > 0x15 ? {
              reason: "bad-hit-component",
              strikes: 0x2
            } : null;
          }];
        function as(bd, be, bf, bg, bh) {
          be = void 0x0;
          bf = void 0x0;
          bg = void 0x0;
          bh = void 0x0;
          if ("environmental" === (null === (be = bd.weapon) || void 0x0 === be ? void 0x0 : be.class)) {
            return null;
          }
          if ("vehicle" === (null === (bf = bd.weapon) || void 0x0 === bf ? void 0x0 : bf.class) || "GROUP_HEAVY" === (null === (bg = bd.weapon) || void 0x0 === bg ? void 0x0 : bg.group)) {
            return "heavy";
          }
          return !!(0x80000 & bd.flags) && !!(0x400 & bd.flags) || "explosive" === (null === (bh = bd.weapon) || void 0x0 === bh ? void 0x0 : bh.class) ? "explosion" : bd.isMelee ? null : "bullet";
        }
        function at() {
          return !!l.default.get("AntiBadDamage", false);
        }
        function au(bd, be) {
          at() && (CancelEvent(), o.default.debug("[DamageAI] blocked " + be + " from " + bd.src));
        }
        function av(bd, be, bf, bg, bh, bi, bj) {
          bf = void 0x0;
          bg = void 0x0;
          bh = void 0x0;
          bi = void 0x0;
          bj = void 0x0;
          const bk = null !== (bf = ad.get(bd.shooter)) && void 0x0 !== bf ? bf : 0x0;
          if (bk >= 0x5) {
            return;
          }
          ad.set(bd.shooter, bk + 0x1);
          const bl = ["reason(" + be.reason + ")", "weapon(" + (0x0, t.weaponLogName)(bd.weaponHash) + ")", "weaponClass(" + (null !== (bh = null === (bg = bd.weapon) || void 0x0 === bg ? void 0x0 : bg.class) && void 0x0 !== bh ? bh : "unknown") + ")", "flags(" + bd.flags + ")", "damage(" + bd.data.weaponDamage + ")", "damageType(" + bd.data.damageType + ")", "melee(" + bd.isMelee + ")", "willKill(" + bd.data.willKill + ")", "claimedDist(" + bd.claimedDist + ")", "serverDist(" + bd.serverDist + ")", "selectedWeapon(" + (0x0, t.weaponLogName)(DoesEntityExist(bd.shooterPed) ? GetSelectedPedWeapon(bd.shooterPed) : 0x0) + ")", "clientWeapon(" + (0x0, t.weaponLogName)(bd.shooter.ClientWeapon) + ")", "recentHeld(" + bd.shooter.getRecentHeldWeapons().map(bm => {
            return (0x0, t.weaponLogName)(bm);
          }).join(", ") + ")", "target(" + (null !== (bi = bd.target) && void 0x0 !== bi ? bi : "unknown") + ")", ...(null !== (bj = be.debug) && void 0x0 !== bj ? bj : []).map(String), "data(" + JSON.stringify(bd.data) + ")"];
          o.default.debug("[DamageAI] " + be.reason + " from " + bd.shooter.getNameString());
          n.default.addClientDetection(bd.src, {
            type: 0x61,
            data: [],
            debugData: bl,
            secret: !at()
          });
        }
        const aw = new q.default(0x3a98),
          ax = new q.default(0x3a98),
          ay = new q.default(0x7530),
          az = new q.default(0x2710),
          ba = new q.default(0xbb8),
          bb = new q.default(0x7d0),
          bc = {};
      },
      [0x1eb0]: function (h, i, j) {
        var k = this && this.__importDefault || function (aj) {
          return aj && aj.__esModule ? aj : {
            default: aj
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.initEntityHandler = function () {
          n.Entities.init();
          n.Entities.onCreating(aj => {
            var ak, al;
            al = void 0x0;
            aj.model && (!function (am) {
              if (!m.default.get("EnableRemoteEventLogging", false)) {
                return;
              }
              const an = o.default.get(am.playerId),
                ao = 0x0 === am.popType || 0x7 === am.popType;
              s.default.handleEventLog({
                type: "entityCreating",
                player: an,
                owner: am.playerId,
                pos: am.position(),
                data: {
                  entityId: am.entityId,
                  netId: am.networkId(),
                  model: am.model,
                  entityPopType: am.popType,
                  entityType: am.type,
                  vehicleType: am.vehicleType,
                  script: am.resource,
                  driver: ao ? am.driver() : 0x0,
                  velocity: ao ? am.velocity() : null
                }
              }, {
                holdMs: n.ENTITY_LOG_HOLD_MS,
                holder: am
              });
            }(aj), function (am) {
              var an;
              if ("gta5" !== m.default.get("Game")) {
                return;
              }
              try {
                const ao = null !== (an = u.default.getCached("entityNames")) && void 0x0 !== an ? an : {};
                if (am.model in ao) {
                  return;
                }
                (0x0, x.queueEntityResolution)(am);
              } catch {}
            }(aj), aj.playerId && (null === (ak = o.default.list()[aj.playerId]) || void 0x0 === ak ? void 0x0 : ak.isAdminFrozen()) ? aj.remove("admin-frozen", {
              detail: "frozen by admin"
            }) : function (am) {
              if (!m.default.get("EntityValidation", true)) {
                return false;
              }
              const an = t.LargeEntities[am.model];
              if (!an) {
                return false;
              }
              const ao = m.default.get("EntityValidationWhitelist", {});
              if (am.model in ao) {
                return false;
              }
              return p.default.addClientDetection(am.playerId, {
                type: 0x36,
                data: ["owner(" + am.playerId + ")", "hash(" + am.model + ")", "name(" + an + ")"]
              }), am.remove("entity-validation", {
                detail: an,
                detected: true
              }), true;
            }(aj) || function (am) {
              if (!m.default.get("EntityValidation", true)) {
                return false;
              }
              if (!ah.some(an => {
                return an.model === am.model && an.popType === am.popType;
              })) {
                return false;
              }
              return p.default.addClientDetection(am.playerId, {
                type: 0x36,
                data: ["owner(" + am.playerId + ")", "hash(" + am.model + ")", "popType(" + am.popType + ")"]
              }), am.remove("entity-validation", {
                detected: true
              }), true;
            }(aj) || (!function (am) {
              if (!m.default.get("SusVehicleLimiter", false)) {
                return;
              }
              if (!(am.model in t.SusVehicles)) {
                return;
              }
              aa.increment(am.playerId);
              aa.isExceeded(am.playerId, 0xa) && p.default.addClientDetection(am.playerId, {
                type: 0x46,
                data: ["hash(" + t.SusVehicles[am.model] + ")"],
                debugData: ["vehicleType(" + am.vehicleType + ")"],
                secret: true
              });
            }(aj), (0x0, y.ambientEntityRatelimit)(aj), (null === (al = o.default.get(aj.playerId)) || void 0x0 === al ? void 0x0 : al.isAdmin()) || function (am) {
              var an, ao, ap, aq;
              ao = void 0x0;
              ap = void 0x0;
              aq = void 0x0;
              const ar = m.default.get("EntitySpawnMinPlaytime", 0x0);
              if (ar <= 0x0) {
                return false;
              }
              if (am.model in m.default.get("EntitySpawnMinPlaytimeWhitelist", {})) {
                return false;
              }
              const as = o.default.get(am.playerId),
                at = w.default.getEffectivePlaytime(as);
              if (null === at || at >= ar) {
                return false;
              }
              const au = null !== (ao = null === (an = as.Identifiers) || void 0x0 === an ? void 0x0 : an.license) && void 0x0 !== ao ? ao : am.playerId;
              return function (av, aw, ax, ay, az) {
                af || (af = new v.default(l.default.join(GetResourcePath(GetCurrentResourceName()), "entityblock.log")));
                const ba = Date.now();
                let bb = ag.get(aw);
                if ((!bb || ba - bb.windowStart > 0x3e8) && (bb && bb.suppressed > 0x0 && af.write("license(" + aw + ") player(" + ax + ") suppressed(" + bb.suppressed + ") additional blocked spawns"), bb = {
                  windowStart: ba,
                  count: 0x0,
                  suppressed: 0x0
                }, ag.set(aw, bb), ag.size > 0x200)) {
                  for (const [bc, bd] of ag) ba - bd.windowStart > 0x2710 && ag.delete(bc);
                }
                if (bb.count++, bb.count > 0x5) {
                  return void bb.suppressed++;
                }
                af.write("license(" + aw + ") player(" + ax + ") id(" + av.playerId + ") playtime(" + ay + "/" + az + "min) hash(" + av.model + ") entType(" + av.type + ") popType(" + av.popType + ")");
              }(am, au, null !== (aq = null === (ap = as.Identifiers) || void 0x0 === ap ? void 0x0 : ap.name) && void 0x0 !== aq ? aq : "unknown", at, ar), am.remove("playtime-gate", {
                detail: "" + at + "/" + ar + "min",
                detected: false
              }), true;
            }(aj) || (!function (am) {
              var an;
              if (!m.default.get("LocalVehicleSpawnerCheck", false)) {
                return;
              }
              if (0x5 !== am.popType) {
                return;
              }
              if (0x2 !== am.type) {
                return;
              }
              const ao = o.default.get(am.playerId);
              if (!ao) {
                return;
              }
              const ap = am.position();
              if (!ap) {
                return;
              }
              const playerPed = GetPlayerPed(am.playerId),
                aq = null !== (an = ao.Position) && void 0x0 !== an ? an : GetEntityCoords(playerPed),
                entityCoords = GetEntityCoords(playerPed),
                ar = r.default.getDistance(...aq, ...ap, false),
                as = r.default.getDistance(...entityCoords, ...ap, false),
                at = am.driver();
              if (ar < 0x8 && as < 0x8 && [0x0, playerPed].includes(at) && "train" !== am.vehicleType) {
                const entityVelocity = GetEntityVelocity(am.entityId);
                p.default.addClientDetection(am.playerId, {
                  type: 0x45,
                  data: ["local-vehicle", "distance(" + ar.toFixed(0x1) + "m)", "hash(" + am.model + ")", "type(" + am.type + ")"],
                  debugData: ["distance1(" + ar.toFixed(0x1) + "m)", "distance2(" + as.toFixed(0x1) + "m)", "playerPos1(" + aq.map(au => {
                    return au.toFixed(0x1);
                  }).join(", ") + ")", "playerPos2(" + entityCoords.map(au => {
                    return au.toFixed(0x1);
                  }).join(", ") + ")", "entityPos(" + ap.map(au => {
                    return au.toFixed(0x1);
                  }).join(", ") + ")", "vehicleType(" + am.vehicleType + ")", "resource(" + am.resource + ")", "driver(" + at + ")", "velocity(" + entityVelocity.map(au => {
                    return au.toFixed(0x1);
                  }).join(", ") + ")"]
                });
              }
            }(aj), function (am) {
              var an;
              if (!m.default.get("AntiVehicleThrowing", false)) {
                return;
              }
              if (0x2 !== am.type) {
                return;
              }
              if (0x0 !== am.driver()) {
                return;
              }
              if (["plane", "heli", "train"].includes(null !== (an = am.vehicleType) && void 0x0 !== an ? an : "")) {
                return;
              }
              const ao = o.default.get(am.playerId);
              if (!ao) {
                return;
              }
              const ap = am.position();
              if (!ap) {
                return;
              }
              const aq = Date.now();
              let ar = 0x0,
                as = null;
              const at = () => {
                const au = am.velocity(),
                  av = au ? Math.hypot(au[0x0], au[0x1], au[0x2]) : 0x0,
                  aw = au ? au[0x0] + au[0x1] + au[0x2] : 0x0,
                  ax = m.default.get("AntiVehicleThrowingVelocity", 0x37);
                if (av > ax) {
                  ab.increment(am.playerId);
                  const ay = 0x2 * ax,
                    az = ab.isExceeded(am.playerId, 0x5) || av > ay;
                  if (az) {
                    const position = ao.Position,
                      ba = r.default.getDistance(...position, ...ap, false),
                      popType = am.popType;
                    p.default.addClientDetection(am.playerId, {
                      type: 0x4e,
                      data: ["hash(" + am.model + ")"],
                      debugData: ["distance(" + ba.toFixed(0x1) + "m)", "velocity(" + av.toFixed(0x2) + "m/s)", "legacyVelocity(" + aw.toFixed(0x2) + ")", "hash(" + am.model + ")", "type(" + am.type + ")", "popType(" + popType + ")", "vehicleType(" + am.vehicleType + ")", "time(" + (Date.now() - aq) + "ms)"],
                      secret: true
                    });
                  }
                  aw > ax && am.remove("vehicle-throwing", {
                    detail: "velocity(" + av.toFixed(0x1) + ")",
                    detected: az
                  });
                  as && clearInterval(as);
                }
                ar >= 0x3 && as && clearInterval(as);
                ar++;
              };
              at();
              as = setInterval(at, 0x64);
            }(aj), function (am) {
              if ("rdr3" !== m.default.get("Game")) {
                return;
              }
              if (am.model === GetHashKey("mp_male") && 0x8 == am.popType && !am.isVisible()) {
                const an = am.position(),
                  ao = o.default.get(am.playerId),
                  ap = null == ao ? void 0x0 : ao.Position,
                  aq = r.default.getDistance(...ap, ...an, true);
                p.default.addClientDetection(am.playerId, {
                  type: 0x4b,
                  data: ["cageprop", "entityId(" + am.entityId + ")", "entityModel(" + am.model + ")", "dist(" + aq.toFixed(0x1) + "m)"],
                  secret: true
                });
              }
            }(aj), aj.onResolved(["resource"], am => {
              var an;
              if (am.logRecord && am.resource) {
                const data = am.logRecord.data;
                data && (data.script = am.resource);
              }
              am.exists() && ((null === (an = o.default.get(am.playerId)) || void 0x0 === an ? void 0x0 : an.isAdmin()) || (function (ao) {
                if (s.default.RecentEntityIds.add(ao.entityId), ao.plate(), s.default.EntityRecordingStarted > 0x0) {
                  let ap = ao.model.toString();
                  ao.resource && (ap = "" + ao.resource + ":" + ao.model);
                  s.default.SpawnedEntities.add(ap);
                }
              }(am), function (ao, ap) {
                if (!ao) {
                  return false;
                }
                try {
                  return m.default.get("DetectionWhitelistSettings", []).some(aq => {
                    if (!aq.whitelist.includes(ap)) {
                      return false;
                    }
                    return r.default.getDistance(ao[0x0], ao[0x1], ao[0x2], aq.position[0x0], aq.position[0x1], aq.position[0x2], true) < aq.radius;
                  });
                } catch {
                  return false;
                }
              }(am.position(), "Entities") || (function (ao) {
                if (!m.default.get("EntityProtection", false)) {
                  return;
                }
                if (ao.resource || 0x0 !== ao.popType) {
                  return;
                }
                const ap = m.default.get("EntityProtectionWhitelist", {});
                if (ao.model in ap) {
                  return;
                }
                p.default.addClientDetection(ao.playerId, {
                  type: 0x33,
                  data: ["unknown-entity", "popType(" + ao.popType + ")", "entType(" + ao.type + ")", "owner(" + ao.playerId + ")", "hash(" + ao.model + ")", "resource(" + ao.resource + ")"]
                });
                ao.remove("entity-protection", {
                  detected: true
                });
              }(am), function (ao) {
                var ap, aq;
                aq = void 0x0;
                const ar = m.default.get("EntityConfig", z);
                if (0x0 === ar.rules.length) {
                  return;
                }
                const {
                  rules: as
                } = ar;
                if (m.default.get("PropResourceWhitelist", []).includes(null !== (ap = ao.resource) && void 0x0 !== ap ? ap : "")) {
                  return;
                }
                for (const [at, au] of as.entries()) {
                  const {
                      models: av,
                      action: aw
                    } = au,
                    ax = au.entityTypes || [],
                    ay = au.popTypes || [],
                    az = 0x0 === ax.length || ax.includes(ao.type),
                    ba = 0x0 === ay.length || ay.includes(ao.popType);
                  if (!az || !ba) {
                    continue;
                  }
                  let bb = "*" in av,
                    bc = ao.model.toString();
                  if (bb || (bb = bc in av, !bb && ao.resource && (bc = "" + ao.resource + ":" + ao.model, bb = bc in au.models)), !bb) {
                    continue;
                  }
                  if ("allow" === aw) {
                    return;
                  }
                  const bd = null !== (aq = au.models[bc]) && void 0x0 !== aq ? aq : bc;
                  return p.default.addClientDetection(ao.playerId, {
                    type: 0x57,
                    data: ["rule(#" + (at + 0x1) + ")", "action(" + aw + ")", "popType(" + ao.popType + ")", "entType(" + ao.type + ")", "owner(" + ao.playerId + ")", "resource(" + ao.resource + ")", "hash(" + bd + ")"]
                  }), void (m.default.get("EntityFirewallDelete", true) && ao.remove("entity-firewall", {
                    detail: "rule#" + (at + 0x1) + ":" + bd,
                    detected: true
                  }));
                }
                "deny" === ar.defaultAction && (p.default.addClientDetection(ao.playerId, {
                  type: 0x57,
                  data: ["rule(default)", "action(deny)", "popType(" + ao.popType + ")", "entType(" + ao.type + ")", "owner(" + ao.playerId + ")", "resource(" + ao.resource + ")", "hash(" + ao.model + ")"]
                }), m.default.get("EntityFirewallDelete", true) && ao.remove("entity-firewall", {
                  detail: "rule:default",
                  detected: true
                }));
              }(am), function (ao) {
                if (!m.default.get("EnableEntityAttachWhitelist", false)) {
                  return;
                }
                setTimeout(() => {
                  var ap;
                  if ("trailer" === ao.vehicleType || "removed" === ao.status) {
                    return;
                  }
                  if (!ao.exists()) {
                    return;
                  }
                  if (ae.has(ao.model)) {
                    return;
                  }
                  const entityAttachedTo = GetEntityAttachedTo(ao.entityId);
                  if (!entityAttachedTo) {
                    return;
                  }
                  const aq = n.Entities.getById(entityAttachedTo);
                  if (!aq) {
                    return;
                  }
                  const ar = m.default.get("EntityAttachWhitelist", []);
                  if (ar.includes(ao.model.toString()) || ar.includes(null !== (ap = ao.resource) && void 0x0 !== ap ? ap : "")) {
                    return;
                  }
                  if (aq.playerId === ao.playerId) {
                    return;
                  }
                  if (IsPedAPlayer(entityAttachedTo) && IsPedAPlayer(ao.entityId)) {
                    return;
                  }
                  const as = o.default.get(ao.playerId),
                    at = o.default.get(aq.playerId);
                  as && p.default.addClientDetection(as.Id, {
                    type: 0x52,
                    data: ["attachedOwner(" + as + ")", "attachHostOwner(" + at + ")", "attachedModel(" + ao.model + ")", "attachedResource(" + ao.resource + ")"],
                    debugData: ["entityHandler", "attachedId(" + ao.entityId + ")", "attachedType(" + ao.type + ")", "attachedPopType(" + ao.popType + ")", "attachedResource(" + ao.resource + ")", "attachedAge(" + ao.age + "ms)", "attachHostModel(" + aq.model + ")", "attachHostType(" + aq.type + ")", "attachHostPopType(" + aq.popType + ")", "attachHostResource(" + aq.resource + ")", "attachHostAge(" + aq.age + "ms)"]
                  });
                }, 0x64);
              }(am), ad.has(am.popType) && (function (ao) {
                var ap;
                const aq = m.default.get("PropListType", "blacklist").toLowerCase(),
                  ar = m.default.get("PropList", {});
                let as = ao.model in ar;
                if (!as && ao.resource) {
                  as = GetHashKey("" + ao.resource + ":" + ao.model) in ar;
                }
                let at = false;
                "whitelist" !== aq || as || (at = true);
                "blacklist" === aq && as && (at = true);
                m.default.get("PropResourceWhitelist", []).includes(null !== (ap = ao.resource) && void 0x0 !== ap ? ap : "") && (at = false);
                if (!at) {
                  return;
                }
                const au = as ? ar[ao.model] : ao.model.toString();
                p.default.addClientDetection(ao.playerId, {
                  type: 0x1d,
                  data: ["popType(" + ao.popType + ")", "entType(" + ao.type + ")", "owner(" + ao.playerId + ")", "listType(" + aq + ")", "resource(" + ao.resource + ")", "hash(" + au + ")"]
                });
                ao.remove("prop-list", {
                  detail: "" + aq + ":" + au,
                  detected: true
                });
              }(am), function (ao) {
                if (!m.default.get("EntityValidation", true)) {
                  return;
                }
                if (!ao.resource || !["FiniAC"].includes(ao.resource)) {
                  return;
                }
                p.default.addClientDetection(ao.playerId, {
                  type: 0x36,
                  data: ["resource(" + ao.resource + ")", "hash(" + ao.model + ")"]
                });
              }(am), function (ao) {
                var ap;
                if (!m.default.get("AntiArmedPeds", false)) {
                  return;
                }
                if (0x1 !== ao.type) {
                  return;
                }
                if (!ao.exists() || IsPedAPlayer(ao.entityId)) {
                  return;
                }
                const selectedPedWeapon = GetSelectedPedWeapon(ao.entityId);
                if (0x0 === selectedPedWeapon || ai.has(selectedPedWeapon)) {
                  return;
                }
                const aq = m.default.get("ArmedPedWhitelist", {}),
                  ar = m.default.get("PropResourceWhitelist", []).includes(null !== (ap = ao.resource) && void 0x0 !== ap ? ap : "");
                if (ar || ao.model in aq || selectedPedWeapon in aq) {
                  return;
                }
                p.default.addClientDetection(ao.playerId, {
                  type: 0x2e,
                  data: ["popType(" + ao.popType + ")", "owner(" + ao.playerId + ")", "resource(" + ao.resource + ")", "pedHash(" + ao.model + ")", "weaponHash(" + selectedPedWeapon + ")"]
                });
                ao.remove("armed-ped", {
                  detail: "weapon(" + selectedPedWeapon + ")",
                  detected: true
                });
              }(am), function (ao) {
                var ap;
                const aq = m.default.get("MaxEntityCreateDistance", 0x4b);
                if (aq <= 0x0) {
                  return;
                }
                if (m.default.get("PropResourceWhitelist", []).includes(null !== (ap = ao.resource) && void 0x0 !== ap ? ap : "")) {
                  return;
                }
                if (m.default.get("MaxEntityCreateDistanceWhitelist", []).includes(ao.model)) {
                  return;
                }
                const ar = ao.position();
                if (!ar) {
                  return;
                }
                const playerPed = GetPlayerPed(ao.playerId),
                  entityCoords = GetEntityCoords(playerPed),
                  as = r.default.getDistance(...entityCoords, ...ar, false);
                if (as <= aq) {
                  return;
                }
                setTimeout(() => {
                  if (!DoesEntityExist(ao.entityId)) {
                    return;
                  }
                  r.default.getDistance(...GetEntityCoords(playerPed), ...GetEntityCoords(ao.entityId), true) < aq || (p.default.addClientDetection(ao.playerId, {
                    type: 0x2a,
                    data: ["distance(" + Math.round(as) + "m)", "playerPos(" + entityCoords.join(", ") + ")", "entityPos(" + ar.join(", ") + ")", "popType(" + ao.popType + ")", "entType(" + ao.type + ")", "owner(" + ao.playerId + ")", "hash(" + ao.model + ")"]
                  }), ao.remove("max-distance", {
                    detail: "" + Math.round(as) + "m",
                    detected: true
                  }));
                }, 0xbb8);
              }(am), function (ao) {
                var ap;
                const aq = m.default.get("PropRatelimitMax", 0xa);
                if (0x0 === aq) {
                  return;
                }
                const ar = m.default.get("PropRatelimitWhitelist", {});
                if (ao.model in ar) {
                  return;
                }
                if (m.default.get("PropResourceWhitelist", []).includes(null !== (ap = ao.resource) && void 0x0 !== ap ? ap : "")) {
                  return;
                }
                const playerId = ao.playerId;
                if ("0" === playerId) {
                  return;
                }
                const as = 0x3e8 * m.default.get("PropRatelimitTimer", 0x14);
                let at = ac[playerId];
                at || (at = ac[playerId] = {
                  times: [],
                  start: 0x0
                });
                const au = Date.now(),
                  av = au - as,
                  times = at.times;
                for (; at.start < times.length && times[at.start] <= av;) at.start++;
                at.start > 0x40 && 0x2 * at.start >= times.length && (times.splice(0x0, at.start), at.start = 0x0);
                const aw = times.length - at.start;
                if (aw >= aq) {
                  return p.default.addClientDetection(playerId, {
                    type: 0x1e,
                    data: ["entityCount(" + aw + ")", "popType(" + ao.popType + ")", "entType(" + ao.type + ")", "owner(" + playerId + ")", "resource(" + ao.resource + ")", "hash(" + ao.model + ")"]
                  }), void ao.remove("prop-ratelimit", {
                    detail: "count(" + aw + ")",
                    detected: true
                  });
                }
                times.push(au);
              }(am)))));
            }))));
          });
        };
        const l = k(j(0x1b10)),
          m = k(j(0x8c0)),
          n = j(0x1810),
          o = k(j(0xea5)),
          p = k(j(0x25d5)),
          q = k(j(0x1c19)),
          r = k(j(0x109a)),
          s = k(j(0x12a0)),
          t = j(0x1a21),
          u = k(j(0x4e)),
          v = k(j(0x1d25)),
          w = k(j(0x25c8)),
          x = j(0x2c7),
          y = j(0x25c),
          z = {
            defaultAction: "allow",
            rules: [],
            ratelimits: []
          },
          aa = new q.default(0x2710),
          ab = new q.default(0x2710),
          ac = {},
          ad = new Set([0x0, 0x7, 0x8, 0x9]),
          ae = new Set(["prop_amb_phone", "prop_npc_phone_02", "hei_prop_heist_cash_pile", "prop_anim_cash_pile_01", "bkr_prop_cutter_moneypage", "p_cash_envelope_01_s"].map(aj => {
            return GetHashKey(aj);
          }));
        let af = null;
        const ag = new Map(),
          ah = [{
            model: GetHashKey("player_one"),
            popType: 0x5
          }],
          ai = new Set([GetHashKey("WEAPON_UNARMED"), GetHashKey("WEAPON_ANIMAL")]);
      },
      [0x114]: function (h, i, j) {
        var k = this && this.__importDefault || function (an) {
          return an && an.__esModule ? an : {
            default: an
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.onProjectileLaunch = function (an, ao) {
          var ap, aq, ar;
          aq = void 0x0;
          ar = void 0x0;
          const as = null == an ? void 0x0 : an.toString();
          if (!as) {
            return;
          }
          const at = (null !== (ap = null == ao ? void 0x0 : ao.weaponHash) && void 0x0 !== ap ? ap : 0x0) >>> 0x0,
            au = Date.now(),
            av = null !== (aq = s.get(as)) && void 0x0 !== aq ? aq : [];
          av.push({
            weapon: at,
            time: au
          });
          const aw = au - r.LaunchWindowMs;
          if (s.set(as, av.filter(ax => {
            return ax.time >= aw;
          }).slice(-r.MaxLaunchRecords)), ab.has(at)) {
            const ax = null !== (ar = t.get(as)) && void 0x0 !== ar ? ar : [];
            ax.push({
              weapon: at,
              time: au
            });
            const ay = au - r.MineWindowMs;
            t.set(as, ax.filter(az => {
              return az.time >= ay;
            }).slice(-r.MaxMineRecords));
          }
        };
        i.onExplosion = function (an, ao) {
          const ap = null == an ? void 0x0 : an.toString(),
            aq = m.default.get(ap);
          if (!aq) {
            return n.default.debug("Player " + an + " sent an explosion but could not be found"), void CancelEvent();
          }
          if (aq.isAdminFrozen()) {
            return void CancelEvent();
          }
          if (!l.default.get("ExplosionAI", false)) {
            return;
          }
          const ar = r,
            explosionType = ao.explosionType,
            as = ar.ProjectileTypes.has(explosionType) ? "projectile" : ar.VehicleTypes.has(explosionType) ? "vehicle" : ar.ObjectTypes.has(explosionType) ? "object" : ar.HarmlessTypes.has(explosionType) ? "harmless" : null;
          if (!as) {
            return;
          }
          const at = function (au, av, aw, ax, ay) {
            const az = r,
              ba = aw.cu && aw.cv ? aw.cv : 0x0,
              bb = 0x0 !== ba;
            let bc = null;
            if (ba) {
              const getEntityFromNetworkId = NetworkGetEntityFromNetworkId(ba);
              getEntityFromNetworkId && 0x0 !== getEntityFromNetworkId && DoesEntityExist(getEntityFromNetworkId) && (bc = getEntityFromNetworkId);
            }
            const bd = (aw.ownerNetId && 0x0 !== aw.ownerNetId ? aw.ownerNetId : 0x0) || (aw.cw && 0x0 !== aw.cw ? aw.cw : 0x0);
            let be = null;
            if (bd) {
              const getEntityFromNetworkId = NetworkGetEntityFromNetworkId(bd);
              getEntityFromNetworkId && 0x0 !== getEntityFromNetworkId && DoesEntityExist(getEntityFromNetworkId) && (be = getEntityFromNetworkId);
            }
            let bf = null,
              none = "none";
            const bg = null != aw.posX && null != aw.posY && null != aw.posZ ? [aw.posX, aw.posY, aw.posZ] : null;
            if (bb) {
              bc && (bf = GetEntityCoords(bc), none = "attach");
            } else {
              if (bg) {
                Math.abs(bg[0x0]) < az.OriginEpsilon && Math.abs(bg[0x1]) < az.OriginEpsilon && Math.abs(bg[0x2]) < az.OriginEpsilon || (bf = bg, none = "payload");
              }
            }
            if (!bf) {
              if (be) {
                bf = GetEntityCoords(be);
                none = "owner";
              } else {
                const playerPed = GetPlayerPed(au);
                playerPed && DoesEntityExist(playerPed) && (bf = GetEntityCoords(playerPed), none = "ped");
              }
            }
            return {
              sender: au,
              player: av,
              data: aw,
              expType: ax,
              category: ay,
              pos: bf,
              posSource: none,
              relative: bb,
              attachNetId: ba,
              attachEntity: bc,
              attachTracked: bc ? p.Entities.getById(bc) : null,
              ownerEntity: be
            };
          }(ap, aq, ao, explosionType, as);
          switch (n.default.debug("explosion src=" + ap + " type=" + explosionType + " cat=" + as + " pos=" + (at.pos ? ak(at.pos) : "none") + " (" + at.posSource + ") attach=" + at.attachNetId), as) {
            case "harmless":
              return void function (au) {
                const av = r;
                if (au.pos && ("payload" === au.posSource || "attach" === au.posSource)) {
                  al(au.expType, au.pos, au.sender);
                  const aw = v.get(au.sender),
                    ax = Date.now();
                  aw && ax - aw.time <= av.DispersionPairWindowMs && aj(aw.pos, au.pos) >= av.DispersionMinDist && (y.increment(au.sender), y.isExceeded(au.sender, av.DispersionThreshold) && (y.reset(au.sender), o.default.addClientDetection(au.sender, {
                    type: 0x54,
                    debugData: ["reason(dispersion)", "type(" + au.expType + ")", "dist(" + aj(aw.pos, au.pos).toFixed(0x1) + "m)", "dt(" + (ax - aw.time) + "ms)"],
                    secret: true
                  })));
                  v.set(au.sender, {
                    pos: au.pos,
                    time: ax
                  });
                }
              }(at);
            case "projectile":
              return void function (au) {
                const av = r,
                  aw = au.data.cx ? au.data.cx >>> 0x0 : null;
                if (aw === aa) {
                  return ah(au, "weapon-explosion");
                }
                if (au.data.cy) {
                  return ah(au, "other-player-explosive");
                }
                if (function (ax) {
                  const ay = u.get(ax.sender);
                  return !!ay && ay.expType === ax.expType && Date.now() - ay.time <= r.SameTypeChainMs;
                }(au)) {
                  return ah(au, "same-type-chain");
                }
                if (0x2 === au.expType && ad(t, au.sender, aw, av.MineWindowMs)) {
                  return ah(au, "mine-consumed");
                }
                if (ad(s, au.sender, aw, av.LaunchWindowMs)) {
                  return ah(au, "launch-consumed");
                }
                if (au.pos && ("payload" === au.posSource || "attach" === au.posSource)) {
                  const position = au.player.Position;
                  if (position && aj(position, au.pos) <= av.WeaponFallbackRadius) {
                    const ax = au.player.getRecentHeldWeapons();
                    if (null == aw || ax.some(ay => {
                      return ay >>> 0x0 === aw;
                    })) {
                      return ah(au, "held-weapon-nearby");
                    }
                  }
                }
                ai(au, "no-projectile-launch");
              }(at);
            case "vehicle":
              return void ae(at, 0x2);
            case "object":
              return void ae(at, 0x3);
          }
        };
        i.hasRecentExplosionBySender = function (an, ao, ap, aq) {
          const ar = Date.now() - aq;
          return w.some(as => {
            return as.sender === an && as.time >= ar && aj(ao, as.pos) <= ap;
          });
        };
        const l = k(j(0x8c0)),
          m = k(j(0xea5)),
          n = k(j(0x1272)),
          o = k(j(0x25d5)),
          p = j(0x1810),
          q = k(j(0x1c19)),
          r = {
            Block: true,
            ProjectileTypes: new Set([0x0, 0x1, 0x2, 0x3, 0x4, 0x13, 0x16, 0x20, 0x26, 0x27]),
            VehicleTypes: new Set([0x6, 0x7, 0x8, 0xa, 0xf, 0x11, 0x1a, 0x1d, 0x1f, 0x25]),
            ObjectTypes: new Set([0x9, 0xe, 0x17, 0x1b, 0x1c, 0x22]),
            HarmlessTypes: new Set([0xb, 0xc, 0xd, 0x14, 0x15, 0x18, 0x1e, 0x23]),
            LaunchWindowMs: 0x2710,
            MaxLaunchRecords: 0x40,
            MineWindowMs: 0x1b7740,
            MaxMineRecords: 0xc,
            SameTypeChainMs: 0x5dc,
            WeaponFallbackRadius: 0x4b,
            MinEntityAgeMs: 0x1388,
            TooYoungScoreAtZeroAge: 0x5,
            TooYoungScoreThreshold: 0xc,
            TooYoungScoreWindowMs: 0x7530,
            MaxSenderDistance: 0x1f4,
            VehicleRadius: 0xc,
            ObjectRadius: 0xa,
            VehicleRadiusByType: new Map([[0x7, 0x12], [0x8, 0x28], [0x11, 0x19], [0x1f, 0x3c]]),
            ObjectRadiusByType: new Map([[0x9, 0x19]]),
            AmbientPopTypes: new Set([0x1, 0x2, 0x3, 0x4, 0x5, 0x6]),
            RemovedEntityWindowMs: 0x1388,
            EntityChainWindowMs: 0x5dc,
            EntityChainRadius: 0x19,
            ExplosionChain: new Map([[0x1f, {
              FromTypes: new Set([0x1e]),
              WindowMs: 0x5dc,
              Radius: 0x5a
            }]]),
            OriginEpsilon: 0x5,
            DispersionMinDist: 0x96,
            DispersionPairWindowMs: 0x1388,
            DispersionThreshold: 0x4
          },
          s = new Map(),
          t = new Map(),
          u = new Map(),
          v = new Map(),
          w = [],
          x = new q.default(0x36ee80),
          y = new q.default(0x927c0),
          z = new q.default(r.TooYoungScoreWindowMs),
          aa = GetHashKey("WEAPON_EXPLOSION") >>> 0x0,
          ab = new Set([GetHashKey("WEAPON_STICKYBOMB") >>> 0x0, GetHashKey("WEAPON_PROXMINE") >>> 0x0]);
        function ac(an, ao) {
          for (const [ap, aq] of an) {
            const ar = aq.filter(as => {
              return as.time >= ao;
            });
            0x0 === ar.length ? an.delete(ap) : ar.length !== aq.length && an.set(ap, ar);
          }
        }
        function ad(an, ao, ap, aq) {
          const ar = an.get(ao);
          if (!ar || 0x0 === ar.length) {
            return false;
          }
          const as = Date.now() - aq;
          let at = -0x1;
          if (null != ap) {
            for (let au = ar.length - 0x1; au >= 0x0; au--) if (ar[au].time >= as && ar[au].weapon === ap) {
              at = au;
              break;
            }
          }
          if (-0x1 === at) {
            for (let au = ar.length - 0x1; au >= 0x0; au--) if (ar[au].time >= as) {
              at = au;
              break;
            }
          }
          return -0x1 !== at && (ar.splice(at, 0x1), true);
        }
        function ae(an, ao, ap, aq) {
          ap = void 0x0;
          aq = void 0x0;
          const ar = r;
          if (an.data.cz) {
            return ah(an, "map-dummy");
          }
          let as = false,
            at = null;
          const au = av => {
            null != av && (null == at || av < at) && (at = av);
          };
          if (an.attachEntity) {
            const entityType = GetEntityType(an.attachEntity);
            if (entityType === ao || 0x3 === ao && 0x2 === entityType) {
              const {
                verdict: av,
                ageMs: aw
              } = af(an.attachEntity, an.attachTracked);
              if ("ok" === av) {
                return ah(an, "attach-entity");
              }
              "too-young" === av && (as = true, au(aw));
            }
          } else {
            if (an.relative && function (av) {
              var aw;
              const ax = r;
              for (const ay of p.Entities.getRemovedEntities(ax.RemovedEntityWindowMs)) {
                if (ay.type !== av) {
                  continue;
                }
                const az = null != ay.popType && ax.AmbientPopTypes.has(ay.popType),
                  ba = (null !== (aw = ay.timeRemoved) && void 0x0 !== aw ? aw : Date.now()) - ay.timeCreated;
                if (az || ba >= ax.MinEntityAgeMs) {
                  return true;
                }
              }
              return false;
            }(ao)) {
              return ah(an, "removed-entity");
            }
          }
          if (an.pos) {
            const av = ag(an, null !== (ap = (0x2 === ao ? ar.VehicleRadiusByType : ar.ObjectRadiusByType).get(an.expType)) && void 0x0 !== ap ? ap : 0x2 === ao ? ar.VehicleRadius : ar.ObjectRadius, ao);
            if (av.found) {
              return ah(an, "nearby-entity");
            }
            if (as = as || av.tooYoung, au(av.youngestAgeMs), 0x3 === ao) {
              const ax = ag(an, null !== (aq = ar.VehicleRadiusByType.get(an.expType)) && void 0x0 !== aq ? aq : ar.VehicleRadius, 0x2);
              if (ax.found) {
                return ah(an, "nearby-vehicle");
              }
              as = as || ax.tooYoung;
              au(ax.youngestAgeMs);
            }
            const aw = ar.ExplosionChain.get(an.expType);
            if (aw && am(aw.FromTypes, an.pos, aw.WindowMs, aw.Radius)) {
              return ah(an, "chain");
            }
            if (am(new Set([an.expType]), an.pos, ar.EntityChainWindowMs, ar.EntityChainRadius)) {
              return ah(an, "chain");
            }
          }
          if (as) {
            const av = (null != at ? at : 0x0) / 0x3e8,
              aw = Math.max(0x0, ar.TooYoungScoreAtZeroAge - av);
            return z.incrementBy(an.sender, aw), !!z.isExceeded(an.sender, ar.TooYoungScoreThreshold) && ai(an, 0x2 === ao ? "vehicle-too-young" : "entity-too-young", ["entityAge(" + (null != at ? at : "unknown") + "ms)", "score(" + aw.toFixed(0x2) + ")", "scoreTotal(" + z.getTotal(an.sender).toFixed(0x2) + ")"]);
          }
          if (!an.pos) {
            return ai(an, "unresolved-pos");
          }
          const position = an.player.Position;
          if (position) {
            if (aj(position, an.pos) > r.MaxSenderDistance) {
              return ah(an, "outside-sender-bubble");
            }
          }
          return ai(an, 0x2 === ao ? "no-vehicle-nearby" : "no-entity-nearby");
        }
        function af(an, ao) {
          const ap = r;
          if (!DoesEntityExist(an)) {
            return {
              verdict: "invalid",
              ageMs: null
            };
          }
          if (!ao) {
            return {
              verdict: "ok",
              ageMs: null
            };
          }
          if (null != ao.popType && ap.AmbientPopTypes.has(ao.popType)) {
            return {
              verdict: "ok",
              ageMs: null
            };
          }
          const aq = Date.now() - ao.timeCreated;
          return {
            verdict: aq >= ap.MinEntityAgeMs ? "ok" : "too-young",
            ageMs: aq
          };
        }
        function ag(an, ao, ap, aq) {
          aq = void 0x0;
          const ar = r,
            pos = an.pos;
          let as = false,
            at = null;
          const au = aw => {
              null != aw && (null == at || aw < at) && (at = aw);
            },
            av = [];
          an.attachEntity && av.push(an.attachEntity);
          an.ownerEntity && av.push(an.ownerEntity);
          av.push(...GetEntitiesInRadius(...pos, ao, ap, true));
          for (const aw of av) {
            if (!DoesEntityExist(aw)) {
              continue;
            }
            if (GetEntityType(aw) !== ap) {
              continue;
            }
            if (aj(pos, GetEntityCoords(aw)) > ao) {
              continue;
            }
            const {
              verdict: ax,
              ageMs: ay
            } = af(aw, p.Entities.getById(aw));
            if ("ok" === ax) {
              return {
                found: true,
                tooYoung: false,
                youngestAgeMs: null
              };
            }
            "too-young" === ax && (as = true, au(ay));
          }
          for (const aw of p.Entities.getRemovedEntities(ar.RemovedEntityWindowMs)) {
            if (aw.type !== ap) {
              continue;
            }
            if (!aw.posRemoved) {
              continue;
            }
            if (aj(pos, aw.posRemoved) > ao) {
              continue;
            }
            const ax = null != aw.popType && ar.AmbientPopTypes.has(aw.popType),
              ay = (null !== (aq = aw.timeRemoved) && void 0x0 !== aq ? aq : Date.now()) - aw.timeCreated;
            if (ax || ay >= ar.MinEntityAgeMs) {
              return {
                found: true,
                tooYoung: false,
                youngestAgeMs: null
              };
            }
            as = true;
            au(ay);
          }
          return {
            found: false,
            tooYoung: as,
            youngestAgeMs: at
          };
        }
        function ah(an, ao) {
          return n.default.debug("explosion allowed src=" + an.sender + " type=" + an.expType + " via=" + ao), "same-type-chain" !== ao && u.set(an.sender, {
            expType: an.expType,
            time: Date.now()
          }), !an.pos || "payload" !== an.posSource && "attach" !== an.posSource || al(an.expType, an.pos, an.sender), false;
        }
        function ai(an, ao, ap) {
          if (n.default.debug("[ExplosionAI] Blocked (" + ao + ") type=" + an.expType + " src=" + an.sender + " (" + an.player.getNameString() + ")"), r.Block) {
            if (x.increment(an.sender), x.isExceeded(an.sender, 0x2)) {
              const aq = function (ar, as) {
                var at, au, av, aw;
                au = void 0x0;
                av = void 0x0;
                aw = void 0x0;
                const data = ar.data,
                  ax = ["reason(" + as + ")", "type(" + ar.expType + ")", "pos(" + (ar.pos ? ak(ar.pos) : "none") + ")", "posSource(" + ar.posSource + ")", "relative(" + ar.relative + ")", "attachNetId(" + ar.attachNetId + ")", "ownerNetId(" + (data.ownerNetId || data.cw || 0x0) + ")", "f242(" + data.cz + ")", "f243(" + data.cu + ")", "f240(" + data.da + ")", "f191(" + data.cy + ")"];
                if (ar.attachEntity) {
                  const ay = ar.attachTracked ? Date.now() - ar.attachTracked.timeCreated : null;
                  ax.push("attachModel(" + GetEntityModel(ar.attachEntity) + ")", "attachType(" + GetEntityType(ar.attachEntity) + ")", "attachPopType(" + GetEntityPopulationType(ar.attachEntity) + ")", "attachAge(" + (null != ay ? "" + ay + "ms" : "untracked") + ")", "attachResource(" + (null !== (au = null === (at = ar.attachTracked) || void 0x0 === at ? void 0x0 : at.resource) && void 0x0 !== au ? au : "unknown") + ")");
                }
                if ("projectile" === ar.category) {
                  const ay = data.cx ? data.cx >>> 0x0 : null,
                    az = null !== (av = s.get(ar.sender)) && void 0x0 !== av ? av : [],
                    ba = null !== (aw = t.get(ar.sender)) && void 0x0 !== aw ? aw : [];
                  ax.push("payloadWeapon(" + ay + ")", "launches(" + az.length + ")", "launchWeapons(" + ([...new Set(az.map(bb => {
                    return bb.weapon;
                  }))].join(",") || "none") + ")", "mines(" + ba.length + ")", "heldWeapons(" + (ar.player.getRecentHeldWeapons().join(",") || "none") + ")");
                }
                if (("vehicle" === ar.category || "object" === ar.category) && ar.pos) {
                  const entitiesInRadius = GetEntitiesInRadius(...ar.pos, 0xf, 0x2, true),
                    entitiesInRadius2 = GetEntitiesInRadius(...ar.pos, 0xf, 0x3, true);
                  ax.push("nearbyVehicles(" + entitiesInRadius.length + ")", "nearbyObjects(" + entitiesInRadius2.length + ")");
                  const ay = "vehicle" === ar.category ? entitiesInRadius : entitiesInRadius2;
                  if (ay.length > 0x0) {
                    const az = ay[0x0],
                      ba = p.Entities.getById(az),
                      bb = ba ? Date.now() - ba.timeCreated : null;
                    ax.push("closestModel(" + GetEntityModel(az) + ")", "closestAge(" + (null != bb ? "" + bb + "ms" : "untracked") + ")", "closestPopType(" + GetEntityPopulationType(az) + ")", "closestDist(" + aj(ar.pos, GetEntityCoords(az)).toFixed(0x1) + "m)");
                  }
                }
                const position = ar.player.Position;
                position && ar.pos && ax.push("playerDist(" + aj(ar.pos, position).toFixed(0x1) + "m)");
                return ax;
              }(an, ao);
              ap && aq.push(...ap);
              aq.push("count(" + x.getTotal(an.sender) + ")");
              o.default.addClientDetection(an.sender, {
                type: 0x54,
                debugData: aq,
                secret: false
              });
            }
            CancelEvent();
          }
          return r.Block;
        }
        function aj(an, ao) {
          const ap = an[0x0] - ao[0x0],
            aq = an[0x1] - ao[0x1],
            ar = an[0x2] - ao[0x2];
          return Math.sqrt(ap * ap + aq * aq + ar * ar);
        }
        function ak(an) {
          return "" + an[0x0].toFixed(0x1) + "," + an[0x1].toFixed(0x1) + "," + an[0x2].toFixed(0x1);
        }
        function al(an, ao, ap) {
          w.push({
            time: Date.now(),
            pos: ao,
            expType: an,
            sender: ap
          });
          w.length > 0x200 && w.shift();
        }
        function am(an, ao, ap, aq) {
          const ar = Date.now() - ap;
          return w.some(as => {
            return as.time >= ar && an.has(as.expType) && aj(ao, as.pos) <= aq;
          });
        }
        setInterval(() => {
          const an = Date.now();
          ac(s, an - r.LaunchWindowMs);
          ac(t, an - r.MineWindowMs);
          for (const [ao, ap] of u) an - ap.time > 0xea60 && u.delete(ao);
          for (const [ao, ap] of v) an - ap.time > 0xea60 && v.delete(ao);
        }, 0xea60);
      },
      [0x5d4]: function (h, i, j) {
        var k = this && this.__importDefault || function (w) {
          return w && w.__esModule ? w : {
            default: w
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.handleExternal = async function (w, x) {
          var y, z, aa, ab;
          z = void 0x0;
          aa = void 0x0;
          ab = void 0x0;
          const ac = w.Id,
            identifiers = w.Identifiers;
          if (!identifiers.license) {
            return o.default.warn("[External] Missing license for player " + ac + ", allowing"), true;
          }
          const ad = m.default.get("ExternalAcConfig", {}),
            ae = Math.max(0x2710, null !== (y = null == ad ? void 0x0 : ad.deadlineMs) && void 0x0 !== y ? y : 0x1d4c0),
            af = "" + (0x0, p.randomUUID)() + "." + Date.now();
          o.default.debug("[External] Register player " + ac + " token=" + af + " deadline=" + ae + "ms");
          x.presentCard(JSON.stringify(u(af)));
          const ag = {
              type: "register",
              license: identifiers.license,
              connectionToken: af,
              deadline: ae,
              serverEndpoint: convar || void 0x0,
              serverContext: s || void 0x0
            },
            ah = await new Promise(ak => {
              let al = false;
              const am = an => {
                al || (al = true, ak(an));
              };
              n.default.socketSend("finiac:external", ag, an => {
                return am(an);
              }, ae + 0x7530).then(an => {
                an || (o.default.warn("[External] Socket not connected / timed out, failing open"), am({
                  allowed: true,
                  reason: "ok"
                }));
              });
            });
          if (ah.allowed) {
            return o.default.info("[External] Player " + ac + " authorized (reason=" + (null !== (z = ah.reason) && void 0x0 !== z ? z : "ok") + ")"), true;
          }
          const ai = null !== (aa = ah.reason) && void 0x0 !== aa ? aa : "denied",
            aj = null !== (ab = t[ai]) && void 0x0 !== ab ? ab : t.denied;
          throw o.default.warn("[External] Player " + ac + " blocked: reason=" + ai), new Error(aj);
        };
        i.handleExternalMessage = async function (w) {
          var x;
          if (!v(w)) {
            return;
          }
          const y = l.default.getPlayerByLicense(w.license);
          if (!y) {
            return void o.default.debug("[External] Push for license " + w.license + " but no player");
          }
          switch (w.type) {
            case "action":
              if ("kick" === w.action) {
                const z = null !== (x = w.reason) && void 0x0 !== x ? x : "You have been kicked by FiniAC External";
                y.kick(z);
                o.default.info("[External] Action kick player=" + y.Id + ": " + z);
              }
              return;
            case "detection":
              return o.default.warn("[External] Detection player=" + y.Id + " scanType=" + w.scanType), void y.kick("FiniAC External detection: " + w.scanType);
            case "agent_lost":
              {
                o.default.warn("[External] Agent lost player=" + y.Id + " agentId=" + w.agentId + " reason=" + w.reason);
                const z = m.default.get("ExternalAcConfig", {});
                if (null == z ? void 0x0 : z.allowAgentLoss) {
                  return;
                }
                return void y.kick("FiniAC External lost connection. Please relaunch the external and rejoin.");
              }
          }
        };
        const l = k(j(0xea5)),
          m = k(j(0x8c0)),
          n = k(j(0x25d5)),
          o = k(j(0x1272)),
          p = j(0x1b46),
          convar = GetConvar("eFiniAC:ServerEndpoint", ""),
          convar2 = GetConvar("sv_licenseKeyToken", ""),
          q = convar2.indexOf("_"),
          r = convar2.indexOf(":"),
          s = q >= 0x0 && r > q ? convar2.substring(q + 0x1, r) : "",
          t = {
            ok: "",
            no_agent: "FiniAC External was not detected. Launch it before joining.",
            invalid_payload: "FiniAC External registration failed. Please relaunch the external and try again.",
            duplicate_license: "This account is already connected to the server.",
            gateway_unreachable: "",
            denied: "Connection denied by FiniAC External."
          },
          u = w => {
            return {
              type: "AdaptiveCard",
              $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
              version: "1.2",
              body: [{
                type: "Container",
                items: [{
                  type: "TextBlock",
                  size: "Large",
                  weight: "Bolder",
                  text: "FiniAC External Required",
                  spacing: "padding"
                }, {
                  type: "TextBlock",
                  text: "This server requires you to run FiniAC External to join.",
                  wrap: true,
                  spacing: "Medium"
                }, {
                  type: "TextBlock",
                  text: "Download it from https://fini.ac/external",
                  wrap: true,
                  isSubtle: true
                }, {
                  type: "TextBlock",
                  text: "Waiting for FiniAC External to authenticate…",
                  wrap: true,
                  spacing: "Large",
                  weight: "Bolder"
                }, {
                  type: "TextBlock",
                  text: "connectionToken(" + w + ")",
                  isVisible: false
                }]
              }]
            };
          },
          v = w => {
            if (!w || "object" != typeof w) {
              return false;
            }
            const x = w;
            return !("string" != typeof x.license || !x.license) && ("action" === x.type || "detection" === x.type || "agent_lost" === x.type);
          };
      },
      [0x5a7]: function (h, i, j) {
        var k = this && this.__importDefault || function (ao) {
          return ao && ao.__esModule ? ao : {
            default: ao
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.onFire = function (ao, ap) {
          if ("gta5" !== p.default.get("Game", "gta5")) {
            return;
          }
          const aq = null == ao ? void 0x0 : ao.toString(),
            ar = l.default.get(aq);
          if (!ar) {
            return m.default.debug("Player " + ao + " sent a fireEvent but could not be found"), void CancelEvent();
          }
          if (ar.isAdminFrozen()) {
            return void CancelEvent();
          }
          const as = [].concat(...ap);
          if (0x0 === as.length) {
            return;
          }
          !function () {
            ad(w, 0xea60);
            ad(x, 0x493e0);
            const av = Date.now();
            let aw = 0x0;
            for (const ax of y) ax.expiresAt > av && (y[aw++] = ax);
            y.length = aw;
          }();
          const at = [],
            au = [];
          for (const av of as) {
            const aw = ab(ar, av, at);
            au.push(aw);
          }
          const blocked = au.some(av => {
            return av.blocked;
          });
          for (const av of at) {
            av.blocked = blocked;
            y.push(av);
          }
          y.length > 0x1000 && y.splice(0x0, y.length - 0x1000);
          if (blocked) {
            const av = au.find(aw => {
              return aw.shouldFlag;
            });
            return av && function (aw, ax) {
              var ay, az, ba, bb, bc;
              az = void 0x0;
              ba = void 0x0;
              bb = void 0x0;
              bc = void 0x0;
              const {
                  entry: bd,
                  reason: be,
                  details: bf
                } = ax,
                bg = null !== (az = null === (ay = aw.Identifiers) || void 0x0 === ay ? void 0x0 : ay.license) && void 0x0 !== az ? az : aw.Id,
                bh = null !== (ba = z.get(bg)) && void 0x0 !== ba ? ba : 0x0;
              if (bh >= 0xa) {
                return;
              }
              z.set(bg, bh + 0x1);
              const bi = ["reason(" + be + ")", "isEntity(" + bd.isEntity + ")", "fireId(" + bd.fireId + ")", "weaponHash(" + bd.weaponHash + ")", "weapon(" + (0x0, q.weaponLogName)(bd.weaponHash) + ")", "fireType(" + bd.db + ")", "scripted(" + bd.dc + ")", "burnTime(" + (null === (bc = null === (bb = bd.dd) || void 0x0 === bb ? void 0x0 : bb.toFixed) || void 0x0 === bc ? void 0x0 : bc.call(bb, 0x2)) + ")", "culprit(" + bd.de + ")", "entityGlobalId(" + bd.entityGlobalId + ")", "pos(" + ai(bd.posX, bd.posY, bd.posZ) + ")", "v5(" + ai(bd.v5X, bd.v5Y, bd.v5Z) + ")"],
                position = aw.Position;
              position && bi.push("playerPos(" + ai(...position) + ")");
              const bj = aw.getRecentShots();
              if (bi.push("recentShots(" + bj.length + ")"), bj.length > 0x0) {
                const bk = aw.getRecentHeldWeapons();
                bi.push("heldWeapons(" + (bk.join(",") || "none") + ")");
              }
              for (const [bk, bl] of Object.entries(bf)) null == bl || bi.some(bm => {
                return bm.startsWith("" + bk + "(");
              }) || bi.push("" + bk + "(" + ak(bl) + ")");
              m.default.debug("[SmartFire] Blocked (" + be + ") src=" + aw.Id + " (" + aw.getNameString() + ") fireId=" + bd.fireId);
              n.default.addClientDetection(aw.Id, {
                type: 0x55,
                debugData: bi,
                secret: !aa()
              });
            }(ar, av), void (aa() && CancelEvent());
          }
          m.default.debug("fire allowed src=" + ar.Id + " entries=" + as.length);
        };
        const l = k(j(0xea5)),
          m = k(j(0x1272)),
          n = k(j(0x25d5)),
          o = k(j(0x1c19)),
          p = k(j(0x8c0)),
          q = j(0x614),
          r = j(0x114);
        let s = new Set([GetHashKey("WEAPON_MOLOTOV"), GetHashKey("WEAPON_PETROLCAN"), GetHashKey("WEAPON_FLAREGUN"), GetHashKey("WEAPON_FIREWORK"), GetHashKey("WEAPON_COMPACTLAUNCHER"), GetHashKey("WEAPON_HOMINGLAUNCHER"), GetHashKey("WEAPON_GRENADELAUNCHER"), GetHashKey("WEAPON_RPG"), GetHashKey("WEAPON_STICKYBOMB"), GetHashKey("WEAPON_FLARE"), GetHashKey("WEAPON_GRENADE"), GetHashKey("WEAPON_PROXMINE"), GetHashKey("WEAPON_PIPEBOMB"), 0x2024f4e8]);
        const t = new Set(["melee", "electric"]),
          u = new o.default(0x1388),
          v = new o.default(0xea60),
          w = new Map(),
          x = new Map(),
          y = [],
          z = new Map();
        function aa() {
          return !!p.default.get("FireAI", false);
        }
        function ab(ao, ap, aq) {
          const ar = ap.isEntity ? function (ay) {
              const az = null != ay.posX && null != ay.posY && null != ay.posZ ? [ay.posX, ay.posY, ay.posZ] : null,
                ba = null != ay.v5X && null != ay.v5Y && null != ay.v5Z ? [ay.v5X, ay.v5Y, ay.v5Z] : null;
              return az && !ag(az) ? az : ba && !ag(ba) ? ba : null != az ? az : ba;
            }(ap) : an(ap),
            as = aj(ap.weaponHash || ap.df),
            at = ap.isEntity ? function (ay) {
              const az = {
                  entity: null,
                  owner: null,
                  isPlayerPed: false,
                  pos: null
                },
                entityGlobalId = ay.entityGlobalId;
              if (!entityGlobalId) {
                return az;
              }
              const getEntityFromNetworkId = NetworkGetEntityFromNetworkId(entityGlobalId);
              if (!getEntityFromNetworkId || !DoesEntityExist(getEntityFromNetworkId)) {
                return az;
              }
              const getEntityOwner = NetworkGetEntityOwner(getEntityFromNetworkId);
              return {
                entity: getEntityFromNetworkId,
                owner: getEntityOwner > 0x0 ? getEntityOwner.toString() : null,
                isPlayerPed: IsPedAPlayer(getEntityFromNetworkId),
                pos: GetEntityCoords(getEntityFromNetworkId)
              };
            }(ap) : null,
            au = at ? at.pos : an(ap),
            av = function (ay, az, ba, bb) {
              const bc = [az.v5X, az.v5Y, az.v5Z];
              if (!ba || !am(ba) || !am(bc) || ag(bc) || ah(ba, bc) > 0x14) {
                return null;
              }
              const bd = ay.getRoutingBucket(),
                be = aj(az.weaponHash || az.df);
              let bf = null;
              for (const bg of [y, bb]) for (const bh of bg) if (!(bh.bucket !== bd || bh.weapon !== be || bh.culprit !== az.de || Math.max(0x0, bh.generations - 0x1) !== az.maxChildren || ah(bh.pos, bc) > .25)) {
                if (bf && bf.blocked !== bh.blocked) {
                  return null;
                }
                bf = bh;
              }
              return bf;
            }(ao, ap, au, aq);
          let aw;
          aw = (null == av ? void 0x0 : av.blocked) ? {
            ...af("parent-fire-blocked", ap, {}),
            shouldFlag: false
          } : at ? function (ay, az, ba, bb, bc, bd) {
            var be;
            const bf = az.db === 0x3,
              bg = null !== (be = bc.pos) && void 0x0 !== be ? be : ba && !ag(ba) ? ba : null,
              bh = {
                weapon: bb,
                weaponName: (0x0, q.weaponLogName)(az.weaponHash),
                fireType: az.db,
                scripted: az.dc,
                burnTime: az.dd,
                culprit: az.de,
                entityGlobalId: az.entityGlobalId,
                entityResolved: null !== bc.entity,
                entityOwner: bc.owner,
                entityIsPlayerPed: bc.isPlayerPed,
                worldPos: bg
              };
            return function (bi, bj, bk, bl, bm, bn) {
              var bo, bp;
              bp = void 0x0;
              if (bl && bj.dd > 0xc) {
                return bk.isPlayerPed && null !== bk.owner && bk.owner !== bi.Id && x.set(bk.owner, Date.now()), af("ped-burn-time-invariant", bj, bn);
              }
              if (bj.db >= 0x3 && bj.db <= 0x8 && null !== bk.entity && null !== bk.owner && bk.owner !== bi.Id) {
                if (bk.isPlayerPed) {
                  return x.set(bk.owner, Date.now()), af("fire-on-remote-player", bj, bn);
                }
                const bq = bi.Id,
                  br = "" + bq + ":" + bj.entityGlobalId,
                  bs = Date.now();
                return bs - (null !== (bo = w.get(br)) && void 0x0 !== bo ? bo : 0x0) > 0xea60 && (w.set(br, bs), v.increment(bq)), bn.strikes = v.getTotal(bq), v.isExceeded(bq, 0x3) ? (v.reset(bq), af("fire-on-remote-entity", bj, bn)) : (m.default.debug("fire on remote entity src=" + bi.Id + "&H}$\t" + bj.entityGlobalId + " strike=" + bn.strikes), ae(bj));
              }
              if (bm) {
                return ae(bj);
              }
              if (bl && !bj.dc && ac(bj.weaponHash)) {
                const culpritOwner = function (bs) {
                  if (!bs) {
                    return null;
                  }
                  const getEntityFromNetworkId = NetworkGetEntityFromNetworkId(bs);
                  if (!getEntityFromNetworkId || !DoesEntityExist(getEntityFromNetworkId)) {
                    return null;
                  }
                  const getEntityOwner = NetworkGetEntityOwner(getEntityFromNetworkId);
                  return getEntityOwner > 0x0 ? getEntityOwner.toString() : null;
                }(bj.de);
                bn.culpritOwner = culpritOwner;
                const bq = 0x0 === bj.de || culpritOwner === bi.Id,
                  br = null !== (bp = x.get(bi.Id)) && void 0x0 !== bp ? bp : 0x0,
                  recentVictim = Date.now() - br <= 0x493e0;
                if (bn.recentVictim = recentVictim, bq && !recentVictim) {
                  return af("ped-fire-weapon-signature", bj, bn);
                }
              }
              return ae(bj);
            }(ay, az, bc, bf, bd, bh);
          }(ao, ap, ar, as, at, null !== av) : function (ay, az, ba, bb, bc) {
            if (!ba) {
              return {
                blocked: true,
                reason: "world-fire-no-pos",
                shouldFlag: true,
                entry: az,
                details: {
                  weapon: bb
                }
              };
            }
            if (ag(ba)) {
              return m.default.debug("fire unpositioned world fire src=" + ay.Id + " fireId=" + az.fireId), ae(az);
            }
            if (bc) {
              return ae(az);
            }
            if (u.increment(ay.Id), u.isExceeded(ay.Id, 0xc8)) {
              return {
                blocked: true,
                reason: "world-fire-burst-limit",
                shouldFlag: true,
                entry: az,
                details: {
                  weapon: bb
                }
              };
            }
            if (function (be) {
              return null == be || 0x0 === be || 0x2024f4e8 === be;
            }(bb)) {
              return ae(az);
            }
            const bd = {
              weapon: bb,
              weaponName: (0x0, q.weaponLogName)(az.weaponHash),
              fireType: az.db,
              burnTime: az.dd,
              firePos: ba
            };
            if (ac(az.weaponHash)) {
              return af("world-fire-weapon-signature", az, bd);
            }
            if ((0x0, r.hasRecentExplosionBySender)(ay.Id, ba, 0x3c, 0x1d4c0)) {
              return ae(az);
            }
            if (function (be, bf, bg) {
              if (!bf) {
                return false;
              }
              const bh = be.getRecentShots(),
                bi = Date.now() - 0x3a98;
              return bh.some(bj => {
                return bj.time >= bi && ah(bj.pos, bf) <= bg;
              });
            }(ay, ba, 0x2d)) {
              return ae(az);
            }
            if (function (be, bf) {
              const bg = aj(bf),
                bh = Date.now() - 0x3a98;
              return be.getRecentShots().some(bi => {
                return bi.time >= bh && aj(bi.weapon) === bg;
              });
            }(ay, az.weaponHash)) {
              return ae(az);
            }
            if (function (be) {
              const bf = be.getRecentShots(),
                bg = Date.now() - 0x3a98;
              return bf.some(bh => {
                return bh.time >= bg && s.has(aj(bh.weapon));
              });
            }(ay)) {
              return ae(az);
            }
            const hasVehicleContext = function (be, bf) {
              if (!be) {
                return false;
              }
              const allVehicles = GetAllVehicles();
              for (const bg of allVehicles) {
                if (!bg || 0x0 === bg || !DoesEntityExist(bg)) {
                  continue;
                }
                if (!(ah(GetEntityCoords(bg), be) > bf) && al(bg)) {
                  return true;
                }
              }
              return false;
            }(ba, 0x23);
            if (bd.hasVehicleContext = hasVehicleContext, hasVehicleContext) {
              return m.default.debug("fire world vehicle-context pass-through src=" + ay.Id), ae(az);
            }
            return af("world-fire-no-recent-shot", az, bd);
          }(ao, ap, ar, as, null !== av);
          const ax = [ap.posX, ap.posY, ap.posZ];
          return au && am(au) && (!at || am(ax) && ah(ax, [0x0, 0x0, 0x0]) < .01) && aq.push({
            pos: au,
            expiresAt: Date.now() + 0x3e8 * Math.min(0x5a, Math.max(0xf, ap.dd || 0x0)) + 0x1388,
            bucket: ao.getRoutingBucket(),
            weapon: as,
            culprit: ap.de,
            generations: ap.maxChildren,
            blocked: aw.blocked
          }), aw;
        }
        function ac(ao) {
          if (!ao) {
            return false;
          }
          const ap = (0x0, q.weaponByHash)(ao);
          return !(!ap || ap.projectile) && t.has(ap.class);
        }
        function ad(ao, ap) {
          if (ao.size < 0x100) {
            return;
          }
          const aq = Date.now() - ap;
          for (const [ar, as] of ao) as < aq && ao.delete(ar);
        }
        function ae(ao) {
          return {
            blocked: false,
            reason: "",
            shouldFlag: false,
            entry: ao,
            details: {}
          };
        }
        function af(ao, ap, aq) {
          return {
            blocked: true,
            reason: ao,
            shouldFlag: true,
            entry: ap,
            details: aq
          };
        }
        function ag(ao) {
          return Math.abs(ao[0x0]) <= 0x2 && Math.abs(ao[0x1]) <= 0x2 && Math.abs(ao[0x2]) <= 0x2;
        }
        function ah(ao, ap) {
          const aq = ao[0x0] - ap[0x0],
            ar = ao[0x1] - ap[0x1],
            as = ao[0x2] - ap[0x2];
          return Math.sqrt(aq * aq + ar * ar + as * as);
        }
        function ai(ao, ap, aq) {
          return null == ao || null == ap || null == aq ? "null" : "" + ao.toFixed(0x1) + "," + ap.toFixed(0x1) + "," + aq.toFixed(0x1);
        }
        function aj(ao) {
          return 0x0 | ao;
        }
        function ak(ao, ap, aq, ar, as, at, au, av, aw, ax) {
          ap = void 0x0;
          aq = void 0x0;
          ar = void 0x0;
          as = void 0x0;
          at = void 0x0;
          au = void 0x0;
          av = void 0x0;
          aw = void 0x0;
          ax = void 0x0;
          return null == ao ? "null" : Array.isArray(ao) ? "" + (null !== (ar = null === (aq = null === (ap = ao[0x0]) || void 0x0 === ap ? void 0x0 : ap.toFixed) || void 0x0 === aq ? void 0x0 : aq.call(ap, 0x1)) && void 0x0 !== ar ? ar : ao[0x0]) + "," + (null !== (au = null === (at = null === (as = ao[0x1]) || void 0x0 === as ? void 0x0 : as.toFixed) || void 0x0 === at ? void 0x0 : at.call(as, 0x1)) && void 0x0 !== au ? au : ao[0x1]) + "," + (null !== (ax = null === (aw = null === (av = ao[0x2]) || void 0x0 === av ? void 0x0 : av.toFixed) || void 0x0 === aw ? void 0x0 : aw.call(av, 0x1)) && void 0x0 !== ax ? ax : ao[0x2]) : String(ao);
        }
        function al(ao) {
          return GetEntityHealth(ao) <= 0x12c;
        }
        function am(ao) {
          return ao.every(ap => {
            return Number.isFinite(ap);
          });
        }
        function an(ao) {
          const ap = [ao.posX, ao.posY, ao.posZ];
          return am(ap) ? ap : null;
        }
      },
      [0x1d0c]: function (h, i, j) {
        var k = this && this.__importDefault || function (o) {
          return o && o.__esModule ? o : {
            default: o
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.onScriptedTask = function (o, p) {
          const q = m.default.get(o);
          if (!q) {
            return;
          }
          let r = {
            taskId: p.taskId,
            entityId: p.entityNetId
          };
          const s = l.Entities.getById(p.entityNetId);
          s && (r = {
            ...r,
            model: s.model,
            entityPopType: s.popType,
            entityType: s.type,
            script: s.resource,
            isCollisionDisabled: s.isCollisionDisabled(),
            isVisible: s.isVisible(),
            isPositionFrozen: s.isPositionFrozen(),
            driver: s.driver(),
            velocity: s.velocity()
          });
          n.default.handleEventLog({
            type: "givePedScriptedTaskEvent",
            player: q,
            owner: null == s ? void 0x0 : s.playerId,
            pos: null == s ? void 0x0 : s.position(),
            data: r
          });
        };
        const l = j(0x1810),
          m = k(j(0xea5)),
          n = k(j(0x12a0));
      },
      [0x241b]: function (h, i, j) {
        var k = this && this.__importDefault || function (m) {
          return m && m.__esModule ? m : {
            default: m
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.Hastebin = void 0x0;
        const l = k(j(0x1085));
        i.Hastebin = class {
          constructor(text, type) {
            this.text = text;
            this.type = type;
            this.apiBase = "https://paste.fini.dev/";
          }
          async save() {
            const m = await (0x0, l.default)(this.apiBase + "documents", {
                method: "POST",
                body: this.text
              }),
              n = await m.json();
            return "" + this.apiBase + n.key + (this.type ? "." + this.type : "");
          }
        };
      },
      [0x1c16]: function (h, i, j) {
        var k = this && this.__importDefault || function (p) {
          return p && p.__esModule ? p : {
            default: p
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.getMachineInfo = void 0x0;
        const l = k(j(0x359)),
          m = j(0x1b46),
          n = () => {
            const p = new Set();
            for (const q of Object.values(l.default.networkInterfaces())) for (const r of null != q ? q : []) !r.internal && r.mac && "00:00:00:00:00:00" !== r.mac && p.add(r.mac);
            return [...p].sort();
          };
        let o = null;
        i.getMachineInfo = () => {
          var p, q;
          q = void 0x0;
          if (o) {
            return o;
          }
          const r = l.default.cpus(),
            s = (null !== (q = null === (p = r[0x0]) || void 0x0 === p ? void 0x0 : p.model) && void 0x0 !== q ? q : "unknown").replace(new RegExp("\\s+", "g"), " ").trim(),
            t = r.length,
            u = Math.round(l.default.totalmem() / 0x400 ** 0x3),
            v = l.default.hostname();
          return o = {
            hostname: v,
            os: ("" + l.default.version() + " " + l.default.release()).trim(),
            platform: process.platform,
            arch: l.default.arch(),
            cpu: s,
            cores: t,
            memoryGb: u,
            hwid: (0x0, m.createHash)("sha256").update([v, s, t, u, ...n()].join("|")).digest("hex")
          }, o;
        };
      },
      [0x2432]: function (h, i, j) {
        var k = this && this.__importDefault || function (s) {
          return s && s.__esModule ? s : {
            default: s
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.setConfigHooks = void 0x0;
        const l = k(j(0x109a)),
          m = k(j(0x8c0)),
          n = j(0x12d1),
          o = j(0x5d1);
        i.setConfigHooks = () => {
          m.default.setHook("conv:hash", s => {
            const {
              name: t,
              value: u
            } = s;
            return ["InfiniteAmmoWeaponWhitelist", "MaxEntityCreateDistanceWhitelist", "AimbotWeaponWhitelist"].includes(t) && Array.isArray(u) ? u.map(v => {
              return parseInt(v) == v ? parseInt(v) : GetHashKey(v);
            }) : u;
          });
          m.default.setHook("conv:hashlist", s => {
            const {
              name: t,
              value: u
            } = s;
            return ["PropList", "PropRatelimitWhitelist", "blacklistedWeapons", "ArmedPedWhitelist", "EntityProtectionWhitelist", "EntityValidationWhitelist", "FrameworkInvWeaponWhitelist", "PlayerPedList", "PtFxWhitelist", "SilentAimWhitelist", "AntiWeaponDamageModificationWhitelist", "ClientVehicleSpawnerWhitelist", "EntitySpawnMinPlaytimeWhitelist"].includes(t) ? function (v) {
              const w = {};
              for (const x of v) {
                const y = x.toString();
                parseInt(y) == x ? w[Number(x)] = x : w[GetHashKey(y)] = x;
              }
              return w;
            }(u) : u;
          });
          m.default.setHook("conv:object", s => {
            const {
              name: t,
              value: u
            } = s;
            if (["blacklistedCommands", "EPWhitelistedEvents"].includes(t)) {
              const v = {};
              if (Array.isArray(u)) {
                for (const w of u) v[w] = true;
              }
              return v;
            }
            return u;
          });
          m.default.setHook("conv:keylist", s => {
            const {
              name: t,
              value: u
            } = s;
            return ["LoggedKeys"].includes(t) ? function (v) {
              var w;
              const x = [],
                keys = (0x0, n.GetKeys)();
              for (const y of v) parseInt(y) != y ? x.push(null !== (w = keys[y.toUpperCase()]) && void 0x0 !== w ? w : -0x1) : x.push(parseInt(y));
              return x;
            }(u) : u;
          });
          m.default.setHook("conv:explosions", s => {
            const {
              name: t,
              value: u
            } = s;
            return ["ExplosionList", "ExplosionRatelimitWhitelist", "ExplosionModifierWhitelist"].includes(t) && Array.isArray(u) ? function (v) {
              const w = {};
              for (const x of v) w[r(x)] = x.toString();
              return w;
            }(u) : u;
          });
          m.default.setHook("conv:lowercase", s => {
            const {
              name: t,
              value: u
            } = s;
            if (["AntiRequestControl", "EventLogs"].includes(t)) {
              if (Array.isArray(u)) {
                return u.map(v => {
                  return v.toLowerCase();
                });
              }
              if ("string" == typeof u) {
                return u.toLowerCase();
              }
            }
            return u;
          });
          m.default.setHook("conv:trustscore", (s, t) => {
            const {
              name: u,
              value: v
            } = s;
            if ("RequiredTrustScore" == u) {
              const w = "string" == typeof v ? v.toLowerCase() : v;
              return t.requiredtrustscorenumber = l.default.trustScoreToNumber(w), w;
            }
            return v;
          });
          m.default.setHook("conv:sstypes", s => {
            const {
              name: t,
              value: u
            } = s;
            if ("DetectionScreenCaptureTypes" == t && u && "object" == typeof u) {
              const v = {};
              for (const [w, x] of Object.entries(u)) {
                const y = o.LogTypeServer[w];
                y && (v[y] = x);
              }
              return v;
            }
            return u;
          });
          m.default.setClientHook("client:license", s => {
            var t;
            return {
              license: null === (t = null == s ? void 0x0 : s.Identifiers) || void 0x0 === t ? void 0x0 : t.license
            };
          }, []);
          m.default.setClientHook("client:rewind", s => {
            return {
              RewindRecording: s.shouldRewindRecord(false)
            };
          }, ["RewindConfig"]);
          m.default.setClientHook("client:runtime", s => {
            var t;
            return {
              RuntimeToken: null === (t = null == s ? void 0x0 : s.State) || void 0x0 === t ? void 0x0 : t.joinToken
            };
          }, []);
          m.default.setClientHook("client:bypass", s => {
            const t = [...s.getBypassedDetections()];
            return t.length ? {
              BypassedDetections: t
            } : null;
          }, []);
          m.default.ServerOnlyConfig = ["AccountAgeWhitelist", "AdminBypass", "AdminList", "AdvancedProtectionEnabled", "AllowPlayerConnectOnError", "AntiCrash", "AntiDuplicateLicenses", "ArmedPedWhitelist", "AutoUpdate", "BanMessageContact", "BanWhitelist", "BlacklistedEvents", "BlockExplosionModifiers", "ClientParticlesMax", "ClientScreenshotApi", "DefaultBanMessage", "DefaultKickMessage", "DetectionSettings", "DiscordAccountMinAge", "CfxAccountMinAge", "FiniAccountMinAge", "EnableHeartbeatTimeoutKicks", "EPBlockEvents", "EPLogAllEvents", "EPWhitelistedEvents", "ExplosionList", "ExplosionListType", "ExplosionRatelimitMax", "ExplosionRatelimitTimer", "ExplosionRatelimitWhitelist", "GlobalStringBlacklist", "LegacyBanApi", "MaxEntityCreateDistance", "MaxEntityCreateDistanceWhitelist", "PropList", "PropListType", "PropRatelimitMax", "PropRatelimitTimer", "PropRatelimitWhitelist", "RequiredIdentifiers", "RequiredTrustScore", "RequiredTrustScoreNumber", "PlayerPedList", "PlayerPedListType", "PtFxWhitelist", "AntiClientWeaponSpoofing", "AntiVehicleThrowing", "AntiRemoveWeapon", "CustomerGlobalBanExpireDays", "EPV3EventAI", "VpnWhitelist", "BlockVpns", "AudioConnectEndpoint", "EPV3EventScoringEvents", "EPV3EventScoring", "EPV3EventPositioning", "EPV3EventValidation", "EPLogEventStats", "LogStatebags", "LocalVehicleSpawnerCheck", "ptFxMaxScale", "PtFxWhitelist", "PtFxBlockRemoteParticles", "PlayerPedList", "PlayerPedListType", "TrustScoreRejectionMessage", "TrustScoreWhitelist", "RequiredTrustScore", "SusVehicleLimiter", "SusMoneyLimit", "AntiGodmode3", "AntiGodmode2", "AntiPlateChange", "BanMessageStyle", "ClientCommunicationTimeout", "FrameworkInvOpenDistanceCheck", "FrameworkInvDistinctPlateLimit", "FrameworkInvWeaponWhitelist", "FrameworkInvWeaponCheck", "AntiDamageEventMismatch", "AntiRagdoll", "EntityProtectionWhitelist", "ArmedPedWhitelist", "EPDoExtraChecks", "PropResourceWhitelist", "EntityProtection", "EventLogs", "BanEndpoint", "GlobalBanExpireDays", "AntiRequestControl", "MaxKillDistance", "AntiArmedPeds", "DisableNetworkSounds", "BanWhitelistSlots", "RequireTos", "ExplosionRatelimitWhitelist", "AntiGiveWeapon", "AllowPlayerConnectOnError", "BanWhitelist", "AntiSuperJumpServer", "RarePlayerBlacklistException", "ExplosionModifierWhitelist", "RewindConfig", "ExternalAcPlayers", "BetaBuildPlayers"];
        };
        const p = {
            EXP_TAG_GRENADE: 0x0,
            EXP_TAG_GRENADELAUNCHER: 0x1,
            EXP_TAG_STICKYBOMB: 0x2,
            EXP_TAG_MOLOTOV: 0x3,
            EXP_TAG_ROCKET: 0x4,
            EXP_TAG_TANKSHELL: 0x5,
            EXP_TAG_HI_OCTANE: 0x6,
            EXP_TAG_CAR: 0x7,
            EXP_TAG_PLANE: 0x8,
            EXP_TAG_PETROL_PUMP: 0x9,
            EXP_TAG_BIKE: 0xa,
            EXP_TAG_DIR_STEAM: 0xb,
            EXP_TAG_DIR_FLAME: 0xc,
            EXP_TAG_DIR_WATER_HYDRANT: 0xd,
            EXP_TAG_DIR_GAS_CANISTER: 0xe,
            EXP_TAG_BOAT: 0xf,
            EXP_TAG_SHIP_DESTROY: 0x10,
            EXP_TAG_TRUCK: 0x11,
            EXP_TAG_BULLET: 0x12,
            EXP_TAG_SMOKEGRENADELAUNCHER: 0x13,
            EXP_TAG_SMOKEGRENADE: 0x14,
            EXP_TAG_BZGAS: 0x15,
            EXP_TAG_FLARE: 0x16,
            EXP_TAG_GAS_CANISTER: 0x17,
            EXP_TAG_EXTINGUISHER: 0x18,
            EXP_TAG_PROGRAMMABLEAR: 0x19,
            EXP_TAG_TRAIN: 0x1a,
            EXP_TAG_BARREL: 0x1b,
            EXP_TAG_PROPANE: 0x1c,
            EXP_TAG_BLIMP: 0x1d,
            EXP_TAG_DIR_FLAME_EXPLODE: 0x1e,
            EXP_TAG_TANKER: 0x1f,
            EXP_TAG_PLANE_ROCKET: 0x20,
            EXP_TAG_VEHICLE_BULLET: 0x21,
            EXP_TAG_GAS_TANK: 0x22,
            EXP_TAG_BIRD_CRAP: 0x23,
            EXP_TAG_RAILGUN: 0x24,
            EXP_TAG_BLIMP2: 0x25,
            EXP_TAG_FIREWORK: 0x26,
            EXP_TAG_SNOWBALL: 0x27,
            EXP_TAG_PROXMINE: 0x28,
            EXP_TAG_VALKYRIE_CANNON: 0x29,
            EXP_TAG_AIR_DEFENSE: 0x2a,
            EXP_TAG_PIPEBOMB: 0x2b,
            EXP_TAG_VEHICLEMINE: 0x2c,
            EXP_TAG_EXPLOSIVEAMMO: 0x2d,
            EXP_TAG_APCSHELL: 0x2e,
            EXP_TAG_BOMB_CLUSTER: 0x2f,
            EXP_TAG_BOMB_GAS: 0x30,
            EXP_TAG_BOMB_INCENDIARY: 0x31,
            EXP_TAG_BOMB_STANDARD: 0x32,
            EXP_TAG_TORPEDO: 0x33,
            EXP_TAG_TORPEDO_UNDERWATER: 0x34,
            EXP_TAG_BOMBUSHKA_CANNON: 0x35,
            EXP_TAG_BOMB_CLUSTER_SECONDARY: 0x36,
            EXP_TAG_HUNTER_BARRAGE: 0x37,
            EXP_TAG_HUNTER_CANNON: 0x38,
            EXP_TAG_ROGUE_CANNON: 0x39,
            EXP_TAG_MINE_UNDERWATER: 0x3a,
            EXP_TAG_ORBITAL_CANNON: 0x3b,
            EXP_TAG_BOMB_STANDARD_WIDE: 0x3c,
            EXP_TAG_EXPLOSIVEAMMO_SHOTGUN: 0x3d,
            EXP_TAG_OPPRESSOR2_CANNON: 0x3e,
            EXP_TAG_MORTAR_KINETIC: 0x3f,
            EXP_TAG_VEHICLEMINE_KINETIC: 0x40,
            EXP_TAG_VEHICLEMINE_EMP: 0x41,
            EXP_TAG_VEHICLEMINE_SPIKE: 0x42,
            EXP_TAG_VEHICLEMINE_SLICK: 0x43,
            EXP_TAG_VEHICLEMINE_TAR: 0x44,
            EXP_TAG_SCRIPT_DRONE: 0x45,
            EXP_TAG_RAYGUN: 0x46,
            EXP_TAG_BURIEDMINE: 0x47,
            EXP_TAG_SCRIPT_MISSILE: 0x48,
            EXP_TAG_RCTANK_ROCKET: 0x49,
            EXP_TAG_BOMB_WATER: 0x4a,
            EXP_TAG_BOMB_WATER_SECONDARY: 0x4b,
            ["_0xF728C4A9"]: 0x4c,
            ["_0xBAEC056F"]: 0x4d,
            EXP_TAG_FLASHGRENADE: 0x4e,
            EXP_TAG_STUNGRENADE: 0x4f,
            ["_0x763D3B3B"]: 0x50,
            EXP_TAG_SCRIPT_MISSILE_LARGE: 0x51,
            EXP_TAG_SUBMARINE_BIG: 0x52
          },
          q = {
            EXP_TAG_GRENADE: 0x0,
            EXP_TAG_STICKYBOMB: 0x1,
            EXP_TAG_MOLOTOV: 0x2,
            EXP_TAG_MOLOTOV_VOLATILE: 0x3,
            EXP_TAG_HI_OCTANE: 0x4,
            EXP_TAG_CAR: 0x5,
            EXP_TAG_PLANE: 0x6,
            EXP_TAG_PETROL_PUMP: 0x7,
            EXP_TAG_DIR_STEAM: 0x8,
            EXP_TAG_DIR_FLAME: 0x9,
            EXP_TAG_DIR_WATER_HYDRANT: 0xa,
            EXP_TAG_BOAT: 0xb,
            EXP_TAG_BULLET: 0xc,
            EXP_TAG_SMOKEGRENADE: 0xd,
            EXP_TAG_BZGAS: 0xe,
            EXP_TAG_GAS_CANISTER: 0xf,
            EXP_TAG_EXTINGUISHER: 0x10,
            EXP_TAG_TRAIN: 0x11,
            EXP_TAG_DIR_FLAME_EXPLODE: 0x12,
            EXP_TAG_VEHICLE_BULLET: 0x13,
            EXP_TAG_BIRD_CRAP: 0x14,
            EXP_TAG_FIREWORK: 0x15,
            EXP_TAG_TORPEDO: 0x16,
            EXP_TAG_TORPEDO_UNDERWATER: 0x17,
            EXP_TAG_LANTERN: 0x18,
            EXP_TAG_DYNAMITE: 0x19,
            EXP_TAG_DYNAMITESTACK: 0x1a,
            EXP_TAG_DYNAMITE_VOLATILE: 0x1b,
            EXP_TAG_RIVER_BLAST: 0x1c,
            EXP_TAG_PLACED_DYNAMITE: 0x1d,
            EXP_TAG_FIRE_ARROW: 0x1e,
            EXP_TAG_DYNAMITE_ARROW: 0x1f,
            EXP_TAG_PHOSPHOROUS_BULLET: 0x20,
            EXP_TAG_LIGHTNING_STRIKE: 0x21,
            EXP_TAG_TRACKING_ARROW: 0x22,
            EXP_TAG_POISON_BOTTLE: 0x23
          };
        function r(s, t) {
          t = void 0x0;
          if ("number" == typeof s) {
            return s;
          }
          return null !== (t = ("rdr3" === m.default.get("Game", "gta5") ? q : p)[s]) && void 0x0 !== t ? t : parseInt(s);
        }
      },
      [0x25c]: function (h, i, j) {
        var k = this && this.__importDefault || function (t) {
          return t && t.__esModule ? t : {
            default: t
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.ambientEntityRatelimit = function (t) {
          if (!n.default.get("CrashFixAmbientEntitiesV1", false)) {
            return;
          }
          const playerId = t.playerId,
            u = "" + playerId + ":" + t.type;
          p.increment(u);
          const v = n.default.get("CrashFixAmbientEntityLimit", 0x3e8);
          if (p.isExceeded(u, v)) {
            const w = o(q, playerId);
            w && m.default.addClientDetection(playerId, {
              type: 0x3d,
              data: ["ambient-ratelimit", "key(" + u + ")"]
            });
            t.remove("crash-ambient-ratelimit", {
              detail: "key(" + u + ")",
              detected: w
            });
          }
          repeatEntityRatelimit(t);
        };
        i.repeatEntityRatelimit = repeatEntityRatelimit;
        const l = k(j(0x1c19)),
          m = k(j(0x25d5)),
          n = k(j(0x8c0));
        function o(t, u) {
          const v = Date.now(),
            w = t.get(u);
          if (void 0x0 !== w && v - w < 0xea60) {
            return false;
          }
          if (t.set(u, v), t.size > 0x100) {
            for (const [x, y] of t) v - y > 0xea60 && t.delete(x);
          }
          return true;
        }
        const p = new l.default(0xea60),
          q = new Map(),
          r = new l.default(0x3a98),
          s = new Map();
        function repeatEntityRatelimit(t) {
          if (!n.default.get("CrashFixAmbientEntitiesV1", false)) {
            return;
          }
          const playerId = t.playerId,
            u = "" + playerId + ":" + t.model;
          r.increment(u);
          const v = n.default.get("CrashFixRepeatEntityLimit", 0x1e);
          if (r.isExceeded(u, v)) {
            const w = o(s, playerId);
            w && m.default.addClientDetection(playerId, {
              type: 0x3d,
              data: ["repeat-ambient-ratelimit", "key(" + u + ")"]
            });
            t.remove("crash-repeat-ratelimit", {
              detail: "key(" + u + ")",
              detected: w
            });
          }
        }
      },
      [0x2c7]: function (h, i, j) {
        var k = this && this.__importDefault || function (u) {
          return u && u.__esModule ? u : {
            default: u
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.queueEntityResolution = function (u) {
          if (q.has(u.model)) {
            return;
          }
          if (u.model in s) {
            return;
          }
          const v = u.networkId();
          p.set(v, u);
          q.add(u.model);
        };
        i.initEntityResolution = function () {
          o.default.onAll("entityResolution", (u, v) => {
            var w, x, y, z, aa, ab, ac;
            x = void 0x0;
            y = void 0x0;
            z = void 0x0;
            aa = void 0x0;
            ab = void 0x0;
            ac = void 0x0;
            for (const ae of [...(null !== (w = v.missing) && void 0x0 !== w ? w : []), ...(null !== (x = v.mismatched) && void 0x0 !== x ? x : []), ...(null !== (y = v.err) && void 0x0 !== y ? y : [])]) {
              r.delete(ae);
              const af = p.get(ae);
              af && (q.delete(af.model), p.delete(ae));
            }
            const ad = null !== (z = v.resolved) && void 0x0 !== z ? z : {};
            n.default.debug("entityResolution: resolved", JSON.stringify(v, null, 0x2));
            for (const [ae, af] of Object.entries(ad)) {
              const ag = Number(ae),
                ah = p.get(ag);
              r.delete(ag);
              p.delete(ag);
              n.default.debug("entityResolution: " + (null == ah ? void 0x0 : ah.model) + " resolved to " + af);
              ah && (q.delete(ah.model), s[ah.model] = af || "");
            }
            n.default.debug("entityResolution: " + Object.keys(ad).length + " resolved, " + (null === (aa = v.missing) || void 0x0 === aa ? void 0x0 : aa.length) + " missing, " + (null === (ab = v.mismatched) || void 0x0 === ab ? void 0x0 : ab.length) + " mismatched, " + (null === (ac = v.err) || void 0x0 === ac ? void 0x0 : ac.length) + " errors");
          });
          setInterval(() => {
            var u;
            if (0x0 === p.size) {
              return;
            }
            t();
            const v = new Map();
            for (const [x, y] of p) {
              if (r.has(x)) {
                continue;
              }
              const playerId = y.playerId,
                z = m.default.get(playerId);
              if (!z || !(null === (u = z.Comms) || void 0x0 === u ? void 0x0 : u.IsEstablished)) {
                continue;
              }
              let aa = v.get(z);
              aa || (aa = [], v.set(z, aa));
              aa.push({
                netId: x,
                model: y.model
              });
            }
            const w = Date.now();
            for (const [x, y] of v) {
              x.Comms.send("entityResolution", y);
              for (const {
                netId: z
              } of y) r.set(z, w);
              n.default.debug("entityResolution: " + y.length + " entities sent to " + x + " for resolution, pendingResolution: " + p.size);
            }
          }, 0x1388);
          setInterval(async () => {
            var u;
            t();
            const v = Object.keys(s);
            if (0x0 !== v.length) {
              try {
                const w = null !== (u = await l.default.get("entityNames")) && void 0x0 !== u ? u : {};
                l.default.update("entityNames", {
                  ...w,
                  ...s
                });
                for (const x of v) delete s[Number(x)];
              } catch {}
            }
          }, 0xea60);
        };
        const l = k(j(0x4e)),
          m = k(j(0xea5)),
          n = k(j(0x1272)),
          o = k(j(0x1f1a)),
          p = new Map(),
          q = new Set(),
          r = new Map(),
          s = {};
        function t() {
          const u = Date.now();
          for (const [v, w] of r) {
            if (u - w < 0xea60) {
              continue;
            }
            r.delete(v);
            const x = p.get(v);
            x && (q.delete(x.model), p.delete(v));
          }
        }
      },
      [0x1a21]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.PaintballCoords = i.AnimalModels = i.WeaponList = i.SusVehicles = i.LargeEntities = void 0x0;
        i.LargeEntities = ["proc_scrub_bush01", "ch2_lod2_emissive_slod3", "ch2_lod2_slod3", "ch2_lod3_emissive_slod3", "ch2_lod3_slod3", "ch2_lod4_s3a", "ch2_lod4_s3b", "ch2_lod4_s3c", "ch3_lod_1_2_slod3", "ch3_lod_101114b_slod3", "ch3_lod_11b13_slod3", "ch3_lod_1414b2_slod3", "ch3_lod_3_4_slod3", "ch3_lod_6_10_slod3", "ch3_lod_emissive_slod3", "ch3_lod_emissive1_slod3", "ch3_lod_emissive3_slod3", "ch3_lod_water_slod3", "ch3_lod_weir_01_slod3", "cropduster1_skin", "cropduster2_skin", "cropduster3_skin", "cropduster4_skin", "cs_x_array02", "cs1_lod_08_slod3", "cs1_lod_14_slod3", "cs1_lod_14b_slod3", "cs1_lod_15_slod3", "cs1_lod_15b_slod3", "cs1_lod_15c_slod3", "cs1_lod_16_slod3", "cs1_lod_riva_slod3", "cs1_lod_rivb_slod3", "cs1_lod_roadsa_slod3", "cs1_lod2_09_slod3", "cs1_lod2_emissive_slod3", "cs1_lod3_terrain_slod3_01", "cs1_lod3_terrain_slod3_02", "cs1_lod3_terrain_slod3_03", "cs1_lod3_terrain_slod3_04", "cs1_lod3_terrain_slod3_05", "cs1_lod3_terrain_slod3_06", "cs2_lod_06_slod3", "cs2_lod_1234_slod3", "cs2_lod_5_9_slod3", "cs2_lod_emissive_4_20_slod3", "cs2_lod_emissive_5_20_slod3", "cs2_lod_rb2_slod3", "cs2_lod_roads_slod3", "cs2_lod_roadsb_slod3", "cs2_lod2_emissive_6_21_slod3", "cs2_lod2_rc_slod3", "cs2_lod2_roadsa_slod03", "cs2_lod2_slod3_08", "cs2_lod2_slod3_10", "cs2_lod2_slod3_10a", "cs2_lod2_slod3_11", "cs3_lod_1_slod3", "cs3_lod_2_slod3", "cs3_lod_emissive_slod3", "cs3_lod_s3_01", "cs3_lod_s3_05a", "cs3_lod_s3_06a", "cs3_lod_s3_06b", "cs3_lod_water_slod3_01", "cs3_lod_water_slod3_02", "cs3_lod_water_slod3_03", "cs4_lod_01_slod3", "cs4_lod_02_slod3", "cs4_lod_em_b_slod3", "cs4_lod_em_c_slod3", "cs4_lod_em_d_slod3", "cs4_lod_em_f_slod3", "cs4_lod_em_slod3", "cs6_lod_em_slod3", "cs6_lod_slod3_01", "cs6_lod_slod3_02", "cs6_lod_slod3_03", "cs6_lod_slod3_04", "csx_seabed_rock1_", "csx_seabed_rock5_", "db_apart_01_", "db_apart_01d_", "db_apart_02_", "db_apart_02d_", "db_apart_03_", "db_apart_03d_", "db_apart_07_", "db_apart_07d_", "db_apart_09_", "db_apart_09d_", "des_apartmentblock_skin", "des_aptblock_root002", "des_farmhs_root1", "des_farmhs_root2", "des_farmhs_root3", "des_finale_tunnel_end", "des_finale_tunnel_root000", "des_finale_tunnel_root001", "des_finale_tunnel_root002", "des_finale_tunnel_root003", "des_gasstation_skin01", "des_gasstation_skin02", "des_gasstation_tiles_root", "des_hospitaldoors_end", "des_hospitaldoors_skin_root1", "des_methtrailer_skin_root001", "des_methtrailer_skin_root002", "des_methtrailer_skin_root003", "des_shipsink_01", "des_shipsink_02", "des_shipsink_03", "des_shipsink_04", "des_shipsink_05", "des_smash2_root005", "des_smash2_root006", "des_stilthouse_root", "des_stilthouse_root2", "des_stilthouse_root9", "des_tankerexplosion_01", "des_tankerexplosion_02", "des_trailerparka_01", "des_trailerparka_02", "des_trailerparkb_01", "des_trailerparkb_02", "des_trailerparkc_01", "des_trailerparkc_02", "des_trailerparkd_01", "des_trailerparkd_02", "des_trailerparke_01", "des_traincrash_root1", "des_traincrash_root2", "des_traincrash_root3", "des_traincrash_root4", "des_traincrash_root5", "des_traincrash_root6", "des_traincrash_root7", "dt1_05_build1_damage_lod", "dt1_05_build1_damage", "dt1_05_damage_slod", "dt1_lod_5_20_emissive_proxy", "dt1_lod_5_21_emissive_proxy", "dt1_lod_6_20_emissive_proxy", "dt1_lod_6_21_emissive_proxy", "dt1_lod_7_20_emissive_proxy", "dt1_lod_f1_slod3", "dt1_lod_f1b_slod3", "dt1_lod_f2_slod3", "dt1_lod_f2b_slod3", "dt1_lod_f4_slod3", "dt1_lod_f3_slod3", "dt1_lod_slod3", "exile1_lightrig", "exile1_reflecttrig", "fire_mesh_root", "hei_prop_heist_tug", "hw1_lod_emi_6_19_slod3", "hw1_lod_emi_6_21_slod3", "hw1_lod_slod3_emi_proxy_01", "hw1_lod_slod3_emi_proxy_01", "hw1_lod_slod4", "id1_lod_bridge_slod4", "id1_lod_id1_emissive_slod", "id1_lod_slod4", "id1_lod_water_slod3", "id2_lod_00a_proxy", "kt1_lod_emi_6_20_proxy", "kt1_lod_kt1_emissive_slod", "kt1_lod_slod4", "marina_xr_rocks_02", "marina_xr_rocks_03", "marina_xr_rocks_06", "p_cs_mp_jet_01_s", "p_cs_sub_hook_01_s", "p_dock_crane_cable_s", "p_ferris_wheel_amo_l", "p_ferris_wheel_amo_l2", "p_ferris_wheel_amo_p", "p_fib_rubble_s", "p_med_jet_01_s", "p_seabed_whalebones", "p_spinning_anus_s", "po1_lod_emi_proxy_slod3", "po1_lod_slod4", "port_xr_contpod_01", "port_xr_contpod_02", "port_xr_contpod_03", "prop_air_bridge02", "prop_big_cin_screen", "prop_billboard_13", "prop_bush_lrg_04b", "prop_bush_lrg_04c", "prop_cable_hook_01", "prop_cargo_int", "prop_cj_big_boat", "prop_coral_kelp_02", "prop_coral_kelp_03a", "prop_coral_kelp_03b", "prop_coral_kelp_04", "prop_cs_sub_hook_01", "prop_dock_crane_01", "prop_dock_crane_02_cab", "prop_dock_crane_02", "prop_ind_barge_01_cr", "prop_ind_barge_01", "prop_ind_barge_02", "prop_jet_bloodsplat_01", "prop_ld_ferris_wheel", "prop_lev_des_barge_01", "prop_lev_des_barge_02", "prop_med_jet_01", "prop_ng_sculpt_fix", "prop_oil_derrick_01", "prop_palm_huge_01a", "prop_palm_huge_01b", "prop_palm_med_01c", "prop_palm_med_01d", "prop_pylon_01", "prop_pylon_02", "prop_pylon_03", "prop_pylon_04", "prop_scrap_win_01", "prop_side_lights", "prop_snow_t_ml_03", "prop_snow_t_ml_cscene", "prop_snow_tree_04_d", "prop_sprink_golf_01", "prop_sprink_park_01", "prop_temp_carrier", "prop_towercrane_01a", "prop_towercrane_02d", "prop_tree_cedar_02", "prop_tree_cedar_03", "prop_tree_cedar_04", "prop_tree_eucalip_01", "prop_tree_pine_01", "prop_vb_34_tencrt_lighting", "prop_wall_light_10b", "prop_wall_light_10c", "prop_windmill_01_l1", "prop_windmill_01_slod", "prop_windmill_01_slod2", "prop_windmill_01", "root_scroll_anim_skel", "sc1_lod_emi_a_slod3", "sc1_lod_emi_b_slod3", "sc1_lod_emi_c_slod3", "sc1_lod_slod4", "ss1_lod_emissive_05", "ss1_lod_emissive_slod3", "ss1_lod_slod3", "test_tree_cedar_trunk_001", "test_tree_forest_trunk_01", "test_tree_forest_trunk_fall_01", "to_be_swapped", "vb_lod_01_02_07_proxy", "vb_lod_17_022_proxy", "vb_lod_emissive_5_proxy", "vb_lod_emissive_6_proxy", "vb_lod_rv_slod4", "vb_lod_slod4", "ap1_lod_emi_a_slod3", "ap1_lod_emi_b_slod3", "ap1_lod_slod4", "apa_mp_apa_y1_l1a", "apa_mp_apa_y1_l1b", "apa_mp_apa_y1_l1c", "apa_mp_apa_y1_l1d", "apa_mp_apa_y1_l2a", "apa_mp_apa_y1_l2b", "apa_mp_apa_y1_l2c", "apa_mp_apa_y1_l2d", "apa_mp_apa_y2_l1a", "apa_mp_apa_y2_l1b", "apa_mp_apa_y2_l1c", "apa_mp_apa_y2_l1d", "apa_mp_apa_y2_l2a", "apa_mp_apa_y2_l2b", "apa_mp_apa_y2_l2c", "apa_mp_apa_y2_l2d", "apa_mp_apa_y3_l1a", "apa_mp_apa_y3_l1b", "apa_mp_apa_y3_l1c", "apa_mp_apa_y3_l1d", "apa_mp_apa_y3_l2a", "apa_mp_apa_y3_l2b", "apa_mp_apa_y3_l2c", "apa_mp_apa_y3_l2d", "apa_mp_apa_yacht_o1_rail_a", "apa_mp_apa_yacht_o1_rail_b", "apa_mp_apa_yacht_o2_rail_a", "apa_mp_apa_yacht_o2_rail_b", "apa_mp_apa_yacht_o3_rail_a", "apa_mp_apa_yacht_o3_rail_b", "apa_mp_apa_yacht_option1", "apa_mp_apa_yacht_option2_cola", "apa_mp_apa_yacht_option2", "apa_mp_apa_yacht_option3", "apa_mp_apa_yacht_win", "apa_mp_apa_yacht", "apa_prop_ap_name_text", "apa_prop_ap_port_text", "apa_prop_ap_starb_text", "apa_prop_ap_stern_text", "ar_prop_ar_arrow_thin_l", "ar_prop_ar_arrow_thin_xl", "ar_prop_ar_arrow_wide_l", "ar_prop_ar_arrow_wide_xl", "ar_prop_ar_bblock_huge_01", "ar_prop_ar_bblock_huge_02", "ar_prop_ar_bblock_huge_03", "ar_prop_ar_bblock_huge_04", "ar_prop_ar_bblock_huge_05", "ar_prop_ar_checkpoint_crn_15d", "ar_prop_ar_checkpoint_crn_30d", "ar_prop_ar_checkpoint_crn", "ar_prop_ar_checkpoint_crn02", "ar_prop_ar_checkpoint_fork", "ar_prop_ar_checkpoint_l", "ar_prop_ar_checkpoint_m", "ar_prop_ar_checkpoint_s", "ar_prop_ar_checkpoint_xs", "ar_prop_ar_checkpoint_xxs", "ar_prop_ar_checkpoints_crn_5d", "ar_prop_ar_cp_random_transform", "ar_prop_ar_cp_tower_01a", "ar_prop_ar_cp_tower4x_01a", "ar_prop_ar_cp_tower8x_01a", "ar_prop_ar_jump_loop", "ar_prop_ar_neon_gate_01a", "ar_prop_ar_neon_gate_01b", "ar_prop_ar_neon_gate_02a", "ar_prop_ar_neon_gate_02b", "ar_prop_ar_neon_gate_03a", "ar_prop_ar_neon_gate_04a", "ar_prop_ar_neon_gate_05a", "ar_prop_ar_neon_gate4x_01a", "ar_prop_ar_neon_gate4x_02a", "ar_prop_ar_neon_gate4x_03a", "ar_prop_ar_neon_gate4x_04a", "ar_prop_ar_neon_gate4x_05a", "ar_prop_ar_neon_gate8x_01a", "ar_prop_ar_neon_gate8x_02a", "ar_prop_ar_neon_gate8x_03a", "ar_prop_ar_neon_gate8x_04a", "ar_prop_ar_neon_gate8x_05a", "ar_prop_ar_speed_ring", "ar_prop_ar_start_01a", "ar_prop_ar_stunt_block_01a", "ar_prop_ar_stunt_block_01b", "ar_prop_ar_tube_2x_crn_15d", "ar_prop_ar_tube_2x_crn_30d", "ar_prop_ar_tube_2x_crn_5d", "ar_prop_ar_tube_2x_crn", "ar_prop_ar_tube_2x_crn2", "ar_prop_ar_tube_2x_gap_02", "ar_prop_ar_tube_2x_l", "ar_prop_ar_tube_2x_m", "ar_prop_ar_tube_2x_s", "ar_prop_ar_tube_2x_speed", "ar_prop_ar_tube_2x_xs", "ar_prop_ar_tube_2x_xxs", "ar_prop_ar_tube_4x_crn_15d", "ar_prop_ar_tube_4x_crn_30d", "ar_prop_ar_tube_4x_crn_5d", "ar_prop_ar_tube_4x_crn", "ar_prop_ar_tube_4x_crn2", "ar_prop_ar_tube_4x_gap_02", "ar_prop_ar_tube_4x_l", "ar_prop_ar_tube_4x_m", "ar_prop_ar_tube_4x_s", "ar_prop_ar_tube_4x_speed", "ar_prop_ar_tube_4x_xs", "ar_prop_ar_tube_4x_xxs", "ar_prop_ar_tube_crn_15d", "ar_prop_ar_tube_crn_30d", "ar_prop_ar_tube_crn_5d", "ar_prop_ar_tube_crn", "ar_prop_ar_tube_crn2", "ar_prop_ar_tube_cross", "ar_prop_ar_tube_fork", "ar_prop_ar_tube_gap_02", "ar_prop_ar_tube_hg", "ar_prop_ar_tube_jmp", "ar_prop_ar_tube_l", "ar_prop_ar_tube_m", "ar_prop_ar_tube_qg", "ar_prop_ar_tube_s", "ar_prop_ar_tube_speed", "ar_prop_ar_tube_xs", "ar_prop_ar_tube_xxs", "ar_prop_gate_cp_90d_01a_l2", "ar_prop_gate_cp_90d_01a", "ar_prop_gate_cp_90d_01b_l2", "ar_prop_gate_cp_90d_01b", "ar_prop_gate_cp_90d_01c_l2", "ar_prop_gate_cp_90d_01c", "ar_prop_gate_cp_90d_h1_l2", "ar_prop_gate_cp_90d_h1", "ar_prop_gate_cp_90d_h2_l2", "ar_prop_gate_cp_90d_h2", "ar_prop_gate_cp_90d_l2", "ar_prop_gate_cp_90d", "ar_prop_ig_cp_h1_l2", "ar_prop_ig_cp_h2_l2", "ar_prop_ig_cp_l2", "ar_prop_ig_cp_loop_01a_l2", "ar_prop_ig_cp_loop_01b_l2", "ar_prop_ig_cp_loop_01c_l2", "ar_prop_ig_cp_loop_h1_l2", "ar_prop_ig_cp_loop_h2_l2", "ar_prop_ig_flow_cp_b_l2", "ar_prop_ig_flow_cp_b", "ar_prop_ig_flow_cp_single_l2", "ar_prop_ig_flow_cp_single", "ar_prop_ig_jackal_cp_b_l2", "ar_prop_ig_jackal_cp_b", "ar_prop_ig_jackal_cp_single_l2", "ar_prop_ig_jackal_cp_single", "ar_prop_ig_metv_cp_b_l2", "ar_prop_ig_metv_cp_b", "ar_prop_ig_metv_cp_single_l2", "ar_prop_ig_metv_cp_single", "ar_prop_ig_raine_cp_b", "ar_prop_ig_raine_cp_l2", "ar_prop_ig_raine_cp_single_l2", "ar_prop_ig_raine_cp_single", "ar_prop_ig_shark_cp_b_l2", "ar_prop_ig_shark_cp_b", "ar_prop_ig_shark_cp_single_l2", "ar_prop_ig_shark_cp_single", "ar_prop_ig_sprunk_cp_b_l2", "ar_prop_ig_sprunk_cp_b", "ar_prop_ig_sprunk_cp_single_l2", "ar_prop_ig_sprunk_cp_single", "ar_prop_inflategates_cp_h1", "ar_prop_inflategates_cp_h2", "ar_prop_inflategates_cp_loop_01a", "ar_prop_inflategates_cp_loop_01b", "ar_prop_inflategates_cp_loop_01c", "ar_prop_inflategates_cp_loop_h1", "ar_prop_inflategates_cp_loop_h2", "ar_prop_inflategates_cp_loop_l2", "ar_prop_inflategates_cp_loop", "ar_prop_inflategates_cp", "as_prop_as_bblock_huge_04", "as_prop_as_bblock_huge_05", "as_prop_as_dwslope30", "as_prop_as_stunt_target_small", "as_prop_as_stunt_target", "as_prop_as_tube_gap_02", "as_prop_as_tube_gap_03", "ba_prop_battle_track_exshort", "ba_prop_battle_track_short", "ba_prop_battle_tube_fn_01", "ba_prop_battle_tube_fn_02", "ba_prop_battle_tube_fn_03", "ba_prop_battle_tube_fn_04", "ba_prop_battle_tube_fn_05", "ba_prop_club_screens_01", "ba_prop_club_screens_02", "ba_prop_track_bend_l_b", "ba_prop_track_straight_lm", "bh1_lod_emissive_6_20_slod3", "bh1_lod_emissive_6_21_slod3", "bh1_lod_slod3", "bkr_prop_biker_bblock_cor_02", "bkr_prop_biker_bblock_cor_03", "bkr_prop_biker_bblock_cor", "bkr_prop_biker_bblock_huge_01", "bkr_prop_biker_bblock_huge_02", "bkr_prop_biker_bblock_huge_03", "bkr_prop_biker_bblock_huge_04", "bkr_prop_biker_bblock_huge_05", "bkr_prop_biker_bblock_hump_01", "bkr_prop_biker_bblock_hump_02", "bkr_prop_biker_bblock_qp", "bkr_prop_biker_bblock_qp2", "bkr_prop_biker_bblock_qp3", "bkr_prop_biker_jump_01a", "bkr_prop_biker_jump_01b", "bkr_prop_biker_jump_01c", "bkr_prop_biker_jump_02a", "bkr_prop_biker_jump_02b", "bkr_prop_biker_jump_02c", "bkr_prop_biker_jump_lb", "bkr_prop_biker_jump_mb", "bkr_prop_biker_jump_sb", "bkr_prop_biker_landing_zone_01", "bkr_prop_biker_target_small", "bkr_prop_biker_target", "bkr_prop_biker_tube_crn", "bkr_prop_biker_tube_crn2", "bkr_prop_biker_tube_cross", "bkr_prop_biker_tube_gap_01", "bkr_prop_biker_tube_gap_02", "bkr_prop_biker_tube_gap_03", "bkr_prop_biker_tube_l", "bkr_prop_biker_tube_m", "bkr_prop_biker_tube_s", "bkr_prop_biker_tube_xs", "ch_prop_casino_videowall", "ch_prop_stunt_landing_zone_01a", "ch_prop_track_bend_bar_lc", "ch_prop_track_bend_lc", "ch_prop_track_ch_bend_135", "ch_prop_track_ch_bend_180d", "ch_prop_track_ch_bend_45", "ch_prop_track_ch_bend_bar_135", "ch_prop_track_ch_bend_bar_45d", "ch_prop_track_ch_bend_bar_l_b", "ch_prop_track_ch_bend_bar_l_out", "ch_prop_track_ch_bend_bar_m_out", "ch_prop_track_ch_straight_bar_m", "ch_prop_track_paddock_01", "ch_prop_track_pit_garage_01a", "ch_prop_track_pit_stop_01", "ch1_lod_5_20_emissive_proxy", "ch1_lod_5_21_emissive_proxy", "ch1_lod_6_20_emissive_proxy", "ch1_lod_ch1_04b_water01_slod3", "ch1_lod_ch1_05_crkwater_slod3", "ch1_lod_ch1_05_water_slod3", "ch1_lod_slod3a", "ch1_lod_slod3b", "ch1_lod_slod3c", "ch1_lod_slod3d", "ch1_lod_slod3e", "ch2_03_barrier_04_lod", "ch2_03_emis_sign_slod", "ch2_03_emissive_hut02_lod", "ch2_06_emissive_02_slod", "ch2_06_emissive_03_slod", "ch2_06_emissive_04_slod", "ch2_06_emissive_04b_lod", "ch2_06_emissive_slod", "ch2_06_reswall31_lod", "ch2_08b_armco01_lod", "ch2_08b_armco01b_lod", "ch2_08b_armco026_lod", "ch2_08b_hs06b_lod", "ch2_lod_emissive_slod3", "ch2_lod_slod3", "ch3_03_cliffrocks03b_lod", "ch3_04_d35_lod", "ch3_04_d37_lod", "ch3_04_d39_lod", "ch3_04_d39x_lod", "ch3_04_d43_lod", "ch3_04_d45_lod", "ch3_04_d46_lod", "ch3_04_fencesigns_a_lod", "ch3_04_fencesigns_b_lod", "ch3_04_isledec1_lod", "ch3_04_rock_lod_02", "ch3_04_viewplatform_slod", "ch3_lod_789_12_slod3", "cs1_02_cfdoor_slod", "cs1_02_milo3_lod", "cs1_04_adstslod", "cs1_04_aldstslod", "cs1_04_apt_grnd_lod", "cs1_04_apt_slod", "cs1_04_aptdestgrnd_lod", "cs1_04_gasstation_grp2_slod", "cs1_07_sea_1_00_lod", "cs1_07_sea_1_01_lod", "cs1_07_sea_1_02_lod", "cs1_07_sea_1_03_lod", "cs1_07_sea_1_04_lod", "cs1_07_sea_1_15_lod", "cs1_07_sea_1_16_lod", "cs1_07_sea_1_07_lod", "cs1_07_sea_1_08_lod", "cs1_07_sea_1_09_lod", "cs1_07_sea_1_18_lod", "cs1_07_sea_1_05_lod", "cs1_07_sea_1_14_lod", "cs1_07_sea_1_06_lod", "cs1_07_sea_1_15b_lod", "cs1_07_sea_1_10_lod", "cs1_07_sea_1_17_lod", "cs1_07_sea_1_11_lod", "cs1_07_sea_ub_00_lod", "cs1_07_sea_ub_04_lod", "cs1_07_sea_un_bb_00_lod", "cs1_07_sea_uw_bb_06_lod", "cs1_07_sea_uw_bb_06b_lod", "cs1_09_sea_11_00_lod", "cs1_09_sea_11_01_lod", "cs1_09_sea_11_02_lod", "cs1_09_sea_11_03_lod", "cs1_09_sea_11_04_lod", "cs1_09_sea_slod_01", "cs1_09_sea_ub_00_lod", "cs1_09_sea_ub_01_lod", "cs1_09_sea_ub_02_lod", "cs1_09_sea_ub_03_lod", "cs1_09_sea_ub_04_lod", "cs1_09_sea_ub_05_lod", "cs1_09_sea_uw0_00_lod", "cs1_09_sea_uw0_01_lod", "cs1_09_sea_uw0_02_lod", "cs1_09_sea_uw0_03_lod", "cs1_09_sea_uw0_04_lod", "cs1_09_sea_uw0_05_lod", "cs1_09_sea_uw0_06_lod", "cs1_09_sea_uw0_07_lod", "cs1_09_sea_uw0_08_lod", "cs1_09_sea_uw0_09_lod", "cs1_09_sea_uw0_10_lod", "cs1_09_sea_uw0_11_lod", "cs1_09_sea_uw0_12_lod", "cs1_09_sea_uw1_01_lod", "cs1_09_sea_uw1_03_lod", "cs1_09_sea_uw1_04_lod", "cs1_09_sea_uw1_05_lod", "cs1_09_sea_uw1_06_lod", "cs1_09_sea_uw1_08_lod", "cs1_09_sea_uw1_09_lod", "cs1_09_sea_uw1_46_lod", "cs1_09_sea_uw2_00_lod", "cs1_09_sea_uw2_01_lod", "cs1_09_sea_uw2_02_lod", "cs1_09_sea_uw2_07_lod", "cs1_09_sea_uw2_10_lod", "cs1_09_sea_uw2_13_lod", "cs1_09_sea_uw2_19_lod", "cs1_09_sea_uw2_20_lod", "cs1_09_sea_uw2_26_lod", "cs1_09_sea_uw2_27_lod", "cs1_09_sea_uw2_28_lod", "cs1_09_sea_uw2_29_lod", "cs1_09_sea_uw2_30_lod", "cs1_16_emissive_slod", "cs1_lod2_01_7_slod3", "cs1_roadsa_armcojl_lod", "cs2_02_tunnel_cloth_25_lod", "cs2_03_bridge_shad03_slod1", "cs2_03_farm_burnt_slod", "cs2_03_farm_slod", "cs2_03_frm01_int_lod", "cs2_03_frm01_windows_lod", "cs2_08_road_accessd001_lod", "cs2_08_sea_uw2_07_lod", "cs2_08_sea_uw2_08_lod", "cs2_09_decal08_lod", "cs2_09_sea_uw_02_lod", "cs2_09_sea_uw_13_lod", "cs2_09_sea_uw_14_lod", "cs2_09_sea_uw_15_lod", "cs2_10_sea_00_lod", "cs2_10_sea_02_lod", "cs2_10_sea_03_lod", "cs2_10_sea_04_lod", "cs2_10_sea_05_lod", "cs2_10_sea_06_lod", "cs2_10_sea_07_lod", "cs2_10_sea_rocks_lod", "cs2_10_sea_shipwreck_lod", "cs2_11_footbridge01_slod1", "cs2_11_sea_marina_xr_rocks_03_lod", "cs2_11_sea_uw1_00_lod", "cs2_11_sea_uw1_00bb_lod", "cs2_11_sea_uw1_00bc_lod", "cs2_11_sea_uw1_01_lod", "cs2_11_sea_uw1_02_lod", "cs2_11_sea_uw1_03_lod", "cs2_11_sea_uw2_22_lod", "cs2_11_sea_uw2_23_lod", "cs2_11_sea_uw2_24_lod", "cs2_roadsb_fwy_sgn_01_lod", "cs4_03_brdg_rails_01_lod", "cs4_03_brdg_rails_02_lod", "cs4_04_decal_06_lod", "cs4_04_decal_07_lod", "cs4_04_decal_08_lod", "cs4_04_decal_09_lod", "cs4_04_decal_20_lod", "cs4_06_motl_ovly00_lod", "cs4_07_land01o002_lod", "cs4_07_land01olod", "cs4_07_land2o_b_lod", "cs4_07_land2o_lod", "cs4_09_decal001_lod", "cs4_09_land01_g001_lod", "cs4_09_land02_d_lod", "cs4_09_land04_dec001_lod", "cs4_09_land05o_lod", "cs4_11_salm_drt_g1lod", "cs4_11_salm_drt_glod", "cs4_13_land_01_ov1_lod", "gr_prop_damship_01a", "gr_prop_gr_basepart_f", "gr_prop_gr_basepart", "gr_prop_gr_bunkeddoor_f", "gr_prop_gr_bunkeddoor", "gr_prop_gr_target_1_01a", "gr_prop_gr_target_1_01b", "gr_prop_gr_target_2_04a", "gr_prop_gr_target_2_04b", "gr_prop_gr_target_large_01a", "gr_prop_gr_target_large_01b", "gr_prop_gr_target_long_01a", "gr_prop_gr_target_small_01a", "gr_prop_gr_target_small_01b", "gr_prop_gr_target_small_02a", "gr_prop_gr_target_small_03a", "gr_prop_gr_target_small_04a", "gr_prop_gr_target_small_05a", "gr_prop_gr_target_trap_01a", "gr_prop_gr_target_trap_02a", "h4_des_hs4_gate_exp_01", "h4_des_hs4_gate_exp_04", "h4_mp_apa_yacht_win", "h4_mp_apa_yacht", "h4_prop_club_screens_01", "h4_prop_club_screens_02", "h4_prop_h4_mine_03a", "h4_prop_h4_sub_kos_extra", "h4_prop_h4_sub_kos", "h4_prop_x17_sub", "hei_bh1_lod_slod3", "hei_ch1_lod_5_20_emissive_proxy", "hei_ch1_lod_5_21_emissive_proxy", "hei_ch1_lod_6_20_emissive_proxy", "hei_ch1_lod_slod3a", "hei_ch1_lod_slod3b", "hei_ch1_lod_slod3c", "hei_ch1_lod_slod3d", "hei_ch1_lod_slod3e", "hei_cs1_lod2_01_7_slod3", "hei_cs3_07_props_combo0103_slod", "hei_id2_lod_emissive_ref", "hei_id2_lod_id2_water_lod_slod4", "hei_id2_lod_slod4", "hw1_02_emiss_nomelt_pstrs_lod", "hw1_02_emissive_melt_pstrs_lod", "hw1_02_melt_pstrs_lod", "hw1_02_nomelt_pstrs_lod", "hw1_02_props_hw1_2_ve01_slod", "hw1_02_redcpet_lod", "hw1_03_pool_proxy", "hw1_09_props_combo01_slod", "hw1_09_props_combo03_slod", "id2_lod_emissive_ref", "id2_lod_id2_water_lod_slod4", "id2_lod_slod4", "imp_prop_impexp_bblock_huge_01", "imp_prop_impexp_bblock_qp3", "imp_prop_ship_01a", "sc1_08_hedge2_lod", "sf_mp_apa_y1_l1a", "sf_mp_apa_y1_l1b", "sf_mp_apa_y1_l1c", "sf_mp_apa_y1_l1d", "sf_mp_apa_y1_l2a", "sf_mp_apa_y1_l2b", "sf_mp_apa_y1_l2c", "sf_mp_apa_y1_l2d", "sf_mp_apa_y2_l1a", "sf_mp_apa_y2_l1b", "sf_mp_apa_y2_l1c", "sf_mp_apa_y2_l1d", "sf_mp_apa_y2_l2a", "sf_mp_apa_y2_l2b", "sf_mp_apa_y2_l2c", "sf_mp_apa_y2_l2d", "sf_mp_apa_y3_l1a", "sf_mp_apa_y3_l1b", "sf_mp_apa_y3_l1c", "sf_mp_apa_y3_l1d", "sf_mp_apa_y3_l2a", "sf_mp_apa_y3_l2b", "sf_mp_apa_y3_l2c", "sf_mp_apa_y3_l2d", "sf_mp_apa_yacht_win", "sf_mp_apa_yacht", "sf_prop_ap_name_text", "sf_prop_ap_port_text", "sf_prop_ap_starb_text", "sf_prop_ap_stern_text", "sf_prop_sf_door_hangar_01a", "sf_prop_sf_penthouse_party", "sm_18_sm19_gdec3_lod", "sm_boat_slod1", "sm_lod_emissive_5_19_slod", "sm_lod_slod3", "sm_lod_sm_emissive_slod", "sm_prop_hanger_sm_01", "sm_prop_hanger_sm_02", "sm_prop_hanger_sm_03", "sm_prop_hanger_sm_04", "sm_prop_hanger_sm_05", "sm_prop_smug_crane_01", "sm_prop_smug_hgrground_01", "sr_mp_spec_races_blimp_sign", "sr_prop_spec_tube_crn_01a", "sr_prop_spec_tube_crn_02a", "sr_prop_spec_tube_crn_03a", "sr_prop_spec_tube_crn_04a", "sr_prop_spec_tube_crn_05a", "sr_prop_spec_tube_crn_30d_01a", "sr_prop_spec_tube_crn_30d_02a", "sr_prop_spec_tube_crn_30d_03a", "sr_prop_spec_tube_crn_30d_04a", "sr_prop_spec_tube_crn_30d_05a", "sr_prop_spec_tube_l_01a", "sr_prop_spec_tube_l_02a", "sr_prop_spec_tube_l_03a", "sr_prop_spec_tube_l_04a", "sr_prop_spec_tube_l_05a", "sr_prop_spec_tube_m_01a", "sr_prop_spec_tube_m_02a", "sr_prop_spec_tube_m_03a", "sr_prop_spec_tube_m_04a", "sr_prop_spec_tube_m_05a", "sr_prop_spec_tube_s_01a", "sr_prop_spec_tube_s_02a", "sr_prop_spec_tube_s_03a", "sr_prop_spec_tube_s_04a", "sr_prop_spec_tube_s_05a", "sr_prop_sr_start_line_02", "sr_prop_sr_target_1_01a", "sr_prop_sr_target_large_01a", "sr_prop_sr_target_long_01a", "sr_prop_sr_target_small_01a", "sr_prop_sr_target_small_02a", "sr_prop_sr_target_small_03a", "sr_prop_sr_target_small_04a", "sr_prop_sr_target_small_05a", "sr_prop_sr_target_trap_01a", "sr_prop_sr_target_trap_02a", "sr_prop_sr_track_block_01", "sr_prop_stunt_tube_crn_15d_01a", "sr_prop_stunt_tube_crn_15d_02a", "sr_prop_stunt_tube_crn_15d_03a", "sr_prop_stunt_tube_crn_15d_04a", "sr_prop_stunt_tube_crn_15d_05a", "sr_prop_stunt_tube_crn_5d_01a", "sr_prop_stunt_tube_crn_5d_02a", "sr_prop_stunt_tube_crn_5d_03a", "sr_prop_stunt_tube_crn_5d_04a", "sr_prop_stunt_tube_crn_5d_05a", "sr_prop_stunt_tube_crn2_01a", "sr_prop_stunt_tube_crn2_02a", "sr_prop_stunt_tube_crn2_03a", "sr_prop_stunt_tube_crn2_04a", "sr_prop_stunt_tube_crn2_05a", "sr_prop_stunt_tube_xs_01a", "sr_prop_stunt_tube_xs_02a", "sr_prop_stunt_tube_xs_03a", "sr_prop_stunt_tube_xs_04a", "sr_prop_stunt_tube_xs_05a", "sr_prop_track_straight_l_d15", "sr_prop_track_straight_l_d30", "sr_prop_track_straight_l_d45", "sr_prop_track_straight_l_d5", "sr_prop_track_straight_l_u15", "sr_prop_track_straight_l_u30", "sr_prop_track_straight_l_u45", "sr_prop_track_straight_l_u5", "stt_prop_hoop_constraction_01a", "stt_prop_hoop_tyre_01a", "stt_prop_race_start_line_01", "stt_prop_race_start_line_01b", "stt_prop_race_start_line_02", "stt_prop_race_start_line_02b", "stt_prop_race_start_line_03", "stt_prop_race_start_line_03b", "stt_prop_ramp_adj_hloop", "stt_prop_ramp_adj_loop", "stt_prop_ramp_jump_xl", "stt_prop_ramp_jump_xxl", "stt_prop_ramp_multi_loop_rb", "stt_prop_ramp_spiral_l_l", "stt_prop_ramp_spiral_l_m", "stt_prop_ramp_spiral_l_s", "stt_prop_ramp_spiral_l_xxl", "stt_prop_ramp_spiral_l", "stt_prop_ramp_spiral_m", "stt_prop_ramp_spiral_s", "stt_prop_ramp_spiral_xxl", "stt_prop_stunt_bblock_huge_01", "stt_prop_stunt_bblock_huge_02", "stt_prop_stunt_bblock_huge_03", "stt_prop_stunt_bblock_huge_04", "stt_prop_stunt_bblock_huge_05", "stt_prop_stunt_bblock_hump_01", "stt_prop_stunt_bblock_hump_02", "stt_prop_stunt_bblock_qp", "stt_prop_stunt_bblock_qp2", "stt_prop_stunt_bblock_qp3", "stt_prop_stunt_jump_lb", "stt_prop_stunt_jump_loop", "stt_prop_stunt_jump_mb", "stt_prop_stunt_jump_sb", "stt_prop_stunt_jump15", "stt_prop_stunt_jump30", "stt_prop_stunt_jump45", "stt_prop_stunt_landing_zone_01", "stt_prop_stunt_ramp", "stt_prop_stunt_target_small", "stt_prop_stunt_target", "stt_prop_stunt_track_bumps", "stt_prop_stunt_track_cutout", "stt_prop_stunt_track_dwlink_02", "stt_prop_stunt_track_dwlink", "stt_prop_stunt_track_dwsh15", "stt_prop_stunt_track_dwshort", "stt_prop_stunt_track_dwslope15", "stt_prop_stunt_track_dwslope30", "stt_prop_stunt_track_dwslope45", "stt_prop_stunt_track_dwturn", "stt_prop_stunt_track_dwuturn", "stt_prop_stunt_track_exshort", "stt_prop_stunt_track_fork", "stt_prop_stunt_track_funlng", "stt_prop_stunt_track_funnel", "stt_prop_stunt_track_hill", "stt_prop_stunt_track_hill2", "stt_prop_stunt_track_jump", "stt_prop_stunt_track_link", "stt_prop_stunt_track_otake", "stt_prop_stunt_track_sh15", "stt_prop_stunt_track_sh30", "stt_prop_stunt_track_sh45_a", "stt_prop_stunt_track_sh45", "stt_prop_stunt_track_short", "stt_prop_stunt_track_slope15", "stt_prop_stunt_track_slope30", "stt_prop_stunt_track_slope45", "stt_prop_stunt_track_st_01", "stt_prop_stunt_track_st_02", "stt_prop_stunt_track_start_02", "stt_prop_stunt_track_start", "stt_prop_stunt_track_straight", "stt_prop_stunt_track_straightice", "stt_prop_stunt_track_turn", "stt_prop_stunt_track_turnice", "stt_prop_stunt_track_uturn", "stt_prop_stunt_tube_crn_15d", "stt_prop_stunt_tube_crn_30d", "stt_prop_stunt_tube_crn_5d", "stt_prop_stunt_tube_crn", "stt_prop_stunt_tube_crn2", "stt_prop_stunt_tube_cross", "stt_prop_stunt_tube_ent", "stt_prop_stunt_tube_fn_01", "stt_prop_stunt_tube_fn_02", "stt_prop_stunt_tube_fn_03", "stt_prop_stunt_tube_fn_04", "stt_prop_stunt_tube_fn_05", "stt_prop_stunt_tube_fork", "stt_prop_stunt_tube_gap_01", "stt_prop_stunt_tube_gap_02", "stt_prop_stunt_tube_gap_03", "stt_prop_stunt_tube_hg", "stt_prop_stunt_tube_jmp", "stt_prop_stunt_tube_jmp2", "stt_prop_stunt_tube_l", "stt_prop_stunt_tube_m", "stt_prop_stunt_tube_qg", "stt_prop_stunt_tube_s", "stt_prop_stunt_tube_xs", "stt_prop_stunt_wideramp", "stt_prop_track_bend_15d_bar", "stt_prop_track_bend_15d", "stt_prop_track_bend_180d_bar", "stt_prop_track_bend_180d", "stt_prop_track_bend_30d_bar", "stt_prop_track_bend_30d", "stt_prop_track_bend_5d_bar", "stt_prop_track_bend_5d", "stt_prop_track_bend_bar_l_b", "stt_prop_track_bend_bar_l", "stt_prop_track_bend_bar_m", "stt_prop_track_bend_l_b", "stt_prop_track_bend_l", "stt_prop_track_bend_m", "stt_prop_track_bend2_bar_l_b", "stt_prop_track_bend2_bar_l", "stt_prop_track_bend2_l_b", "stt_prop_track_bend2_l", "stt_prop_track_block_01", "stt_prop_track_block_02", "stt_prop_track_block_03", "stt_prop_track_chicane_l_02", "stt_prop_track_chicane_l", "stt_prop_track_chicane_r_02", "stt_prop_track_chicane_r", "stt_prop_track_cross_bar", "stt_prop_track_cross", "stt_prop_track_fork_bar", "stt_prop_track_fork", "stt_prop_track_funnel_ads_01a", "stt_prop_track_funnel_ads_01b", "stt_prop_track_funnel_ads_01c", "stt_prop_track_funnel", "stt_prop_track_jump_01a", "stt_prop_track_jump_01b", "stt_prop_track_jump_01c", "stt_prop_track_jump_02a", "stt_prop_track_jump_02b", "stt_prop_track_jump_02c", "stt_prop_track_link", "stt_prop_track_start_02", "stt_prop_track_start", "stt_prop_track_straight_bar_l", "stt_prop_track_straight_bar_m", "stt_prop_track_straight_l", "stt_prop_track_straight_lm_bar", "stt_prop_track_straight_lm", "stt_prop_track_straight_m", "stt_prop_track_tube_01", "stt_prop_track_tube_02", "stt_prop_wallride_01", "stt_prop_wallride_01b", "stt_prop_wallride_02", "stt_prop_wallride_02b", "stt_prop_wallride_04", "stt_prop_wallride_05", "stt_prop_wallride_05b", "stt_prop_wallride_45l", "stt_prop_wallride_45la", "stt_prop_wallride_45r", "stt_prop_wallride_45ra", "stt_prop_wallride_90l", "stt_prop_wallride_90lb", "stt_prop_wallride_90r", "stt_prop_wallride_90rb", "sum_mp_apa_yacht_win", "sum_mp_apa_yacht", "sum_prop_ac_barge_01", "sum_prop_ac_barge_col_01", "sum_prop_ac_long_barrier_05d", "sum_prop_ac_long_barrier_15d", "sum_prop_ac_long_barrier_30d", "sum_prop_ac_long_barrier_45d", "sum_prop_ac_pit_garage_01a", "sum_prop_ac_track_paddock_01", "sum_prop_ac_track_pit_stop_01", "sum_prop_ac_track_pit_stop_16l", "sum_prop_ac_track_pit_stop_16r", "sum_prop_ac_track_pit_stop_30l", "sum_prop_ac_track_pit_stop_30r", "sum_prop_archway_02", "sum_prop_archway_03", "sum_prop_dufocore_01a", "sum_prop_hangerdoor_01a", "sum_prop_race_barrier_08_sec", "sum_prop_race_barrier_16_sec", "sum_prop_track_ac_bend_135", "sum_prop_track_ac_bend_180d", "sum_prop_track_ac_bend_45", "sum_prop_track_ac_bend_bar_135", "sum_prop_track_ac_bend_bar_180d", "sum_prop_track_ac_bend_bar_45", "sum_prop_track_ac_bend_bar_l_b", "sum_prop_track_ac_bend_bar_l_out", "sum_prop_track_ac_bend_bar_m_out", "sum_prop_track_ac_bend_lc", "sum_prop_track_pit_garage_02a", "vw_prop_vw_bblock_huge_01", "vw_prop_vw_bblock_huge_02", "vw_prop_vw_bblock_huge_03", "vw_prop_vw_bblock_huge_04", "vw_prop_vw_bblock_huge_05", "xm_attach_geom_lighting_hangar_a", "xm_attach_geom_lighting_hangar_b", "xm_attach_geom_lighting_hangar_c", "xm_prop_base_hanger_lift", "xm_prop_out_hanger_lift", "xm_prop_x17_barge_01", "xm_prop_x17_barge_col_01", "xm_prop_x17_barge_col_02", "xm_prop_x17_hatch_d_l_27m", "xm_prop_x17_hatch_d_r_27m", "xm_prop_x17_osphatch_27m", "xm_prop_x17_osphatch_40m", "xm_prop_x17_osphatch_op_27m", "xm_prop_x17_rig_osphatch", "xm_prop_x17_silo_rocket_01", "xm_prop_x17_skin_osphatch", "xm_prop_x17_sub_damage", "xm_prop_x17_sub", "xm_prop_xm17_wayfinding", "xs_arenalights_arenastruc", "xs_arenalights_track_atlantis", "xs_arenalights_track_dyst01", "xs_arenalights_track_dyst02", "xs_arenalights_track_dyst03", "xs_arenalights_track_dyst07", "xs_arenalights_track_dyst09", "xs_arenalights_track_dyst06", "xs_arenalights_track_dyst04", "xs_arenalights_track_dyst08", "xs_arenalights_track_dyst05", "xs_arenalights_track_dyst10", "xs_arenalights_track_dyst11", "xs_arenalights_track_dyst12", "xs_arenalights_track_dyst13", "xs_arenalights_track_dyst14", "xs_arenalights_track_dyst15", "xs_arenalights_track_dyst16", "xs_arenalights_track_evening", "xs_arenalights_track_hell", "xs_arenalights_track_midday", "xs_arenalights_track_morning", "xs_arenalights_track_night", "xs_arenalights_track_saccharine", "xs_arenalights_track_sandstorm", "xs_arenalights_track_sfnight", "xs_arenalights_track_storm", "xs_arenalights_track_toxic", "xs_combined_dyst_03_brdg01", "xs_combined_dyst_03_brdg02", "xs_combined_dyst_03_build_a", "xs_combined_dyst_03_build_b", "xs_combined_dyst_03_build_c", "xs_combined_dyst_03_build_d", "xs_combined_dyst_03_build_e", "xs_combined_dyst_03_build_f", "xs_combined_dyst_03_jumps", "xs_combined_dyst_05_props01", "xs_combined_dyst_05_props02", "xs_combined_dyst_06_build_01", "xs_combined_dyst_06_build_02", "xs_combined_dyst_06_build_03", "xs_combined_dyst_06_build_04", "xs_combined_dyst_06_plane", "xs_combined_dyst_06_roads", "xs_combined_dyst_06_rocks", "xs_combined_dyst_fence_04", "xs_combined_dyst_pipes_04", "xs_combined_dyst_planeb_04", "xs_combined_dystopian_14_brdg01", "xs_combined_dystopian_14_brdg02", "xs_combined_set_dyst_01_build_01", "xs_combined_set_dyst_01_build_02", "xs_combined_set_dyst_01_build_03", "xs_combined_set_dyst_01_build_04", "xs_combined_set_dyst_01_build_05", "xs_combined_set_dyst_01_build_06", "xs_combined_set_dyst_01_build_07", "xs_combined_set_dyst_01_build_08", "xs_combined_set_dyst_01_build_09", "xs_combined_set_dyst_01_build_10", "xs_combined_set_dyst_01_build_11", "xs_combined_set_dyst_01_build_12", "xs_combined2_dyst_07_boatsafety", "xs_combined2_dyst_07_build_a", "xs_combined2_dyst_07_build_b", "xs_combined2_dyst_07_build_c", "xs_combined2_dyst_07_build_d", "xs_combined2_dyst_07_build_e", "xs_combined2_dyst_07_build_f", "xs_combined2_dyst_07_build_g", "xs_combined2_dyst_07_cabin", "xs_combined2_dyst_07_hull", "xs_combined2_dyst_07_rear_hull", "xs_combined2_dyst_07_shipdecals", "xs_combined2_dyst_07_shipdetails", "xs_combined2_dyst_07_shipdetails2", "xs_combined2_dyst_07_turret", "xs_combined2_dyst_08_build_01", "xs_combined2_dyst_08_pipes_01", "xs_combined2_dyst_08_pipes_02", "xs_combined2_dyst_08_ramp", "xs_combined2_dyst_08_towers", "xs_combined2_dyst_barrier_01_09", "xs_combined2_dyst_barrier_01b_09", "xs_combined2_dyst_bridge_01", "xs_combined2_dyst_build_01a_09", "xs_combined2_dyst_build_01b_09", "xs_combined2_dyst_build_01c_09", "xs_combined2_dyst_build_02a_09", "xs_combined2_dyst_build_02b_09", "xs_combined2_dyst_build_02c_09", "xs_combined2_dyst_glue_09", "xs_combined2_dyst_longbuild_a_09", "xs_combined2_dyst_longbuild_b_09", "xs_combined2_dyst_longbuild_c_09", "xs_combined2_dystdecal_10", "xs_combined2_dystplane_10", "xs_combined2_dystplaneb_10", "xs_combined2_terrain_dystopian_08", "xs_combined2_wallglue_10", "xs_prop_ar_planter_m_90a_sf", "xs_prop_arena_3bay_01a", "xs_prop_arena_adj_hloop_sf", "xs_prop_arena_adj_hloop_wl", "xs_prop_arena_adj_hloop", "xs_prop_arena_bigscreen_01", "xs_prop_arena_building_01a", "xs_prop_arena_goal_sf", "xs_prop_arena_goal", "xs_prop_arena_industrial_a", "xs_prop_arena_industrial_c", "xs_prop_arena_jump_02b", "xs_prop_arena_pipe_track_c_01b", "xs_prop_arena_pipe_track_c_01c", "xs_prop_arena_pipe_track_c_01d", "xs_prop_arena_pit_double_01b_sf", "xs_prop_arena_pit_double_01b_wl", "xs_prop_arena_pit_double_01b", "xs_prop_arena_pit_fire_04a_wl", "xs_prop_arena_pit_fire_04a", "xs_prop_arena_station_01a", "xs_prop_arena_tower_02a", "xs_prop_arena_turret_01a_sf", "xs_prop_arena_turret_post_01b_wl", "xs_prop_lplate_01a_wl", "xs_prop_lplate_bend_01a_wl", "xs_prop_lplate_wall_01a_wl", "xs_prop_lplate_wall_01b_wl", "xs_prop_lplate_wall_01c_wl", "xs_prop_plastic_bottle_wl", "xs_prop_scifi_01_lights_set", "xs_prop_scifi_02_lights_", "xs_prop_scifi_03_lights_set", "xs_prop_scifi_04_lights_set", "xs_prop_scifi_05_lights_set", "xs_prop_scifi_06_lights_set", "xs_prop_scifi_07_lights_set", "xs_prop_scifi_08_lights_set", "xs_prop_scifi_09_lights_set", "xs_prop_scifi_10_lights_set", "xs_prop_scifi_11_lights_set", "xs_prop_scifi_12_lights_set", "xs_prop_scifi_13_lights_set", "xs_prop_scifi_14_lights_set", "xs_prop_scifi_15_lights_set", "xs_prop_scifi_16_lights_set", "xs_prop_waste_10_lightset", "xs_prop_wastel_01_lightset", "xs_prop_wastel_02_lightset", "xs_prop_wastel_03_lightset", "xs_prop_wastel_04_lightset", "xs_prop_wastel_05_lightset", "xs_prop_wastel_06_lightset", "xs_prop_wastel_07_lightset", "xs_prop_wastel_08_lightset", "xs_prop_wastel_09_lightset", "xs_propint2_barrier_01", "xs_propint2_building_01", "xs_propint2_building_02", "xs_propint2_building_03", "xs_propint2_building_04", "xs_propint2_building_05", "xs_propint2_building_05b", "xs_propint2_building_07", "xs_propint2_building_08", "xs_propint2_building_base_01", "xs_propint2_building_base_02", "xs_propint2_building_base_03", "xs_propint2_centreline", "xs_propint2_platform_03", "xs_propint2_ramp_large_2", "xs_propint2_ramp_large", "xs_propint2_set_scifi_01_ems", "xs_propint2_set_scifi_01", "xs_propint2_set_scifi_02_ems", "xs_propint2_set_scifi_02", "xs_propint2_set_scifi_03_ems", "xs_propint2_set_scifi_03", "xs_propint2_set_scifi_04_ems", "xs_propint2_set_scifi_04", "xs_propint2_set_scifi_05_ems", "xs_propint2_set_scifi_05", "xs_propint2_set_scifi_06_ems", "xs_propint2_set_scifi_06", "xs_propint2_set_scifi_07_ems", "xs_propint2_set_scifi_07", "xs_propint2_set_scifi_08_ems", "xs_propint2_set_scifi_08", "xs_propint2_set_scifi_09_ems", "xs_propint2_set_scifi_09", "xs_propint2_set_scifi_10_ems", "xs_propint2_set_scifi_10", "xs_propint2_stand_01_ring", "xs_propint2_stand_01", "xs_propint2_stand_02_ring", "xs_propint2_stand_02", "xs_propint2_stand_03_ring", "xs_propint2_stand_03", "xs_propint3_set_waste_03_licencep", "xs_propint3_waste_01_bottles", "xs_propint3_waste_01_garbage_a", "xs_propint3_waste_01_garbage_b", "xs_propint3_waste_01_jumps", "xs_propint3_waste_01_neon", "xs_propint3_waste_01_plates", "xs_propint3_waste_01_rim", "xs_propint3_waste_01_statues", "xs_propint3_waste_01_trees", "xs_propint3_waste_02_garbage_a", "xs_propint3_waste_02_garbage_b", "xs_propint3_waste_02_garbage_c", "xs_propint3_waste_02_plates", "xs_propint3_waste_02_rims", "xs_propint3_waste_02_statues", "xs_propint3_waste_02_tires", "xs_propint3_waste_02_trees", "xs_propint3_waste_03_bikerim", "xs_propint3_waste_03_bluejump", "xs_propint3_waste_03_firering", "xs_propint3_waste_03_mascottes", "xs_propint3_waste_03_redjump", "xs_propint3_waste_03_siderim", "xs_propint3_waste_03_tirerim", "xs_propint3_waste_03_tires", "xs_propint3_waste_03_trees", "xs_propint3_waste_04_firering", "xs_propint3_waste_04_rims", "xs_propint3_waste_04_statues", "xs_propint3_waste_04_tires", "xs_propint3_waste_04_trees", "xs_propint3_waste_05_goals", "xs_propint3_waste_05_tires", "xs_propint3_waste04_wall", "xs_propint4_waste_06_burgers", "xs_propint4_waste_06_garbage", "xs_propint4_waste_06_neon", "xs_propint4_waste_06_plates", "xs_propint4_waste_06_rim", "xs_propint4_waste_06_statue", "xs_propint4_waste_06_tire", "xs_propint4_waste_06_trees", "xs_propint4_waste_07_licence", "xs_propint4_waste_07_neon", "xs_propint4_waste_07_props", "xs_propint4_waste_07_props02", "xs_propint4_waste_07_rims", "xs_propint4_waste_07_statue_team", "xs_propint4_waste_07_tires", "xs_propint4_waste_07_trees", "xs_propint4_waste_08_garbage", "xs_propint4_waste_08_plates", "xs_propint4_waste_08_rim", "xs_propint4_waste_08_statue", "xs_propint4_waste_08_trees", "xs_propint4_waste_09_bikerim", "xs_propint4_waste_09_cans", "xs_propint4_waste_09_intube", "xs_propint4_waste_09_lollywall", "xs_propint4_waste_09_loops", "xs_propint4_waste_09_rim", "xs_propint4_waste_09_tire", "xs_propint4_waste_09_trees", "xs_propint4_waste_10_garbage", "xs_propint4_waste_10_plates", "xs_propint4_waste_10_statues", "xs_propint4_waste_10_tires", "xs_propint4_waste_10_trees", "xs_propint5_waste_01_ground_d", "xs_propint5_waste_01_ground", "xs_propint5_waste_07_ground_d", "xs_propint5_waste_07_ground", "xs_propint5_waste_03_ground_d", "xs_propint5_waste_03_ground", "xs_propint5_waste_04_ground_d", "xs_propint5_waste_04_ground", "xs_propint5_waste_05_ground_d", "xs_propint5_waste_05_ground_line", "xs_propint5_waste_05_ground", "xs_propint5_waste_06_ground_d", "xs_propint5_waste_06_ground", "xs_propint5_waste_02_ground_d", "xs_propint5_waste_07_ground", "xs_propint5_waste_08_ground_d", "xs_propint5_waste_08_ground", "xs_propint5_waste_09_ground_cut", "xs_propint5_waste_09_ground_d", "xs_propint5_waste_09_ground", "xs_propint5_waste_10_ground_d", "xs_propint5_waste_10_ground", "xs_propint5_waste_border", "xs_propintarena_edge_wrap_01a", "xs_propintarena_edge_wrap_01b", "xs_propintarena_edge_wrap_01c", "xs_propintarena_pit_high", "xs_propintarena_pit_low", "xs_propintarena_pit_mid", "xs_propintarena_structure_c_01a", "xs_propintarena_structure_c_01ald", "xs_propintarena_structure_c_03a", "xs_propintarena_structure_f_02a", "xs_propintarena_structure_f_02b", "xs_propintarena_structure_f_03a", "xs_propintarena_structure_f_03b", "xs_propintarena_structure_guide", "xs_propintarena_structure_l_01a", "xs_propintarena_structure_l_02a", "xs_propintarena_structure_l_03a", "xs_propintarena_structure_s_02a", "xs_propintarena_structure_s_02ald", "xs_propintarena_structure_s_02b", "xs_propintarena_structure_s_03a", "xs_propintarena_structure_s_03ald", "xs_propintarena_structure_s_04a", "xs_propintarena_structure_s_04ald", "xs_propintarena_structure_s_05b", "xs_propintarena_structure_s_06a", "xs_propintarena_structure_s_07a", "xs_propintarena_structure_s_07ald", "xs_propintarena_structure_s_08a", "xs_propintarena_structure_t_01a", "xs_propintarena_structure_t_01b", "xs_propintarena_wall_no_pit", "xs_terrain_dyst_ground_04", "xs_terrain_dyst_ground_07", "xs_terrain_dyst_rocks_04", "xs_terrain_dystopian_03", "xs_terrain_dystopian_08", "xs_terrain_dystopian_12", "xs_terrain_dystopian_17", "xs_terrain_rockline_arena_1_01", "xs_terrain_rockline_arena_1_04", "xs_terrain_set_dyst_01_grnd", "xs_terrain_set_dyst_02_detail", "xs_terrain_set_dystopian_02", "xs_terrain_set_dystopian_05_line", "xs_terrain_set_dystopian_05", "xs_terrain_set_dystopian_06", "xs_terrain_set_dystopian_09", "xs_terrain_set_dystopian_10", "xs_x18intvip_vip_light_dummy", "dt1_05_build1_h", "dt1_05_build2_h", "jklm_11_14_area_slod4", "nopq_07_10_area_slod4", "a_water_lan_bkdrp23_slod3", "rstu_07_10_slod4", "jklm_07_10_slod4", "fghi_07_10_slod4", "nopq_03_06_slod4", "nopq_11_14_slod4", "jklm_11_14_slod4", "rstu_11_14_slod4", "out_c_03_hd_13_slod", "out_c_03_hd_14_slod", "vwxy_96_99_slod4", "fghi_03_06_slod4", "vwxy_07_10_slod4", "fghi_11_14_slod4", "jklm_03_06_slod4", "vwxy_03_06_slod4", "nopq_07_10_slod4", "jklm_07_10_area_slod4", "nopq_11_14_area_slod4", "jklm_15_18_area_slod4", "a_water_lan_c_plcmnt_25_slod3", "des_nbd1_bankwall", "des_nbd1_bankwall_03", "des_nbd1_bankwall_01", "des_nbd1_bankwall_04", "des_nbd1_bankwall_02", "a_water_lan_d_019_slod3", "jk_15_16_area_slod3", "a_water_lan_b_016_slod3", "jk_13_14_area_slod3", "no_13_14_area_slod3", "new_area_slod4", "a_water_lan_a_007_slod3", "pq_13_14_area_slod3", "no_11_12_area_slod3", "pq_07_08_area_slod3", "a_water_lan_d_500_slod3", "new_area_01_slod3", "lm_09_10_area_slod3", "out_c_03_hd_09_lod", "out_c_03_hd_10_lod", "out_c_03_hd_13_lod", "out_c_03_hd_14_lod", "no_07_08_area_slod3", "a_water_dak_u_09_slod3", "no_13_14_swa_slod2", "lm_07_08_area_slod3", "pq_11_12_area_slod3", "lm_13_14_area_slod3", "jk_11_12_area_slod3", "lm_11_12_area_slod3", "jk_09_10_area_slod3", "a_water_dak_l_05_slod3", "no_09_10_area_slod3", "a_water_lan_c_007_slod3", "new_area_03_slod3", "no_13_14_smb_slod2", "new_area_07_slod2", "a_water_dak_u_02_slod3", "a_water_ice_riv_a04_slod3", "a_water_lan_c_plcmnt_24_slod3", "reg_bgv_01_slod", "jk_07_08_area_slod3", "new_area_02_slod3", "a_water_ice_riv_b04_slod3", "a_water_lan_bkdrp34_slod3", "a_water_lan_c_013_slod3", "a_water_lan_bkdrp35_slod3", "j_08_slod2", "j_10_slod2", "j_11_slod2", "f_06_slod2", "j_06_slod2", "i_06_slod2", "h_05_slod2", "h_07_slod2", "f_05_slod2", "l_08_slod2", "j_13_slod2", "h_03_slod2", "n_04_slod2", "w_05_slod2", "l_14_slod2", "k_07_slod2", "g_14_slod2", "k_09_slod2", "l_03_slod2", "v_05_slod2", "f_03_slod2", "l_05_slod2", "i_10_slod2", "g_06_slod2", "s_07_slod2", "i_07_slod2", "g_08_slod2", "t_07_slod2", "r_13_slod2", "o_05_slod2", "k_10_slod2", "g_05_slod2", "f_09_slod2", "j_12_slod2", "v_07_slod2", "g_03_slod2", "o_08_slod2", "f_12_slod2", "l_06_slod2", "o_11_slod2", "m_09_slod2", "w_08_slod2", "m_08_slod2", "n_05_slod2", "l_12_slod2", "p_14_slod2", "i_11_slod2", "f_07_slod2", "j_14_slod2", "p_07_slod2", "v_04_slod2", "p_04_slod2", "o_14_slod2", "j_09_slod2", "n_06_slod2", "n_12_slod2", "f_04_slod2", "v_06_slod2", "q_03_slod2", "w_04_slod2", "y_05_slod2", "w_03_slod2", "p_06_slod2", "i_05_slod2", "u_07_slod2", "x_05_slod2", "j_07_slod2", "t_08_slod2", "n_09_slod2", "p_05_slod2", "j_04_slod2", "n_13_slod2", "m_07_slod2", "n_07_slod2", "i_08_slod2", "f_12_slod2", "i_03_slod2", "n_08_slod2", "f_08_slod2", "s_08_slod2", "h_08_slod2", "w_07_slod2", "m_04_slod2", "l_04_slod2", "h_12_slod2", "k_11_slod2", "g_09_slod2", "r_07_slod2", "i_04_slod2", "o_03_slod2", "s_12_slod2", "g_10_slod2", "k_13_slod2", "l_09_slod2", "o_10_slod2", "q_05_slod2", "y_09_slod2", "k_06_slod2", "s_09_slod2", "o_06_slod2", "l_13_slod2", "q_07_slod2", "l_10_slod2", "x_04_slod2", "x_03_slod2", "n_03_slod2", "r_09_slod2", "r_10_slod2", "o_04_slod2", "m_06_slod2", "y_06_slod2", "n_11_slod2", "g_04_slod2", "l_07_slod2", "o_07_slod2", "m_12_slod2", "s_10_slod2", "f_11_slod2", "k_14_slod2", "r_14_slod2", "j_05_slod2", "k_04_slod2", "q_04_slod2", "m_14_slod2", "r_11_slod2", "h_09_slod2", "h_10_slod2", "j_03_slod2", "v_03_slod2", "o_13_slod2", "q_08_slod2", "n_10_slod2", "o_09_slod2", "y_08_slod2", "q_12_slod2", "p_13_slod2", "g_07_slod2", "g_12_slod2", "f_10_slod2", "k_03_slod2", "p_08_slod2", "u_08_slod2", "q_13_slod2", "m_11_slod2", "x_08_slod2", "n_14_slod2", "o_12_slod2", "w_06_slod2", "q_06_slod2", "f_13_slod2", "k_08_slod2", "y_10_slod2", "w_09_slod2", "g_13_slod2", "p_12_slod2", "r_08_slod2", "u_11_slod2", "r_12_slod2", "t_09_slod2", "m_03_slod2", "x_09_slod2", "p_03_slod2", "m_05_slod2", "l_11_slod2", "y_03_slod2", "m_13_slod2", "h_06_slod2", "s_11_slod2", "q_14_slod2", "x_10_slod2", "u_09_slod2", "y_04_slod2", "v_09_slod2", "x_06_slod2", "k_05_slod2", "i_12_slod2", "u_13_slod2", "m_10_slod2", "p_11_slod2", "v_08_slod2", "t_11_slod2", "p_09_slod2", "g_11_slod2", "i_09_slod2", "w_10_slod2", "h_11_slod2", "s_14_slod2", "t_10_slod2", "x_07_slod2", "o_14_slod2", "h_04_slod2", "y_07_slod2", "q_11_slod2", "t_12_slod2", "t_13_slod2", "u_10_slod2", "p_10_slod2", "s_13_slod2", "t_14_slod2", "u_12_slod2", "v_10_slod2", "q_09_slod2", "u_14_slod2", "q_10_slod2", "a_water_dak_m_06_slod3", "lm_09_10_val_slod2", "no_11_12_cle_slod2", "pq_07_08_bla_slod2", "new_area_01_slod2", "a_water_dak_l_34_slod3", "a_water_lan_b_042_slod3", "jk_09_10_six_slod2", "lm_07_08_wal_slod2", "new_area_04_slod2", "pq_11_12_rho_slod2", "pq_13_14_sha_slod2", "j_07p_vfx_helper_003", "a_water_dak_falls_lake_slod", "a_water_dak_falls_lake_slod3", "pq_13_14_fac_slod2", "pq_11_12_bra_slod2", "lm_15_16_van_slod2", "j_07p_vfx_helper_001", "j_07p_vfx_helper_002", "no_9_10_rails_slod2", "new_area_03_slod2", "pq_07_08_the_slod2", "jk_15_16_ann_slod2", "jk_09_10_bridge01_slod2", "p_shipriver1x", "new_area_06_slod2", "new_area_08_slod3", "new_area_08_slod2", "new_area_05_slod2", "new_area_02_slod2", "pq_13_14_cal_slod2", "no_11_12_bridge_slod2", "lm_11_12_eme_slod2", "pq_11_12_cvb_slod2", "reg_bgv_reg_crevice_blend_04", "reg_bgv_glacier_int_02", "reg_bgv_glacier_int_02_lod", "no_13_14_lak_slod2", "reg_bgv_glacier_int_03", "reg_bgv_glacier_int_03_lod", "reg_bgv_reg_crevice_blend_01", "no_11_12_eri_slod2", "cor01pr_combo0103_slod", "no_11_12_s_lt_slod2", "des_trn3_bridge", "des_trn3_bridge_05", "des_trn3_bridge_04", "des_trn3_bridge_06", "k_13_ftr_slod2", "des_trn3_bridge_08", "a_water_dak_falls_01_slod3", "no_13_13_ora_slod2", "p_avplatform_whiterenderint", "p_avplatform_whiterender", "reg_bgv_snowblow_decal001", "no_13_14_lag_slod2", "reg_bgv_glacier_int_05", "reg_bgv_glacier_int_05_lod", "reg_bgv_h_07_icicles", "val_07_slod", "des_trn4_train_crash", "pq_07_08_bla_es_slod3", "heardsg_combo04_slod", "reg_bgv_reg_crevice_blend_02", "no_13_14_dea_slod2", "des_trn3_bridge_07", "pq_13_14_tbr_slod2", "mp001_p_mp_campfire03x", "mp001_p_mp_finishline_bonfire01x", "mp001_p_mp_finishline_bonfire02x", "mp001_p_mp_finishlinefire01x", "mp001_p_mp_kettle03_fire01x", "p_campfire_coloursmoke01x", "p_campfire02_amb", "p_campfiresmolder01x", "p_campfire03x_nofire", "p_campfirewhitefish03x", "reg_bgv_crevice_blend_03", "reg_bgv_glacier_int_04", "reg_bgv_glacier_int_04_lod", "des_trn4_train_crash_01", "j_09_ftr_slod2", "no_11_11_dewmill_slod2", "no_07_08_ftr_slod2", "des_trn4_train_crash_02", "des_trn3_bridge_01", "a_water_dak_l_05_slod_19", "a_water_dak_m_06_slod", "p_gen_avplatform_wood_no_light", "des_trn4_train_crash_03", "no_07_08_gre_slod2", "des_trn3_bridge_02", "cor_01_slod", "s_ship01x", "des_trn3_bridge_03", "lm_15_16_hrs_slod2", "des_mob3_trolley", "des_mob3_trolley_06", "new_area_07std1_slod4", "des_trn4_train_crash_05", "cor_factoryes_slod", "m_10_ftr_slod2", "des_mob3_trolley_02", "reg_hrt_ntvs2_tf_endl1", "des_ntvs2_treefall", "pq_07_08_qua_slod2", "p_tree_redwood_05_lg", "des_guarma3_tower_exp", "des_guarma3_tower_exp_01", "des_trn4_train_crash_04", "des_gry1_still", "des_gry1_still_01", "s_campfirecombined01x", "s_campfire_under01x", "s_campfire02_amb", "n_07_ftr_slod2", "no_11_12_com_slod2", "des_bar_window", "des_bar_window_01", "pq_11_12_bra_01_slod3", "reg_hrt_ntvs2_ws_endl1", "lm_09_10_val_es_slod3", "lm_09_10_val_orig_slod3", "pq_11_12_bra_burn_slod3", "s_disc_ghosttrain", "s_mission_trainwrecked01x", "reg_bgv_snowblow_de02", "des_mob3_trolley_04", "no_12_12_dai_slod2", "no_13_14_mac_slod2", "des_mob3_trolley_05", "reg_hrt_ntvs2_tf_startl1", "s_guaboat_hallway01x", "p_dis_ropebridge", "p_fence1_h", "des_mob3_trolley_03", "des_ntv3_fort", "des_ntv3_fort_01", "cor_factb_int_lod", "no_13_14_maco_slod2", "reg_bgv_01_icicles", "des_trn4_train_derail", "des_trn4_train_derail_01", "des_mob3_trolley_08", "reg_hrt_tunnel_1a_slod", "des_mob3_trolley_07", "no_07_08_snc_slod2", "no_9_10_swd_slod2", "s_ship_beams01x", "p_tree_redwood_05_md", "reg_bgv_glacier_dec", "des_ntvs2_treefall_01", "no_13_14_can_slod2", "des_bar_window_02", "p_veh_pg_veh_ship_01x", "des_trn4_train_crash_end", "p_tree_angel_oak", "des_mob3_trolley_01", "p_tree_hangingtree_moss", "p_tree_hangingtreeoak01", "p_tree_lodgepole_roots_01", "p_gen_avplatform_wood", "reg_hrt_j_14_cave01_int_slod", "p_shipriver2x", "p_annconvmid1x_belt", "m_09_ftr_slod2", "jk_07_08_mil_slod2", "p_cs_loader01x", "p_tree_redwood_05_mf", "p_new_aus_pikebr01", "s_ship_beams02x", "p_new_aus_pikebr03", "p_shipmed1x", "hbr_at_slod", "lm_09_10_hea_slod2", "des_dis_alchemist", "mp005_s_mp_boatsunk_wreck01", "p_shipmed_bs1x", "reg_bgv_glacier_block_ipl2_lod", "reg_bgv_h_06_glacier_block_ipl", "p_tree_redwood_05", "p_new_aus_pikebr02", "p_tree_oak_braith_03", "p_van_rope_bridge", "no_9_10_srf_slod2", "no_13_14_sha_cs_slod2", "lm_15_16_horseboat_slod2", "des_dis_alchemist_09", "p_dis_ropebridge2", "p_tree_whitepine_02", "p_tree_banyan_01", "reg_bgv_glacier_block_ipl_02", "reg_bgv_glacier_block_ipl_lod", "des_treefall_down15", "des_treefall_down15_01", "p_dis_ropebridge3", "p_beech_stage_00a", "p_tree_whitepine_04", "p_tree_lodgepole_01", "eag_eye_trck_bear_aa", "eag_eye_trck_bear_ab", "p_cs_cedar_trimmed", "eag_eye_trck_buck_aa", "eag_eye_trck_deer_aa", "p_bee_building_01", "p_bee_building_04", "p_tree_oak_01", "p_tree_blue_oak_01", "des_brt3_door", "des_brt3_door_01", "p_tree_douglasfir_02", "p_shipcutter6x", "p_tree_whitepine_01", "p_tree_whitepine_04", "p_shipcutter5x", "p_annconveyor04x", "p_veh_pg_veh_tboat_1", "p_shipcutter4x", "p_tree_pine_ponderosa_02", "p_tree_whitepine_07", "p_tree_cedar_03b_snow", "p_tree_lodgepole_05", "p_tree_cottonwood_01", "beafopr_combo_slod", "p_tree_whitepine_05", "des_dis_alchemist_06", "p_bee_building_05", "p_shipcutter3x", "rdr2_tree_brokentree", "p_beech_stage_03g", "p_tree_douglasfir_snow_05", "p_telephonepolenbx03x", "p_telephonepolenbx02b", "p_cedar_log_07x", "p_tree_palm_s_01f", "p_beech_stage_00b", "treefall_down15_end", "p_bee_building_09", "p_bee_building_02", "p_bee_building_07", "p_bee_building_08", "p_bee_building_12", "p_bee_building_10", "p_bee_building_11", "p_boatlrg01_h", "p_boatlrg01x", "p_tree_poor_joe_oak", "p_veh_horseboat_1b", "p_tree_douglasfir_05", "p_tree_douglasfir_snow_05a", "p_shipcutter2x", "p_tree_w_r_cedar_dead_01", "des_treefall_accident", "des_treefall_accident_01", "des_treefall_flat", "des_treefall_flat_01", "p_bee_building_03", "p_bee_building_06", "p_tree_lodgepole_06", "p_tree_lodgepole_07a", "p_tree_baldcypress_01_dead", "p_veh_ship_nbdguama2_01x", "p_tree_lodgepole_07", "p_tree_pine_ponderosa_04", "reg_bgv_01_icicles_decal", "p_annpulleys03x", "p_tree_lodgepole_snow_01", "des_ntvs2_treefall_04", "p_agu_shuttersopen_01x", "p_veh_pg_veh_nbdguama_01x", "eag_eye_trck_bear_da", "des_dis_alchemist_07", "p_shipmed_detail1x", "des_gua3_cannon_exp_ig", "des_gua3_cannon_exp_ig_end", "p_rho_cottongin_03", "p_shipcutter1x", "eag_eye_trck_bear_db", "eag_eye_trck_ram_aa", "p_tree_lodgepole_snow_02", "des_treefall_up15", "des_treefall_up15_01", "des_treefall_up15_start", "treefall_down15_start", "treefall_flat_start", "p_tree_lodgepole_snow_01a", "p_grz_icechunk08", "p_tree_douglasfir_snow_01", "p_tree_longleafpine_01", "p_tree_magnolia_02_lg", "p_tree_douglasfir_snow_01a", "des_tree_fall_neutral", "p_tree_whitepine_09", "p_tree_longleafpine_03", "p_tree_douglasfir_01", "p_tree_lodgepole_snow_03", "des_gua3_cannon_exp_ig_10", "p_tree_log_redwood_01", "windmill", "p_tree_lodgepole_snow_02a", "p_tree_lodgepole_04", "mp001_s_campfire01x_mp", "mp001_p_mp_track_shaped01", "mp001_p_mp_track_shaped02", "mp001_p_mp_track_shaped03", "mp001_p_mp_track_shaped04", "des_ntvs2_treefall_top", "des_ntvs2_treefall_top_01", "lm_09_10_corder_es_slod2", "p_beech_stage_05f", "p_beech_stage_05g", "p_tree_w_r_cedar_dead", "p_agu_shuttersclosed_01x", "p_tree_log_07a", "p_tree_log_07a_m", "eag_eye_trck_bear_gb", "p_tree_lodgepole_snow_02b", "p_tree_cedar_03b_snow_deep", "des_ntv3_fort_02", "p_beech_stage_01e", "p_beech_stage_02b", "p_shipsloop2x", "mp001_p_mp_crosssection02", "p_tree_mangrove_02", "des_ntvs2_treefall_03", "p_shipriver2x_derails", "rdr_bush_kudzu_ae", "p_dis_ropebridge4", "p_tree_douglasfir_snow_02", "p_tree_baldcypress_05", "s_mocap_stage80ft", "des_ntvs2_treefall_02", "eag_eye_trck_bear_bb", "p_tree_lodgepole_02_bv_l", "p_annpulleys04x", "treefall_accident_endprop", "treefall_flat_end", "p_tree_pine_ponderosa_01", "p_tree_liveoak_01", "p_tree_magnolia_02_lg_os", "p_tree_liveoak_moss_01", "des_treefall_up15_end", "p_tree_lodgepole_02_bv", "p_tree_lodgepole_02", "p_tree_pine_ponderosa_03", "des_wagon_bomb", "des_wagon_bomb_01", "reg_hrt_des_ntvs2_tf2_startl1", "p_shipsloop1x", "p_tree_baldcypress_04a", "des_dis_alchemist_10", "p_tree_baldcypress_03_script", "p_tree_riv_poplar_02", "p_beech_stage_05e", "p_tree_lodgepole_03", "p_tree_w_r_cedar_dead_02", "p_tree_baldcypress_02", "p_tree_baldcypress_02_os", "p_tree_baldcypress_01a", "p_tree_baldcypress_01a_os", "p_hideframe01x", "p_tree_baldcypress_07", "p_tree_baldcypress_03", "pq_13_14_cra_slod2", "p_beech_stage_04e", "p_tree_birch_04_lg", "p_tree_pine_dead_02", "p_tree_maple_03_lg_m", "p_tree_baldcypress_05a", "p_tree_pine_burnt_log_aa", "p_tree_pine_burnt_log_ab", "lm_15_16_cop_slod2", "p_windmill_med_02", "eag_eye_trck_bear_eb", "p_tree_lodgepole_snow_04", "p_tree_longleafpine_02", "p_tree_maple_05_lg", "p_tree_baldcypress_03_dead", "p_tree_fallen_03", "p_tree_riv_poplar_01", "p_barn_h", "eag_eye_trck_bear_fb", "rdr2_tree_sycamore", "eag_eye_trck_bear_ca", "eag_eye_trck_bear_fa", "p_tree_magnolia_02_vine", "eag_eye_trck_bear_cb", "p_tree_cottonwood_04", "p_annconveyor03x", "p_genbldg3_h", "p_genbldg_h", "p_cabin1_h", "p_genbldg1_h", "p_genbldg2_h", "p_genbldglrg_h", "p_saloon1_h", "p_church1_h", "p_chiccoo_h", "p_aa_rails_h", "p_plankrise_h", "des_trap_roa0b01x", "p_shipsloop3x", "p_pronghorn_fence_01d", "p_telephonepolenbx03b", "p_windmill01x", "des_trap_roa0b01x_01", "p_tree_maple_03_lg", "p_beech_stage_05d", "p_windmill01x_new", "p_tree_baldcypress_grave", "p_telephonepolenbx01x", "des_brt3_door_02", "p_tree_baldcypress_02_sm_a", "no_07_08_lon_slod2", "p_rho_cottongin_03_slod", "p_tree_riv_maple_04", "p_tree_maple_05_lg_ch", "p_tree_maple_05_lg_m", "p_tree_maple_03_lg_os", "int_industrial_deleteme", "int_vehicle_deleteme", "p_tree_magnolia_02_md", "p_tree_birch_03_lg", "eag_eye_trck_elk_aa", "reg_hrt_des_ntvs2_tf2_endl1", "p_tree_longleafpine_04", "p_tree_maple_bent_01", "rdr2_tree_gimlet", "p_grz_icechunk02", "des_gua3_cannon_exp_ig_09", "p_telephonepolenbx04x", "p_telephonepolenbx02x", "eag_eye_trck_bear_ea", "p_tree_palm_s_01e", "p_tree_birch_tall_sap", "eag_eye_trck_moose_aa", "p_tree_whitepine_08", "reg_hrt_privarm_bodyshell_lod", "val_07_resf_ext_lod", "p_tree_whitepine_10", "cor01pr_combo_05_lod", "des_fus1_boilerhouse", "des_fus1_boilerhouse_01", "p_tree_engoak_01", "s_shipropes01x", "des_gua3_cannon_exp_ig_05", "p_tree_maple_05_lg_ch2", "cor_01_temp_00_lod", "p_tree_engoak_moss_01", "p_tree_engoak_moss_01_os", "p_static_whalebone01x", "no_13_14_moo1_slod2", "p_train_northflatcar01x", "lm_13_14_moo4_slod2", "mp001_s_mprockline_18m", "p_beech_stage_02d", "wli_treashunt_log_lod", "p_windmill_med_01", "p_tree_log_07_m", "p_tree_baldcypress_04_sm_a", "p_train_cattlecar01x", "p_streetlightnbx02x", "lm_11_11_lar_slod2", "p_tree_log_07a_upb", "p_tree_maple_bent_03", "p_tree_baldcypress_05_sm_a", "p_annconvmid1x_frame", "p_tree_mangrove_03", "val_07_magiclanternint_lod", "p_tree_maple_bent_02", "p_tree_baldcypress_04_dead", "p_tree_engoak_dead", "p_beech_stage_02e", "p_cs_fusespoolwire02x", "p_tree_pine_burnt_01", "p_tree_pine_burnt_01a", "p_tree_riodel_01", "mp001_p_mp_track_narrow01", "mp001_p_mp_track_narrow02", "mp001_p_mp_track_narrow03", "mp001_p_mp_track_narrow04", "mp001_p_mp_track_straight01", "mp001_p_mp_track_straight02", "mp001_p_mp_track_straight03", "mp001_p_mp_track_straight04", "mp001_p_mp_track_wide01", "mp001_p_mp_track_wide02", "mp001_p_mp_track_wide03", "mp001_p_mp_track_wide04", "mp001_p_mp_track_single01", "des_dis_alchemist_08", "p_cs_gua_vines03x", "p_carcasselk01x", "p_carcasscow01x", "p_carcasssnake01x", "p_tree_pine_ponderosa_05", "p_tree_pine_newburnt_02", "p_tree_log_08", "p_beech_stage_02c", "s_theatercurtain01x", "p_mission_caravanwagon02x", "p_tree_pine_newburnt_03", "p_annesb_fnc_03", "p_beech_stage_02f", "p_tree_birch_03_md_a", "des_gua3_cannon_exp_var1", "des_gua3_cannon_exp_var1_02", "p_cs_rope04x", "p_cs_v2_rope04x", "des_gua3_cannon_exp_var1_03", "no_07_08_rig_slod2", "mp001_p_mp_crosssection01", "p_tree_mapleroot_02", "mp001_p_mp_track_leftturn04", "p_cedar_log_08x", "mp001_p_mp_track_rightturn04", "lm_11_12_s_lc_slod2", "p_tree_engoak_01_lg", "des_dis_alchemist_04", "p_veh_railrosdsupplies01", "mp001_armor_privflatcar01x", "p_shipsmal1x", "p_tree_hangtreeoak_ropeswing", "p_veh_railrosdsupplies01_low", "p_pronghorn_fence_01b", "p_annesb_fnc_04", "p_tree_birch_03_md", "p_steamoilpump01x", "p_steamoilpump01x_noanim", "p_tree_cottonwood_02", "p_privaterooms_interior", "des_utp2_treefall", "des_utp2_treefall_01", "p_beech_stage_05c", "p_tree_log_07a_up", "p_stden_topwall1", "p_mis_train4_car05", "p_beech_stage_01a", "p_tree_maple_04_md_m", "p_tree_maple_04_md", "p_mis_train4_car05_low", "lm_09_10_corwr_slod2", "rdr_bush_kudzu_ag", "lm_09_10_corwr_es_slod2", "p_tree_magnolia_02", "p_tree_poplar_02", "des_wagon_bomb_end", "lm_09_10_corder_slod2", "p_foundationwood03x", "p_foundationwood02x", "p_veh_cattlecar01x", "p_norpass_up01x_interior", "mp001_s_racecheckpoint01x", "s_racecheckpoint01x", "des_dis_alchemist_03", "p_privatelounge_int", "mp001_s_mprockcircle_15m", "mp001_s_racefinish01x", "s_racefinish01x", "p_mis_train4_car05_decal", "p_tree_lightning_01", "p_privateobs01x_interior", "p_norpass01x_interior", "p_privatedining_interior", "p_mis_train4_car03_decal", "p_mis_train4_car17_decal", "p_mis_train4_car13_decal", "p_mis_train4_car15_decal", "p_mis_winter4_car07", "p_mis_winter4_car07_low", "p_veh_pg_vl_mis_fe_hayb", "p_tree_poplar_01", "p_tree_rusolive_dead", "p_norpass03x_interior", "mp001_p_mp_track_rightturn01", "mp001_p_mp_track_leftturn01", "mp001_p_mp_track_leftturn02", "mp001_p_mp_track_rightturn02", "s_mocap_stage", "p_tree_jacada_01", "p_beech_stage_01c", "p_mis_winter4_car07_decal", "p_mis_winter4_car03_decal", "p_opensleeper_interior", "mp001_p_mp_track_leftturn03", "mp001_p_mp_track_rightturn03", "des_crn1_barn", "des_crn1_barn_01", "des_crn1_barn_end", "p_opensleeper_tre2_int", "s_ufo01x", "s_ufo02x"].reduce((j, k) => {
          return {
            ...j,
            [GetHashKey(k)]: k
          };
        }, {});
        i.SusVehicles = ["Airbus", "akula", "alkonost", "AMBULANCE", "annihilator", "annihilator2", "avenger", "avenger2", "avenger3", "avenger4", "BARRACKS", "BARRACKS2", "BARRACKS3", "Benson", "benson2", "besra", "Biff", "bison", "Bison2", "Bison3", "bobcatXL", "Bodhi2", "bombushka", "brickade", "brickade2", "brigham", "bruiser", "bruiser2", "bruiser3", "N}X", "CAMPER", "caracara", "caracara2", "Cargobob", "cargobob2", "cargobob2", "Cargobob4", "cargoplane", "cargoplane2", "cerberus", "cerberus2", "cerberus3", "chernobog", "coach", "cognoscenti", "cognoscenti2", "contender", "draugur", "dubsta3", "dump", "duster", "FBI2", "firetruk", "FLATBED", "freight", "freight2", "freightcar", "freightcar2", "freightcont1", "freightcont2", "freightgrain", "GRANGER", "granger2", "guardian", "halftrack", "handler", "Hauler", "Hauler2", "hunter", "hydra", "insurgent2", "jet", "kamacho", "khanjali", "lguard", "limo2", "lurcher", "luxor", "luxor2", "marshall", "metrotrain", "Miljet", "Mixer", "Mixer2", "monster", "Mule", "Mule2", "Mule3", "mule4", "mule5", "nimbus", "nokota", "Packer", "patriot", "patriot2", "patriot3", "pbus", "pbus2", "Phantom", "phantom2", "phantom3", "Phantom4", "picador", "policeold1", "Pounder", "pounder2", "pRanger", "pyro", "raiju", "rallytruck", "RancherXL", "rancherxl2", "Rebel", "rebel2", "Rentalbus", "RHINO", "riata", "RIOT", "riot2", "romero", "Rubble", "rumpo3", "Sadler", "sadler2", "sandking", "sandking2", "savage", "scrap", "seasparrow", "Shamal", "sheriff2", "skylift", "slamtruck", "squaddie", "stockade", "stockade3", "streamer216", "stretch", "strikeforce", "Stunt", "superd", "swift", "swift2", "Taco", "tankercar", "terbyte", "TipTruck", "TipTruck2", "titan", "TOURBUS", "TOWTRUCK", "towtruck3", "towtruck4", "tr2", "tr4", "Trash", "trash2", "trophytruck2", "tula", "utillitruck", "utillitruck2", "Utillitruck3", "vetir", "vigilante", "volatol", "volatus", "warrener2", "wastelander", "windsor2", "youga2", "youga4", "tug", "kosatka", "marquis", "Predator", "submersible", "submersible2", "patrolboat", "scarab", "scarab2", "scarab3"].reduce((j, k) => {
          return {
            ...j,
            [GetHashKey(k)]: k
          };
        }, {});
        i.WeaponList = ["weapon_advancedrifle", "weapon_appistol", "weapon_assaultrifle", "weapon_assaultrifle_mk2", "weapon_assaultshotgun", "weapon_assaultsmg", "weapon_autoshotgun", "weapon_ball", "weapon_battleaxe", "weapon_bottle", "weapon_bullpuprifle", "weapon_bullpuprifle_mk2", "weapon_bullpupshotgun", "weapon_bzgas", "weapon_carbinerifle", "weapon_carbinerifle_mk2", "weapon_combatmg", "weapon_combatmg_mk2", "weapon_combatpdw", "weapon_combatpistol", "weapon_compactlauncher", "weapon_compactrifle", "weapon_crowbar", "weapon_dagger", "weapon_dbshotgun", "weapon_doubleaction", "weapon_fireextinguisher", "weapon_flare", "weapon_flaregun", "weapon_flashlight", "weapon_golfclub", "weapon_grenadelauncher", "weapon_gusenberg", "weapon_hammer", "weapon_hatchet", "weapon_heavypistol", "weapon_heavyshotgun", "weapon_heavysniper", "weapon_heavysniper_mk2", "weapon_hominglauncher", "weapon_knuckle", "weapon_machete", "weapon_machinepistol", "weapon_marksmanpistol", "weapon_marksmanrifle", "weapon_marksmanrifle_mk2", "weapon_mg", "weapon_microsmg", "weapon_minigun", "weapon_minismg", "weapon_molotov", "weapon_musket", "weapon_nightstick", "weapon_petrolcan", "weapon_pistol", "weapon_pistol50", "weapon_pistol_mk2", "weapon_poolcue", "weapon_proxmine", "weapon_pumpshotgun", "weapon_pumpshotgun_mk2", "weapon_railgun", "weapon_revolver", "weapon_revolver_mk2", "weapon_rpg", "weapon_sawnoffshotgun", "weapon_smg", "weapon_smg_mk2", "weapon_smokegrenade", "weapon_sniperrifle", "weapon_snspistol", "weapon_snspistol_mk2", "weapon_specialcarbine", "weapon_specialcarbine_mk2", "weapon_stungun", "weapon_switchblade", "weapon_vintagepistol", "weapon_wrench", "weapon_raypistol", "weapon_raycarbine", "weapon_rayminigun", "weapon_stone_hatchet", "weapon_fall", "weapon_electric_fence"].reduce((j, k) => {
          return {
            ...j,
            [GetHashKey(k)]: k
          };
        }, {});
        i.AnimalModels = ["a_c_boar", "a_c_cat_01", "a_c_chickenhawk", "a_c_chop", "a_c_cormorant", "a_c_cow", "a_c_coyote", "a_c_crow", "a_c_deer", "a_c_dolphin", "a_c_fish", "a_c_hen", "a_c_humpback", "a_c_killerwhale", "a_c_mtlion", "a_c_pig", "a_c_pigeon", "a_c_poodle", "a_c_pug", "a_c_rabbit_01", "a_c_rat", "a_c_rhesus", "a_c_seagull", "a_c_sharkhammer", "a_c_sharktiger", "a_c_shepherd", "a_c_stingray", "a_c_westy"].reduce((j, k) => {
          return {
            ...j,
            [GetHashKey(k)]: k
          };
        }, {});
        i.PaintballCoords = [[0xaf0, -0xed8, 0x8c], [-0xcac, 0x1b5d, 0x27d], [0x45, -0x183, 0x27], [0x69, -0x792, 0x14], [0x41, 0xe76, 0x27], [-0xb9, 0x187f, 0x1f], [0x98c, 0x136e, 0x2e]];
      },
      [0x370]: (h, i) => {
        var j = Object.create(null);
        function k(n, o, p, q = {}, r, s) {
          r = void 0x0;
          s = {
            O6m8Ho: function () {
              return m || (m = true, queueMicrotask(() => {
                l++;
                m = false;
              })), l;
            }
          };
          if (o === "J5fryp4hKj") {}
          if (o === "tNpbrYQcal") {
            function t() {
              var u = function (...w) {
                  return s[n].apply(this);
                },
                v;
              v = q[n];
              if (v) {
                e(u, v);
              }
              return u;
            }
            r = j[n] || (j[n] = t());
          } else {
            r = s[n]();
          }
          return p === "dSi4PetUyQ" ? {
            mpmPb0CMho: r
          } : r;
        }
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.tickStamp = k("O6m8Ho", "tNpbrYQcal");
        i.tickCached = function (n, o, p) {
          const value = p.value,
            q = new WeakMap();
          return p.value = function () {
            const stamp = k("O6m8Ho", "J5fryp4hKj");
            let r = q.get(this);
            return r || q.set(this, r = {
              stamp: -0x1,
              value: void 0x0
            }), r.stamp !== stamp && (r.value = value.call(this), r.stamp = stamp), r.value;
          }, p;
        };
        let l = 0x0,
          m = false;
      },
      [0x5d1]: (h, i) => {
        var j;
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.LogTypeServer = void 0x0;
        (function (k) {
          k[k.Connected = 0x1] = "Connected";
          k[k.Disconnected = 0x2] = "Disconnected";
          k[k.Spectate = 0x3] = "Spectate";
          k[k.NightVision = 0x4] = "NightVision";
          k[k.ThermalVision = 0x5] = "ThermalVision";
          k[k.InvisiblePed = 0x6] = "InvisiblePed";
          k[k.GodModePed = 0x7] = "GodModePed";
          k[k.InvalidPedHealth = 0x8] = "InvalidPedHealth";
          k[k.BadCommand = 0x9] = "BadCommand";
          k[k.Freecam = 0xa] = "Freecam";
          k[k.BadDamageModifier = 0xb] = "BadDamageModifier";
          k[k.HackedResourceStart = 0xc] = "HackedResourceStart";
          k[k.AntiCheatResourceStopped = 0xd] = "AntiCheatResourceStopped";
          k[k.AntiCheatTickStopped = 0xe] = "AntiCheatTickStopped";
          k[k.EntityBlip = 0xf] = "EntityBlip";
          k[k.AttachedPed = 0x10] = "AttachedPed";
          k[k.SpeedHack = 0x11] = "SpeedHack";
          k[k.DevTools = 0x12] = "DevTools";
          k[k.SuperJump = 0x13] = "SuperJump";
          k[k.BlacklistedWeapon = 0x14] = "BlacklistedWeapon";
          k[k.InfiniteAmmo = 0x15] = "InfiniteAmmo";
          k[k.BadTexture = 0x16] = "BadTexture";
          k[k.BadModifier = 0x17] = "BadModifier";
          k[k.FlyHack = 0x18] = "FlyHack";
          k[k.BadExplosionType = 0x19] = "BadExplosionType";
          k[k.BadExplosionModifier = 0x1a] = "BadExplosionModifier";
          k[k.BadTaze = 0x1b] = "BadTaze";
          k[k.TooManyParticles = 0x1c] = "TooManyParticles";
          k[k.BadEntityCreating = 0x1d] = "BadEntityCreating";
          k[k.EntityRatelimit = 0x1e] = "EntityRatelimit";
          k[k.InvalidNatives = 0x1f] = "InvalidNatives";
          k[k.Initialisation = 0x20] = "Initialisation";
          k[k.BadEvent = 0x21] = "BadEvent";
          k[k.EventLog = 0x22] = "EventLog";
          k[k.MenuDetection = 0x23] = "MenuDetection";
          k[k.AntiCheatError = 0x24] = "AntiCheatError";
          k[k.BlacklistedEvent = 0x25] = "BlacklistedEvent";
          k[k.ExplosionRatelimit = 0x26] = "ExplosionRatelimit";
          k[k.Rejected = 0x27] = "Rejected";
          k[k.TooManyEntityAttaches = 0x28] = "TooManyEntityAttaches";
          k[k.KeyLogs = 0x29] = "KeyLogs";
          k[k.BadEntityCreateDistance = 0x2a] = "BadEntityCreateDistance";
          k[k.Hitbox = 0x2b] = "Hitbox";
          k[k.GiveWeapon = 0x2c] = "GiveWeapon";
          k[k.CommandDetection = 0x2d] = "CommandDetection";
          k[k.ArmedPed = 0x2e] = "ArmedPed";
          k[k.BadKillDistance = 0x2f] = "BadKillDistance";
          k[k.Aimbot = 0x30] = "Aimbot";
          k[k.Noclip = 0x31] = "Noclip";
          k[k.SpoofedDamage = 0x32] = "SpoofedDamage";
          k[k.EntityProtection = 0x33] = "EntityProtection";
          k[k.BadInventoryOpen = 0x34] = "BadInventoryOpen";
          k[k.Teleport = 0x35] = "Teleport";
          k[k.EntityValidation = 0x36] = "EntityValidation";
          k[k.SilentAim = 0x37] = "SilentAim";
          k[k.InvalidWeapon = 0x38] = "InvalidWeapon";
          k[k.GodModeV2 = 0x39] = "GodModeV2";
          k[k.GodModeV3 = 0x3a] = "GodModeV3";
          k[k.SusMoney = 0x3b] = "SusMoney";
          k[k.VehiclePlateChanged = 0x3c] = "VehiclePlateChanged";
          k[k.CrashProtection = 0x3d] = "CrashProtection";
          k[k.FreecamV2 = 0x3e] = "FreecamV2";
          k[k.FreecamV3 = 0x3f] = "FreecamV3";
          k[k.TooManyPlayersDamaged = 0x40] = "TooManyPlayersDamaged";
          k[k.BadParticle = 0x41] = "BadParticle";
          k[k.BadPlayerPed = 0x42] = "BadPlayerPed";
          k[k.BadWeaponDamage = 0x43] = "BadWeaponDamage";
          k[k.BadWeaponComponent = 0x44] = "BadWeaponComponent";
          k[k.SpoofedVehicle = 0x45] = "SpoofedVehicle";
          k[k.SusVehicleLimiter = 0x46] = "SusVehicleLimiter";
          k[k.EventValidation = 0x47] = "EventValidation";
          k[k.EventAI = 0x48] = "EventAI";
          k[k.FreecamV4 = 0x49] = "FreecamV4";
          k[k.AimbotV2 = 0x4a] = "AimbotV2";
          k[k.Dev = 0x4b] = "Dev";
          k[k.BadTalkerProximity = 0x4c] = "BadTalkerProximity";
          k[k.RemoveWeapon = 0x4d] = "RemoveWeapon";
          k[k.VehicleThrowing = 0x4e] = "VehicleThrowing";
          k[k.NoHeadshot = 0x4f] = "NoHeadshot";
          k[k.SpoofedClientVehicle = 0x50] = "SpoofedClientVehicle";
          k[k.ExplosionBlocked = 0x51] = "ExplosionBlocked";
          k[k.BadEntityAttach = 0x52] = "BadEntityAttach";
          k[k.AimbotV3 = 0x53] = "AimbotV3";
          k[k.ExplosionAI = 0x54] = "ExplosionAI";
          k[k.FireAI = 0x55] = "FireAI";
          k[k.StatebagRatelimit = 0x56] = "StatebagRatelimit";
          k[k.EntityFirewall = 0x57] = "EntityFirewall";
          k[k.SilentAimV2 = 0x58] = "SilentAimV2";
          k[k.EventSanitization = 0x59] = "EventSanitization";
          k[k.AimbotV4 = 0x5a] = "AimbotV4";
          k[k.NativeHook = 0x5b] = "NativeHook";
          k[k.SpoofedWeapon = 0x5c] = "SpoofedWeapon";
          k[k.BadTxEvent = 0x5d] = "BadTxEvent";
          k[k.FreecamV5 = 0x5e] = "FreecamV5";
          k[k.FreecamV6 = 0x5f] = "FreecamV6";
          k[k.NativeVariance = 0x60] = "NativeVariance";
          k[k.BadDamage = 0x61] = "BadDamage";
          k[k.FreecamV7 = 0x62] = "FreecamV7";
          k[k.NoclipV2 = 0x63] = "NoclipV2";
          k[k.NoclipV3 = 0x64] = "NoclipV3";
          k[k.PlayerLaunch = 0x65] = "PlayerLaunch";
        })(j || (i.LogTypeServer = j = {}));
      },
      [0x614]: function (h, i, j) {
        var k, l;
        l = this && this.__importDefault || function (q) {
          return q && q.__esModule ? q : {
            default: q
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.toSignedHash = toSignedHash;
        i.weaponByHash = weaponByHash;
        i.weaponByName = function (q) {
          var r;
          return null !== (r = o.get(q.toLowerCase())) && void 0x0 !== r ? r : null;
        };
        i.weaponsByClass = function (q) {
          var r;
          return null !== (r = p.get(q)) && void 0x0 !== r ? r : [];
        };
        i.weaponClassOf = function (q) {
          var r, s;
          s = void 0x0;
          return null !== (s = null === (r = weaponByHash(q)) || void 0x0 === r ? void 0x0 : r.class) && void 0x0 !== s ? s : null;
        };
        i.weaponLogName = function (q) {
          var r, s;
          s = void 0x0;
          return null !== (s = null === (r = weaponByHash(q)) || void 0x0 === r ? void 0x0 : r.name) && void 0x0 !== s ? s : toSignedHash(q).toString();
        };
        i.isLocalOnlyWeapon = function (q) {
          var r;
          return true === (null === (r = weaponByHash(q)) || void 0x0 === r ? void 0x0 : r.localOnly);
        };
        const m = l(j(0x1f09));
        function toSignedHash(q) {
          return 0x0 | q;
        }
        const n = new Map(),
          o = new Map(),
          p = new Map();
        for (const [q, r] of Object.entries(m.default)) {
          const s = {
            ...r,
            name: q,
            hash: GetHashKey(q)
          };
          n.set(s.hash, s);
          o.set(q, s);
          const t = null !== (k = p.get(r.class)) && void 0x0 !== k ? k : [];
          t.push(s);
          p.set(r.class, t);
        }
        function weaponByHash(q) {
          var r;
          return null !== (r = n.get(toSignedHash(q))) && void 0x0 !== r ? r : null;
        }
      },
      [0x1f09]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.default = {
          weapon_pistol: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x1a,
            maxRange: 0x78
          },
          weapon_combatpistol: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x1b,
            maxRange: 0x78
          },
          weapon_appistol: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x19,
            maxRange: 0x78
          },
          weapon_pistol50: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x33,
            maxRange: 0x78
          },
          weapon_snspistol: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x1c,
            maxRange: 0x78
          },
          weapon_heavypistol: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x28,
            maxRange: 0x78
          },
          weapon_snspistol_mk2: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x1e,
            maxRange: 0x78
          },
          weapon_pistolxm3: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x23,
            maxRange: 0x78
          },
          weapon_raypistol: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0xa,
            maxRange: 0x78,
            projectile: true
          },
          weapon_doubleaction: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x51,
            maxRange: 0x78
          },
          weapon_revolver_mk2: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0xc8,
            maxRange: 0x78
          },
          weapon_vintagepistol: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x22,
            maxRange: 0x78
          },
          weapon_ceramicpistol: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x20,
            maxRange: 0x78
          },
          weapon_flaregun: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0xa,
            maxRange: 0x78,
            projectile: true
          },
          weapon_gadgetpistol: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0xc3,
            maxRange: 0x78
          },
          weapon_navyrevolver: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0xa0,
            maxRange: 0x78
          },
          weapon_marksmanpistol: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0xdc,
            maxRange: 0x78
          },
          weapon_revolver: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0xa0,
            maxRange: 0x78
          },
          weapon_pistol_mk2: {
            class: "bullet",
            group: "GROUP_PISTOL",
            damage: 0x20,
            maxRange: 0x78
          },
          weapon_microsmg: {
            class: "bullet",
            group: "GROUP_SMG",
            damage: 0x15,
            maxRange: 0x78
          },
          weapon_smg: {
            class: "bullet",
            group: "GROUP_SMG",
            damage: 0x16,
            maxRange: 0x78
          },
          weapon_assaultsmg: {
            class: "bullet",
            group: "GROUP_SMG",
            damage: 0x17,
            maxRange: 0x78
          },
          weapon_combatpdw: {
            class: "bullet",
            group: "GROUP_SMG",
            damage: 0x1c,
            maxRange: 0x78
          },
          weapon_machinepistol: {
            class: "bullet",
            group: "GROUP_SMG",
            damage: 0x1b,
            maxRange: 0x78
          },
          weapon_minismg: {
            class: "bullet",
            group: "GROUP_SMG",
            damage: 0x16,
            maxRange: 0x78
          },
          weapon_smg_mk2: {
            class: "bullet",
            group: "GROUP_SMG",
            damage: 0x19,
            maxRange: 0x78
          },
          weapon_tecpistol: {
            class: "bullet",
            group: "GROUP_SMG",
            damage: 0x19,
            maxRange: 0x78
          },
          weapon_assaultrifle: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 0x1e,
            maxRange: 0x78
          },
          weapon_carbinerifle: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 0x20,
            maxRange: 0x78
          },
          weapon_advancedrifle: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 0x22,
            maxRange: 0x78
          },
          weapon_bullpuprifle: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 0x20,
            maxRange: 0x78
          },
          weapon_specialcarbine: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 0x20,
            maxRange: 0x78
          },
          weapon_bullpuprifle_mk2: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 0x21,
            maxRange: 0x78
          },
          weapon_specialcarbine_mk2: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 32.5,
            maxRange: 0x78
          },
          weapon_militaryrifle: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 37.5,
            maxRange: 0x78
          },
          weapon_compactrifle: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 0x22,
            maxRange: 0x78
          },
          weapon_carbinerifle_mk2: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 0x21,
            maxRange: 0x78
          },
          weapon_assaultrifle_mk2: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 0x28,
            maxRange: 0x78
          },
          weapon_tacticalrifle: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 34.75,
            maxRange: 0x78
          },
          weapon_heavyrifle: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 0x22,
            maxRange: 0x78
          },
          weapon_battlerifle: {
            class: "bullet",
            group: "GROUP_RIFLE",
            damage: 0x26,
            maxRange: 0x78
          },
          weapon_strickler: {
            class: "bullet",
            group: "GROUP_RIFLE"
          },
          weapon_mg: {
            class: "bullet",
            group: "GROUP_MG",
            damage: 0x28,
            maxRange: 0x78
          },
          weapon_combatmg: {
            class: "bullet",
            group: "GROUP_MG",
            damage: 0x2d,
            maxRange: 0x78
          },
          weapon_raycarbine: {
            class: "bullet",
            group: "GROUP_MG",
            damage: 0x2d,
            maxRange: 0x78
          },
          weapon_gusenberg: {
            class: "bullet",
            group: "GROUP_MG",
            damage: 0x22,
            maxRange: 0x78
          },
          weapon_combatmg_mk2: {
            class: "bullet",
            group: "GROUP_MG",
            damage: 0x2f,
            maxRange: 0x78
          },
          weapon_sniperrifle: {
            class: "bullet",
            group: "GROUP_SNIPER",
            damage: 0x65,
            maxRange: 0x5dc
          },
          weapon_heavysniper: {
            class: "bullet",
            group: "GROUP_SNIPER",
            damage: 0xd8,
            maxRange: 0x5dc
          },
          weapon_marksmanrifle_mk2: {
            class: "bullet",
            group: "GROUP_SNIPER",
            damage: 0x4b,
            maxRange: 0x3e8
          },
          weapon_musket: {
            class: "bullet",
            group: "GROUP_SNIPER",
            damage: 0xa5,
            maxRange: 0xfa
          },
          weapon_marksmanrifle: {
            class: "bullet",
            group: "GROUP_SNIPER",
            damage: 0x41,
            maxRange: 0x3e8
          },
          weapon_heavysniper_mk2: {
            class: "bullet",
            group: "GROUP_SNIPER",
            damage: 0xe6,
            maxRange: 0x5dc
          },
          weapon_precisionrifle: {
            class: "bullet",
            group: "GROUP_SNIPER",
            damage: 0x65,
            maxRange: 0x5dc
          },
          weapon_pumpshotgun: {
            class: "bullet",
            group: "GROUP_SHOTGUN",
            damage: 0x1d,
            maxRange: 0x28
          },
          weapon_sawnoffshotgun: {
            class: "bullet",
            group: "GROUP_SHOTGUN",
            damage: 0x28,
            maxRange: 0x28
          },
          weapon_assaultshotgun: {
            class: "bullet",
            group: "GROUP_SHOTGUN",
            damage: 0x20,
            maxRange: 0x28
          },
          weapon_bullpupshotgun: {
            class: "bullet",
            group: "GROUP_SHOTGUN",
            damage: 0xe,
            maxRange: 0x28
          },
          weapon_pumpshotgun_mk2: {
            class: "bullet",
            group: "GROUP_SHOTGUN",
            damage: 0x20,
            maxRange: 0x28
          },
          weapon_heavyshotgun: {
            class: "bullet",
            group: "GROUP_SHOTGUN",
            damage: 0x75,
            maxRange: 0x32
          },
          weapon_combatshotgun: {
            class: "bullet",
            group: "GROUP_SHOTGUN",
            damage: 0x1f,
            maxRange: 0x28
          },
          weapon_dbshotgun: {
            class: "bullet",
            group: "GROUP_SHOTGUN",
            damage: 0x1e,
            maxRange: 0x1e
          },
          weapon_autoshotgun: {
            class: "bullet",
            group: "GROUP_SHOTGUN",
            damage: 0x1b,
            maxRange: 0x28
          },
          weapon_minigun: {
            class: "bullet",
            group: "GROUP_HEAVY",
            damage: 0x1e,
            maxRange: 0x78
          },
          weapon_rayminigun: {
            class: "bullet",
            group: "GROUP_HEAVY",
            damage: 0x1e,
            maxRange: 0x78
          },
          weapon_unarmed: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 0x1e
          },
          weapon_animal: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_cougar: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_knife: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_nightstick: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_hammer: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_bat: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_golfclub: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_crowbar: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_animal_retriever: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_small_dog: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_tiger_shark: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_hammerhead_shark: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_killer_whale: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_boar: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_pig: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_coyote: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_deer: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_hen: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_rabbit: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_cat: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_cow: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 1.6
          },
          weapon_bottle: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_candycane: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_dagger: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_hatchet: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_garbagebag: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_handcuffs: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_knuckle: {
            class: "melee",
            group: "GROUP_UNARMED",
            maxRange: 0x1e
          },
          weapon_machete: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_flashlight: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 0xa
          },
          weapon_switchblade: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_wrench: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_poolcue: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_battleaxe: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_stone_hatchet: {
            class: "melee",
            group: "GROUP_MELEE",
            maxRange: 1.6
          },
          weapon_smokegrenade: {
            class: "throwable",
            group: "GROUP_THROWN",
            maxRange: 0x1e,
            projectile: true
          },
          weapon_bzgas: {
            class: "throwable",
            group: "GROUP_THROWN",
            maxRange: 0x1e,
            projectile: true
          },
          weapon_ball: {
            class: "throwable",
            group: "GROUP_THROWN",
            maxRange: 0x28,
            projectile: true
          },
          weapon_flare: {
            class: "throwable",
            group: "GROUP_THROWN",
            maxRange: 0x18,
            projectile: true
          },
          weapon_acidpackage: {
            class: "throwable",
            group: "GROUP_THROWN",
            maxRange: 0x1e,
            projectile: true
          },
          weapon_snowball: {
            class: "throwable",
            group: "GROUP_THROWN",
            maxRange: 0x28,
            projectile: true
          },
          weapon_newspaper: {
            class: "throwable",
            group: "GROUP_THROWN"
          },
          weapon_remotesniper: {
            class: "explosive",
            damage: 0x65,
            maxRange: 0x1388
          },
          weapon_grenadelauncher: {
            class: "explosive",
            group: "GROUP_HEAVY",
            maxRange: 0x96,
            projectile: true
          },
          weapon_rpg: {
            class: "explosive",
            group: "GROUP_HEAVY",
            maxRange: 0x55,
            projectile: true
          },
          weapon_passenger_rocket: {
            class: "explosive",
            group: "GROUP_HEAVY",
            maxRange: 0x55,
            projectile: true
          },
          weapon_airstrike_rocket: {
            class: "explosive",
            group: "GROUP_HEAVY",
            maxRange: 0x55,
            projectile: true
          },
          weapon_stinger: {
            class: "explosive",
            group: "GROUP_HEAVY",
            maxRange: 0x55,
            projectile: true
          },
          weapon_grenade: {
            class: "explosive",
            group: "GROUP_THROWN",
            maxRange: 0x1e,
            projectile: true
          },
          weapon_stickybomb: {
            class: "explosive",
            group: "GROUP_THROWN",
            maxRange: 0x1e,
            projectile: true
          },
          weapon_vehicle_rocket: {
            class: "explosive",
            group: "GROUP_HEAVY",
            maxRange: 0x55,
            projectile: true
          },
          weapon_bird_crap: {
            class: "explosive",
            group: "GROUP_THROWN",
            maxRange: 0x1e,
            projectile: true
          },
          weapon_railgunxm3: {
            class: "explosive",
            group: "GROUP_HEAVY",
            damage: 0x19,
            maxRange: 0x1f4
          },
          weapon_proxmine: {
            class: "explosive",
            group: "GROUP_THROWN",
            maxRange: 0x1e,
            projectile: true
          },
          weapon_hominglauncher: {
            class: "explosive",
            group: "GROUP_HEAVY",
            maxRange: 0x12c,
            projectile: true
          },
          weapon_firework: {
            class: "explosive",
            group: "GROUP_HEAVY",
            maxRange: 0x55,
            projectile: true
          },
          weapon_railgun: {
            class: "explosive",
            group: "GROUP_HEAVY",
            damage: 0x1e,
            maxRange: 0x1f4
          },
          weapon_compactlauncher: {
            class: "explosive",
            group: "GROUP_HEAVY",
            maxRange: 0x96,
            projectile: true
          },
          weapon_pipebomb: {
            class: "explosive",
            group: "GROUP_THROWN",
            maxRange: 0x1e,
            projectile: true
          },
          weapon_emplauncher: {
            class: "explosive",
            group: "GROUP_HEAVY",
            maxRange: 0x96,
            projectile: true
          },
          weapon_molotov: {
            class: "fire",
            group: "GROUP_THROWN",
            maxRange: 0x1e,
            projectile: true
          },
          weapon_petrolcan: {
            class: "fire",
            group: "GROUP_PETROLCAN",
            maxRange: 0x32
          },
          weapon_hazardcan: {
            class: "fire",
            group: "GROUP_PETROLCAN",
            maxRange: 0x32
          },
          weapon_fertilizercan: {
            class: "fire",
            group: "GROUP_PETROLCAN",
            maxRange: 0x32
          },
          weapon_stungun: {
            class: "electric",
            group: "GROUP_STUNGUN",
            damage: 0x1,
            maxRange: 0xb
          },
          weapon_stungun_mp: {
            class: "electric",
            group: "GROUP_STUNGUN",
            damage: 0x14,
            maxRange: 0xb
          },
          weapon_stunrod: {
            class: "electric",
            group: "GROUP_MELEE",
            damage: 0x1,
            maxRange: 1.6
          },
          vehicle_weapon_tank: {
            class: "vehicle",
            maxRange: 0x78,
            projectile: true
          },
          vehicle_weapon_space_rocket: {
            class: "vehicle",
            maxRange: 0x12c,
            projectile: true
          },
          vehicle_weapon_plane_rocket: {
            class: "vehicle",
            maxRange: 0x12c,
            projectile: true
          },
          vehicle_weapon_player_laser: {
            class: "vehicle",
            maxRange: 0x78,
            projectile: true
          },
          vehicle_weapon_player_bullet: {
            class: "vehicle",
            damage: 0x1e,
            maxRange: 0x78
          },
          vehicle_weapon_player_buzzard: {
            class: "vehicle",
            damage: 0x1e,
            maxRange: 0xb4
          },
          vehicle_weapon_player_hunter: {
            class: "vehicle",
            damage: 0x1e,
            maxRange: 0x78
          },
          vehicle_weapon_player_lazer: {
            class: "vehicle",
            damage: 0x1e,
            maxRange: 0xb4
          },
          vehicle_weapon_enemy_laser: {
            class: "vehicle",
            maxRange: 0x78,
            projectile: true
          },
          vehicle_weapon_searchlight: {
            class: "vehicle",
            maxRange: 0x32
          },
          vehicle_weapon_radar: {
            class: "vehicle",
            maxRange: 0x32
          },
          weapon_arena_machine_gun: {
            class: "vehicle",
            damage: 0x1e,
            maxRange: 0x78
          },
          weapon_arena_homing_missile: {
            class: "vehicle",
            maxRange: 0x12c,
            projectile: true
          },
          vehicle_weapon_nose_turret_valkyrie: {
            class: "vehicle",
            damage: 0x1e,
            maxRange: 0xc8
          },
          vehicle_weapon_turret_valkyrie: {
            class: "vehicle",
            damage: 0x1e,
            maxRange: 0x1f4
          },
          vehicle_weapon_turret_technical: {
            class: "vehicle",
            damage: 0xc8,
            maxRange: 0x1f4
          },
          vehicle_weapon_turret_insurgent: {
            class: "vehicle",
            damage: 0x96,
            maxRange: 0x1f4
          },
          vehicle_weapon_player_savage: {
            class: "vehicle",
            damage: 0x1e,
            maxRange: 0x78
          },
          vehicle_weapon_turret_limo: {
            class: "vehicle",
            damage: 0x1e,
            maxRange: 0x1f4
          },
          weapon_air_defence_gun: {
            class: "vehicle",
            damage: 0x1e,
            maxRange: 0x12c
          },
          vehicle_weapon_turret_boxville: {
            class: "vehicle",
            damage: 0x96,
            maxRange: 0x1f4
          },
          vehicle_weapon_cannon_blazer: {
            class: "vehicle",
            damage: 0x14,
            maxRange: 0x64
          },
          vehicle_weapon_ruiner_bullet: {
            class: "vehicle",
            damage: 0x14,
            maxRange: 0x64
          },
          vehicle_weapon_ruiner_rocket: {
            class: "vehicle",
            maxRange: 0xe1,
            projectile: true
          },
          weapon_barbed_wire: {
            class: "environmental",
            damage: .1,
            localOnly: true
          },
          weapon_drowning: {
            class: "environmental"
          },
          weapon_drowning_in_vehicle: {
            class: "environmental"
          },
          weapon_bleeding: {
            class: "environmental"
          },
          weapon_electric_fence: {
            class: "environmental",
            damage: 0x14,
            localOnly: true
          },
          weapon_explosion: {
            class: "environmental"
          },
          weapon_fall: {
            class: "environmental",
            localOnly: true
          },
          weapon_exhaustion: {
            class: "environmental",
            localOnly: true
          },
          weapon_hit_by_water_cannon: {
            class: "environmental"
          },
          weapon_rammed_by_car: {
            class: "environmental"
          },
          weapon_run_over_by_car: {
            class: "environmental"
          },
          weapon_heli_crash: {
            class: "environmental"
          },
          vehicle_weapon_rotors: {
            class: "environmental"
          },
          weapon_fire: {
            class: "environmental"
          },
          weapon_grenadelauncher_smoke: {
            class: "misc",
            group: "GROUP_HEAVY",
            maxRange: 0x19,
            projectile: true
          },
          weapon_fireextinguisher: {
            class: "misc",
            group: "GROUP_FIREEXTINGUISHER",
            maxRange: 0x32
          },
          weapon_digiscanner: {
            class: "misc",
            group: "GROUP_DIGISCANNER",
            maxRange: 0x32
          },
          gadget_nightvision: {
            class: "misc",
            group: "GROUP_NIGHTVISION"
          },
          gadget_parachute: {
            class: "misc",
            group: "GROUP_PARACHUTE"
          },
          object: {
            class: "misc"
          },
          weapon_briefcase: {
            class: "misc",
            maxRange: 0x32
          },
          weapon_briefcase_02: {
            class: "misc",
            maxRange: 0x32
          },
          weapon_tranquilizer: {
            class: "misc",
            group: "GROUP_TRANQILIZER",
            damage: 0x1,
            maxRange: 0xb
          },
          weapon_metaldetector: {
            class: "misc",
            group: "GROUP_METALDETECTOR",
            maxRange: 0x32
          },
          weapon_snowlauncher: {
            class: "misc",
            group: "GROUP_HEAVY",
            maxRange: 0x96,
            projectile: true
          },
          weapon_hackingdevice: {
            class: "misc",
            group: "GROUP_HACKINGDEVICE",
            maxRange: 0x32
          },
          weapon_briefcase_03: {
            class: "misc"
          }
        };
      },
      [0x1bc6]: function (h, i, j) {
        var k = this && this.__decorate || function (af, ag, ah, ai) {
            var aj, ak, al;
            ak = arguments.length;
            al = ak < 0x3 ? ag : null === ai ? ai = Object.getOwnPropertyDescriptor(ag, ah) : ai;
            if ("object" == typeof Reflect && "function" == typeof Reflect.decorate) {
              al = Reflect.decorate(af, ag, ah, ai);
            } else {
              var am;
              for (am = af.length - 0x1; am >= 0x0; am--) (aj = af[am]) && (al = (ak < 0x3 ? aj(al) : ak > 0x3 ? aj(ag, ah, al) : aj(ag, ah)) || al);
            }
            return ak > 0x3 && al && Object.defineProperty(ag, ah, al), al;
          },
          l,
          m;
        l = this && this.__metadata || function (af, ag) {
          if ("object" == typeof Reflect && "function" == typeof Reflect.metadata) {
            return Reflect.metadata(af, ag);
          }
        };
        m = this && this.__importDefault || function (af) {
          return af && af.__esModule ? af : {
            default: af
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.PlayerFiniState = void 0x0;
        const n = m(j(0x8c0)),
          o = m(j(0x109a)),
          p = m(j(0x1272)),
          q = m(j(0x1085)),
          r = m(j(0x25d5)),
          s = j(0x1558),
          t = j(0x1f49),
          u = j(0x141d),
          v = j(0x1810),
          w = j(0x370),
          x = j(0x1862),
          y = m(j(0xea5)),
          z = m(j(0xf15)),
          aa = m(j(0x6a0)),
          ab = m(j(0x4e)),
          ac = j(0x1a21),
          ad = j(0x263f);
        class playerFiniState2 {
          constructor(license) {
            this.license = license;
            this.stateKey = "player:" + license;
          }
          async get() {
            return ab.default.get(this.stateKey);
          }
          async load() {
            return ab.default.fetch(this.stateKey);
          }
          set(ag) {
            var ah;
            const ai = null !== (ah = ab.default.get(this.stateKey)) && void 0x0 !== ah ? ah : {};
            ab.default.update(this.stateKey, {
              ...ai,
              ...ag
            });
          }
          append(ag, ah, ai, aj) {
            const ak = aj ? "" + ag + ":" + this.license + ":" + aj : "" + ag + ":" + this.license;
            ab.default.append(ak, ah, ai);
          }
        }
        i.PlayerFiniState = playerFiniState;
        class af {
          constructor(ag) {
            this.id = ag;
            this.isTxAdmin = false;
            this.position = null;
            this.commsV3 = null;
            this.heldWeapons = {};
            this.clientWeapon = 0x0;
            this.shots = [];
            this.MAX_SHOT_RECORDS = 0x10;
            this.SHOT_TRACKING_DURATION = 0x3a98;
            this.idents = {};
            this.shouldLoadAp = false;
            this.WEAPON_TRACKING_DURATION = 0x7530;
            this.playerFiniState = null;
            this.state = (0x0, u.createSubscribable)({});
            this.initialised = false;
            this.timeInitialised = 0x0;
            this.LastHeartbeat = 0x0;
            this.JoinedAt = 0x0;
            this.ReinitEchoAt = 0x0;
            this.ReinitEchoState = "";
            this.commsStartedAt = 0x0;
            this.payloadSentAt = 0x0;
            this.payloadSends = 0x0;
            this.joinTokenRequest = null;
            this.acMonitorAttached = false;
            this.positionHistory = null;
            this.positionHistoryStart = 0x0;
            this.positionHistoryWrite = 0x0;
            this.positionHistoryCount = 0x0;
            this.positionHistoryLastDelta = -0x1;
            this.originalRoutingBucket = null;
            this.currentRoutingBucket = null;
            this.ISOLATION_BUCKET = 0x1b39;
            this.adminFrozen = false;
            this.adminIsolatedFrom = null;
            this.connected = true;
            this.nameStringCache = null;
            this.nameStringCacheAt = 0x0;
            this.isAdminCache = null;
            this.isAdminCacheAt = 0x0;
            this.bypassedDetections = null;
            this.rewindRecordingCache = null;
            this.events = {
              kicked: [],
              updated: []
            };
            const idents = {},
              playerName = GetPlayerName(this.id);
            if (!playerName) {
              throw new Error("No name");
            }
            idents.name = playerName;
            for (let ah = 0x0; ah < GetNumPlayerIdentifiers(this.id); ah++) {
              const ai = GetPlayerIdentifier(this.id, ah).split(":");
              if (0x2 != ai.length) {
                continue;
              }
              const aj = ai[0x0],
                ak = ai[0x1];
              idents[aj] = ak;
            }
            this.idents = idents;
          }
          get Initialised() {
            return this.initialised;
          }
          get TimeInitialised() {
            return this.timeInitialised;
          }
          get PayloadSends() {
            return this.payloadSends;
          }
          get PayloadSentAt() {
            return this.payloadSentAt;
          }
          get AcContactAt() {
            return this.commsStartedAt;
          }
          get Id() {
            return this.id;
          }
          get Identifiers() {
            return {
              ...this.idents
            };
          }
          get IdentifiersRef() {
            return this.idents;
          }
          get Position() {
            if (!this.position) {
              const playerPed = GetPlayerPed(this.Id);
              return DoesEntityExist(playerPed) ? GetEntityCoords(playerPed) : null;
            }
            return this.position;
          }
          get Comms() {
            return this.commsV3;
          }
          get ShouldLoadAp() {
            return this.shouldLoadAp;
          }
          get Statebag() {
            return globalThis.Player(this.Id).state;
          }
          get State() {
            return this.state;
          }
          get FiniState() {
            if (!this.playerFiniState) {
              const license = this.idents.license;
              if (!license) {
                throw new Error("Cannot access FiniState without a license identifier");
              }
              this.playerFiniState = new playerFiniState(license);
            }
            return this.playerFiniState;
          }
          get Entities() {
            return v.Entities.getByPlayerId(this.Id) || new Set();
          }
          changeId(ag) {
            this.id = ag;
          }
          isConnected() {
            return Number(this.id) >= 0xffff ? !!GetPlayerName(this.id) && !!GetPlayerPing(this.id) : this.connected;
          }
          markDropped() {
            this.connected = false;
          }
          getLastMsg() {
            return GetPlayerLastMsg(this.id);
          }
          getNameString() {
            const nameStringCacheAt = Date.now();
            return null !== this.nameStringCache && nameStringCacheAt - this.nameStringCacheAt < ae.NAME_CACHE_TTL_MS || (this.nameStringCache = "" + (GetPlayerName(this.id) || "Unknown") + "/" + this.id, this.nameStringCacheAt = nameStringCacheAt), this.nameStringCache;
          }
          getTokens() {
            const numPlayerTokens = GetNumPlayerTokens(this.Id);
            try {
              const ag = [];
              for (let ah = 0x0; ah < numPlayerTokens; ah++) {
                const playerToken = GetPlayerToken(this.Id, ah);
                ag.push(playerToken);
              }
              return ag;
            } catch (ag) {
              return p.default.error("Player " + this.getNameString() + " failed to get tokens: " + ag + ", number of tokens: " + numPlayerTokens), [];
            }
          }
          updatePlayer(ag) {
            this.position = null == ag ? void 0x0 : ag.pos;
            const ah = Date.now(),
              playerPed = GetPlayerPed(this.Id),
              selectedPedWeapon = GetSelectedPedWeapon(playerPed);
            (null == ag ? void 0x0 : ag.pos) && this.recordPosition(ag.pos, ah);
            this.heldWeapons[selectedPedWeapon] = ah;
            this.clientWeapon = ag.weapon;
            for (const ai in this.heldWeapons) ah - this.heldWeapons[ai] > this.WEAPON_TRACKING_DURATION && delete this.heldWeapons[ai];
            this.emit("updated", ag);
          }
          get PositionHistoryStart() {
            return this.positionHistoryStart;
          }
          recordPosition(ag, ah) {
            const hISTORYINTERVALMS = ae.HISTORY_INTERVAL_MS,
              hISTORYCAPACITY = ae.HISTORY_CAPACITY,
              hISTORYSLOTS = ae.HISTORY_SLOTS,
              positionHistoryStart = Math.floor(ah / hISTORYINTERVALMS) * hISTORYINTERVALMS;
            this.positionHistory || (this.positionHistory = new Int16Array(hISTORYCAPACITY * hISTORYSLOTS), this.positionHistoryStart = positionHistoryStart, this.positionHistoryWrite = 0x0, this.positionHistoryCount = 0x0, this.positionHistoryLastDelta = -0x1);
            let positionHistoryLastDelta = Math.floor((positionHistoryStart - this.positionHistoryStart) / hISTORYINTERVALMS);
            if (positionHistoryLastDelta === this.positionHistoryLastDelta) {
              return;
            }
            positionHistoryLastDelta > 0x7fff && (this.positionHistoryStart = positionHistoryStart, this.positionHistoryWrite = 0x0, this.positionHistoryCount = 0x0, this.positionHistoryLastDelta = -0x1, positionHistoryLastDelta = 0x0);
            const ai = this.positionHistoryWrite * hISTORYSLOTS;
            this.positionHistory[ai] = positionHistoryLastDelta;
            this.positionHistory[ai + 0x1] = Math.max(-0x8000, Math.min(0x7fff, Math.round(ag[0x0])));
            this.positionHistory[ai + 0x2] = Math.max(-0x8000, Math.min(0x7fff, Math.round(ag[0x1])));
            this.positionHistory[ai + 0x3] = Math.max(-0x8000, Math.min(0x7fff, Math.round(ag[0x2])));
            this.positionHistoryWrite = (this.positionHistoryWrite + 0x1) % hISTORYCAPACITY;
            this.positionHistoryCount < hISTORYCAPACITY && this.positionHistoryCount++;
            this.positionHistoryLastDelta = positionHistoryLastDelta;
          }
          getPositionTrail() {
            const hISTORYINTERVALMS = ae.HISTORY_INTERVAL_MS,
              hISTORYCAPACITY = ae.HISTORY_CAPACITY,
              hISTORYSLOTS = ae.HISTORY_SLOTS,
              positionHistory = this.positionHistory;
            if (!positionHistory || 0x0 === this.positionHistoryCount) {
              return {
                start: 0x0,
                interval: hISTORYINTERVALMS,
                positions: []
              };
            }
            const positionHistoryCount = this.positionHistoryCount,
              ag = positionHistoryCount < hISTORYCAPACITY ? 0x0 : this.positionHistoryWrite,
              ah = new Array(positionHistoryCount),
              ai = positionHistory[ag * hISTORYSLOTS],
              aj = this.positionHistoryStart + ai * hISTORYINTERVALMS;
            for (let ak = 0x0; ak < positionHistoryCount; ak++) {
              const al = (ag + ak) % hISTORYCAPACITY * hISTORYSLOTS,
                am = positionHistory[al] - ai;
              ah[ak] = [am, positionHistory[al + 0x1], positionHistory[al + 0x2], positionHistory[al + 0x3]];
            }
            return {
              start: aj,
              interval: hISTORYINTERVALMS,
              positions: ah
            };
          }
          setCommsV3(commsV3) {
            this.commsV3 !== commsV3 && (this.commsV3 = commsV3, this.commsStartedAt = Date.now(), this.setStateHandler(), commsV3.onMessage("channelReady", async () => {
              try {
                await this.ensureJoinToken();
                this.sendClientPayloadV3();
              } catch (ag) {
                p.default.error("commsv3: sendClientPayloadV3 failed for " + this + ":", ag);
              }
            }), this.ensureJoinToken());
          }
          ensureJoinToken() {
            var ag;
            return this.joinTokenRequest || (this.joinTokenRequest = this.State.joinToken || !(null === (ag = this.Identifiers) || void 0x0 === ag ? void 0x0 : ag.license) ? Promise.resolve() : y.default.requestJoinTokens([this], ae.JOIN_TOKEN_TIMEOUT_MS)), this.joinTokenRequest;
          }
          sendClientPayloadV3() {
            if (this.commsV3 && !this.initialised && !(this.payloadSends >= ae.PAYLOAD_MAX_SENDS || this.payloadSends > 0x0 && Date.now() - this.payloadSentAt < ae.PAYLOAD_RESEND_AFTER_MS)) {
              x.Profiler.enter("sendClientPayloadV3");
              try {
                const ag = n.default.get("AdminBypass", false),
                  ah = this.isAdmin(),
                  ai = ah && ag ? y.default.getAdminAcCode(this) : y.default.getClientAcCode(this);
                if (!ai && ah) {
                  return;
                }
                if (!this.commsV3.send("ClientExecute", ai)) {
                  return;
                }
                this.payloadSentAt = Date.now();
                this.payloadSends++;
                p.default.debug("commsv3: sent ClientExecute to " + this.getNameString() + " (send " + this.payloadSends + ")");
                this.acMonitorAttached || (this.acMonitorAttached = true, ah ? new z.default(this) : new aa.default(this));
                ah ? (this.initialised = true, this.timeInitialised = Date.now()) : this.moveToIsolationBucket();
              } finally {
                x.Profiler.exit();
              }
            }
          }
          markHeartbeat() {
            this.LastHeartbeat = Date.now();
            this.initialised || (this.initialised = true, this.timeInitialised = Date.now(), p.default.debug("commsv3: " + this.getNameString() + " initialised (first heartbeat)"));
            this.isInIsolationBucket() && this.restoreOriginalBucket();
          }
          reinit() {
            p.default.debug("watchdog: nudging reinit for " + this.getNameString());
            TriggerClientEvent(s.EVENT_REINIT, this.Id);
          }
          setIsTxAdmin(isTxAdmin) {
            this.isTxAdmin = isTxAdmin;
          }
          isAdminFrozen() {
            return this.adminFrozen;
          }
          isAdmin() {
            if (this.isTxAdmin) {
              return true;
            }
            if (null !== this.isAdminCache && Date.now() - this.isAdminCacheAt < ae.ADMIN_CACHE_TTL_MS) {
              return this.isAdminCache;
            }
            this.isAdminCacheAt = Date.now();
            this.isAdminCache = true;
            const ag = n.default.get("AdminList", []);
            if (this.isAnyIdentifierIn(ag)) {
              return true;
            }
            const ah = ag.filter(ai => {
              return ai.toLowerCase().startsWith("ace:");
            });
            if (ah.length) {
              try {
                for (const ai of ah) {
                  const aj = ai.substring(0x4);
                  if (IsPlayerAceAllowed(this.Id, aj)) {
                    return true;
                  }
                }
              } catch {
                p.default.warn("Admin ACE check failed, is Adhesive enabled?");
              }
            }
            return this.isAdminCache = false, false;
          }
          clearIsAdminCache() {
            this.isAdminCache = null;
          }
          getBypassedDetections() {
            return this.bypassedDetections || (this.bypassedDetections = (0x0, ad.computeBypassedDetections)(this.Id)), this.bypassedDetections;
          }
          isAnyIdentifierIn(ag) {
            const ah = {
              ...this.Identifiers
            };
            delete ah.name;
            for (const [ai, aj] of Object.entries(ah)) if (ag.includes(aj) || ag.includes("" + ai + ":" + aj)) {
              return true;
            }
            return false;
          }
          matchesPlayerCriteria(ag) {
            var ah, ai;
            ai = void 0x0;
            if (!ag || "object" != typeof ag) {
              return false;
            }
            const aj = null !== (ah = ag.players) && void 0x0 !== ah ? ah : [];
            let ak = "all" === ag.targetingMode ? !this.isAnyIdentifierIn(aj) : this.isAnyIdentifierIn(aj);
            const al = null !== (ai = ag.trustScore) && void 0x0 !== ai ? ai : "off";
            return !ak && "off" !== al && this.State.trustScoreNumber <= o.default.trustScoreToNumber(al) && (ak = true), !ak && ag.cheatingDiscord && this.State.hasCheatingDiscord && (ak = true), ak;
          }
          shouldRewindRecord(ag = true) {
            if (ag && null !== this.rewindRecordingCache) {
              return this.rewindRecordingCache;
            }
            const rewindRecordingCache = this.matchesPlayerCriteria(n.default.get("RewindConfig", {}));
            return this.rewindRecordingCache = rewindRecordingCache, rewindRecordingCache;
          }
          isTrustScoreWhitelisted() {
            const ag = n.default.get("TrustScoreWhitelist", []),
              ah = {
                ...this.Identifiers
              };
            delete ah.name;
            for (const [ai, aj] of Object.entries(ah)) if (ag.includes(aj) || ag.includes("" + ai + ":" + aj)) {
              return true;
            }
            return !!this.isWhitelisted();
          }
          async isBanned(ag) {
            var ah;
            const ai = null === (ah = this.Identifiers) || void 0x0 === ah ? void 0x0 : ah.license;
            if (!ai) {
              return false;
            }
            let aj = null;
            try {
              aj = await this.fetchBanInfo(ai);
            } catch (ak) {
              if (p.default.error("isBanned " + ai + " primary check failed: " + ak.message), !ag) {
                return false;
              }
              p.default.debug("isBanned " + ai + " using socket fallback banInfo:", ag);
              aj = ag;
            }
            return !!aj && this.applyBanRules(ai, aj);
          }
          async fetchBanInfo(ag) {
            const ah = n.default.get("BanEndpoint", "");
            if (!ah) {
              return p.default.debug("No ban endpoint configured for player " + ag), null;
            }
            const ai = await (0x0, q.default)("" + ah + "P]}$\t" + ag + "&server=" + n.default.get("ServerId", 0x0), {
                headers: {
                  ["X-Fini-Auth"]: "bans-evrd31gz"
                }
              }),
              aj = await ai.json();
            if (p.default.debug("fetchBanInfo result: ", aj), !aj.success) {
              throw new Error("Ban check failed " + aj.message);
            }
            return {
              banned: aj.banned,
              banTime: aj.banTime,
              blacklisted: aj.blacklisted
            };
          }
          applyBanRules(ag, ah) {
            const {
              banned: ai,
              banTime: aj,
              blacklisted: ak
            } = ah;
            if (!ai) {
              return false;
            }
            if (ak) {
              return p.default.debug("isBanned " + ag + " is blacklisted"), true;
            }
            if (this.isWhitelisted()) {
              return p.default.debug("isBanned " + ag + " is whitelisted"), false;
            }
            const al = parseInt(n.default.get("GlobalBanExpireDays", "0")),
              am = n.default.get("CustomerGlobalBanExpireDays", "No expiration");
            let an = 0x0;
            if ("No expiration" !== am && (an = parseInt(am)), 0x0 === al && 0x0 === an) {
              return true;
            }
            let ao = an;
            if (0x0 !== al && (ao = al), ao *= 0x15180, isNaN(ao)) {
              return p.default.debug("isBanned " + ag + " exp is NaN"), true;
            }
            const ap = Date.now() / 0x3e8 - aj;
            return p.default.debug("isBanned " + ag + " banLength: " + ap + " exp: " + ao), ap < ao;
          }
          isWhitelisted() {
            var ag;
            const ah = null === (ag = this.Identifiers) || void 0x0 === ag ? void 0x0 : ag.license;
            return !!ah && !!n.default.get("BanWhitelist", []).includes(ah);
          }
          getPlayerMeta() {
            var ag;
            const ah = null === (ag = null == this ? void 0x0 : this.Identifiers) || void 0x0 === ag ? void 0x0 : ag.license;
            return new Promise(ai => {
              setTimeout(() => {
                r.default.socketSend("player-meta", {
                  license: ah
                }, aj => {
                  p.default.debug("player-meta", aj);
                  true === (null == aj ? void 0x0 : aj.ap) && (this.shouldLoadAp = true);
                  ai(aj);
                });
              }, 0x64);
              setTimeout(() => {
                ai(null);
              }, 0x2710);
            });
          }
          getPlayerJoinData() {
            return this.idents.license && this.FiniState.load().catch(() => {}), new Promise(ag => {
              p.default.debug("Requesting joinData for " + this);
              r.default.socketSend("player-join", {
                identifiers: this.Identifiers,
                tokens: this.getTokens()
              }, ah => {
                ag(ah);
              }, 0x7530).then(ah => {
                ah || ag(null);
              });
            });
          }
          connection(ag) {
            return new Promise(ah => {
              r.default.socketSend("connection:v2", {
                identifiers: this.Identifiers,
                joinData: ag
              }, ai => {
                ah(ai);
              }, 0x7530).then(ai => {
                ai || ah(null);
              });
            });
          }
          screenCapture(ag, ah = 0x3a98) {
            return "gta5" !== n.default.get("Game") ? Promise.resolve("screenshot_disabled") : new Promise((ai, aj) => {
              const comms = this.Comms;
              if (!comms || !this.Initialised) {
                return void (this.isAdmin() ? aj("This player is an admin, admins cannot be screenshotted") : this.Initialised ? aj("Failed to get comms for player") : aj("Client AC not loaded, are they still loading in?"));
              }
              const ak = (0x0, t.RandomStr)(0x18);
              comms.send("FiniAC:" + ag, ak);
              comms.onMessage("FiniAC:" + ag + ":" + ak, (al, am) => {
                var an, ao;
                ao = void 0x0;
                try {
                  if ("string" == typeof am) {
                    const ap = JSON.parse(am);
                    ap.success ? ai(ap.url) : aj(ap.message);
                  } else {
                    (null == am ? void 0x0 : am.success) ? ai(am.url) : aj(null !== (an = null == am ? void 0x0 : am.message) && void 0x0 !== an ? an : "Received invalid screenshot response");
                  }
                } catch (ap) {
                  aj("Screenshot request error: " + ap + " / " + (null === (ao = null == am ? void 0x0 : am.toString()) || void 0x0 === ao ? void 0x0 : ao.substring(0x0, 0x64)));
                }
              });
              setTimeout(() => {
                aj("Client " + ag + " timed out after " + ah + "ms");
              }, ah);
            });
          }
          emit(ag, ah) {
            for (const ai of this.events[ag]) ai(ah);
          }
          on(ag, ah) {
            this.events[ag].push(ah);
          }
          getRecentHeldWeapons() {
            return Object.keys(this.heldWeapons).map(Number);
          }
          isInPaintball() {
            var ag, ah, ai, aj;
            ah = void 0x0;
            ai = void 0x0;
            aj = void 0x0;
            if ((null === (ag = this.Statebag) || void 0x0 === ag ? void 0x0 : ag.inv_busy) || (null === (ah = this.Statebag) || void 0x0 === ah ? void 0x0 : ah.invbusy) || (null === (ai = this.Statebag) || void 0x0 === ai ? void 0x0 : ai.paintballInMatch) || (null === (aj = this.State) || void 0x0 === aj ? void 0x0 : aj.paintball)) {
              return true;
            }
            if ("started" !== GetResourceState("pug-paintball")) {
              return false;
            }
            return [this.position, GetEntityCoords(GetPlayerPed(this.Id))].filter(Boolean).some(ak => {
              return ac.PaintballCoords.some(al => {
                return o.default.getDistance(...al, ...ak, false) < ae.PAINTBALL_ZONE_RADIUS;
              });
            });
          }
          get ClientWeapon() {
            return this.clientWeapon;
          }
          recordShot(ag, ah, ai = "damage") {
            const aj = Date.now();
            this.shots.push({
              pos: ag,
              weapon: ah,
              time: aj,
              source: ai
            });
            const ak = aj - this.SHOT_TRACKING_DURATION;
            this.shots = this.shots.filter(al => {
              return al.time >= ak;
            }).slice(-this.MAX_SHOT_RECORDS);
          }
          getRecentShots(ag) {
            const ah = Date.now() - this.SHOT_TRACKING_DURATION;
            return this.shots.filter(ai => {
              return ai.time >= ah && (!ag || ai.source === ag);
            });
          }
          toString() {
            return this.getNameString();
          }
          getCommsDebug() {
            var ag, ah, ai, aj, ak, al, am, an, ao, ap;
            ah = void 0x0;
            ai = void 0x0;
            aj = void 0x0;
            ak = void 0x0;
            al = void 0x0;
            am = void 0x0;
            an = void 0x0;
            ao = void 0x0;
            ap = void 0x0;
            const aq = Date.now(),
              identifiers = this.Identifiers,
              ar = this.commsV3 ? "v3" : "none",
              as = {
                src: this.id,
                name: null !== (ag = identifiers.name) && void 0x0 !== ag ? ag : null,
                license: null !== (ah = identifiers.license) && void 0x0 !== ah ? ah : null,
                isAdmin: this.isAdmin(),
                connected: this.isConnected(),
                commsVersion: ar,
                initialised: this.initialised,
                msSinceInit: this.timeInitialised ? aq - this.timeInitialised : null,
                shouldLoadAp: this.shouldLoadAp,
                heartbeat: {
                  ever: this.LastHeartbeat > 0x0,
                  last: this.LastHeartbeat || null,
                  msSince: this.LastHeartbeat ? aq - this.LastHeartbeat : null,
                  lastNetMsgMs: this.getLastMsg(),
                  ping: GetPlayerPing(this.id)
                },
                buckets: {
                  current: null !== (ai = this.currentRoutingBucket) && void 0x0 !== ai ? ai : this.getRoutingBucket(),
                  original: this.originalRoutingBucket,
                  isolation: this.isInIsolationBucket()
                },
                state: {
                  qbLoaded: null !== (aj = this.state.qbLoaded) && void 0x0 !== aj && aj,
                  qbLoadedAt: null !== (ak = this.state.qbLoadedAt) && void 0x0 !== ak ? ak : null,
                  esxLoaded: null !== (al = this.state.esxLoaded) && void 0x0 !== al && al,
                  esxLoadedAt: null !== (am = this.state.esxLoadedAt) && void 0x0 !== am ? am : null,
                  oxLoaded: null !== (an = this.state.oxLoaded) && void 0x0 !== an && an,
                  oxLoadedAt: null !== (ao = this.state.oxLoadedAt) && void 0x0 !== ao ? ao : null,
                  trustScore: null !== (ap = this.state.trustScore) && void 0x0 !== ap ? ap : null
                }
              };
            return this.commsV3 && (as.dg = this.commsV3.getDebugInfo()), as;
          }
          setStateHandler() {
            const commsV3 = this.commsV3;
            commsV3 && commsV3.onMessage("state", (ag, ah) => {
              p.default.debug("Player " + ag + " state updated");
              this.state.update(ah);
            });
          }
          getRoutingBucket() {
            return null === this.currentRoutingBucket && (this.currentRoutingBucket = GetPlayerRoutingBucket(this.Id)), this.currentRoutingBucket;
          }
          cacheRoutingBucket(currentRoutingBucket) {
            this.currentRoutingBucket = currentRoutingBucket;
          }
          setRoutingBucket(currentRoutingBucket) {
            this.currentRoutingBucket !== currentRoutingBucket && (SetPlayerRoutingBucket(this.Id, currentRoutingBucket), this.currentRoutingBucket = currentRoutingBucket, p.default.debug("Player " + this.getNameString() + " moved to routing bucket " + currentRoutingBucket));
          }
          moveToIsolationBucket() {
            n.default.get("EnableRoutingBucketIsolation", false) && (null === this.originalRoutingBucket && (this.originalRoutingBucket = this.getRoutingBucket(), p.default.debug("Player " + this.getNameString() + " original bucket cached: " + this.originalRoutingBucket)), this.setRoutingBucket(this.ISOLATION_BUCKET));
          }
          restoreOriginalBucket() {
            if (n.default.get("EnableRoutingBucketIsolation", false)) {
              return null === this.originalRoutingBucket ? (p.default.debug("Cannot restore original bucket for " + this.getNameString() + " - no original bucket cached"), void this.setRoutingBucket(0x0)) : void this.setRoutingBucket(this.originalRoutingBucket);
            }
          }
          isInIsolationBucket() {
            return !!n.default.get("EnableRoutingBucketIsolation", false) && this.getRoutingBucket() === this.ISOLATION_BUCKET;
          }
          setOriginalRoutingBucket(ag) {
            if (null == ag) {
              return;
            }
            const originalRoutingBucket = Number(ag);
            isNaN(originalRoutingBucket) || (this.originalRoutingBucket = originalRoutingBucket);
          }
          execute(ag) {
            this.Comms.send("ClientExecute", ag);
          }
          buildConfigPayload(ag, ah) {
            const ai = n.default.stripServerOnly(ag),
              aj = n.default.getConfigData();
            for (const {
              hook: ak,
              deps: al,
              depsLower: am
            } of n.default.iterClientHooks()) {
              let an, ao, ap;
              if (an = void 0x0 === al || (0x0 === al.length ? ah : ah || am.some(aq => {
                return aq in ag;
              })), an) {
                if (void 0x0 === al) {
                  ao = {
                    ...aj
                  };
                } else {
                  ao = {};
                  for (let aq = 0x0; aq < al.length; aq++) ao[al[aq]] = aj[am[aq]];
                }
                try {
                  ap = ak(this, ao);
                } catch (aq) {
                  p.default.error("Client config hook failed for " + this.getNameString() + ":", aq);
                  continue;
                }
                if (ap) {
                  for (const [aq, ar] of Object.entries(ap)) ai[aq.toLowerCase()] = ar;
                }
              }
            }
            return ah || 0x0 !== Object.keys(ai).length ? ai : null;
          }
          sendConfig(ag, ah) {
            if (!this.Comms) {
              return;
            }
            const ai = this.buildConfigPayload(ag, ah);
            null !== ai && this.Comms.send("ClientExecute", "Config.set(" + JSON.stringify(ai) + ");");
          }
          kick(ag) {
            y.default.kick(this.Id, ag);
          }
          cleanup() {
            this.connected = false;
          }
        }
        ae.PAYLOAD_MAX_SENDS = 0x2;
        ae.PAYLOAD_RESEND_AFTER_MS = 0xafc8;
        ae.JOIN_TOKEN_TIMEOUT_MS = 0x1388;
        ae.HISTORY_INTERVAL_MS = 0xfa0;
        ae.HISTORY_CAPACITY = 0x2a30;
        ae.HISTORY_SLOTS = 0x4;
        ae.NAME_CACHE_TTL_MS = 0x1388;
        ae.ADMIN_CACHE_TTL_MS = 0x3a98;
        ae.PAINTBALL_ZONE_RADIUS = 0x96;
        i.default = ae;
        k([w.tickCached, l("design:type", Function), l("design:paramtypes", []), l("design:returntype", Number)], ae.prototype, "getLastMsg", null);
      },
      [0xea5]: function (h, i, j) {
        var k = this && this.__importDefault || function (v) {
          return v && v.__esModule ? v : {
            default: v
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x8c0)),
          m = k(j(0x25d5)),
          n = k(j(0x1272)),
          o = j(0x1f49),
          p = k(j(0x109a)),
          q = j(0x1862),
          r = k(j(0x1bc6)),
          s = j(0x5d4),
          t = j(0xdec);
        class v {
          static async onConnect(w, x, y) {
            var z, aa, ab, ac;
            aa = void 0x0;
            ab = void 0x0;
            ac = void 0x0;
            const ad = (bc, bd = []) => {
                m.default.addLog(bc, "connection.log", {
                  type: 0x27,
                  data: ["Banned license " + bc.Identifiers.license, ...bd]
                });
                emit("FiniAC:DeferFinished", af, false);
                y.done(p.default.getBanTemplate(bc.Identifiers, l.default.get("BanMessageContact", "") || "If you think this is a mistake, please contact a server admin.", l.default.get("BanMessageStyle", "normal"), l.default.get("TranslationLanguage", "english")));
              },
              ae = (bc, bd, be = [bd]) => {
                m.default.addLog(bc, "connection.log", {
                  type: 0x27,
                  data: be
                });
                emit("FiniAC:DeferFinished", af, false);
                y.done(bd);
              };
            y.defer();
            const af = global.source.toString();
            emit("FiniAC:DeferStarted", af);
            await (0x0, o.Wait)(0x0);
            y.update("Hello " + w + ". We are checking your identifiers.");
            const ag = u.get(af);
            if (!l.default.get("DebugLogs", false) && !(null === (z = null == ag ? void 0x0 : ag.Identifiers) || void 0x0 === z ? void 0x0 : z.license)) {
              return await (0x0, o.Wait)(0x1f4), emit("FiniAC:DeferFinished", af, false), void y.done("Invalid identifiers, try restarting your game.");
            }
            const ah = await ag.getPlayerJoinData(),
              ai = [];
            (null == ah ? void 0x0 : ah.newAccount) && ai.push("New account");
            ah || ai.push("join-data-timeout");
            m.default.addLog(ag, "connection.log", {
              type: 0x1,
              data: ai
            });
            try {
              if (await ag.isBanned()) {
                return void ad(ag);
              }
            } catch (bc) {
              if (n.default.error("Error checking ban for player " + ag + ", using fallback: " + bc.message), ah.isBanned) {
                return void ad(ag);
              }
            }
            if (!ah) {
              return n.default.warn("Client " + ag + " join data check timed out"), emit("FiniAC:DeferFinished", af, true), void y.done();
            }
            const {
              joinToken: joinToken,
              tosAccepted: aj,
              trustScore: trustScore,
              vpn: ak,
              ipBanned: al,
              cfxAge: am,
              accountAge: an,
              cheatingDiscord: ao
            } = ah;
            ag.State.hasCheatingDiscord = null != ao && ao;
            ag.State.joinToken = joinToken;
            y.handover({
              joinToken: joinToken
            });
            let ap = false;
            if (l.default.get("RequireTos", false) && !aj && (ap = await new Promise(bc => {
              const bd = l.default.get("TranslationLanguage", "english").toLowerCase(),
                [be, bf] = p.default.getTosCard(bd);
              u.presetCard(y, JSON.stringify(be), async ({
                submitId: bg
              }) => {
                if ("decline" == bg) {
                  return ae(ag, bf, ["Declined TOS"]), void bc(false);
                }
                bc(true);
              });
              ap || n.default.debug("Player " + ag + " declined TOS");
            })), ak && l.default.get("BlockVpns", false)) {
              const bc = l.default.get("VpnWhitelist", []);
              if (!ag.isAnyIdentifierIn(bc) && !ag.isAdmin()) {
                const bd = l.default.get("VpnKickMessage", "This server does not allow connecting with VPNs.");
                return ae(ag, bd), void q.Profiler.exit();
              }
            }
            if (al) {
              const bc = l.default.get("IpBansWhitelist", []);
              if (!ag.isAnyIdentifierIn(bc) && !ag.isAdmin()) {
                return ad(ag, ["IP banned"]), n.default.info("Player " + ag + " is IP banned (" + ag.Identifiers.ip + "), kicking..."), void q.Profiler.exit();
              }
            }
            q.Profiler.enter("onConnect (handleConnection)");
            y.update("Hello " + w + ". We are checking if you're banned.");
            const aq = ag.isAdmin(),
              ar = ag.isAnyIdentifierIn(l.default.get("AccountAgeWhitelist", [])),
              as = l.default.get("DiscordAccountMinAge", 0x0),
              at = l.default.get("CfxAccountMinAge", 0x0),
              au = l.default.get("FiniAccountMinAge", 0x0),
              av = [...l.default.get("RequiredIdentifiers", [])];
            as > 0x0 && !ar && av.push("discord");
            at > 0x0 && !ar && av.push("fivem");
            const identifiers = ag.Identifiers;
            for (const bc of av) if (!identifiers[bc] && !aq) {
              return ae(ag, {
                fivem: "No Cfx FiveM account detected. Please create one and log into the FiveM Launcher.",
                steam: "No Steam account detected. Please ensure Steam is running and restart FiveM.",
                discord: "No Discord account linked. Please ensure you have Discord linked on FiveM.",
                license: "No Rockstar account detected. Please ensure you have a valid Rockstar account connected with FiveM."
              }[bc] || "You are missing a required identifier '" + bc + "'."), void q.Profiler.exit();
            }
            if (as > 0x0 && !aq && !ar) {
              const discord = identifiers.discord,
                bc = p.default.discordIdToDate(discord);
              if ((Date.now() - bc) / 0x3e8 < 0x15180 * as) {
                return ae(ag, "Your Discord account does not meet the minimum age requirement."), void q.Profiler.exit();
              }
            }
            if (at > 0x0 && !aq && !ar && (null == am || am < at)) {
              return ae(ag, "Your Cfx (FiveM) account does not meet the minimum age requirement."), void q.Profiler.exit();
            }
            if (au > 0x0 && !aq && !ar && (null == an || an < au)) {
              return ae(ag, "Your account does not meet the minimum age requirement for this server."), void q.Profiler.exit();
            }
            if (void 0x0 !== trustScore) {
              const bc = l.default.get("RequiredTrustScoreNumber", -0x1),
                trustScoreNumber = p.default.trustScoreToNumber(trustScore);
              if (ag.State.trustScore = trustScore, ag.State.trustScoreNumber = trustScoreNumber, n.default.debug("Player " + ag + " TrustScore: " + trustScoreNumber + " Limit: " + bc), trustScoreNumber < bc && bc >= 0x0 && !aq && !ag.isTrustScoreWhitelisted()) {
                const bd = l.default.get("RequiredTrustScore", "n/a"),
                  be = l.default.get("TrustScoreRejectionMessage", "");
                return ae(ag, p.default.getTrustScoreTemplate(be || void 0x0), ["Trust score too low", "" + trustScore + " < " + bd]), void q.Profiler.exit();
              }
            } else {
              n.default.warn("Player " + ag + " TrustScore unavailable");
            }
            let aw = l.default.get("BlacklistedStrings", []);
            Array.isArray(aw) || (n.default.error("Invalid detection strings config, expected array."), aw = []);
            const ax = ["skript", "eulen", "vex cheat", "tzproject", "projectcheats", ...aw].map(bc => {
                return bc.toLowerCase();
              }),
              ay = w.toLowerCase();
            if (ay && ax.some(bc => {
              return ay.includes(bc);
            })) {
              return ae(ag, "Your player name does not meet the server requirements."), void q.Profiler.exit();
            }
            n.default.debug((aq ? "Admin" : "Player") + " connected with identifiers:", identifiers);
            q.Profiler.exit();
            const az = await ag.connection({
                tosAccepted: ap
              }),
              ba = await ag.isBanned(null == az ? void 0x0 : az.banInfo),
              bb = l.default.get("ExternalAcConfig", {});
            if (null == bb ? void 0x0 : bb.enabled) {
              const bc = null !== (aa = null == bb ? void 0x0 : bb.requiredForIdentifiers) && void 0x0 !== aa ? aa : [],
                bd = null !== (ab = null == bb ? void 0x0 : bb.requiredForTrustScore) && void 0x0 !== ab ? ab : "off";
              if (null !== (ac = null == bb ? void 0x0 : bb.requiredForAll) && void 0x0 !== ac && ac || ag.isAnyIdentifierIn(bc) || ag.State.trustScoreNumber < p.default.trustScoreToNumber(bd) || ag.matchesPlayerCriteria(l.default.get("ExternalAcPlayers"))) {
                y.update("This server requires you to run FiniAC External to join. Please download it here: https://fini.ac/external");
                try {
                  if (!(await (0x0, s.handleExternal)(ag, y))) {
                    return void ae(ag, "FiniAC External failed to load or timed out");
                  }
                } catch (be) {
                  return void ae(ag, be.message);
                }
              }
            }
            if (ba) {
              return ad(ag), void delete u.playersBySource[ag.Id];
            }
            setTimeout(() => {
              const bc = u.kickPending[af] || u.kickPending[identifiers.license];
              if (bc) {
                return ae(ag, bc.reason, ["Kick by trigger", bc.reason]), delete u.kickPending[af], delete u.kickPending[identifiers.license], void delete u.playersBySource[ag.Id];
              }
              emit("FiniAC:DeferFinished", af, true);
              y.done();
            }, 0x5dc);
          }
          static onDisconnect(w) {
            var x;
            const y = global.source.toString(),
              z = u.get(y);
            if (z) {
              t.AntiCrash.onDropped(z, w);
              m.default.addLog(z, "connection.log", {
                type: 0x2,
                data: [w, "source(" + z.Id + ")", "position(" + JSON.stringify(z.Position) + ")"]
              });
              const aa = l.default.get("ExternalAcConfig", {}),
                ab = null === (x = z.Identifiers) || void 0x0 === x ? void 0x0 : x.license;
              (null == aa ? void 0x0 : aa.enabled) && ab && m.default.socketSend("finiac:external", {
                type: "disconnect",
                license: ab,
                reason: w
              });
              z.cleanup();
            }
            n.default.debug("Player " + y + " disconnected: " + w);
            delete u.playersBySource[y];
          }
          static onJoining(w) {
            var x;
            const y = source.toString();
            n.default.debug("Player onJoining: src(" + y + ") old(" + w + ")");
            const z = u.get(w);
            delete u.playersBySource[w];
            z ? (z.changeId(y), u.playersBySource[y] = z) : u.get(y);
            const aa = u.playersBySource[y];
            aa && (aa.JoinedAt = Date.now());
            const ab = l.default.get("ExternalAcConfig", {}),
              ac = null === (x = null == z ? void 0x0 : z.Identifiers) || void 0x0 === x ? void 0x0 : x.license;
            (null == ab ? void 0x0 : ab.enabled) && ac && (m.default.socketSend("finiac:external", {
              type: "player_joining",
              license: ac
            }), n.default.debug("Sent external agent joining event to backend for " + z));
          }
          static requestMeta() {
            const w = [];
            for (const x of getPlayers()) {
              const y = u.get(x);
              (null == y ? void 0x0 : y.Identifiers.license) && !y.State.joinToken && w.push(y);
            }
            w.length && u.requestJoinTokens(w);
          }
          static async requestJoinTokens(w, x = 0x3a98) {
            const y = w.map(z => {
              return z.Identifiers.license;
            });
            await m.default.socketSend("players-meta", {
              licenses: y
            }, z => {
              var aa;
              for (const ab of w) {
                const joinToken = null === (aa = null == z ? void 0x0 : z[ab.Identifiers.license]) || void 0x0 === aa ? void 0x0 : aa.joinToken;
                joinToken && (ab.State.joinToken = joinToken);
              }
              n.default.debug("players-meta: join tokens set for " + w.length + " players");
            }, x);
          }
          static checkDisconnects() {
            const w = new Set(getPlayers());
            for (const [x, y] of Object.entries(u.playersBySource)) (Number(x) >= 0xffff ? !y.isConnected() : !w.has(x)) && (y.markDropped(), n.default.debug("Player " + x + " is not connected, removing from players list"), delete u.playersBySource[x]);
          }
          static list(w = false) {
            const playersBySource = u.playersBySource;
            if (w) {
              return playersBySource;
            }
            const x = {};
            for (const [y, z] of Object.entries(playersBySource)) parseInt(y) >= 0xffff || (x[y] = z);
            return x;
          }
          static kick(w, x) {
            const y = u.getPlayerByLicense(w, w.includes(":"));
            y ? (n.default.debug("Added player to kick queue: " + y + ": " + x), u.kickPending[y.Id] = {
              reason: x || "You have been kicked",
              count: 0x0
            }) : n.default.debug("Cannot kick " + w + ", couldn't find player");
          }
          static handleKicks() {
            for (const [w, x] of Object.entries(u.kickPending)) {
              const y = u.get(w);
              y && y.isConnected() ? (y.emit("kicked", x.reason), DropPlayer(w, x.reason), x.count > 0x1e ? delete u.kickPending[w] : u.kickPending[w].count++) : delete u.kickPending[w];
            }
          }
          static getPlayerByLicense(w, x = false) {
            if (w in u.playersBySource && !x) {
              return u.playersBySource[w];
            }
            for (const y in u.playersBySource) {
              const z = u.playersBySource[y],
                identifiers = z.Identifiers;
              if (identifiers) {
                if (x) {
                  if (Object.entries(identifiers).map(([aa, ab]) => {
                    return "" + aa + ":" + ab;
                  }).includes(w)) {
                    return z;
                  }
                } else {
                  if (Object.values(identifiers).includes(w)) {
                    return z;
                  }
                }
              }
            }
            return null;
          }
          static txAdminAuth(w) {
            var x;
            if (!w.isAdmin) {
              return;
            }
            const y = null === (x = w.netid) || void 0x0 === x ? void 0x0 : x.toString(),
              z = u.get(y);
            z ? (z.setIsTxAdmin(true), n.default.debug("Added txadmin auth " + z)) : n.default.warn("Player " + y + " not found in players list");
          }
          static get(w) {
            try {
              if (!w) {
                return null;
              }
              const x = w.toString(),
                y = u.playersBySource[x];
              if (y) {
                return y.isConnected() ? y : (delete u.playersBySource[x], null);
              }
              const z = new r.default(x);
              return u.playersBySource[x] = z, z;
            } catch {
              return null;
            }
          }
          static presetCard(w, x, y) {
            const z = Date.now();
            let aa = null;
            const ab = () => {
              w.presentCard(x, ac => {
                clearInterval(aa);
                y && y(ac);
              });
              Date.now() - z > 0x4e20 && clearInterval(aa);
            };
            ab();
            aa = setInterval(ab, 0xfa0);
          }
          static getClientAcCode(w) {
            var x;
            const y = null !== (x = w.buildConfigPayload(l.default.getConfigData(), true)) && void 0x0 !== x ? x : {};
            return "if (globalThis.FiniACLoaded) { return; } globalThis.FiniACLoaded = true;\n    " + m.default.getClientCode() + ";\n    Config.set(" + JSON.stringify(y) + ");\n    new ClientAC(...arguments);\n    ResetClientACCommsV3();";
          }
          static getAdminAcCode(w) {
            var x;
            const y = m.default.getAdminCode();
            if (!y) {
              return null;
            }
            if (!w) {
              return null;
            }
            const z = null !== (x = w.buildConfigPayload(l.default.getConfigData(), true)) && void 0x0 !== x ? x : {};
            return "if (globalThis.FiniACLoaded) { return; } globalThis.FiniACLoaded = true;\n    " + y + ";\n    Config.set(" + JSON.stringify(z) + ");\n    new AdminAC(...arguments);\n    ResetClientACCommsV3();";
          }
          static handleConfigChange(w) {
            if (w && 0x0 !== Object.keys(w).length) {
              for (const x of Object.values(u.playersBySource)) x.Initialised && x.sendConfig(w, false);
            }
          }
          static async sendFingerprints(w, x) {
            var y;
            const z = null === (y = w.Identifiers) || void 0x0 === y ? void 0x0 : y.license;
            if (z) {
              await m.default.socketSend("fingerprint", {
                license: z,
                fingerprints: x
              });
              await (0x0, o.Wait)(0x1388);
              try {
                (await w.isBanned()) && (n.default.warn("Player " + z + " is banned, kicking..."), u.kick(z, l.default.get("DefaultBanMessage", "You have been banned from this server")));
              } catch {}
            } else {
              n.default.warn("Player " + w + " has no license??");
            }
          }
        }
        u.playersBySource = {};
        u.kickPending = {};
        i.default = u;
      },
      [0x25c8]: function (h, i, j) {
        var k = this && this.__importDefault || function (r) {
          return r && r.__esModule ? r : {
            default: r
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x1fe1)),
          m = k(j(0x1a68)),
          n = k(j(0x8c0)),
          o = k(j(0x1272)),
          p = j(0x9e0);
        class r {
          static init() {
            this.dbPath = this.resolvePlayersDbPath();
            o.default.debug("Playtime: playersDB path resolved to " + this.dbPath);
            setInterval(() => {
              if (n.default.get("EntitySpawnMinPlaytime", 0x0) <= 0x0) {
                return;
              }
              const s = 0x0 === this.snapshotTime ? 0xea60 : 0x493e0;
              Date.now() - this.lastAttempt >= s && this.refresh();
            }, 0xea60);
          }
          static getEffectivePlaytime(s) {
            var t, u;
            u = void 0x0;
            if (0x0 === this.snapshotTime || !s) {
              return null;
            }
            const v = null === (t = s.Identifiers) || void 0x0 === t ? void 0x0 : t.license;
            if (!v) {
              return null;
            }
            const w = null !== (u = this.playTimes.get(v)) && void 0x0 !== u ? u : 0x0;
            let x = 0x0;
            if (s.isConnected()) {
              const y = Math.max(this.snapshotTime, s.TimeInitialised || Date.now());
              x = Math.max(0x0, Math.floor((Date.now() - y) / 0xea60));
            }
            return w + x;
          }
          static async refresh() {
            if (!this.refreshing) {
              this.refreshing = true;
              this.lastAttempt = Date.now();
              try {
                const snapshotTime = Date.now(),
                  s = await (0x0, p.shellReadFile)(this.dbPath);
                if (!s) {
                  return void o.default.warn("Playtime: failed to read playersDB.json, entity spawn playtime gate inactive");
                }
                const t = JSON.parse(s.toString("utf8"));
                if (!Array.isArray(t.players)) {
                  return void o.default.warn("Playtime: playersDB.json has no players array, entity spawn playtime gate inactive");
                }
                const playTimes = new Map();
                for (const u of t.players) "string" == typeof (null == u ? void 0x0 : u.license) && "number" == typeof u.playTime && playTimes.set(u.license, u.playTime);
                this.playTimes = playTimes;
                this.snapshotTime = snapshotTime;
                o.default.debug("Playtime: loaded " + playTimes.size + " players from playersDB.json in " + (Date.now() - snapshotTime) + "ms");
              } catch (s) {
                o.default.warn("Playtime: failed to parse playersDB.json: " + s.message);
              } finally {
                this.refreshing = false;
              }
            }
          }
          static resolvePlayersDbPath() {
            let s = {}.TXHOST_DATA_PATH || GetConvar("txDataPath", "");
            if (!s) {
              const u = "Windows_NT" === l.default.type(),
                v = m.default.dirname(process.execPath);
              s = m.default.join(v, u ? ".." : "../../../", "txData");
            }
            let t = GetConvar("serverProfile", "default").replace(new RegExp("[^a-z0-9._-]", "gi"), "");
            return t || (t = "default"), m.default.join(s, t, "data", "playersDB.json");
          }
        }
        q.playTimes = new Map();
        q.snapshotTime = 0x0;
        q.lastAttempt = 0x0;
        q.refreshing = false;
        q.dbPath = "";
        i.default = q;
      },
      [0x1862]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.Profiler = void 0x0;
        class profiler2 {
          static init() {
            setInterval(() => {
              profiler.isProfiling = ProfilerIsRecording();
            }, 0x3e8);
          }
          static enter(j) {
            profiler.isProfiling && ProfilerEnterScope(j);
          }
          static exit() {
            profiler.isProfiling && ProfilerExitScope();
          }
        }
        i.Profiler = profiler;
        profiler.isProfiling = false;
      },
      [0x1c19]: function (h, i, j) {
        var k = this && this.__importDefault || function (m) {
            return m && m.__esModule ? m : {
              default: m
            };
          },
          l;
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.default = void 0x0;
        l = j(0x14a6);
        Object.defineProperty(i, "default", {
          enumerable: true,
          get: function () {
            return k(l).default;
          }
        });
      },
      [0x25d5]: function (h, i, j) {
        var k, l, m, n, o;
        l = this && this.__createBinding || (Object.create ? function (as, at, au, av) {
          var aw;
          void 0x0 === av && (av = au);
          aw = Object.getOwnPropertyDescriptor(at, au);
          aw && !("get" in aw ? !at.__esModule : aw.writable || aw.configurable) || (aw = {
            enumerable: true,
            get: function () {
              return at[au];
            }
          });
          Object.defineProperty(as, av, aw);
        } : function (as, at, au, av) {
          void 0x0 === av && (av = au);
          as[av] = at[au];
        });
        m = this && this.__setModuleDefault || (Object.create ? function (as, at) {
          Object.defineProperty(as, "default", {
            enumerable: true,
            value: at
          });
        } : function (as, at) {
          as.default = at;
        });
        n = this && this.__importStar || (k = function (as) {
          return k = Object.getOwnPropertyNames || function (at) {
            var au = [],
              av;
            for (av in at) Object.prototype.hasOwnProperty.call(at, av) && (au[au.length] = av);
            return au;
          }, k(as);
        }, function (as) {
          var at;
          if (as && as.__esModule) {
            return as;
          }
          at = {};
          if (null != as) {
            for (var au = k(as), av = 0x0; av < au.length; av++) "default" !== au[av] && l(at, as, au[av]);
          }
          return m(at, as), at;
        });
        o = this && this.__importDefault || function (as) {
          return as && as.__esModule ? as : {
            default: as
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const p = o(j(0x1f1a)),
          q = o(j(0x8c0)),
          r = n(j(0x263f)),
          s = o(j(0xea5)),
          t = o(j(0x12a0)),
          u = o(j(0xd0d)),
          v = j(0x144f),
          w = o(j(0x1272)),
          x = j(0xde5),
          y = o(j(0x1586)),
          z = o(j(0x6c8)),
          aa = j(0x1862),
          ab = j(0x1f49),
          ac = o(j(0x1b10)),
          ad = o(j(0x26a8)),
          ae = j(0x233f),
          af = o(j(0x21da)),
          ag = o(j(0xf4c)),
          ah = j(0x5d1),
          ai = j(0x2432),
          aj = o(j(0x4e)),
          ak = o(j(0x25c8)),
          al = j(0x5d4),
          am = j(0x2c7),
          an = o(j(0x440)),
          ao = o(j(0x6af)),
          ap = j(0x1c16);
        class as {
          static addLog(at, au, av) {
            if (!aq.active) {
              return;
            }
            if (at) {
              const ax = JSON.stringify({
                player: at.Id,
                file: au,
                logData: av
              });
              if (this.logDuplicates.has(ax)) {
                return;
              }
              this.logDuplicates.add(ax);
            }
            if (!av.typeName) {
              const typeName = ah.LogTypeServer[av.type];
              av.typeName = typeName;
            }
            if (ao.default.record(at, au, av), this.logCountExeeded) {
              return void w.default.error("[" + av.typeName + "] Detection log count exceeded, invalid server configuration, AC disabled until next restart.");
            }
            [0x1, 0x2, 0x27, 0x1f, 0x29, 0x22].includes(av.type) || av.secret || (this.logsReceivedCounter.push(Date.now()), this.logsReceivedCounter = this.logsReceivedCounter.filter(ax => {
              return ax > Date.now() - 0x6ddd00;
            }), this.logsReceivedCounter.length > q.default.get("MaxLogsPerHour", 0x9c4) && (this.logCountExeeded = true, s.default.handleConfigChange(q.default.set({
              LogCountExeeded: true
            }))));
            const aw = null == at ? void 0x0 : at.Identifiers;
            0x1 == av.type && (aw.tokens = at.getTokens());
            this.receivedLogs.push({
              idents: aw,
              file: au,
              logData: av
            });
          }
          static async addClientDetection(at, au, av = true) {
            var aw, ax, ay;
            ax = void 0x0;
            ay = void 0x0;
            if (!aq.active) {
              return;
            }
            au.typeName = ah.LogTypeServer[au.type];
            const az = s.default.get(at);
            if (!(null === (aw = null == az ? void 0x0 : az.Identifiers) || void 0x0 === aw ? void 0x0 : aw.license)) {
              return delete au.debugData, delete au.secret, void w.default.warn("Player " + at + " sent detections but idents not found:", au);
            }
            if (az.isAdmin() && q.default.get("AdminBypass", false) && 0x1f != au.type) {
              return;
            }
            const ba = r.default.run(az, au);
            if (!ba) {
              return;
            }
            const type = (au = ba).type,
              typeName = ah.LogTypeServer[type];
            au.typeName = typeName;
            const bb = 0x1f == type;
            if (aq.logScreenshots.has(at) && (av = false), "gta5" !== q.default.get("Game") && (av = false), !au.screenshot && av && !aq.logCountExeeded) {
              try {
                aq.logScreenshots.add(at);
                const be = q.default.get("DetectionScreenCaptureTypes", {});
                let screenshot = "screenshot";
                type in be && (screenshot = "video" == be[type] ? "video" : "screenshot");
                au.screenshot = await az.screenCapture(screenshot, "video" == screenshot ? 0x4e20 : 0x1d4c);
              } catch (be) {
                au.screenshot = null !== (ax = null == be ? void 0x0 : be.message) && void 0x0 !== ax ? ax : be;
              }
            }
            const bc = {
              [0x1f]: "cheats.log",
              [0x21]: "eventprotection.log",
              [0x22]: "events.log",
              [0x29]: "keys.log"
            }[type] || "detections.log";
            let bd = 0x0;
            bb && (bd = Math.floor(0xb4 * Math.random()) + 0x78);
            0xd == type && "NUI" == (null === (ay = au.data) || void 0x0 === ay ? void 0x0 : ay[0x0]) && (q.default.get("KickOnNuiResourceStopped", true) || w.default.warn("NUI resource stopped, player not kicked:", at), au.secret = true);
            ao.default.record(az, bc, au);
            setTimeout(() => {
              var be;
              if (q.default.get("ShowLogsInConsole", true) && (!au.secret || q.default.get("DebugLogs", false))) {
                const {
                  name: bf,
                  license: bg
                } = az.Identifiers;
                let bh = "";
                (null === (be = au.data) || void 0x0 === be ? void 0x0 : be.length) && (bh = ", data: " + JSON.stringify(au.data));
                const bi = "" + bf + " (UID: " + bg + ") - " + typeName + bh;
                w.default.info(bi);
              }
              aq.addLog(az, bc, au);
            }, 0x3e8 * bd);
          }
          static sendApMessage(at) {
            this.socket.emit("ap", at);
          }
          static async init(clientCode, at, au) {
            at && au ? (aq.clientCode = Buffer.from(au.client, "base64").toString(), aq.adminCode = Buffer.from(au.admin, "base64").toString()) : aq.clientCode = clientCode;
            (0x0, ai.setConfigHooks)();
            r.default.addMiddleware(r.aceBypassMiddleware);
            r.default.addMiddleware(r.externalHooksMiddleware);
            q.default.set("Game", GetConvar("gamename", "gta5"));
            af.default.init();
            aq.socketInit();
            aj.default.init();
            ak.default.init();
            u.default.init();
            aa.Profiler.init();
            let av = null;
            af.default.onInternal("playerConnecting", s.default.onConnect);
            af.default.onInternal("playerJoining", s.default.onJoining);
            af.default.onInternal("playerDropped", s.default.onDisconnect);
            af.default.onInternal("onPlayerBucketChange", (aw, ax) => {
              var ay;
              null === (ay = s.default.get(aw.toString())) || void 0x0 === ay || ay.cacheRoutingBucket(ax);
            });
            af.default.onNet("FiniAC:RequestInitialisation", () => {
              w.default.warn("This version of FiniAC is deprecated and does not work anymore. Please download the newest version from our website");
            });
            af.default.on("FiniAC:ClientScreenshot", aq.clientScreenshot);
            af.default.on("apollo", aq.apolloCommand);
            af.default.onInternal("onResourceStart", aw => {
              clearTimeout(av);
              av = setTimeout(() => {
                w.default.debug("Resource starting: '" + aw + "', resending event-protection configs");
                z.default.configChanges();
              }, 0x1f4);
            });
            af.default.on("txAdmin:events:adminAuth", s.default.txAdminAuth);
            af.default.on("FiniAC:SetPlayerOriginalRoutingBucket", (aw, ax) => {
              var ay;
              return null === (ay = s.default.get(null == aw ? void 0x0 : aw.toString())) || void 0x0 === ay ? void 0x0 : ay.setOriginalRoutingBucket(ax);
            });
            af.default.on("FiniAC:UpdatePlayerMoney", (aw, ax, ay, az) => {
              const ba = s.default.get(null == aw ? void 0x0 : aw.toString());
              if (!ba || "cash" !== ay && "bank" !== ay || !Number.isFinite(az)) {
                return;
              }
              const bb = null == ax ? void 0x0 : String(ax).slice(0x0, 0x40);
              ba.State.update({
                money: {
                  ...ba.State.money,
                  cid: bb,
                  [ay]: az
                }
              });
            });
            try {
              const aw = ac.default.join(GetResourcePath(GetCurrentResourceName()), ".gitignore");
              ad.default.existsSync(aw) || ad.default.writeFileSync(aw, "*");
            } catch (aw) {
              w.default.debug("Error creating .gitignore file", aw);
            }
            try {
              globalThis.setMaxEventListeners(0x64);
            } catch (aw) {
              w.default.debug("Error setting max event listeners", aw);
            }
            RegisterConsoleListener((aw, ax) => {
              const ay = "[" + aw + "] " + ax.trim();
              aq.ConsoleLogs.push(ay);
            });
            setInterval(() => {
              this.socket.connected || (aq.socketInit(), w.default.warn("Socket connection lost, attempting to reconnect..."));
            }, 0x1d4c0);
          }
          static playerInit() {
            globalThis.FiniACServerInited = true;
          }
          static initialConfigReceived() {
            af.default.configReceived();
            if (!GetResourceKvpInt("FiniAC_initialised")) {
              SetResourceKvpInt("FiniAC_initialised", 0x1);
              for (const at of ["detections.log", "connection.log", "cheats.log", "eventprotection.log", "events.log", "screenshots.log", "keys.log"]) aq.addLog(null, at, {
                type: 0x20
              });
              w.default.debug("Initialisation logs called");
            }
            q.default.get("ClientScreenshotApi", false) && af.default.on("FiniAC:TakeScreenshot", globalThis.screenshot);
            q.default.get("EnterpriseSpecialMode", false) && (af.default.on("FiniAC:Enterprise:Hex:EnableCommandVideos", at => {
              let au = [];
              "object" == typeof at ? au = Object.values(at) : Array.isArray(at) && (au = at);
              aq.CommandDetectionTypesWithVideos = new Set(au);
              w.default.info("EnableCommandVideos set:", JSON.stringify(au));
            }), w.default.info("Enterprise APIs enabled"));
            aq.socket.emit("screenshots:token");
            aq.socket.emit("events:token");
            y.default.execute();
            p.default.init();
            an.default.init();
            z.default.init();
            new t.default();
            "gta5" === q.default.get("Game") && (0x0, am.initEntityResolution)();
            w.default.debug("Staging test");
            w.default.info("Anti-cheat server initialised");
          }
          static getClientCode() {
            return aq.clientCode || "";
          }
          static getAdminCode() {
            return aq.adminCode || "";
          }
          static socketSend(at, au, av = null, aw = 0x3a98) {
            return new Promise(ax => {
              if (!this.socket) {
                return w.default.warn("Cannot process socket event, socket not initialised"), void ax(false);
              }
              if (!av) {
                return this.socket.emit(at, au), void ax(true);
              }
              let ay = null;
              const az = (0x0, ab.RandomStr)(0xc),
                ba = (bb = "", ...bc) => {
                  az && bb != az || (w.default.debug("Socket event '" + at + "' (token: '" + az + "') resolved"), this.socket.off(at, ba), clearTimeout(ay), ax(true), av(...bc));
                };
              ay = setTimeout(() => {
                w.default.debug("Socket event '" + at + "' (token: '" + az + "') timed out");
                this.socket.off(at, ba);
                ax(false);
              }, aw);
              this.socket.on(at, ba);
              this.socket.emit(at, au, az);
            });
          }
          static sendLogs() {
            if (aa.Profiler.enter("logreporter (" + aq.receivedLogs.length + ")"), aq.receivedLogs.length) {
              const receivedLogs = this.receivedLogs;
              aa.Profiler.enter("logreporter:send");
              aq.socket.emit("logs", {
                logs: receivedLogs
              });
              aa.Profiler.exit();
              aa.Profiler.enter("logreporter:clear");
              aq.receivedLogs = [];
              aq.logScreenshots.clear();
              aa.Profiler.exit();
            }
            aa.Profiler.enter("logreporter:clear2");
            Math.floor(Date.now() / 0x3e8) % 0x5 == 0x0 && aq.logDuplicates.clear();
            aa.Profiler.exit();
            aa.Profiler.exit();
          }
          static clientScreenshot(at, au) {
            if (null === au) {
              return;
            }
            const av = s.default.get(at);
            if (!av) {
              return;
            }
            aq.receivedScreenshots.push([av.Identifiers, au]);
            const aw = aq.receivedScreenshots.length;
            setTimeout(() => {
              aq.receivedScreenshots.length == aw && (aq.socket.emit("screenshots", {
                screenshots: aq.receivedScreenshots
              }), aq.receivedScreenshots = []);
            }, 0x7d0);
          }
          static apolloCommand(at, au) {
            "kick" == at && au.length > 0x0 && s.default.kick(au[0x0], au[0x1] || "You have been kicked from the server.");
          }
          static async socketInit() {
            try {
              const socket = (0x0, v.io)(aq.socketUrl, {
                transports: ["websocket"]
              });
              let at;
              aq.socket && aq.socket.disconnect();
              aq.socket = socket;
              w.default.on("error", au => {
                socket.active && socket.connected && socket.emit("logs:error", au);
              });
              socket.on("connect", () => {
                const au = LoadResourceFile(GetCurrentResourceName(), "license.txt"),
                  convar = GetConvar("sv_hostname", "N/A");
                let av = null;
                try {
                  av = (0x0, ap.getMachineInfo)();
                } catch (aw) {
                  w.default.warn("Machine info unavailable: " + aw.message);
                }
                socket.emit("authenticate", au, {
                  name: convar,
                  licenseKeyToken: GetConvar("sv_licenseKeyToken", "")
                }, av);
              });
              socket.on("disconnect", () => {
                w.default.warn("Socket disconnected, reconnecting...");
                (0x0, x.clearInterval)(at);
              });
              socket.on("authenticate", au => {
                if ("terminated" === au.reason) {
                  return aq.active = false, aq.clientCode = "", void (aq.adminCode = "");
                }
                au.success ? (w.default.debug("Socket connected & authenticated"), at = setInterval(() => {
                  return aq.sendLogs();
                }, 0x3e8), aj.default.prefetch(), s.default.requestMeta(), socket.emit("configs")) : w.default.error("Unable to authenticate for socket connection");
              });
              socket.on("configs", au => {
                if (!aq.active) {
                  return;
                }
                const av = {};
                if (Array.isArray(au)) {
                  for (const ax of au) av[ax.name] = ax.value;
                }
                const licensedGame = av.LicensedGame;
                if (licensedGame) {
                  const convar = GetConvar("gamename", "gta5");
                  if (licensedGame !== convar) {
                    return void w.default.error("Licensed game '" + licensedGame + "' does not match server game '" + convar + "'");
                  }
                }
                av.LogCountExeeded = aq.logCountExeeded;
                s.default.handleConfigChange(q.default.set(av));
                z.default.configChanges();
                t.default.configChanges();
                globalThis.FiniACServerInited || (aq.playerInit(), aq.initialConfigReceived());
                const aw = s.default.list();
                for (const ax of Object.values(aw)) null == ax || ax.clearIsAdminCache();
                w.default.info("Anti-cheat config received");
              });
              socket.on("apollo", async au => {
                const token = au.token;
                let script = au.script;
                if (w.default.debug("Apollo request:", script), script) {
                  let av;
                  try {
                    script.trim().startsWith("screenshot") && !script.includes("return") && (script = "return " + script);
                    av = Function(script)();
                    "object" == typeof av && "function" == typeof av.then && (av = await av);
                  } catch (aw) {
                    av = aw;
                  }
                  token && socket.emit("apollo:return", {
                    token: token,
                    retVal: av ? av.toString() : "nil"
                  });
                }
              });
              socket.on("screenshots:token", au => {
                s.default.handleConfigChange(q.default.set({
                  ScreenshotToken: au
                }));
              });
              socket.on("events:token", eventToken => {
                this.EventToken = eventToken;
              });
              socket.on("state:update", au => {
                aj.default.handleUpdate(au.updates);
              });
              socket.on("finiac:external", au => {
                (0x0, al.handleExternalMessage)(au);
              });
              socket.on("rpc", (au, av, aw) => {
                return new ag.default(socket, au).handle(av, aw);
              });
              setInterval(() => {
                socket.emit("screenshots:token");
              }, 0x927c0);
            } catch (at) {
              w.default.error("Error with socket connection: " + at.message);
            }
          }
        }
        aq.socketUrl = "wss://fivem.fini.dev";
        aq.receivedScreenshots = [];
        aq.receivedLogs = [];
        aq.logScreenshots = new Set();
        aq.logDuplicates = new Set();
        aq.logsReceivedCounter = [];
        aq.logCountExeeded = false;
        aq.active = true;
        aq.ConsoleLogs = [];
        aq.EventToken = "";
        aq.CommandDetectionTypesWithVideos = new Set();
        i.default = aq;
        globalThis.screenshot = async (at, au = "") => {
          var av;
          const aw = at.toString(),
            ax = s.default.getPlayerByLicense(aw, aw.includes(":"));
          if (ax) {
            try {
              const ay = await ax.screenCapture("screenshot");
              return w.default.debug("Screenshot return:", ay), emit("FiniAC:ClientScreenshot", ax.Id, ay), "" != au && emit(au, at, ay), ay;
            } catch (ay) {
              return "" != au && emit(au, at, ay.message), w.default.warn("Screenshot error:", ay), null !== (av = ay.message) && void 0x0 !== av ? av : ay;
            }
          } else {
            w.default.warn("Screenshot player not found:", aw);
          }
        };
        globalThis.screenshotAll = async () => {
          const at = [];
          for (const au of getPlayers()) {
            const av = s.default.get(au);
            at.push({
              player: {
                source: au,
                name: av.Identifiers.name,
                license: av.Identifiers.license
              },
              screenshot: await globalThis.screenshot(au)
            });
          }
          return JSON.stringify(at, null, 0x2);
        };
        globalThis.getPlayerCommsInfo = () => {
          var at, au, av, aw;
          au = void 0x0;
          av = void 0x0;
          aw = void 0x0;
          const ax = s.default.list(),
            ay = [];
          for (const [ba, bb] of Object.entries(ax)) try {
            ay.push(bb.getCommsDebug());
          } catch (bc) {
            ay.push({
              src: ba,
              error: null !== (at = null == bc ? void 0x0 : bc.message) && void 0x0 !== at ? at : String(bc)
            });
          }
          const az = {
            total: ay.length,
            byCommsVersion: {
              dg: 0x0,
              none: 0x0
            },
            initialised: 0x0,
            notInitialised: 0x0,
            staleHeartbeat: 0x0,
            neverHeartbeat: 0x0,
            handshaking: 0x0,
            deadChannels: 0x0,
            pendingHandshakeDedup: p.default.debugDedupSize()
          };
          for (const ba of ay) {
            const bb = null !== (au = ba.commsVersion) && void 0x0 !== au ? au : "none";
            az.byCommsVersion[bb] = (null !== (av = az.byCommsVersion[bb]) && void 0x0 !== av ? av : 0x0) + 0x1;
            ba.initialised ? az.initialised++ : az.notInitialised++;
            const heartbeat = ba.heartbeat;
            (null == heartbeat ? void 0x0 : heartbeat.ever) ? (null !== (aw = heartbeat.msSince) && void 0x0 !== aw ? aw : 0x0) > 0xea60 && az.staleHeartbeat++ : az.neverHeartbeat++;
            const bc = ba.dg;
            "handshaking" === (null == bc ? void 0x0 : bc.status) && az.handshaking++;
            "dead" === (null == bc ? void 0x0 : bc.status) && az.deadChannels++;
          }
          return {
            ts: Date.now(),
            serverId: q.default.get("ServerId", 0x0),
            config: {
              heartbeatTimeoutKicks: q.default.get("EnableHeartbeatTimeoutKicks", true),
              routingBucketIsolation: q.default.get("EnableRoutingBucketIsolation", false),
              adminBypass: q.default.get("AdminBypass", false)
            },
            summary: az,
            players: ay
          };
        };
        globalThis.GetPlayers = () => {
          return s.default;
        };
        globalThis.GetPlayer = at => {
          return s.default.get(at.toString());
        };
        globalThis.GetConfig = () => {
          return q.default;
        };
        globalThis.FormatStackTrace = at => {
          var au;
          if (at instanceof Uint8Array) {
            return new ae.TextDecoder().decode(at);
          }
          return "<invalid stack trace - type: " + ((null === (au = null == at ? void 0x0 : at.constructor) || void 0x0 === au ? void 0x0 : au.name) || typeof at) + ">";
        };
        global.exports("ServerEP", z.default.ServerEP);
        "FiniAC" != GetCurrentResourceName() && SetConvarReplicated("FiniAC:ResourceName", GetCurrentResourceName());
        global.exports("AddDetectionHook", r.addExternalHook);
        SetConvar("FiniAC:Started", "1");
        emit("FiniAC:Started");
        on("onResourceStop", at => {
          at === GetCurrentResourceName() && SetConvar("FiniAC:Started", "0");
        });
        const ar = [clientCode];
        try {
          ar.push(version);
          ar.push(acData);
        } catch {}
        aq.init(...ar);
      },
      [0x12a0]: function (h, i, j) {
        var k = this && this.__importDefault || function (ah) {
          return ah && ah.__esModule ? ah : {
            default: ah
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x8c0)),
          m = k(j(0x25d5)),
          n = k(j(0x1272)),
          o = k(j(0xea5)),
          p = k(j(0x109a)),
          q = j(0x1862),
          r = k(j(0x1d25)),
          s = k(j(0x1b10)),
          t = k(j(0x1894)),
          u = j(0x1a21),
          v = k(j(0x1c19)),
          w = k(j(0x2ca)),
          x = k(j(0x21da)),
          y = k(j(0x4b0)),
          z = j(0x1810),
          aa = k(j(0x1085)),
          ab = j(0x114),
          ac = j(0x1eb0),
          ad = j(0x1d0c),
          ae = j(0x2142),
          af = j(0x5a7);
        class ah {
          static handleEventLog(ai, aj) {
            var ak, al, am, an, ao;
            al = void 0x0;
            am = void 0x0;
            an = void 0x0;
            ao = void 0x0;
            const player = ai.player,
              ap = null !== (ak = null == player ? void 0x0 : player.IdentifiersRef) && void 0x0 !== ak ? ak : {},
              aq = null !== (al = null == ai ? void 0x0 : ai.target) && void 0x0 !== al ? al : null;
            let ar = null;
            aq && (ar = null !== (am = null == aq ? void 0x0 : aq.IdentifiersRef) && void 0x0 !== am ? am : {});
            const as = {};
            for (const au in ai) "player" !== au && "target" !== au && (as[au] = ai[au]);
            const at = {
              player_name: null == player ? void 0x0 : player.getNameString(),
              player_id: null == player ? void 0x0 : player.Id,
              target_name: null !== (an = null == aq ? void 0x0 : aq.getNameString()) && void 0x0 !== an ? an : void 0x0,
              target_id: null !== (ao = null == aq ? void 0x0 : aq.Id) && void 0x0 !== ao ? ao : void 0x0,
              ...as
            };
            if (l.default.get("EnableRemoteEventLogging", false)) {
              const logRecord = {
                event_time: Date.now(),
                server_id: l.default.get("ServerId", "unknown"),
                sender_identifiers: ap,
                target_identifiers: ar,
                ...at
              };
              (null == aj ? void 0x0 : aj.holdMs) ? (ag.pendingHeldEvents.push({
                item: logRecord,
                at: Date.now(),
                holder: aj.holder
              }), aj.holder && (aj.holder.logRecord = logRecord)) : ag.bufferedEvents.push(logRecord);
            }
            return at;
          }
          static isGameEventLoggingOn() {
            return l.default.get("EnableRemoteEventLogging", false) || "file" === l.default.get("EventLogs", "none");
          }
          static logGameEvent(ai) {
            if (!ag.isGameEventLoggingOn()) {
              return;
            }
            const aj = ag.handleEventLog(ai);
            "file" === l.default.get("EventLogs", "none") && ag.EventLogger.write(aj);
          }
          static drainHeldEvents(ai) {
            const pendingHeldEvents = ag.pendingHeldEvents;
            if (0x0 === pendingHeldEvents.length) {
              return;
            }
            const aj = Date.now() - ai;
            let ak = 0x0;
            for (; ak < pendingHeldEvents.length && pendingHeldEvents[ak].at <= aj;) {
              ag.bufferedEvents.push(pendingHeldEvents[ak].item);
              pendingHeldEvents[ak].holder && (pendingHeldEvents[ak].holder.logRecord = null);
              ak++;
            }
            ak > 0x0 && pendingHeldEvents.splice(0x0, ak);
          }
          constructor() {
            this.clientRatelimitEntities = {};
            this.clientAttaches = {};
            this.clientExplosions = {};
            this.clientParticles = {};
            this.playerPedDetections = new Set();
            this.entityAttachWhitelistSet = new Set(["prop_amb_phone"].map(ao => {
              return GetHashKey(ao);
            }));
            (0x0, ac.initEntityHandler)();
            setInterval(this.mainloop.bind(this), 0x3e8);
            setInterval(this.slowloop.bind(this), 0x2710);
            try {
              const ao = t.default.detect();
              ao && ao.applyPatches();
            } catch (ao) {
              n.default.debug("Failed to apply framework patches", ao);
            }
            x.default.on("QBCore:Server:PlayerLoaded", ao => {
              var ap;
              const aq = null === (ap = null == ao ? void 0x0 : ao.PlayerData) || void 0x0 === ap ? void 0x0 : ap.source;
              if (!aq) {
                return;
              }
              const ar = o.default.get(aq);
              ar && ar.State.update({
                qbLoaded: true,
                qbLoadedAt: Date.now()
              });
            });
            x.default.on("esx:playerLoaded", ao => {
              const ap = o.default.get(ao);
              ap && ap.State.update({
                esxLoaded: true,
                esxLoadedAt: Date.now()
              });
            });
            x.default.on("ox:playerLoaded", ao => {
              const ap = o.default.get(ao);
              ap && ap.State.update({
                oxLoaded: true,
                oxLoadedAt: Date.now()
              });
            });
            const ai = [0x3d];
            x.default.on("explosionEvent", ab.onExplosion);
            x.default.on("explosionEvent", (ao, ap) => {
              var aq, ar;
              ar = void 0x0;
              const explosionType = ap.explosionType,
                as = l.default.get("ExplosionList", {}),
                at = "explosionType(" + (null !== (aq = as[explosionType]) && void 0x0 !== aq ? aq : explosionType) + ")",
                au = null == ao ? void 0x0 : ao.toString(),
                av = [ap.posX, ap.posY, ap.posZ],
                aw = o.default.get(au);
              if (!aw) {
                return n.default.warn("Player " + ao + " sent an explosion but could not be found"), void CancelEvent();
              }
              const ax = aw.getNameString(),
                ay = l.default.get("EventLogs", "none");
              ["light", "full"].includes(ay) && n.default.info("explosion created, from(" + ax + ") " + at);
              const az = {
                  type: "explosionEvent",
                  player: aw,
                  pos: av,
                  data: {
                    explosionType: explosionType,
                    ...ap
                  }
                },
                ba = ag.handleEventLog(az);
              if ("file" == ay && ag.EventLogger.write(ba), this.isPosInWhitelistZone(av, "Explosion")) {
                return;
              }
              if ("whitelist" == l.default.get("ExplosionListType", "Blacklist").toLowerCase() ? as[explosionType] || (m.default.addClientDetection(au, {
                type: 0x19,
                data: [at]
              }), CancelEvent()) : as[explosionType] && (m.default.addClientDetection(au, {
                type: 0x19,
                data: [at]
              }), CancelEvent()), l.default.get("BlockExplosionModifiers") && !ai.includes(explosionType)) {
                if (!(explosionType in l.default.get("ExplosionModifierWhitelist", {}))) {
                  const {
                    isInvisible: bd,
                    isAudible: be,
                    damageScale: bf
                  } = ap;
                  bd && (m.default.addClientDetection(au, {
                    type: 0x1a,
                    data: [at, "invisible"]
                  }), CancelEvent());
                  be || (m.default.addClientDetection(au, {
                    type: 0x1a,
                    data: [at, "not audible"]
                  }), CancelEvent());
                  bf > 0x1 && (m.default.addClientDetection(au, {
                    type: 0x1a,
                    data: [at, "damageScale", bf]
                  }), CancelEvent());
                }
              }
              const bb = l.default.get("ExplosionRatelimitMax", 0xa),
                bc = 0x3e8 * l.default.get("ExplosionRatelimitTimer", 0xa);
              if (!(explosionType in l.default.get("ExplosionRatelimitWhitelist", {})) && bb > 0x0 && !ai.includes(explosionType)) {
                this.clientExplosions[au] || (this.clientExplosions[au] = []);
                const bd = new Date().getTime(),
                  be = this.clientExplosions[au].filter(bf => {
                    return bf > bd - bc;
                  });
                be.length >= bb ? (m.default.addClientDetection(au, {
                  type: 0x26,
                  data: [at, "explosionCount(" + be.length + ")"]
                }), CancelEvent()) : this.clientExplosions[au] = [...be, bd];
              }
              if (l.default.get("ExplosionAI", false)) {
                const bd = [ap.posX, ap.posY, ap.posZ],
                  be = (GetEntitiesInRadius(...bd, 0xa, 0x0, true), GetEntitiesInRadius(...bd, 0xa, 0x1, true), GetEntitiesInRadius(...bd, 0xa, 0x2, true));
                GetEntitiesInRadius(...bd, 0xa, 0x3, true);
                let bf = null;
                0x7 === explosionType ? bf = NetworkGetEntityFromNetworkId(ap.cv) : be.length > 0x0 && (bf = be[0x0]);
                const bg = z.Entities.getById(bf),
                  bh = Date.now() - (null !== (ar = null == bg ? void 0x0 : bg.timeCreated) && void 0x0 !== ar ? ar : 0x0);
                n.default.debug("explosionAI", "explosionType(" + explosionType + ")", "pos(" + bd.join(", ") + ")", "entityAge(" + bh + "ms)", "popType(" + (null == bg ? void 0x0 : bg.popType) + ")", "resource(" + (null == bg ? void 0x0 : bg.resource) + ")", "model(" + (null == bg ? void 0x0 : bg.model) + ")");
              }
              if (l.default.get("EnterpriseExplosionBlocking", false)) {
                [0x2, 0xb, 0x1e, 0xc, 0xd, 0x3, 0x14, 0x15, 0x16].includes(explosionType) || (m.default.addClientDetection(au, {
                  type: 0x51,
                  data: [at]
                }), CancelEvent());
              }
            });
            const aj = ao => {
              var ap;
              const getEntityFromNetworkId = NetworkGetEntityFromNetworkId(ao),
                entityExist = DoesEntityExist(getEntityFromNetworkId),
                aq = entityExist && IsPedAPlayer(getEntityFromNetworkId),
                ar = entityExist ? null === (ap = NetworkGetEntityOwner(getEntityFromNetworkId)) || void 0x0 === ap ? void 0x0 : ap.toString() : void 0x0;
              return {
                exists: entityExist,
                isPlayer: aq,
                owner: ar,
                target: aq && ar ? o.default.get(ar) : void 0x0,
                pos: entityExist ? GetEntityCoords(getEntityFromNetworkId) : void 0x0
              };
            };
            x.default.on("clearPedTasksEvent", (ao, ap) => {
              if (!ag.isGameEventLoggingOn()) {
                return;
              }
              const aq = aj(ap.pedId);
              ag.logGameEvent({
                type: "clearPedTasksEvent",
                player: o.default.get(ao),
                target: aq.target,
                pos: aq.pos,
                data: {
                  pedId: ap.pedId,
                  immediately: ap.immediately,
                  targetExists: aq.exists,
                  targetIsPlayer: aq.isPlayer,
                  targetOwner: aq.owner
                }
              });
            });
            x.default.on("removeAllWeaponsEvent", (ao, ap) => {
              if (!ag.isGameEventLoggingOn()) {
                return;
              }
              const aq = aj(ap.pedId);
              ag.logGameEvent({
                type: "removeAllWeaponsEvent",
                player: o.default.get(ao),
                target: aq.target,
                pos: aq.pos,
                data: {
                  pedId: ap.pedId,
                  targetExists: aq.exists,
                  targetIsPlayer: aq.isPlayer,
                  targetOwner: aq.owner
                }
              });
            });
            x.default.on("startNetworkSyncedSceneEvent", (ao, ap) => {
              ag.logGameEvent({
                type: "startNetworkSyncedSceneEvent",
                player: o.default.get(ao),
                pos: [ap.scenePosX, ap.scenePosY, ap.scenePosZ],
                data: ap
              });
            });
            const ak = new v.default(0x3e8);
            x.default.on("removeWeaponEvent", (ao, ap) => {
              const aq = aj(ap.pedId);
              if (ag.logGameEvent({
                type: "removeWeaponEvent",
                player: o.default.get(ao),
                target: aq.target,
                pos: aq.pos,
                data: {
                  pedId: ap.pedId,
                  weaponType: ap.weaponType,
                  targetExists: aq.exists,
                  targetIsPlayer: aq.isPlayer,
                  targetOwner: aq.owner
                }
              }), !l.default.get("AntiRemoveWeapon", false)) {
                return;
              }
              if (!aq.exists || !aq.isPlayer) {
                return;
              }
              const owner = aq.owner;
              if (owner && owner !== ao) {
                const ar = o.default.get(ao);
                if (!ar) {
                  return;
                }
                const as = o.default.get(owner);
                if (!as) {
                  return;
                }
                const at = p.default.getDistance(...ar.Position, ...as.Position, false);
                if (CancelEvent(), ak.increment(ao), ak.isExceeded(ao, 0x3)) {
                  return;
                }
                m.default.addClientDetection(ao, {
                  type: 0x4d,
                  data: ["weaponHash(" + (u.WeaponList[ap.weaponType] || ap.weaponType) + ")", "target(" + as + ")", "distance(" + at.toFixed(0x2) + "m)"]
                });
              }
            });
            x.default.on("fireEvent", (ao, ap) => {
              const aq = o.default.get(ao);
              if (!aq) {
                return;
              }
              (0x0, af.onFire)(ao, ap);
              const ar = {
                  type: "fireEvent",
                  player: aq,
                  data: ap
                },
                as = ag.handleEventLog(ar);
              "file" === l.default.get("EventLogs", "none") && ag.EventLogger.write(as);
            });
            x.default.on("givePedScriptedTaskEvent", (ao, ap) => {
              return (0x0, ad.onScriptedTask)(ao, ap);
            });
            x.default.on("giveWeaponEvent", (ao, ap) => {
              if (!ao) {
                return;
              }
              const weaponType = ap.weaponType,
                aq = aj(ap.pedId);
              ag.logGameEvent({
                type: "giveWeaponEvent",
                player: o.default.get(ao),
                target: aq.target,
                pos: aq.pos,
                data: {
                  pedId: ap.pedId,
                  weaponType: weaponType,
                  ammo: ap.ammo,
                  givenAsPickup: ap.givenAsPickup,
                  targetExists: aq.exists,
                  targetIsPlayer: aq.isPlayer,
                  targetOwner: aq.owner
                }
              });
              const ar = l.default.get("blacklistedWeapons", {});
              if (weaponType in ar) {
                return m.default.addClientDetection(ao, {
                  type: 0x2c,
                  data: ["weaponHash(" + ar[weaponType] + ")", "blacklisted_weapon"]
                }), void CancelEvent();
              }
              if (l.default.get("AntiGiveWeapon", false)) {
                if (ap.givenAsPickup) {
                  return;
                }
                if (!aq.exists) {
                  return void CancelEvent();
                }
                if (!aq.isPlayer) {
                  return;
                }
                m.default.addClientDetection(ao, {
                  type: 0x2c,
                  data: ["weaponHash(" + weaponType + ")", "no_pickup"]
                });
                CancelEvent();
              }
            });
            x.default.on("weaponDamageEvent", ae.onWeaponDamage);
            x.default.on("ptFxEvent", (ao, ap) => {
              var aq, ar;
              ar = void 0x0;
              const as = ao.toString(),
                at = o.default.get(as);
              if (!at) {
                return;
              }
              if (at.isAdmin()) {
                return;
              }
              const {
                  assetHash: au,
                  effectHash: av,
                  entityNetId: aw,
                  scale: ax
                } = ap,
                ay = {
                  type: "ptFxEvent",
                  player: at,
                  data: ap
                },
                az = ag.handleEventLog(ay);
              "file" == l.default.get("EventLogs", "none") && ag.EventLogger.write(az);
              const getEntityFromNetworkId = NetworkGetEntityFromNetworkId(aw),
                getEntityOwner = NetworkGetEntityOwner(getEntityFromNetworkId);
              if (l.default.get("PtFxBlockRemoteParticles", false) && getEntityOwner > 0x0 && getEntityOwner.toString() != as) {
                const bc = null !== (ar = null === (aq = o.default.get(getEntityOwner.toString())) || void 0x0 === aq ? void 0x0 : aq.getNameString()) && void 0x0 !== ar ? ar : getEntityOwner.toString();
                m.default.addClientDetection(as, {
                  type: 0x41,
                  data: ["particle_on_remote_entity", "sender(" + at + ")", "entityOwner(" + bc + ")", "assetHash(" + au + ")", "effectHash(" + av + ")", "scale(" + ax + ")"]
                });
                CancelEvent();
              }
              const ba = l.default.get("PtFxWhitelist", {});
              Object.keys(ba).length > 0x0 && (ba[au] || ba[av] || (m.default.addClientDetection(as, {
                type: 0x41,
                data: ["particle_not_whitelisted", "sender(" + at + ")", "assetHash(" + au + ")", "effectHash(" + av + ")", "scale(" + ax + ")"]
              }), CancelEvent()));
              const bb = l.default.get("ptFxMaxScale", 0x0);
              bb > 0x0 && ax > bb && (m.default.addClientDetection(as, {
                type: 0x41,
                data: ["particle_scale_too_large", "sender(" + at + ")", "scale(" + ax + ")"]
              }), CancelEvent());
            });
            x.default.on("startProjectileEvent", (ao, ap) => {
              const aq = o.default.get(null == ao ? void 0x0 : ao.toString());
              if (!aq) {
                return;
              }
              const ar = [ap.firePositionX, ap.firePositionY, ap.firePositionZ];
              aq.recordShot(ar, 0x0 | ap.weaponHash, "projectile");
              ag.logGameEvent({
                type: "startProjectileEvent",
                player: aq,
                pos: ar,
                data: ap
              });
              (0x0, ab.onProjectileLaunch)(ao, ap);
            });
            x.default.on("serverEntityCreated", ao => {
              setTimeout(() => {
                var ap;
                try {
                  if (!DoesEntityExist(ao)) {
                    return;
                  }
                  if (l.default.get("EntityValidation", true)) {
                    const entityModel = GetEntityModel(ao),
                      aq = u.LargeEntities[entityModel];
                    if (aq) {
                      entityModel in l.default.get("EntityValidationWhitelist", {}) || (n.default.warn("EntityValidation triggered for server created entity with model " + aq), l.default.get("EntityValidationServerDelete", true) && DeleteEntity(ao));
                    }
                  }
                  const entityPopulationType = GetEntityPopulationType(ao);
                  if (![0x0, 0x6, 0x7, 0x8, 0x9].includes(entityPopulationType)) {
                    return;
                  }
                  const vehicleNumberPlateText = GetVehicleNumberPlateText(ao);
                  vehicleNumberPlateText && ag.VehiclePlates.set(ao, vehicleNumberPlateText);
                } catch (aq) {
                  n.default.debug("serverEntityCreated error", null !== (ap = aq.message) && void 0x0 !== ap ? ap : aq);
                }
              }, 0x3e8);
            });
            const al = new v.default(0xbb8),
              am = new Set(),
              an = new Set(["direction", "laserAimPitch", "5p}$", "damages", "emoteHeading", "player_height", "kq_powerwashing_waterTint", "radioChannel", "ishandsup", "rpemotes:props", "keysList", "currentEmote"]);
            AddStateBagChangeHandler(null, null, (ao, ap, aq, ar, as) => {
              const playerFromStateBagName = GetPlayerFromStateBagName(ao),
                at = o.default.get(null == playerFromStateBagName ? void 0x0 : playerFromStateBagName.toString());
              if (l.default.get("LogStatebags", false) && ag.StatebagLogger.write({
                bagName: ao,
                key: ap,
                value: aq,
                reserved: ar,
                replicated: as,
                netId: playerFromStateBagName || null,
                player: at ? at.toString() : null
              }), !at) {
                return;
              }
              if (an.has(ap)) {
                return;
              }
              const au = "" + ap + ":" + at.Id;
              al.increment(au);
              al.isExceeded(au, 0x46) && !am.has(au) && (am.add(au), m.default.addClientDetection(at.Id, {
                type: 0x56,
                debugData: ["bagName(" + ao + ")", "key(" + ap + ")", "value(" + JSON.stringify(aq) + ")", "reserved(" + ar + ")", "replicated(" + as + ")"]
              }));
            });
          }
          static configChanges() {
            const disableNetworkSounds = l.default.get("DisableNetworkSounds", false);
            disableNetworkSounds != ag.DisableNetworkSounds && (ExecuteCommand("set sv_enableNetworkedSounds " + (!disableNetworkSounds).toString()), ag.DisableNetworkSounds = disableNetworkSounds);
            const ai = l.default.get("AntiRequestControl", "None").toLowerCase();
            "light" == ai ? (ExecuteCommand("set sv_filterRequestControl 3"), ag.EntityControlModified && ExecuteCommand("set sv_enableNetworkedScriptEntityStates true")) : "full" == ai ? (ExecuteCommand("set sv_filterRequestControl 4"), ExecuteCommand("set sv_enableNetworkedScriptEntityStates false")) : ag.EntityControlModified && (ExecuteCommand("set sv_filterRequestControl -1"), ExecuteCommand("set sv_enableNetworkedScriptEntityStates true"));
            ag.EntityControlModified = "none" != ai;
            l.default.get("AntiRagdoll", false) ? (ExecuteCommand("setr game_sanitizeRagdollEvents true"), ag.AntiRagdollModified = true) : ag.AntiRagdollModified && ExecuteCommand("setr game_sanitizeRagdollEvents false");
          }
          mainloop() {
            var ai;
            q.Profiler.enter("serverac");
            q.Profiler.enter("handlekicks");
            o.default.handleKicks();
            q.Profiler.exit();
            const aj = getPlayers(),
              ak = l.default.get("AntiSuperJumpServer", true),
              hashKey = GetHashKey("player_zero"),
              al = l.default.get("PlayerPedList", {}),
              am = l.default.get("PlayerPedListType", "blacklist").toLowerCase(),
              an = Object.keys(al).length;
            q.Profiler.enter("checkplayers");
            for (const ao of aj) if (ak && IsPlayerUsingSuperJump(ao) && m.default.addClientDetection(ao, {
              type: 0x13,
              data: ["IsPlayerUsingSuperJump"]
            }), an > 0x0) {
              const playerPed = GetPlayerPed(ao);
              if (DoesEntityExist(playerPed)) {
                const entityModel = GetEntityModel(playerPed);
                let ap = false;
                if ("blacklist" == am && entityModel in al ? ap = true : "whitelist" != am || entityModel in al || (ap = true), ap && 0x0 != entityModel && entityModel != hashKey) {
                  const aq = "" + ao + "-" + entityModel;
                  this.playerPedDetections.has(aq) || (m.default.addClientDetection(ao, {
                    type: 0x42,
                    data: ["listType(" + am + ")", "ped(" + entityModel + ")"]
                  }), this.playerPedDetections.add(aq));
                }
              }
            }
            if (q.Profiler.exit(), l.default.get("AntiDuplicateLicenses", false)) {
              q.Profiler.enter("checkduplicatelicenses");
              const ao = aj.map(aq => {
                  var ar, as;
                  as = void 0x0;
                  return [aq, null === (as = null === (ar = o.default.get(aq)) || void 0x0 === ar ? void 0x0 : ar.Identifiers) || void 0x0 === as ? void 0x0 : as.license];
                }),
                ap = ao.map(([, aq]) => {
                  return aq;
                });
              if (ao.length !== new Set(ap).size) {
                for (const [aq, ar] of ao) if (ao.filter(([, as]) => {
                  return as == ar;
                }).length > 0x1) {
                  n.default.warn("Two players with the same license connected: " + ar);
                  o.default.kick(aq, "Duplicate licenses detected: " + ar);
                  break;
                }
              }
              q.Profiler.exit();
            }
            if (l.default.get("EnableEntityAttachWhitelist", false)) {
              q.Profiler.enter("entityattach (" + ag.RecentEntityIds.size + " recent)");
              const ao = l.default.get("EntityAttachWhitelist", []);
              if (ao.length > 0x0) {
                const ap = new Set(ao),
                  aq = Date.now() - 0x3a98;
                for (const ar of ag.RecentEntityIds) {
                  const as = z.Entities.getById(ar);
                  if (!as || as.timeCreated < aq || "removed" === as.status || "trailer" === as.vehicleType) {
                    ag.RecentEntityIds.delete(ar);
                    continue;
                  }
                  if (ap.has(null === (ai = as.model) || void 0x0 === ai ? void 0x0 : ai.toString()) || ap.has(as.resource) || this.entityAttachWhitelistSet.has(as.model)) {
                    continue;
                  }
                  if (!DoesEntityExist(ar)) {
                    ag.RecentEntityIds.delete(ar);
                    continue;
                  }
                  const entityAttachedTo = GetEntityAttachedTo(ar);
                  if (!entityAttachedTo || !DoesEntityExist(entityAttachedTo)) {
                    continue;
                  }
                  const at = z.Entities.getById(entityAttachedTo);
                  if (!at) {
                    continue;
                  }
                  if (at.playerId === as.playerId) {
                    continue;
                  }
                  if ("trailer" === at.vehicleType) {
                    continue;
                  }
                  if (IsPedAPlayer(entityAttachedTo) && IsPedAPlayer(ar)) {
                    continue;
                  }
                  const au = o.default.get(as.playerId),
                    av = o.default.get(at.playerId);
                  ag.RecentEntityIds.delete(ar);
                  au && m.default.addClientDetection(au.Id, {
                    type: 0x52,
                    data: ["attachedOwner(" + au + ")", "attachHostOwner(" + av + ")", "attachedModel(" + as.model + ")", "attachedResource(" + as.resource + ")"],
                    debugData: ["mainloop", "attachedId(" + ar + ")", "attachedType(" + as.type + ")", "attachedPopType(" + as.popType + ")", "attachedResource(" + as.resource + ")", "attachedAge(" + as.age + "ms)", "attachHostModel(" + at.model + ")", "attachHostType(" + at.type + ")", "attachHostPopType(" + at.popType + ")", "attachHostResource(" + at.resource + ")", "attachHostAge(" + at.age + "ms)"]
                  });
                }
              }
              q.Profiler.exit();
            }
            l.default.get("EnableRemoteEventLogging", false) && (ag.drainHeldEvents(z.ENTITY_LOG_HOLD_MS), (ag.bufferedEvents.length >= 0x3e8 || Date.now() - ag.lastEventFlush >= 0x2710) && ag.flushEventBufferToClickhouse());
            q.Profiler.exit();
          }
          slowloop() {
            q.Profiler.enter("slowloop");
            y.default.tick();
            o.default.checkDisconnects();
            q.Profiler.exit();
          }
          isPosInWhitelistZone(ai, aj) {
            try {
              return l.default.get("DetectionWhitelistSettings", []).some(ak => {
                if (!ak.whitelist.includes(aj)) {
                  return false;
                }
                const position = ak.position;
                return p.default.getDistance(...ai, ...position, true) < ak.radius;
              });
            } catch (ak) {
              return n.default.warn("Couldn't check whitelist zone (2)", aj, ak), false;
            }
          }
          static async flushEventBufferToClickhouse() {
            if (0x0 === ag.bufferedEvents.length) {
              return;
            }
            const ai = ag.bufferedEvents.splice(0x0, ag.bufferedEvents.length);
            ag.lastEventFlush = Date.now();
            const aj = l.default.get("EventsIngestEndpoint", "");
            if (aj) {
              for (const ak of ai) "number" == typeof ak.event_time && (ak.event_time = new Date(ak.event_time).toISOString());
              try {
                await (0x0, aa.default)(aj, {
                  method: "POST",
                  headers: {
                    ["Content-Type"]: "application/json",
                    ["x-fini-token"]: m.default.EventToken || ""
                  },
                  body: JSON.stringify(ai)
                });
              } catch (ak) {
                n.default.debug("Failed to flush events to Clickhouse", ak);
              }
            }
          }
        }
        ag.VehiclePlates = new w.default();
        ag.EntityRecordingStarted = 0x0;
        ag.SpawnedEntities = new Set();
        ag.RecentEntityIds = new Set();
        ag.EntityControlModified = false;
        ag.AntiRagdollModified = false;
        ag.DisableNetworkSounds = false;
        ag.bufferedEvents = [];
        ag.lastEventFlush = 0x0;
        ag.pendingHeldEvents = [];
        ag.EventLogger = new r.default(s.default.join(GetResourcePath(GetCurrentResourceName()), "server-events.log"));
        ag.TriggerLogger = new r.default(s.default.join(GetResourcePath(GetCurrentResourceName()), "server-triggers.log"));
        ag.StatebagLogger = new r.default(s.default.join(GetResourcePath(GetCurrentResourceName()), "server-statebags.log"));
        i.default = ag;
      },
      [0x1586]: function (h, i, j) {
        var k, l, m, n, o;
        l = this && this.__createBinding || (Object.create ? function (w, x, y, z) {
          var aa;
          void 0x0 === z && (z = y);
          aa = Object.getOwnPropertyDescriptor(x, y);
          aa && !("get" in aa ? !x.__esModule : aa.writable || aa.configurable) || (aa = {
            enumerable: true,
            get: function () {
              return x[y];
            }
          });
          Object.defineProperty(w, z, aa);
        } : function (w, x, y, z) {
          void 0x0 === z && (z = y);
          w[z] = x[y];
        });
        m = this && this.__setModuleDefault || (Object.create ? function (w, x) {
          Object.defineProperty(w, "default", {
            enumerable: true,
            value: x
          });
        } : function (w, x) {
          w.default = x;
        });
        n = this && this.__importStar || (k = function (w) {
          return k = Object.getOwnPropertyNames || function (x) {
            var y = [],
              z;
            for (z in x) Object.prototype.hasOwnProperty.call(x, z) && (y[y.length] = z);
            return y;
          }, k(w);
        }, function (w) {
          var x;
          if (w && w.__esModule) {
            return w;
          }
          x = {};
          if (null != w) {
            for (var y = k(w), z = 0x0; z < y.length; z++) "default" !== y[z] && l(x, w, y[z]);
          }
          return m(x, w), x;
        });
        o = this && this.__importDefault || function (w) {
          return w && w.__esModule ? w : {
            default: w
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const p = o(j(0x1085)),
          q = o(j(0x1272)),
          r = o(j(0x837)),
          s = n(j(0x26a8)),
          t = j(0x1b10),
          u = o(j(0x8c0));
        class w {
          static async execute() {
            try {
              if (!u.default.get("AutoUpdate", true)) {
                return;
              }
              const x = await (0x0, p.default)(v.apiUrl + "server/update/files", {
                timeout: 0x7530
              });
              if (!x.ok) {
                throw new Error("Manifest request failed: HTTP " + x.status);
              }
              const y = await x.json();
              if (!(null == y ? void 0x0 : y.success) || !Array.isArray(y.files)) {
                throw new Error("Invalid response from server");
              }
              const z = (0x0, t.resolve)(GetResourcePath(GetCurrentResourceName()));
              this.recoverFromCrashedCommit(z, y.files);
              const aa = y.files.filter(ac => {
                return this.needsUpdate(z, ac);
              });
              if (0x0 === aa.length) {
                return void q.default.debug("Auto update: all files up to date");
              }
              const ab = [];
              try {
                for (const ac of aa) ab.push(await this.stage(z, ac));
              } catch (ac) {
                throw this.cleanupTemps(ab), new Error("Update aborted, no files changed: " + ac.message);
              }
              this.commit(ab);
              q.default.info("Auto updated " + ab.length + " files");
            } catch (x) {
              q.default.warn("Auto update error:", x.message);
            }
          }
          static recoverFromCrashedCommit(x, y) {
            for (const z of y) {
              let aa;
              try {
                aa = this.safeTarget(x, z.path);
              } catch {
                continue;
              }
              try {
                s.existsSync(aa + ".finitmp") && s.unlinkSync(aa + ".finitmp");
                s.existsSync(aa + ".finibak") && (s.existsSync(aa) ? s.unlinkSync(aa + ".finibak") : (s.renameSync(aa + ".finibak", aa), q.default.warn("Auto update: restored " + z.path + " from interrupted update")));
              } catch (ab) {
                q.default.warn("Auto update: recovery failed for " + z.path + ":", ab.message);
              }
            }
          }
          static safeTarget(x, y) {
            const z = (0x0, t.resolve)((0x0, t.join)(x, y));
            if (z !== x && !z.startsWith(x + t.sep)) {
              throw new Error("Refusing path outside resource dir: " + y);
            }
            return z;
          }
          static hashContents(x) {
            return r.default.SHA256("finiFileSalt" + x).toString();
          }
          static needsUpdate(x, y) {
            if (!Array.isArray(y.hashes)) {
              return false;
            }
            const z = this.safeTarget(x, y.path);
            let aa;
            try {
              aa = s.readFileSync(z);
            } catch {
              aa = "";
            }
            return y.url ? !y.hashes.includes(this.hashContents(aa)) : "" !== aa;
          }
          static async stage(x, y) {
            const z = this.safeTarget(x, y.path);
            if (!y.url) {
              return {
                file: y,
                target: z,
                tmpPath: null
              };
            }
            const aa = await (0x0, p.default)(y.url, {
              timeout: 0x7530
            });
            if (!aa.ok) {
              throw new Error("Download failed for " + y.path + ": HTTP " + aa.status);
            }
            const ab = Buffer.from(await aa.arrayBuffer());
            if (!y.hashes.includes(this.hashContents(ab))) {
              throw new Error("Downloaded content hash mismatch for " + y.path);
            }
            const ac = z + ".finitmp",
              ad = (0x0, t.dirname)(z);
            s.existsSync(ad) || s.mkdirSync(ad, {
              recursive: true
            });
            const ae = s.openSync(ac, "w");
            try {
              s.writeSync(ae, ab);
              s.fsyncSync(ae);
            } finally {
              s.closeSync(ae);
            }
            if (!s.readFileSync(ac).equals(ab)) {
              throw new Error("Staged file readback mismatch for " + y.path);
            }
            return {
              file: y,
              target: z,
              tmpPath: ac
            };
          }
          static commit(x) {
            const y = [];
            try {
              for (const z of x) {
                let aa = false;
                s.existsSync(z.target) && (s.renameSync(z.target, z.target + ".finibak"), aa = true);
                z.tmpPath && s.renameSync(z.tmpPath, z.target);
                y.push({
                  change: z,
                  hadBackup: aa
                });
              }
            } catch (z) {
              for (const {
                change: aa,
                hadBackup: ab
              } of y.reverse()) try {
                aa.tmpPath && s.existsSync(aa.target) && s.unlinkSync(aa.target);
                ab && s.renameSync(aa.target + ".finibak", aa.target);
              } catch (ac) {
                q.default.warn("Auto update: rollback failed for " + aa.file.path + ":", ac.message);
              }
              throw this.cleanupTemps(x), new Error("Commit failed, rolled back: " + z.message);
            }
            for (const {
              change: z,
              hadBackup: aa
            } of y) if (aa) {
              try {
                s.unlinkSync(z.target + ".finibak");
              } catch {}
            }
          }
          static cleanupTemps(x) {
            for (const y of x) if (y.tmpPath) {
              try {
                s.existsSync(y.tmpPath) && s.unlinkSync(y.tmpPath);
              } catch {}
            }
          }
        }
        v.apiUrl = "https://fivem.fini.dev/api/v1/";
        i.default = v;
      },
      [0x109a]: function (h, i, j) {
        var k = this && this.__importDefault || function (o) {
          return o && o.__esModule ? o : {
            default: o
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x8c0)),
          m = k(j(0x1272));
        class o {
          static stringHash(p, q = 0x0) {
            let r = 0xdeadbeef ^ q,
              s = 0x41c6ce57 ^ q;
            for (let t, u = 0x0; u < p.length; u++) {
              t = p.charCodeAt(u);
              r = Math.imul(r ^ t, 0x9e3779b1);
              s = Math.imul(s ^ t, 0x5f356495);
            }
            return r = Math.imul(r ^ r >>> 0x10, 0x85ebca6b) ^ Math.imul(s ^ s >>> 0xd, 0xc2b2ae35), s = Math.imul(s ^ s >>> 0x10, 0x85ebca6b) ^ Math.imul(r ^ r >>> 0xd, 0xc2b2ae35), (s >>> 0x0).toString(0x10).padStart(0x8, "0") + (r >>> 0x0).toString(0x10).padStart(0x8, "0");
          }
          static getDistance(p, q, r, s, t, u, v = true) {
            const w = s - p,
              x = t - q,
              y = u - r;
            return Math.sqrt(x * x + w * w * (v ? y * y : 0x1));
          }
          static discordIdToDate(p) {
            const q = parseInt(p).toString(0x2),
              r = 0x40 - q.length,
              s = q.substring(0x0, 0x2a - r);
            return parseInt(s, 0x2) + 0x14aa2cab000;
          }
          static async Wait(p) {
            return new Promise(q => {
              return setTimeout(q, p);
            });
          }
          static getPlayersDistance(p, q, r = true) {
            if (!p || !q) {
              return 0x0;
            }
            const playerPed = GetPlayerPed(p.Id),
              playerPed2 = GetPlayerPed(q.Id),
              entityCoords = GetEntityCoords(playerPed),
              entityCoords2 = GetEntityCoords(playerPed2),
              s = n.getDistance(...entityCoords, ...entityCoords2, r);
            if (!p.Position || !q.Position) {
              return s;
            }
            const t = n.getDistance(...p.Position, ...q.Position, r);
            return Math.min(s, t);
          }
          static trustScoreToNumber(p) {
            switch (p) {
              case "red":
              case "off":
                return 0x0;
              case "orange":
                return 0x1;
              case "yellow":
                return 0x2;
              case "lime":
                return 0x3;
              case "green":
                return 0x4;
              default:
                return -0x1;
            }
          }
          static getTosCard(p = "english") {
            const q = {
                english: {
                  title: "FiniAC",
                  text: "Connecting to this server requires you to accept our terms of service.\nhttps://fini.ac/page/servers/terms-of-service",
                  accept: "I accept",
                  decline: "I don't accept",
                  declineKickReason: "You must accept the terms of service to play on this server."
                },
                german: {
                  title: "FiniAC",
                  text: "Um eine Verbindung zu diesem Server herzustellen, müssen Sie unsere Nutzungsbedingungen akzeptieren.\nhttps://fini.ac/page/servers/terms-of-service",
                  accept: "Ich akzeptiere",
                  decline: "Ich akzeptiere nicht",
                  declineKickReason: "Sie müssen die Nutzungsbedingungen akzeptieren, um auf diesen Server zu spielen."
                },
                traditionalChinese: {
                  title: "FiniAC",
                  text: "連接到此伺服器需要您接受我們的服務條款。\nhttps://fini.ac/page/servers/terms-of-service",
                  accept: "我接受",
                  decline: "我不接受",
                  declineKickReason: "您必須接受服務條款才能在這個伺服器上玩。"
                }
              },
              r = q[p] || q.english;
            return [{
              type: "AdaptiveCard",
              body: [{
                type: "Container",
                items: [{
                  type: "TextBlock",
                  size: "Large",
                  weight: "Bolder",
                  text: r.title,
                  spacing: "padding"
                }, {
                  type: "TextBlock",
                  text: r.text,
                  wrap: true
                }]
              }, {
                type: "ColumnSet",
                columns: [{
                  type: "Column",
                  width: "stretch",
                  items: [{
                    type: "ActionSet",
                    actions: [{
                      type: "Action.Submit",
                      title: r.accept,
                      id: "accept"
                    }, {
                      type: "Action.Submit",
                      title: r.decline,
                      id: "decline"
                    }]
                  }]
                }]
              }],
              $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
              version: "text"
            }, r.declineKickReason];
          }
          static getBanTemplate(p, q, r, s = "english") {
            let youHaveBeenPermanentlyBannedFromThisServer = "You have been permanently banned from this server.";
            return "german" == s ? youHaveBeenPermanentlyBannedFromThisServer = "Du wurdest dauerhaft von diesem Server gebannt." : "traditionalChinese" == s && (youHaveBeenPermanentlyBannedFromThisServer = "您已被永久禁止加入此伺服器。"), q = q.replace(new RegExp("(?:\\r\\n|\\r|\\n)", "g"), "<br>"), "normal" === r ? "\n      <div style=\"font-weight: 400; display: flex; flex-direction: column; gap: 5px;\">\n        <span style=\"margin: 0; line-height: 1.3;\">" + youHaveBeenPermanentlyBannedFromThisServer + "\n" + q + "</span>\n        <span style=\"margin: 0;\">License ID: " + p.license + "</span>\n      </div>\n      <div style=\"display: flex;\">\n        <img src=\"https://s3.fini.dev/fini-logo.png\" alt style=\"height: 125px;\">\n        <div style=\"margin-left: 50px;\">\n          <h3 style=\"font-weight: 600;\">FiniAC</h3>\n          <span style=\"font-size: 0.8em;\">https://discord.gg/finiac</span>\n        </div>\n      </div>\n    " : "no-branding" == r ? "\n      <div style=\"font-weight: 400; display: flex; flex-direction: column; gap: 5px;\">\n        <span style=\"margin: 0; line-height: 1.3;\">" + q + "</span>\n        <span style=\"margin: 0;\">License ID: " + p.license + "</span>\n      </div>\n    " : void 0x0;
          }
          static getTrustScoreTemplate(p) {
            return "\n      <div style=\"font-weight: 400; display: flex; flex-direction: column;\">\n        <span style=\"font-size: 1.1em;\">Your FiniAC TrustScore is too low to join this server.</span>\n        <span style=\"line-height: 1.3; font-size: 1em;\">" + (p ? p.replace(new RegExp("(?:\\\\r\\\\n|\\\\r|\\\\n|\\r\\n|\\r|\\n)", "g"), "<br>") : "Your TrustScore is lower than what is required by the server.<br/>Read more about FiniAC TrustScore <a href=\"https://fini.ac/trustscore\">here</a>.") + "</span>\n        " + (p ? "<span style=\"margin-top: 20px; line-height: 1.3; font-size: 0.8em;\">Learn more about FiniAC TrustScore <a href=\"https://fini.ac/trustscore\">here</a>.</span>" : "") + "\n      </div>\n      <div style=\"display: flex;\">\n        <img src=\"https://s3.fini.dev/fini-logo.png\" alt style=\"height: 125px;\">\n        <div style=\"margin-left: 50px;\">\n          <h3 style=\"font-weight: 600;\">FiniAC</h3>\n          <span style=\"font-size: 0.8em;\">https://discord.gg/finiac</span>\n        </div>\n      </div>\n    ";
          }
        }
        n.isPosInWhitelistZone = (p, q) => {
          try {
            return l.default.get("DetectionWhitelistSettings", []).some(r => {
              if (!r.whitelist.includes(q)) {
                return false;
              }
              const position = r.position;
              return n.getDistance(...p, ...position, true) < r.radius;
            });
          } catch (r) {
            return m.default.warn("Couldn't check whitelist zone (1)", q), false;
          }
        };
        i.default = n;
      },
      [0x4b0]: function (h, i, j) {
        var k = this && this.__importDefault || function (r) {
          return r && r.__esModule ? r : {
            default: r
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x8c0)),
          m = k(j(0xea5)),
          n = k(j(0x25d5)),
          o = Date.now(),
          p = new Map();
        class r {
          static tick() {
            const s = Date.now(),
              t = {
                now: s,
                heartbeatMs: l.default.get("V3LivenessTimeoutMs", 0x1d4c0),
                initMs: l.default.get("V3InitTimeoutMs", 0x1d4c0),
                noContactMs: l.default.get("V3NoContactTimeoutMs", 0xafc8),
                kicksEnabled: l.default.get("EnableHeartbeatTimeoutKicks", true),
                heartbeatLost: []
              },
              u = new Set();
            for (const w of getPlayers()) {
              const x = m.default.get(w);
              x && (u.add(x.Id), x.isAdmin() || q.check(x, t));
            }
            for (const w of p.keys()) u.has(w) || p.delete(w);
            const v = t.heartbeatLost.length >= 0x4;
            for (const {
              player: w,
              track: x
            } of t.heartbeatLost) q.flag(w, x, "heartbeat_timeout", s, t.kicksEnabled && !v, ["candidates: " + t.heartbeatLost.length]);
          }
          static check(s, t) {
            const {
              now: inGameAt
            } = t;
            let u = p.get(s.Id);
            u || (u = {
              positions: [],
              inGameAt: 0x0,
              nudged: false,
              flagged: null
            }, p.set(s.Id, u));
            const v = () => {
              return s.getLastMsg() > 0xbb8;
            };
            if (u.inGameAt > 0x0 && s.AcContactAt > 0x0 && (n.default.addClientDetection(s.Id, {
              type: 0x4b,
              debugData: [...q.debugData(s, u, "late_contact", inGameAt), "afterEvidence: " + (s.AcContactAt - u.inGameAt), "wasFlagged: " + ("no_ac_contact" === u.flagged)],
              secret: true
            }, false), u.inGameAt = 0x0), s.LastHeartbeat > 0x0) {
              return void (inGameAt - s.LastHeartbeat > t.heartbeatMs ? v() || "heartbeat_timeout" === u.flagged || t.heartbeatLost.push({
                player: s,
                track: u
              }) : u.flagged = null);
            }
            const acContactAt = s.AcContactAt;
            if (acContactAt > 0x0) {
              const w = inGameAt - acContactAt;
              if (w <= 0x7530) {
                return;
              }
              if (v()) {
                return;
              }
              return s.sendClientPayloadV3(), void (w > t.initMs && q.flag(s, u, "init_failed", inGameAt, false));
            }
            if (v()) {
              return;
            }
            const position = s.Position;
            if (position && u.positions.length < 0x5) {
              const w = position.map(x => {
                return x.toFixed(0x0);
              }).join(",");
              u.positions.includes(w) || u.positions.push(w);
            }
            const state = s.State;
            return !!((null == state ? void 0x0 : state.qbLoaded) || (null == state ? void 0x0 : state.esxLoaded) || (null == state ? void 0x0 : state.oxLoaded)) || u.positions.length >= 0x5 ? 0x0 === u.inGameAt ? (u.inGameAt = inGameAt, void (u.nudged || (u.nudged = true, s.reinit()))) : void (inGameAt - u.inGameAt > t.noContactMs && q.flag(s, u, "no_ac_contact", inGameAt, t.kicksEnabled)) : void 0x0;
          }
          static flag(s, t, flagged, u, v, w = []) {
            if (t.flagged === flagged) {
              return;
            }
            t.flagged = flagged;
            const x = "no_ac_contact" === flagged;
            n.default.addClientDetection(s.Id, {
              type: x ? 0xd : 0x4b,
              data: x ? ["No contact from the client anti-cheat"] : void 0x0,
              debugData: [...q.debugData(s, t, flagged, u), ...w, "kick: " + v],
              secret: !x
            }, false);
            v && s.kick("Anti-cheat is not running, please restart your game.");
          }
          static debugData(s, t, u, v) {
            const state = s.State,
              w = x => {
                return x ? v - x : null;
              };
            return ["watchdog:" + u, "comms: " + (s.AcContactAt ? "v3" : "none"), "contactAgo: " + w(s.AcContactAt), "lastHeartbeatAgo: " + w(s.LastHeartbeat), "payloadSends: " + s.PayloadSends, "payloadSentAgo: " + w(s.PayloadSentAt), "inGameEvidenceAgo: " + w(t.inGameAt), "moves: " + t.positions.length, "frameworks: qb=" + !!(null == state ? void 0x0 : state.qbLoaded) + " esx=" + !!(null == state ? void 0x0 : state.esxLoaded) + " ox=" + !!(null == state ? void 0x0 : state.oxLoaded), "bucket: " + s.getRoutingBucket(), "lastMsg: " + s.getLastMsg(), "ping: " + GetPlayerPing(s.Id), "joinedAgo: " + w(s.JoinedAt), "joinToken: " + !!(null == state ? void 0x0 : state.joinToken), "reinitEcho: " + (s.ReinitEchoState || "none"), "reinitEchoAgo: " + w(s.ReinitEchoAt), "acUptime: " + (v - o)];
          }
        }
        i.default = q;
      },
      [0x1f49]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.TrustScoreToNumber = i.GetDistance = i.HashString = i.calculateSizeDifference = i.Wait = i.RandomStr = void 0x0;
        i.RandomStr = j => {
          let k = "";
          for (let l = 0x0; l < j; l++) k += "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".charAt(Math.floor(0x3e * Math.random()));
          return k;
        };
        i.Wait = j => {
          return new Promise(k => {
            return setTimeout(k, j);
          });
        };
        i.calculateSizeDifference = (j, k) => {
          var l, m;
          const n = (l = k, j.map((o, p) => {
            return o - l[p];
          }));
          l = void 0x0;
          m = void 0x0;
          return Math.abs((m = n, Math.sqrt(m.reduce((o, p) => {
            return o + p * p;
          }, 0x0))));
        };
        i.HashString = j => {
          let k = 0x0;
          for (let l = 0x0; l < j.length; l++) k += j.charCodeAt(l) * j.charCodeAt(l);
          return k;
        };
        i.GetDistance = (j, k, l, m, n, o, p = true) => {
          const q = m - j,
            r = n - k,
            s = o - l;
          return Math.sqrt(r * r + q * q + (p ? s * s : 0x0));
        };
        i.TrustScoreToNumber = j => {
          switch (j) {
            case "red":
            case "off":
              return 0x0;
            case "orange":
              return 0x1;
            case "yellow":
              return 0x2;
            case "lime":
              return 0x3;
            case "green":
              return 0x4;
            default:
              return -0x1;
          }
        };
      },
      [0x145c]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.NUI_CB_LOCAL = i.NUI_CB_RPC = i.NUI_CB_CLOSE = i.NUI_CB_READY = i.ADMIN_TOGGLES = i.ADMIN_LOG_MESSAGE = i.ADMIN_SESSION_MESSAGE = i.ADMIN_RPC_MESSAGE = i.err = i.ok = void 0x0;
        i.ok = j => {
          return {
            ok: true,
            data: j
          };
        };
        i.err = j => {
          return {
            ok: false,
            error: j
          };
        };
        i.ADMIN_RPC_MESSAGE = "admin:rpc";
        i.ADMIN_SESSION_MESSAGE = "admin:session";
        i.ADMIN_LOG_MESSAGE = "admin:log";
        i.ADMIN_TOGGLES = ["godMode", "invisibility", "infiniteStamina", "healthRegen", "armorRegen", "superJump", "neverWanted", "noRagdoll", "infiniteAmmo", "noRecoil", "vehicleGodMode", "playerTags", "showCoordinates", "noclip"];
        i.NUI_CB_READY = "admin:ready";
        i.NUI_CB_CLOSE = "admin:close";
        i.NUI_CB_RPC = "admin:rpc";
        i.NUI_CB_LOCAL = "admin:local";
      },
      [0xc82]: function (h, i, j) {
        var k, l, m, n;
        l = this && this.__createBinding || (Object.create ? function (s, t, u, v) {
          var w;
          void 0x0 === v && (v = u);
          w = Object.getOwnPropertyDescriptor(t, u);
          w && !("get" in w ? !t.__esModule : w.writable || w.configurable) || (w = {
            enumerable: true,
            get: function () {
              return t[u];
            }
          });
          Object.defineProperty(s, v, w);
        } : function (s, t, u, v) {
          void 0x0 === v && (v = u);
          s[v] = t[u];
        });
        m = this && this.__setModuleDefault || (Object.create ? function (s, t) {
          Object.defineProperty(s, "default", {
            enumerable: true,
            value: t
          });
        } : function (s, t) {
          s.default = t;
        });
        n = this && this.__importStar || (k = function (s) {
          return k = Object.getOwnPropertyNames || function (t) {
            var u = [],
              v;
            for (v in t) Object.prototype.hasOwnProperty.call(t, v) && (u[u.length] = v);
            return u;
          }, k(s);
        }, function (s) {
          var t;
          if (s && s.__esModule) {
            return s;
          }
          t = {};
          if (null != s) {
            for (var u = k(s), v = 0x0; v < u.length; v++) "default" !== u[v] && l(t, s, u[v]);
          }
          return m(t, s), t;
        });
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.getServerCipher = function () {
          return r;
        };
        const o = n(j(0x1b46)),
          p = j(0x1558);
        function q(s, t, u, v) {
          const w = Buffer.alloc(0x10);
          w.set(v, 0x4);
          const x = "encrypt" === s ? o.createCipheriv("chacha20", u, w) : o.createDecipheriv("chacha20", u, w),
            y = Buffer.concat([x.update(t), x.final()]);
          return new Uint8Array(y.buffer, y.byteOffset, y.byteLength);
        }
        const r = {
          id: p.CIPHER_ID,
          keyLength: p.KEY_BYTES,
          nonceLength: p.NONCE_BYTES,
          encrypt: (s, t, u) => {
            return q("encrypt", s, t, u);
          },
          decrypt: (s, t, u) => {
            return q("decrypt", s, t, u);
          }
        };
      },
      [0x1ed]: (h, i, j) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.encodeFrame = function (o, p, q, r, s, t) {
          if (q.length !== k.SESSION_ID_BYTES) {
            throw new Error("bad sid length " + q.length);
          }
          const u = t(k.NONCE_BYTES),
            v = o.encrypt(s, p, u),
            w = new Uint8Array(k.HEADER_BYTES + v.length);
          return w.set(q, 0x0), function (x, y, z) {
            let aa = z;
            for (let ab = 0x0; ab < 0x8; ab++) {
              x[y + ab] = Number(aa & m);
              aa >>= n;
            }
          }(w, 0x10, r), w.set(u, 0x18), w.set(v, k.HEADER_BYTES), w;
        };
        i.decodeFrame = function (o, p, q) {
          if (q.length < k.HEADER_BYTES) {
            throw new Error("frame too short: " + q.length + " bytes");
          }
          const r = q.slice(0x0, k.SESSION_ID_BYTES),
            s = function (w, x) {
              let y = l;
              for (let z = 0x7; z >= 0x0; z--) y = y << n | BigInt(w[x + z]);
              return y;
            }(q, 0x10),
            t = q.slice(0x18, 0x18 + k.NONCE_BYTES),
            u = q.slice(k.HEADER_BYTES),
            v = o.decrypt(u, p, t);
          return {
            sid: r,
            seq: s,
            nonce: t,
            plaintext: v
          };
        };
        i.readFrameSid = function (o) {
          if (o.length < k.HEADER_BYTES) {
            return null;
          }
          return o.slice(0x0, k.SESSION_ID_BYTES);
        };
        const k = j(0x1558),
          l = BigInt(0x0),
          m = BigInt(0xff),
          n = BigInt(0x8);
      },
      [0x994]: (h, i, j) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.OutboundSeq = i.ReplayWindow = void 0x0;
        const k = j(0x1558),
          highest = BigInt(0x0),
          next = BigInt(0x1),
          l = BigInt(k.REPLAY_WINDOW);
        i.ReplayWindow = class {
          constructor() {
            this.highest = highest;
            this.bitmap = highest;
          }
          accept(highest2) {
            if (highest2 > this.highest) {
              const n = highest2 - this.highest;
              return this.bitmap = n >= l ? next : this.bitmap << n | next, this.highest = highest2, true;
            }
            const m = this.highest - highest2;
            if (m >= l) {
              return false;
            }
            const bitmap = next << m;
            return (this.bitmap & bitmap) === highest && (this.bitmap |= bitmap, true);
          }
        };
        i.OutboundSeq = class {
          constructor() {
            this.next = next;
          }
          take() {
            const next2 = this.next;
            return this.next = next2 + next, next2;
          }
        };
      },
      [0x1558]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.DECRYPT_FAIL_WINDOW_MS = i.DECRYPT_FAIL_THRESHOLD = i.REPLAY_WINDOW = i.MAX_HANDSHAKE_RETRIES = i.HANDSHAKE_TIMEOUT_MS = i.HEADER_BYTES = i.KEY_BYTES = i.NONCE_BYTES = i.SALT_BYTES = i.SESSION_ID_BYTES = i.HKDF_INFO = i.CIPHER_ID = i.EVENT_REINIT = i.EVENT_FRAME = i.EVENT_HANDSHAKE = void 0x0;
        i.sidToHex = function (j) {
          let k = "";
          for (let l = 0x0; l < j.length; l++) {
            const m = j[l];
            k += (m < 0x10 ? "0" : "") + m.toString(0x10);
          }
          return k;
        };
        i.compareSid = function (j, k) {
          const l = Math.min(j.length, k.length);
          for (let m = 0x0; m < l; m++) if (j[m] !== k[m]) {
            return j[m] - k[m];
          }
          return j.length - k.length;
        };
        i.EVENT_HANDSHAKE = "FiniAC:V3:H";
        i.EVENT_FRAME = "FiniAC:V3";
        i.EVENT_REINIT = "FiniAC:Reinit";
        i.CIPHER_ID = "chacha20";
        i.HKDF_INFO = "fac-commsv3|" + i.CIPHER_ID;
        i.SESSION_ID_BYTES = 0x10;
        i.SALT_BYTES = 0x10;
        i.NONCE_BYTES = 0xc;
        i.KEY_BYTES = 0x20;
        i.HEADER_BYTES = i.SESSION_ID_BYTES + 0x8 + i.NONCE_BYTES;
        i.HANDSHAKE_TIMEOUT_MS = 0x1388;
        i.MAX_HANDSHAKE_RETRIES = 0x3;
        i.REPLAY_WINDOW = 0x40;
        i.DECRYPT_FAIL_THRESHOLD = 0x3;
        i.DECRYPT_FAIL_WINDOW_MS = 0x2710;
      },
      [0x178c]: (h, i) => {
        var j = Object.create(null),
          k;
        k = void 0x0;
        function l(m, n, o, p = {
          Ex8FQA: 0x1,
          QO616a: 0x1
        }, q, r) {
          q = void 0x0;
          r = {
            Ex8FQA: function (s) {
              var [t] = k;
              s = void 0x0;
              if (t instanceof Uint8Array) {
                return t;
              }
              if (t instanceof ArrayBuffer) {
                return new Uint8Array(t);
              }
              if ("object" == typeof t && null !== t && "number" == typeof t.byteLength && t.buffer instanceof ArrayBuffer) {
                const u = t;
                return new Uint8Array(u.buffer, null !== (s = u.byteOffset) && void 0x0 !== s ? s : 0x0, u.byteLength);
              }
              return Array.isArray(t) && t.every(u => {
                return "number" == typeof u;
              }) ? new Uint8Array(t) : "object" == typeof t && null !== t ? function (u) {
                const v = Object.keys(u);
                if (0x0 === v.length) {
                  return null;
                }
                const w = new Array(v.length);
                for (let y = 0x0; y < v.length; y++) {
                  const z = Number(v[y]);
                  if (!Number.isInteger(z) || z < 0x0 || z >= v.length) {
                    return null;
                  }
                  w[y] = z;
                }
                w.sort((y, z) => {
                  return y - z;
                });
                const x = new Uint8Array(w.length);
                for (let y = 0x0; y < w.length; y++) {
                  if (w[y] !== y) {
                    return null;
                  }
                  const z = u[String(y)];
                  if ("number" != typeof z) {
                    return null;
                  }
                  x[y] = 0xff & z;
                }
                return x;
              }(t) : null;
            },
            QO616a: function () {
              var [s] = k;
              let t = "";
              for (let u = 0x0; u < s.length; u++) t += s[u].toString(0x10).padStart(0x2, "0");
              return t;
            }
          };
          if (n === "t98g3yHxNe") {
            k = [];
          }
          if (n === "5RLTHvPWq8") {
            function s() {
              var t = function (...v) {
                  k = v;
                  return r[m].apply(this);
                },
                u;
              u = p[m];
              if (u) {
                e(t, u);
              }
              return t;
            }
            q = j[m] || (j[m] = s());
          } else {
            q = r[m]();
          }
          return o === "z7ao3ymp36" ? {
            qaWkJAMTzc: q
          } : q;
        }
        function toAB(m) {
          return 0x0 === m.byteOffset && m.byteLength === m.buffer.byteLength ? m.buffer : m.slice().buffer;
        }
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.PAD_TARGET_PLAINTEXT_BYTES = void 0x0;
        i.coerceBytes = l("Ex8FQA", "5RLTHvPWq8");
        i.normalizeHandshake = function (m) {
          if (!m || "object" != typeof m) {
            return null;
          }
          const n = m;
          if ("hello" !== n.t && "helloack" !== n.t) {
            return null;
          }
          const o = (k = [n.sid], new l("Ex8FQA", "1y99r8XszF", "z7ao3ymp36").qaWkJAMTzc),
            p = (k = [n.pub], l("Ex8FQA", "1y99r8XszF", "z7ao3ymp36").qaWkJAMTzc);
          if (!o || !p) {
            return null;
          }
          if ("hello" === n.t) {
            const q = (k = [n.salt], l("Ex8FQA", "1y99r8XszF", "z7ao3ymp36").qaWkJAMTzc);
            return q ? {
              t: "hello",
              sid: o,
              pub: p,
              salt: q
            } : null;
          }
          return {
            t: "helloack",
            sid: o,
            pub: p
          };
        };
        i.toAB = toAB;
        i.encodeHandshakeForWire = function (m) {
          if ("hello" === m.t) {
            return {
              t: "hello",
              sid: toAB(m.sid),
              pub: toAB(m.pub),
              salt: toAB(m.salt)
            };
          }
          return {
            t: "helloack",
            sid: toAB(m.sid),
            pub: toAB(m.pub)
          };
        };
        i.trimTrailingZeros = function (m) {
          let n = m.length;
          for (; n > 0x0 && 0x0 === m[n - 0x1];) n--;
          return n === m.length ? m : m.subarray(0x0, n);
        };
        i.describeShape = function describeShape(m) {
          var n, o;
          o = void 0x0;
          if (null === m) {
            return "null";
          }
          if (void 0x0 === m) {
            return "undefined";
          }
          const p = typeof m;
          if ("object" !== p) {
            return p;
          }
          const q = Object.prototype.toString.call(m),
            r = null !== (o = null === (n = m.constructor) || void 0x0 === n ? void 0x0 : n.name) && void 0x0 !== o ? o : "noctor";
          if (m instanceof Uint8Array) {
            return "" + q + "/" + r + "(len=" + m.length + ")";
          }
          if (m instanceof ArrayBuffer) {
            return "" + q + "/" + r + "(len=" + m.byteLength + ")";
          }
          if (Array.isArray(m)) {
            return "" + q + "/" + r + "(len=" + m.length + ")";
          }
          const s = m,
            t = Object.keys(s),
            u = t.slice(0x0, 0x6).map(v => {
              return "" + v + ":" + describeShape(s[v]);
            });
          return "" + q + "/" + r + "{" + u.join(",") + (t.length > 0x6 ? ",..." : "") + "}(" + t.length + "keys)";
        };
        i.hexHead = function (m, n) {
          const o = m.subarray(0x0, Math.min(n, m.length));
          let p = "";
          for (let q = 0x0; q < o.length; q++) p += (q ? " " : "") + o[q].toString(0x10).padStart(0x2, "0");
          return p;
        };
        i.shortHex = function (m) {
          if (m.length <= 0x8) {
            return k = [m], l("QO616a");
          }
          return (k = [m.subarray(0x0, 0x4)], l("QO616a")) + ".." + (k = [m.subarray(m.length - 0x4)], l("QO616a", "1y99r8XszF", "z7ao3ymp36").qaWkJAMTzc) + ("(" + m.length + "B)");
        };
        i.PAD_TARGET_PLAINTEXT_BYTES = 0x12c;
      },
      [0x8c0]: (h, i) => {
        var j = Object.create(null),
          k;
        k = void 0x0;
        function l(n, o, p, q = {
          ["0SAA5D"]: 0x2
        }, r, s) {
          r = void 0x0;
          s = {
            ["0SAA5D"]: function () {
              var [t, u] = k;
              if (t === u) {
                return true;
              }
              if (null === t || null === u || void 0x0 === t || void 0x0 === u) {
                return false;
              }
              if ("object" != typeof t || "object" != typeof u) {
                return false;
              }
              try {
                return JSON.stringify(t) === JSON.stringify(u);
              } catch {
                return false;
              }
            }
          };
          if (o === "Eq6dpUxKfc") {
            k = [];
          }
          if (o === "wC0zsYl8Mz") {
            function t() {
              var u = function (...w) {
                  k = w;
                  return s[n].apply(this);
                },
                v;
              v = q[n];
              if (v) {
                e(u, v);
              }
              return u;
            }
            r = j[n] || (j[n] = t());
          } else {
            r = s[n]();
          }
          return p === "8tlNvUdgZs" ? {
            QRnQa93JU3: r
          } : r;
        }
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        class n {
          static get(o, p = void 0x0) {
            let q = m.configData[o.toLowerCase()];
            return null == q && (q = p), q;
          }
          static setHook(o, p) {
            m.hooks[o] = p;
          }
          static setClientHook(o, p, q) {
            m.clientHooks[o] = {
              name: o,
              hook: p,
              deps: q,
              depsLower: q ? q.map(r => {
                return r.toLowerCase();
              }) : []
            };
          }
          static iterClientHooks() {
            return Object.values(m.clientHooks);
          }
          static set ServerOnlyConfig(o) {
            m.serverOnlyKeys = new Set(o.map(p => {
              return p.toLowerCase();
            }));
          }
          static isServerOnly(o) {
            return m.serverOnlyKeys.has(o.toLowerCase());
          }
          static stripServerOnly(o) {
            const p = {};
            for (const q of Object.keys(o)) m.serverOnlyKeys.has(q) || (p[q] = o[q]);
            return p;
          }
          static getConfigData() {
            return m.configData;
          }
          static set(o, p) {
            if ("string" == typeof o) {
              return void (m.configData[o.toLowerCase()] = p);
            }
            if (!o || "object" != typeof o) {
              return {};
            }
            const q = {};
            for (const r of Object.keys(o)) {
              const s = r.toLowerCase();
              let t = o[r];
              for (const u of Object.values(m.hooks)) {
                const v = u({
                  name: r,
                  value: t
                }, q);
                void 0x0 !== v && (t = v);
              }
              (k = [m.configData[s], t], l("0SAA5D")) || (q[s] = t);
            }
            return Object.assign(m.configData, q), q;
          }
          static getAllValues() {
            return JSON.stringify(m.configData);
          }
        }
        m.configData = {};
        m.serverOnlyKeys = new Set();
        m.hooks = {};
        m.clientHooks = {};
        i.default = m;
      },
      [0x1272]: function (h, i, j) {
        var k = this && this.__importDefault || function (n) {
          return n && n.__esModule ? n : {
            default: n
          };
        };
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        const l = k(j(0x8c0));
        class n {
          static debug(...o) {
            let p = false;
            l.default && l.default.get && (p = l.default.get("DebugLogs", false));
            p && console.log("^5[FAC] [DEBUG]", ...o, "^0");
          }
          static info(...o) {
            console.log("^0[FAC] [INFO]", ...o, "^0");
          }
          static warn(...o) {
            console.log("^3[FAC] [WARN]", ...o, "^0");
          }
          static error(...o) {
            console.log("^1[FAC] [ERROR]", ...o, "^0");
            try {
              if (this.callbacks.error) {
                for (const p of this.callbacks.error) p("[FAC] [ERROR] " + o.join(" "));
              }
            } catch {}
          }
          static on(o, p) {
            this.callbacks[o] || (this.callbacks[o] = []);
            this.callbacks[o].push(p);
          }
        }
        m.callbacks = {};
        i.default = m;
      },
      [0x14a6]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.default = class {
          constructor(interval) {
            this.interval = interval;
            this.counter = {};
          }
          increment(j) {
            this.incrementBy(j, 0x1);
          }
          incrementBy(j, k) {
            this.counter[j] || (this.counter[j] = []);
            this.counter[j].push({
              timestamp: Date.now(),
              value: k
            });
            this.cleanup(j);
          }
          getTotal(j) {
            var k, l;
            l = void 0x0;
            return this.cleanup(j), null !== (l = null === (k = this.counter[j]) || void 0x0 === k ? void 0x0 : k.reduce((m, n) => {
              return m + n.value;
            }, 0x0)) && void 0x0 !== l ? l : 0x0;
          }
          getValues() {
            return this.counter;
          }
          isExceeded(j, k) {
            return this.getTotal(j) >= k;
          }
          reset(j) {
            this.counter[j] = [];
          }
          setInterval(interval) {
            this.interval = interval;
          }
          cleanup(j) {
            var k, l;
            l = void 0x0;
            const m = Date.now();
            this.counter[j] = null !== (l = null === (k = this.counter[j]) || void 0x0 === k ? void 0x0 : k.filter(n => {
              return n.timestamp > m - this.interval;
            })) && void 0x0 !== l ? l : [];
          }
        };
      },
      [0x141d]: (h, i) => {
        function j(k, l) {
          return Array.isArray(k) && Array.isArray(l) ? function (m, n) {
            if (!Array.isArray(m) || !Array.isArray(n)) {
              return false;
            }
            if (m.length !== n.length) {
              return false;
            }
            for (let o = 0x0; o < m.length; o++) if (m[o] !== n[o]) {
              return false;
            }
            return true;
          }(k, l) : k === l;
        }
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.createSubscribable = function (k) {
          const l = new Map(),
            m = new Set(),
            n = {
              ...k
            },
            o = (u, v, w) => {
              const x = l.get(u);
              x && x.forEach(y => {
                var z;
                try {
                  y(v, w);
                } catch (aa) {
                  console.error("[state] subscriber error", null !== (z = null == aa ? void 0x0 : aa.message) && void 0x0 !== z ? z : aa);
                }
              });
            },
            p = (u, v) => {
              l.has(u) || l.set(u, new Set());
              const w = l.get(u);
              w && w.add(v);
            },
            q = (u, v) => {
              const w = l.get(u);
              w && w.delete(v);
            },
            r = u => {
              m.add(u);
            },
            s = u => {
              m.delete(u);
            },
            t = u => {
              const v = {};
              for (const w in u) if (Object.prototype.hasOwnProperty.call(u, w)) {
                const x = w,
                  y = n[x],
                  z = u[x];
                void 0x0 === z || j(y, z) || (n[x] = z, o(x, y, z), v[x] = z);
              }
              Object.keys(v).length > 0x0 && m.forEach(w => {
                return w(v);
              });
            };
          return new Proxy(n, {
            get: (u, v) => {
              return "subscribe" === v ? p : "subscribeAll" === v ? r : "unsubscribe" === v ? q : "unsubscribeAll" === v ? s : "update" === v ? t : u[v];
            },
            set: (u, v, w) => {
              const x = v,
                y = u[x];
              return j(y, w) || (u[x] = w, o(x, y, w), m.size > 0x0 && m.forEach(z => {
                return z({
                  [x]: w
                });
              })), true;
            }
          });
        };
      },
      [0x2ca]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.default = class {
          constructor() {
            this.map1 = new Map();
            this.map2 = new Map();
          }
          set(j, k) {
            if (this.map1.has(j)) {
              const l = this.map1.get(j);
              this.map2.delete(l);
            }
            if (this.map2.has(k)) {
              const l = this.map2.get(k);
              this.map1.delete(l);
            }
            this.map1.set(j, k);
            this.map2.set(k, j);
          }
          get(j) {
            return this.map1.has(j) ? this.map1.get(j) : this.map2.has(j) ? this.map2.get(j) : null;
          }
          has(j) {
            return this.map1.has(j) || this.map2.has(j);
          }
          delete(j) {
            let k = false;
            if (this.map1.has(j)) {
              const l = this.map1.get(j);
              this.map2.delete(l);
              this.map1.delete(j);
              k = true;
            }
            if (this.map2.has(j)) {
              const l = this.map2.get(j);
              this.map1.delete(l);
              this.map2.delete(j);
              k = true;
            }
            return k;
          }
          get size() {
            return this.map1.size;
          }
          clear() {
            this.map1.clear();
            this.map2.clear();
          }
          entries() {
            return this.map1.entries();
          }
        };
      },
      [0x12d1]: (h, i) => {
        Object.defineProperty(i, "__esModule", {
          value: true
        });
        i.GetKeys = function () {
          return {
            F1: 0x120,
            F2: 0x121,
            F3: 0xaa,
            F5: 0xa6,
            F6: 0xa7,
            F7: 0xa8,
            F9: 0x38,
            F10: 0x39,
            F11: 0x158,
            "~": 0xf3,
            TAB: 0x25,
            CAPS: 0x89,
            [","]: 0x52,
            ["."]: 0x51,
            HOME: 0xd5,
            PAGEUP: 0xa,
            PAGEDOWN: 0xb,
            DELETE: 0xb2,
            LEFT: 0xae,
            RIGHT: 0xaf,
            UP: 0xac,
            DOWN: 0xad,
            INSERT: 0x79
          };
        };
      },
      [0x837]: h => {
        h.exports = require("crypto-js");
      },
      [0x901]: h => {
        h.exports = require("form-data");
      },
      [0x1085]: h => {
        h.exports = require("node-fetch");
      },
      [0x144f]: h => {
        h.exports = require("socket.io-client");
      },
      [0x14c5]: h => {
        h.exports = require("child_process");
      },
      [0x1b46]: h => {
        h.exports = require("crypto");
      },
      [0x26a8]: h => {
        h.exports = require("fs");
      },
      [0x1fe1]: h => {
        h.exports = require("node:os");
      },
      [0x1a68]: h => {
        h.exports = require("node:path");
      },
      [0x359]: h => {
        h.exports = require("os");
      },
      [0x1b10]: h => {
        h.exports = require("path");
      },
      [0xde5]: h => {
        h.exports = require("timers");
      },
      [0x233f]: h => {
        h.exports = require("util");
      }
    },
    g;
  g = {};
  (function i(h) {
    var j = g[h],
      k;
    if (void 0x0 !== j) {
      return j.exports;
    }
    k = g[h] = {
      exports: {}
    };
    return f[h].call(k.exports, k, k.exports, i), k.exports;
  })(0x25d5);
})();