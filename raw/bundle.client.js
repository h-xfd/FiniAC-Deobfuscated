var a, b, c;
function d() {
  var e = [function () {
      return globalThis;
    }, function () {
      return global;
    }, function () {
      return window;
    }, function () {
      return new Function("return this")();
    }],
    f,
    g,
    h;
  f = void 0x0;
  g = [];
  try {
    f = Object;
    g.push("".__proto__.constructor.name);
  } catch (j) {}
  ca: for (h = 0x0; h < e.length; h++) try {
    var i;
    f = e[h]();
    for (i = 0x0; i < g.length; i++) if (typeof f[g[i]] === "undefined") continue ca;
    return f;
  } catch (j) {}
  return f || this;
}
a = d() || {};
b = a.String || String;
c = a.Array || Array;
(function () {
  var e, f;
  e = void 0x0;
  f = (() => {
    var g = {};
    g.cc = new c(0x80);
    g.cd = b.fromCodePoint || b.fromCharCode;
    g.ce = [];
    return e = true, function (h) {
      var i, j, k, l;
      j = void 0x0;
      k = h.length;
      g.ce.length = 0x0;
      for (l = 0x0; l < k;) {
        j = h[l++];
        j <= 0x7f ? i = j : j <= 0xdf ? i = (j & 0x1f) << 0x6 | h[l++] & 0x3f : j <= 0xef ? i = (j & 0xf) << 0xc | (h[l++] & 0x3f) << 0x6 | h[l++] & 0x3f : b.fromCodePoint ? i = (j & 0x7) << 0x12 | (h[l++] & 0x3f) << 0xc | (h[l++] & 0x3f) << 0x6 | h[l++] & 0x3f : (i = 0x3f, l += 0x3);
        g.ce.push(g.cc[i] || (g.cc[i] = (0x1, g.cd)(i)));
      }
      return g.ce.join("");
    };
  })();
  if (e) {
    return f;
  }
})();
(() => {
  "use strict";

  var e = {
      [0x1f]: function (g, h, i) {
        var j;
        j = this && this.__importDefault || function (w) {
          return w && w.__esModule ? w : {
            ["l*}g{{."]: w
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.passiveAimbotDetection = h.aimbotDetection = h.disableControllerAimLock = void 0x0;
        const k = j(i(0x146)),
          l = j(i(0xf0)),
          m = i(0x5f),
          n = i(0x2d7),
          o = i(0x15),
          p = i(0x4e),
          q = {
            gta5: [0x1, 0x2],
            rdr3: [0xa987235f, 0xd2047988]
          },
          r = {
            gta5: [0x1e, 0x1f],
            rdr3: [0x4d8fb4c1, 0xfda83190]
          };
        h.disableControllerAimLock = () => {
          (l.default.get("AimbotDetection", false) || l.default.get("AimbotDetectionV2", false)) && l.default.get("DisableControllerAimLock", true);
        };
        let s = false;
        const t = () => {
            if (s) {
              return null;
            }
            try {
              return (0x0, o._GetGameplayCamRelativeHeading)();
            } catch (w) {
              return s = true, null;
            }
          },
          u = w => {
            let x = w % 0x168;
            return x > 0xb4 ? x -= 0x168 : x < -0xb4 && (x += 0x168), x;
          };
        let v = false;
        h.aimbotDetection = w => {
          let x = [];
          const y = new p.SampleStats(0x1f4),
            z = [];
          let aa = 0x0;
          const ab = [GetHashKey("GROUP_SNIPER"), GetHashKey("GROUP_MELEE"), GetHashKey("GROUP_UNARMED"), GetHashKey("GROUP_THROWN")];
          let ac = 0.07,
            ad = 0.035;
          const ae = l.default.get("EnterpriseSpecialMode", false),
            af = l.default.get("AimbotSensitivityMode", "default");
          "sensitive" === (null == af ? void 0x0 : af.toLowerCase()) && (ac = 0.035, ad = 0.02);
          ae && (ac = 0.02, ad = 0.015);
          const ag = l.default.get("Game"),
            ah = q[ag];
          k.default.schedule("d3", () => {
            if (!l.default.get("AimbotDetection", false)) {
              return;
            }
            const pedId = PlayerPedId(),
              {
                isAiming: ai,
                lastAimingAtMs: aj,
                lastCoverAtMs: ak,
                lastShotAtMs: al,
                fovChangeAtMs: am
              } = m.clientState;
            if (aa = ai ? aj || Date.now() : 0x0, 0x0 === aa) {
              return;
            }
            const an = Date.now();
            if (an - aa < 0x1c2) {
              return;
            }
            if (an - am < 0x1f4) {
              return;
            }
            if (an - m.clientState.shoulderSwitchedAtMs < 0x3e8) {
              return;
            }
            if (an - ak < 0x7d0) {
              return void (x = []);
            }
            if (IsPauseMenuActive() || IsNuiFocused() || IsPedDeadOrDying(pedId) || IsPlayerInScope(PlayerId())) {
              return void (x = []);
            }
            const selectedPedWeapon = GetSelectedPedWeapon(pedId),
              weapontypeGroup = GetWeapontypeGroup(selectedPedWeapon);
            if (IsPedInMeleeCombat(pedId) || ab.includes(weapontypeGroup) || l.default.get("AimbotWeaponWhitelist", [0x39958261, 0x787f0bb]).includes(selectedPedWeapon)) {
              return void (x = []);
            }
            if (IsGameplayCamShaking() || IsCinematicCamRendering() || IsCinematicIdleCamRendering() || -0x1 != GetRenderingCam() || (0x0, n.isMountedOrInVehicle)(pedId) || 0x4 == GetFollowPedCamViewMode() || GetFinalRenderedCamMotionBlurStrength() > 0.0001 || GetPedParachuteState(pedId) > 0x0) {
              return void (x = []);
            }
            if (GetFrameTime() > 0.02 || !IsUsingKeyboard(0x0)) {
              return;
            }
            (() => {
              const ap = l.default.get("Game"),
                aq = q[ap];
              DisableControlAction(0x0, aq[0x0], true);
              DisableControlAction(0x0, aq[0x1], true);
            })();
            const finalRenderedCamRot = GetFinalRenderedCamRot(),
              ao = t();
            setTimeout(() => {
              if (IsControlEnabled(0x0, ah[0x0]) || IsControlEnabled(0x0, ah[0x1])) {
                return;
              }
              const finalRenderedCamRot2 = GetFinalRenderedCamRot(),
                ap = Math.abs(finalRenderedCamRot[0x2] - finalRenderedCamRot2[0x2]),
                aq = Math.abs(finalRenderedCamRot[0x0] - finalRenderedCamRot2[0x0]),
                ar = Math.abs(GetDisabledControlNormal(0x0, ah[0x0])) + Math.abs(GetDisabledControlNormal(0x0, ah[0x1])),
                as = t(),
                at = null !== ao && null !== as ? Math.abs(ao - as) : null;
              if (m.clientState.isAiming && ap < 0x1) {
                const aw = an - al;
                l.default.get("AimbotDetectionIgnoreCustomRecoil", false) && aw < 0x64 || (y.push(ap), ap >= ad && (z.push({
                  diffX: ap,
                  diffPitch: aq,
                  inputLeak: ar,
                  time: an,
                  aimingTime: an - aa,
                  shotTime: aw
                }), z.length > 0x1e && z.shift(), x.push({
                  diffX: ap,
                  diffPitch: aq,
                  inputLeak: ar,
                  relHDiff: at,
                  speed: GetEntitySpeed(pedId),
                  time: an,
                  aimingTime: an - aa,
                  shotTime: aw,
                  fovChange: an - am
                })));
              }
              const au = x.filter(aw => {
                  return aw.diffX >= ac && an - aw.time < 0x3a98;
                }),
                av = x.filter(aw => {
                  return aw.diffX >= ad && an - aw.time < 0x3a98;
                });
              if ("none" !== (au.length >= 0x3 ? "hard" : av.length >= 0x6 ? "soft" : "none")) {
                const weaponRecoilShakeAmplitude = GetWeaponRecoilShakeAmplitude(selectedPedWeapon),
                  aw = an - ak;
                w.pushDetection({
                  type: 0x30,
                  data: ["weapon(" + selectedPedWeapon + ")"],
                  debugData: ["weapon_group(" + weapontypeGroup + ")", "recoil(" + weaponRecoilShakeAmplitude + ")", "lastCover(" + aw + "ms)", "hardDets(" + au.length + ")", "softDets(" + av.length + ")", "debug(" + JSON.stringify(x.map(ax => {
                    return {
                      time: "" + ((an - ax.time) / 0x3e8).toFixed(0x2) + "s",
                      diffX: ax.diffX.toFixed(0x4),
                      diffPitch: ax.diffPitch.toFixed(0x4),
                      leak: ax.inputLeak.toFixed(0x4),
                      relH: null === ax.relHDiff ? "n/a" : ax.relHDiff.toFixed(0x4),
                      speed: ax.speed.toFixed(0x2),
                      aimingTime: "" + ax.aimingTime + "ms",
                      shotTime: "" + ax.shotTime + "ms",
                      fovChange: "" + ax.fovChange + "ms"
                    };
                  })) + ")"],
                  video: true
                });
                x = [];
                y.clear();
                z.length = 0x0;
              }
              if (y.size >= 0x14) {
                const aw = y.anomalyRate(ad),
                  ax = y.countAbove(ac),
                  ay = ax / y.size;
                (aw >= 0.07 || ay >= 0.03 && ax >= 0x4) && (w.pushDetection({
                  type: 0x53,
                  data: ["weapon(" + selectedPedWeapon + ")"],
                  debugData: [y.summary(), "softRate(" + (0x64 * aw).toFixed(0x1) + "% of " + y.size + ")", "hardRate(" + (0x64 * ay).toFixed(0x1) + "%, n=" + ax + ")", "hotSamples(" + JSON.stringify(z.map(az => {
                    return {
                      time: "" + ((an - az.time) / 0x3e8).toFixed(0x1) + "s",
                      diffX: az.diffX.toFixed(0x4),
                      diffPitch: az.diffPitch.toFixed(0x4),
                      leak: az.inputLeak.toFixed(0x4),
                      aimingTime: "" + az.aimingTime + "ms",
                      shotTime: "" + az.shotTime + "ms"
                    };
                  })) + ")"],
                  secret: false
                }), y.clear(), z.length = 0x0);
              }
            }, 0x0);
          }, 0x258);
        };
        h.passiveAimbotDetection = w => {
          let x = null,
            y = 0x0,
            z = 0x0,
            aa = 0x0,
            ab = 0x0,
            ac = 0x0,
            ad = 0x0,
            ae = 0x0,
            af = 0x0,
            hashKey = GetHashKey("WEAPON_UNARMED"),
            ag = [],
            ah = 0x0,
            ai = 0x0,
            aj = 0x0,
            ak = 0x0,
            al = 0x0;
          const am = [],
            an = new p.SampleStats(0x1f4);
          let ao = 0x0,
            ap = 0x0,
            aq = 0x0,
            ar = 0x0,
            as = 0x0,
            at = null;
          const au = [];
          let av = null,
            aw = null,
            ax = 0x0,
            ay = [],
            az = 0x0,
            ba = 0x0,
            bb = 0x0;
          const bc = [GetHashKey("GROUP_HEAVY"), GetHashKey("GROUP_THROWN"), GetHashKey("GROUP_MELEE"), GetHashKey("GROUP_UNARMED"), GetHashKey("GROUP_SNIPER"), GetHashKey("GROUP_HELD"), GetHashKey("GROUP_FISHINGROD"), GetHashKey("GROUP_SHOTGUN")],
            bd = l.default.get("Game"),
            be = q[bd],
            bf = r[bd],
            bg = "function" == typeof GetFollowPedCamViewMode,
            bh = "function" == typeof GetEntityPlayerIsFreeAimingAt && "function" == typeof IsPedAPlayer;
          k.default.schedule("d:pab", () => {
            if (!l.default.get("AimbotDetectionV2", false)) {
              return;
            }
            if (!m.clientState.isAiming) {
              return ac = 0x0, void (x = null);
            }
            const bi = Date.ped(),
              {
                ped: bj,
                weapon: bk,
                weaponGroup: bl
              } = m.clientState;
            if (!bj) {
              return;
            }
            if ((0x0, o._IsPedInCover)(bj, false) || (0x0, o._IsPedInAnyVehicle)(bj, false) || IsPedOnMount(bj) || IsPlayerInScope(PlayerId()) || bg && 0x4 === GetFollowPedCamViewMode()) {
              return ac = 0x0, void (x = null);
            }
            if (bi - ad < 0x3e8 || bi - af < 0x3e8 || bi - ae < 0x3e8 || bi - m.clientState.shoulderSwitchedAtMs < 0x3e8 || l.default.get("AimbotDetectionIgnoreCustomRecoil", false) && bi - m.clientState.lastShotAtMs < 0x64) {
              return ac = 0x0, void (x = null);
            }
            if ((0x0, o._IsGameplayCamShaking)() && 0x4 === GetFollowPedCamViewMode() && (0x0, o._IsPlayerFreeAiming)(PlayerId())) {
              return ac = 0x0, void (x = null);
            }
            if (!IsUsingKeyboard(0x0) || (0x0, o._IsEntityInAir)(bj)) {
              return ac = 0x0, void (x = null);
            }
            if (bc.includes(bl) || l.default.get("AimbotWeaponWhitelist", [0x39958261, 0x787f0bb]).includes(bk)) {
              return void (x = null);
            }
            const bm = (0x0, o._GetGameplayCamRot)(0x2),
              bn = "gta5" === bd ? (0x0, o._GetGameplayCamRelativeHeading)() : 0x0,
              disabledControlNormal = GetDisabledControlNormal(0x0, be[0x0]),
              disabledControlNormal2 = GetDisabledControlNormal(0x0, be[0x1]),
              bo = Math.abs(GetDisabledControlNormal(0x0, bf[0x0])) + Math.abs(GetDisabledControlNormal(0x0, bf[0x1])),
              bp = (0x0, o._GetGameplayCamFov)();
            if (Math.abs(bp - z) < 0.05 ? ab++ : ab = 0x0, x && ab > 0x3) {
              const bq = bi - aj;
              aj = bi;
              bq < 0x1f4 ? ah += bq : ak = 0x0;
              const br = Math.abs(bm[0x2] - x[0x2]),
                bs = Math.abs(bn - y),
                bt = Math.abs(disabledControlNormal) + Math.abs(disabledControlNormal2);
              bt > 0x0 && (ao = bi);
              bo > 0x0 && (ap = bi);
              const bu = t(),
                bv = null !== bu && null !== at ? Math.abs(bu - at) : 0x0;
              at = bu;
              const entityHeading = GetEntityHeading(bj),
                bw = null !== bu ? u(bm[0x2] - (bu + entityHeading)) : null,
                bx = (() => {
                  if (v || "gta5" !== l.default.get("Game", "gta5")) {
                    return null;
                  }
                  try {
                    return (0x0, o._GetGameplayCamRelativePitch)();
                  } catch (bz) {
                    return v = true, null;
                  }
                })(),
                by = null !== bx ? u(bm[0x0] - bx) : null;
              az++;
              br > 0.005 && 0x0 === bt && 0x0 === aa && bv > 5e-4 && (ba++, bb += bv);
              br > 0.005 && 0x0 === bs && 0x0 === bt && 0x0 === aa ? (ac++, 0x0 === ak && (al = bi, aq = 0x0, ar = 0x0, as = 0x0, av = bw, aw = bw, ax = 0x0, ay = []), ak++, aq += br, ar += Math.abs(bm[0x0] - x[0x0]), as += bv, null !== bw && (null !== aw && (ax += Math.abs(u(bw - aw))), aw = bw, ay.length < 0xc && ay.push("" + bm[0x2].toFixed(0x1) + "|" + bw.toFixed(0x3) + "|" + (null === by ? "n/a" : by.toFixed(0x3))))) : (ac = 0x0, ak >= 0x3 && an.push(bi - al), ak = 0x0);
              aa = bt;
            } else {
              ac = 0x0;
            }
            if (ac >= 0xa) {
              ag.push(bi);
              ag = ag.filter(bs => {
                return bi - bs < 0x1388;
              });
              ac = 0x0;
              let bq = "n/a";
              if (bh) {
                const [bs, bt] = GetEntityPlayerIsFreeAimingAt(PlayerId());
                bq = bs && bt ? IsPedAPlayer(bt) ? "player" : "ent" : "none";
              }
              au.push({
                time: bi,
                yawRun: aq,
                pitchRun: ar,
                relHRun: as,
                sinceShot: bi - m.clientState.lastShotAtMs,
                sinceInput: bi - ao,
                speed: GetEntitySpeed(bj),
                fps: Math.round(0x1 / Math.max(GetFrameTime(), 0.001)),
                divStart: av,
                divEnd: aw,
                divOsc: ax,
                divs: ay.join(" "),
                viewMode: bg ? GetFollowPedCamViewMode() : -0x1,
                sinceMove: bi - ap,
                aimAt: bq
              });
              au.length > 0xa && au.shift();
              ai++;
              am.push({
                time: bi,
                weapon: bk
              });
              am.length > 0x1e && am.shift();
              const br = ag.length >= 0x5;
              if (br && (w.pushDetection({
                type: 0x4a,
                data: ["weapon(" + bk + ")"],
                debugData: ["weapon_group(" + bl + ")", "strikes(" + ag.length + ")", "strikeTimes(" + ag.map(bs => {
                  return bi - bs + "ms";
                }).join(", ") + ")", "relHNative(" + (s ? "broken" : "ok") + ")", "orbitProbe(" + ba + "/" + az + "f, " + bb.toFixed(0x1) + "deg)", "strikeDebug(" + JSON.stringify(au.map(bs => {
                  return {
                    t: "" + ((bi - bs.time) / 0x3e8).toFixed(0x2) + "s",
                    yaw: bs.yawRun.toFixed(0x3),
                    pitch: bs.pitchRun.toFixed(0x3),
                    relH: bs.relHRun.toFixed(0x3),
                    shot: "" + bs.sinceShot + "ms",
                    input: "" + bs.sinceInput + "ms",
                    spd: bs.speed.toFixed(0x1),
                    fps: bs.fps,
                    divNet: null !== bs.divStart && null !== bs.divEnd ? u(bs.divEnd - bs.divStart).toFixed(0x3) : "n/a",
                    divOsc: bs.divOsc.toFixed(0x3),
                    divs: bs.divs,
                    vm: bs.viewMode,
                    move: "" + bs.sinceMove + "ms",
                    aim: bs.aimAt
                  };
                })) + ")"]
              }), ag = [], au.length = 0x0, az = 0x0, ba = 0x0, bb = 0x0), ah >= 0xea60 && ai >= 0x4) {
                const bs = ai / (ah / 0xea60);
                bs >= 0.5 && (w.pushDetection({
                  type: 0x5a,
                  data: ["weapon(" + bk + ")"],
                  debugData: ["weapon_group(" + bl + ")", "strikes(" + ai + ")", "aimed(" + (ah / 0x3e8).toFixed(0x1) + "s)", "strikesPerMin(" + bs.toFixed(0x2) + ")", "runMs(" + an.summary() + ")", "strikeLog(" + JSON.stringify(am.map(bt => {
                    return {
                      time: "" + ((bi - bt.time) / 0x3e8).toFixed(0x1) + "s",
                      weapon: bt.weapon
                    };
                  })) + ")"],
                  secret: false
                }), ai = 0x0, ah = 0x0, am.length = 0x0, an.clear());
              }
              br && (ai = 0x0, ah = 0x0, am.length = 0x0, an.clear());
            }
            (0x0, o._GetIsTaskActive)(bj, 0x12b) && (ad = bi);
            try {
              const bq = (0x0, o._GetCollisionNormalOfLastHitForEntity)(bj);
              Math.sqrt(bq[0x0] * bq[0x0] + bq[0x1] * bq[0x1] + bq[0x2] * bq[0x2]) > 0x0 && (ae = bi);
            } catch (bq) {}
            hashKey !== bk && (af = bi);
            hashKey = bk;
            z = bp;
            x = bm;
            y = bn;
          }, 0x0);
        };
      },
      [0x1ff]: function (g, h, i) {
        var j;
        j = this && this.__importDefault || function (s) {
          return s && s.__esModule ? s : {
            default: s
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.antiSilentAim = void 0x0;
        const k = j(i(0xf0)),
          l = i(0x9),
          m = i(0x2d7),
          n = i(0x5f),
          o = i(0x4e),
          p = i(0x15),
          q = s => {
            return (0x0, p._IsPedInAnyVehicle)(s, true) || (0x0, p._IsPedInCover)(s, false) || (0x0, p._IsPedAimingFromCover)(s) || (0x0, p._IsPedGoingIntoCover)(s) || (0x0, p._IsPedInMeleeCombat)(s) || GetFollowPedCamViewMode() >= 0x3 || IsPedOnMount(s);
          },
          r = ["GROUP_MELEE", "GROUP_SHOTGUN", "GROUP_THROWN", "GROUP_UNARMED", "GROUP_SNIPER"].reduce((s, t) => {
            return s[GetHashKey(t)] = true, s;
          }, {});
        h.antiSilentAim = s => {
          const t = k.default.get("EnterpriseSpecialMode", false),
            u = new Map();
          let v = 0x0;
          n.clientState.subscribe("playerShot", (ac, ad) => {
            ad && (u.set(ad.frame, {
              gated: q(n.clientState.ped),
              cam200: (0x0, n.getCameraMovement)(0xc8).total,
              sinceLastShotMs: v ? ad.time - v : Infinity
            }), v = ad.time, u.size > 0x10 && u.delete(u.keys().next().value));
          });
          const w = {
              minSamples: 0xf,
              p75Limit: t ? .0025 : 0.015,
              flickThreshold: 0x5,
              shotDelay: 0x1f4
            },
            x = new o.SampleStats(0x64),
            y = {
              minSamples: 0xf,
              flickThreshold: 0x14
            },
            z = new o.SampleStats(0x64),
            aa = [],
            ab = (ac, ad, ae) => {
              if (ad.cam200 > y.flickThreshold) {
                return;
              }
              if (GetIsTaskActive(ae, 0x86) || GetIsTaskActive(ae, 0x196)) {
                return;
              }
              let af = ((ai, aj, ak) => {
                const distance = (0x0, l.GetDistance)(ai[0x0], ai[0x1], ai[0x2], aj[0x0], aj[0x1], aj[0x2], true),
                  al = aj[0x0] + ak[0x0] * distance,
                  am = aj[0x1] + ak[0x1] * distance,
                  an = aj[0x2] + ak[0x2] * distance;
                return (0x0, l.GetDistance)(ai[0x0], ai[0x1], ai[0x2], al, am, an, true);
              })(ac.impactCoord, ac.camCoord, (ai => {
                const aj = Math.PI / 0xb4,
                  ak = ai[0x2] * aj,
                  al = ai[0x0] * aj,
                  am = Math.abs(Math.cos(al));
                return [-Math.sin(ak) * am, Math.cos(ak) * am, Math.sin(al)];
              })(ac.camRot));
              ac.hitDist > 0x3c && (af /= 0x2);
              const weaponAccuracySpread = GetWeaponAccuracySpread(ac.weapon);
              z.push(af);
              aa.push({
                time: ac.time,
                trajDev: af,
                hitDist: ac.hitDist,
                weapon: ac.weapon,
                lastDamageBone: ac.bone,
                spread: weaponAccuracySpread
              });
              aa.length > z.size && aa.splice(0x0, aa.length - z.size);
              const {
                  minSamples: ag
                } = y,
                ah = (ai => {
                  return t ? 0.1 : Math.min(.55, Math.max(0.25, 0.25 + 0.2 * (ai - 1.5)));
                })(weaponAccuracySpread);
              if (z.size >= ag && z.getP(0x4b) > ah) {
                const ai = Date.now(),
                  aj = (0x0, m.getExpensivePedActiveTasks)(ae),
                  ak = (0x0, m.getExpensivePedActiveTasks)((0x0, p._PlayerPedId)()),
                  weaponRecoilShakeAmplitude = GetWeaponRecoilShakeAmplitude(ac.weapon);
                s.pushDetection({
                  type: 0x58,
                  debugData: [z.summary(), "weapon(" + ac.weapon + ")", "recoil(" + weaponRecoilShakeAmplitude + ")", "hitDist(" + ac.hitDist.toFixed(0x2) + ")", "playerAnims(" + JSON.stringify(ak) + ")", "victimAnims(" + JSON.stringify(aj) + ")", "samples(\n" + aa.map(al => {
                    return "time(" + (ai - al.time) + "ms) dev(" + al.trajDev.toFixed(0x4) + ") dist(" + al.hitDist.toFixed(0x2) + ") weapon(" + al.weapon + ") bone(" + al.lastDamageBone + ") spread(" + al.spread.toFixed(0x2) + ")";
                  }).join(",\n") + "\n)"]
                });
                z.clear();
                aa.length = 0x0;
              }
            };
          n.clientState.subscribe("shot", (ac, ad) => {
            if (!ad) {
              return;
            }
            let ae = u.get(ad.frame);
            if (u.delete(ad.frame), !ae && ad.eventsSuppressed && (ae = {
              gated: q(n.clientState.ped),
              cam200: (0x0, n.getCameraMovement)(0xc8).total,
              sinceLastShotMs: v ? ad.time - v : Infinity
            }, v = ad.time), !ae || ae.gated || !ad.hitPlayer || null === ad.victim) {
              return;
            }
            if (!ad.impactCoord || null === ad.hitDist || ad.hitDist <= 2.1) {
              return;
            }
            if (((af, ag) => {
              const ah = k.default.get("SilentAimWhitelist", {});
              return af in ah || ag in ah || af in r || ag in r;
            })(ad.weapon, ad.weaponGroup)) {
              return;
            }
            const victim = ad.victim;
            k.default.get("AntiSilentAimV2", false) && ab(ad, ae, victim);
            k.default.get("AntiSilentAim", false) && ((af, ag, ah) => {
              if (ag.sinceLastShotMs < w.shotDelay) {
                return;
              }
              if (!af.onScreen || null === af.crosshairDist) {
                return;
              }
              if (ag.cam200 > w.flickThreshold) {
                return;
              }
              let crosshairDist = af.crosshairDist;
              af.hitDist > 0x28 && (crosshairDist /= 0x2);
              x.push(crosshairDist);
              const {
                minSamples: ai,
                p75Limit: aj
              } = w;
              if (x.size >= ai && x.getP(0x4b) > aj) {
                const ak = (0x0, m.getExpensivePedActiveTasks)(ah),
                  al = (0x0, m.getExpensivePedActiveTasks)((0x0, p._PlayerPedId)()),
                  weaponRecoilShakeAmplitude = GetWeaponRecoilShakeAmplitude(af.weapon);
                s.pushDetection({
                  type: 0x37,
                  debugData: [x.summary(), "weapon(" + af.weapon + ")", "recoil(" + weaponRecoilShakeAmplitude + ")", "hitDist(" + af.hitDist.toFixed(0x2) + ")", "playerAnims(" + JSON.stringify(al) + ")", "victimAnims(" + JSON.stringify(ak) + ")", "spread(" + GetWeaponAccuracySpread(af.weapon) + ")"]
                });
                x.clear();
              }
            })(ad, ae, victim);
          });
        };
      },
      [0x1e]: function (g, h, i) {
        var j;
        j = this && this.__importDefault || function (p) {
          return p && p.__esModule ? p : {
            default: p
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.antiFreecamV2 = void 0x0;
        const k = j(i(0xf0)),
          l = j(i(0x146)),
          m = i(0x5f),
          n = i(0x2d7),
          o = i(0x15);
        h.antiFreecamV2 = p => {
          let q = true,
            r = 0x0;
          l.default.schedule("fc2", () => {
            if (!k.default.rmt("AntiFreecam2", false)) {
              return;
            }
            if (!(0x0, o._IsGameplayCamRendering)() || -0x1 !== (0x0, o._GetRenderingCam)() || (0x0, o._IsAimCamActive)() || GetFollowPedCamViewMode() > 0x2) {
              return void (r = 0x0);
            }
            const s = k.default.get("AntiFreecam2MovementWindow", 0xc8),
              t = (0x0, m.getCameraMovement)(s);
            if (0x0 !== t.total) {
              return void (r = 0x0);
            }
            const gameplayCamRelativeHeading = GetGameplayCamRelativeHeading(),
              u = q ? 0.01 : -0.01;
            SetGameplayCamRelativeHeading(gameplayCamRelativeHeading + u);
            q = !q;
            setTimeout(() => {
              const gameplayCamRelativeHeading2 = GetGameplayCamRelativeHeading(),
                v = gameplayCamRelativeHeading2 - gameplayCamRelativeHeading;
              if (0x0 === v) {
                if (++r > 0x3) {
                  r = 0x0;
                  const gameplayCamRot = GetGameplayCamRot(0x2);
                  p.pushDetection({
                    type: 0x3e,
                    debugData: ["heading(" + gameplayCamRelativeHeading.toFixed(0x4) + ")", "applied(" + u + ")", "headingAfter(" + gameplayCamRelativeHeading2.toFixed(0x4) + ")", "diff(" + v + ")", "camMove(pitch:" + t.pitch.toFixed(0x4) + " yaw:" + t.yaw.toFixed(0x4) + " total:" + t.total.toFixed(0x4) + ")", "window(" + s + "ms)", "viewMode(" + GetFollowPedCamViewMode() + ")", "rot(" + gameplayCamRot[0x0].toFixed(0x2) + "," + gameplayCamRot[0x2].toFixed(0x2) + ")", "tasks(" + (0x0, n.getExpensivePedActiveTasks)(m.clientState.ped).Ybbh(", ") + ")"],
                    secret: false
                  });
                }
              } else {
                r = 0x0;
              }
            }, 0x0);
          }, 0xfa0);
        };
      },
      [0x387]: function (g, h, i) {
        var j;
        j = this && this.__importDefault || function (s) {
          return s && s.__esModule ? s : {
            default: s
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.antiFreecamV5 = void 0x0;
        const k = j(i(0xf0)),
          l = j(i(0x146)),
          m = i(0x15),
          n = i(0x5f),
          o = i(0x2d7),
          p = Math.PI / 0xb4,
          q = Math.cos(Math.PI / 0xb4 * 0xf),
          r = (s, t, u) => {
            const v = t[0x0] * p,
              w = t[0x2] * p,
              x = Math.cos(v);
            return [s[0x0] - Math.sin(w) * x * u, s[0x1] + Math.cos(w) * x * u, s[0x2] + Math.sin(v) * u];
          };
        h.antiFreecamV5 = s => {
          let t = 0x0,
            u = false,
            v = null,
            w = 0x0;
          l.default.schedule("map", async () => {
            if (!k.default.get("AntiFreecam5", false) || u) {
              return;
            }
            const frameTime = GetFrameTime();
            if (frameTime > 0.1) {
              return t = 0x0, w = 0x0, void (v = null);
            }
            const finalRenderedCamCoord = GetFinalRenderedCamCoord(),
              finalRenderedCamRot = GetFinalRenderedCamRot(0x2),
              gameplayCamCoord = GetGameplayCamCoord(),
              gameplayCamRot = GetGameplayCamRot(0x2),
              finalRenderedCamFarClip = GetFinalRenderedCamFarClip(),
              x = Math.max(0x5, Math.min(0x64, 0.5 * finalRenderedCamFarClip)),
              y = r(finalRenderedCamCoord, finalRenderedCamRot, x),
              z = r(gameplayCamCoord, gameplayCamRot, x),
              [aa, ab] = GetWorldCoordFromScreenCoord(0.5, 0.5),
              ac = [aa[0x0] + ab[0x0] * x, aa[0x1] + ab[0x1] * x, aa[0x2] + ab[0x2] * x],
              ad = Math.hypot(finalRenderedCamCoord[0x0] - gameplayCamCoord[0x0], finalRenderedCamCoord[0x1] - gameplayCamCoord[0x1], finalRenderedCamCoord[0x2] - gameplayCamCoord[0x2]);
            u = true;
            let ae = 0x1,
              af = 0x1,
              ag = 0x1,
              ah = false;
            const ai = [];
            try {
              for (let ao = 0x0; ao < 0x5; ao++) {
                await new Promise(ba => {
                  return setTimeout(() => {
                    return setTimeout(ba, 0x0);
                  }, 0x0);
                });
                const [ap, aq, ar] = (0x0, m._GetScreenCoordFromWorldCoord)(...ac);
                if (ap) {
                  ah = true;
                  const ba = Math.hypot(aq - 0.5, ar - 0.5);
                  ba < ag && (ag = ba);
                }
                const [as, at, au] = (0x0, m._GetScreenCoordFromWorldCoord)(...y),
                  av = as ? Math.hypot(at - 0.5, au - 0.5) : 0x1;
                av < ae && (ae = av);
                const [aw, ax, ay] = (0x0, m._GetScreenCoordFromWorldCoord)(...z),
                  az = aw ? Math.hypot(ax - 0.5, ay - 0.5) : 0x1;
                if (az < af && (af = az), ai.push("f" + (ao + 0x1) + "(final:" + av.toFixed(0x4) + " gp:" + az.toFixed(0x4) + ")"), ae <= 0.2 && af <= 0.2) {
                  break;
                }
              }
            } finally {
              u = false;
            }
            if (ae <= 0.2 || af <= 0.2) {
              return t = 0x0, w = 0x0, void (v = null);
            }
            const aj = Math.hypot(aa[0x0] - finalRenderedCamCoord[0x0], aa[0x1] - finalRenderedCamCoord[0x1], aa[0x2] - finalRenderedCamCoord[0x2]),
              ak = Math.hypot(aa[0x0] - gameplayCamCoord[0x0], aa[0x1] - gameplayCamCoord[0x1], aa[0x2] - gameplayCamCoord[0x2]),
              al = (ao => {
                const ap = ao[0x0] * p,
                  aq = ao[0x2] * p,
                  ar = Math.cos(ap);
                return [-Math.sin(aq) * ar, Math.cos(aq) * ar, Math.sin(ap)];
              })(finalRenderedCamRot),
              am = al[0x0] * ab[0x0] + al[0x1] * ab[0x1] + al[0x2] * ab[0x2];
            if (ah && am >= q && aj <= 0xa) {
              return t = 0x0, w = 0x0, void (v = null);
            }
            null !== v && (Math.abs(ad - v) > 0.5 ? w++ : w = 0x0);
            v = ad;
            const an = ad <= 0.5;
            if ((an || !(w < 0x3)) && (s.isPedUnderground(n.clientState.ped) || t++, t >= 0x3)) {
              t = 0x0;
              const ao = w;
              w = 0x0;
              v = null;
              const ped = n.clientState.ped,
                collisionLoadedAroundEntity = HasCollisionLoadedAroundEntity(ped),
                entityCoords = GetEntityCoords(ped),
                ap = Math.hypot(finalRenderedCamCoord[0x0] - entityCoords[0x0], finalRenderedCamCoord[0x1] - entityCoords[0x1], finalRenderedCamCoord[0x2] - entityCoords[0x2]),
                aq = Math.hypot(gameplayCamCoord[0x0] - entityCoords[0x0], gameplayCamCoord[0x1] - entityCoords[0x1], gameplayCamCoord[0x2] - entityCoords[0x2]);
              let none = "none";
              if (IsPedInAnyVehicle(ped, false)) {
                const vehiclePedIsIn = GetVehiclePedIsIn(ped, false),
                  vehicleModelNumberOfSeats = GetVehicleModelNumberOfSeats(GetEntityModel(vehiclePedIsIn));
                for (let as = -0x1; as < vehicleModelNumberOfSeats - 0x1; as++) if (GetPedInVehicleSeat(vehiclePedIsIn, as) === ped) {
                  none = as.toString();
                  break;
                }
              }
              const ar = (0x0, n.getCameraMovement)(0xc8);
              s.pushDetection({
                type: 0x5e,
                debugData: ["cam(" + finalRenderedCamCoord.map(as => {
                  return as.toFixed(0x2);
                }).join(",") + ")", "gpCam(" + gameplayCamCoord.map(as => {
                  return as.toFixed(0x2);
                }).join(",") + ")", "camDelta(" + ad.toFixed(0x3) + ")", "verdict(" + (an ? "zero-delta" : "delta-churn") + ")", "rot(" + finalRenderedCamRot[0x0].toFixed(0x2) + "," + finalRenderedCamRot[0x2].toFixed(0x2) + ")", "gpRot(" + gameplayCamRot[0x0].toFixed(0x2) + "," + gameplayCamRot[0x2].toFixed(0x2) + ")", "proj(" + ai.join(" ") + ")", "dist(final:" + ae.toFixed(0x4) + " gp:" + af.toFixed(0x4) + ")", "fps(" + (0x1 / frameTime).toFixed(0x0) + ")", "pedPos(" + entityCoords.map(as => {
                  return as.toFixed(0x2);
                }).join(",") + ")", "pedDist(final:" + ap.toFixed(0x1) + " gp:" + aq.toFixed(0x1) + ")", "seat(" + none + ")", "camMove200(p:" + ar.pitch.toFixed(0x1) + " y:" + ar.yaw.toFixed(0x1) + ")", "realCam(" + aa.map(as => {
                  return as.toFixed(0x2);
                }).join(",") + ")", "realDir(" + ab.map(as => {
                  return as.toFixed(0x3);
                }).join(",") + ")", "realDelta(final:" + aj.toFixed(0x1) + " gp:" + ak.toFixed(0x1) + ")", "ctrl(on:" + ah + " dist:" + ag.toFixed(0x4) + ")", "claimAngle(" + (Math.acos(Math.max(-0x1, Math.min(0x1, am))) / p).toFixed(0x1) + ")", "frameMs(" + (0x3e8 * frameTime).toFixed(0x1) + ")", "rotDelta(" + Math.hypot(GetFinalRenderedCamRot(0x2)[0x0] - finalRenderedCamRot[0x0], GetFinalRenderedCamRot(0x2)[0x2] - finalRenderedCamRot[0x2]).toFixed(0x2) + ")", "deltaChanges(" + ao + ")", "probe(" + x.toFixed(0x1) + " farClip:" + finalRenderedCamFarClip.toFixed(0x1) + ")", "sinceInitialised(" + (Date.now() - s.timeInitialised) + "ms)", "collisionLoaded(" + collisionLoadedAroundEntity + ")", "tasks(" + (0x0, o.getExpensivePedActiveTasks)(ped).join(", ") + ")", "interpolating(" + (0x0, m._IsInterpolatingFromScriptCams)() + ")"],
                secret: false
              });
            }
          }, 0x3e8);
        };
      },
      [0x322]: function (g, h, i) {
        var j;
        j = this && this.__importDefault || function (o) {
          return o && o.__esModule ? o : {
            default: o
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.antiFreecamV6 = void 0x0;
        const k = j(i(0xf0)),
          l = j(i(0x146)),
          m = Math.PI / 0xb4,
          n = (o, p) => {
            const q = o * m,
              r = p * m,
              s = Math.cos(q);
            return [-Math.sin(r) * s, Math.cos(r) * s, Math.sin(q)];
          };
        h.antiFreecamV6 = o => {
          let p = 0x0;
          l.default.schedule("fc6", () => {
            if (!k.default.get("AntiFreecam6", false)) {
              return;
            }
            const finalRenderedCamCoord = GetFinalRenderedCamCoord(),
              finalRenderedCamRot = GetFinalRenderedCamRot(0x2),
              finalRenderedCamFov = GetFinalRenderedCamFov(),
              q = Math.max(0.5, finalRenderedCamFov / 0x8),
              r = n(finalRenderedCamRot[0x0] + (0x2 * Math.random() - 0x1) * q, finalRenderedCamRot[0x2] + (0x2 * Math.random() - 0x1) * q),
              s = 0x8 + 0x11 * Math.random(),
              sphereVisible = IsSphereVisible(finalRenderedCamCoord[0x0] + r[0x0] * s, finalRenderedCamCoord[0x1] + r[0x1] * s, finalRenderedCamCoord[0x2] + r[0x2] * s, 0.1),
              t = n(-finalRenderedCamRot[0x0] + 0xf * (0x2 * Math.random() - 0x1), finalRenderedCamRot[0x2] + 0xb4 + 0xf * (0x2 * Math.random() - 0x1)),
              u = 0x8 + 0x11 * Math.random(),
              sphereVisible2 = IsSphereVisible(finalRenderedCamCoord[0x0] + t[0x0] * u, finalRenderedCamCoord[0x1] + t[0x1] * u, finalRenderedCamCoord[0x2] + t[0x2] * u, 0.1);
            !sphereVisible || sphereVisible2 ? ++p >= 0x3 && (p = 0x0, o.pushDetection({
              type: 0x5f,
              debugData: ["res(vis:" + sphereVisible + " hid:" + sphereVisible2 + ")", "type" + finalRenderedCamCoord.map(v => {
                return v.toFixed(0x2);
              }).join(",") + ")", "rot(" + finalRenderedCamRot[0x0].toFixed(0x2) + "," + finalRenderedCamRot[0x2].toFixed(0x2) + ")", "fov(" + finalRenderedCamFov.toFixed(0x2) + ")"],
              secret: false,
              video: true
            })) : p = 0x0;
          }, 0x3e8);
        };
      },
      [0x11]: function (g, h, i) {
        var j;
        j = this && this.__importDefault || function (t) {
          return t && t.__esModule ? t : {
            default: t
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.antiFreecamV7 = void 0x0;
        const k = j(i(0xf0)),
          l = j(i(0x146)),
          m = i(0x5f),
          n = i(0x2d7),
          o = i(0x15),
          p = Math.PI / 0xb4,
          q = Math.cos(0xf * p),
          r = t => {
            const u = t[0x0] * p,
              v = t[0x2] * p,
              w = Math.cos(u);
            return [-Math.sin(v) * w, Math.cos(v) * w, Math.sin(u)];
          },
          s = t => {
            return 0x0 === t[0x0] && 0x0 === t[0x1] && 0x0 === t[0x2] || Math.abs(t[0x0]) > 0xfa00 || Math.abs(t[0x1]) > 0xfa00 || t[0x2] < -0x1a90 || t[0x2] > 0x2a30;
          };
        h.antiFreecamV7 = t => {
          let u = 0x0;
          l.default.schedule("max", () => {
            if (!k.default.get("AntiFreecam6", false)) {
              return;
            }
            const finalRenderedCamCoord = GetFinalRenderedCamCoord(),
              finalRenderedCamRot = GetFinalRenderedCamRot(0x2),
              gameplayCamCoord = GetGameplayCamCoord(),
              gameplayCamRot = GetGameplayCamRot(0x2),
              [v, w] = GetWorldCoordFromScreenCoord(0.5, 0.5);
            if (s(v) || s(finalRenderedCamCoord) || s(gameplayCamCoord)) {
              return void (u = 0x0);
            }
            const x = r(finalRenderedCamRot),
              y = x[0x0] * w[0x0] + x[0x1] * w[0x1] + x[0x2] * w[0x2],
              z = Math.hypot(v[0x0] - finalRenderedCamCoord[0x0], v[0x1] - finalRenderedCamCoord[0x1], v[0x2] - finalRenderedCamCoord[0x2]),
              aa = y >= q && z <= 0xa,
              ab = r(gameplayCamRot),
              ac = ab[0x0] * w[0x0] + ab[0x1] * w[0x1] + ab[0x2] * w[0x2],
              ad = Math.hypot(v[0x0] - gameplayCamCoord[0x0], v[0x1] - gameplayCamCoord[0x1], v[0x2] - gameplayCamCoord[0x2]);
            if (aa || ac >= q && ad <= 0xa) {
              return void (u = 0x0);
            }
            if (++u < 0x3) {
              return;
            }
            u = 0x0;
            const ped = m.clientState.ped,
              entityCoords = GetEntityCoords(ped),
              ae = (0x0, m.getCameraMovement)(0xc8),
              af = ag => {
                return (Math.acos(Math.max(-0x1, Math.min(0x1, ag))) / p).toFixed(0x1);
              };
            t.pushDetection({
              type: 0x62,
              debugData: ["cam(" + finalRenderedCamCoord.map(ag => {
                return ag.toFixed(0x2);
              }).join(",") + ")", "gpCam(" + gameplayCamCoord.map(ag => {
                return ag.toFixed(0x2);
              }).join(",") + ")", "realCam(" + v.map(ag => {
                return ag.toFixed(0x2);
              }).join(",") + ")", "realDir(" + w.map(ag => {
                return ag.toFixed(0x3);
              }).join(",") + ")", "rot(" + finalRenderedCamRot[0x0].toFixed(0x2) + "," + finalRenderedCamRot[0x2].toFixed(0x2) + ")", "gpRot(" + gameplayCamRot[0x0].toFixed(0x2) + "," + gameplayCamRot[0x2].toFixed(0x2) + ")", "angle(final:" + af(y) + " gp:" + af(ac) + ")", "dist(final:" + z.toFixed(0x1) + " gp:" + ad.toFixed(0x1) + ")", "pedPos(" + entityCoords.map(ag => {
                return ag.toFixed(0x2);
              }).join(",") + ")", "fps(" + (0x1 / GetFrameTime()).toFixed(0x0) + ")", "camMove200(p:" + ae.pitch.toFixed(0x1) + " y:" + ae.yaw.toFixed(0x1) + ")", "sinceInitialised(" + (Date.now() - t.timeInitialised) + "ms)", "tasks(" + (0x0, n.getExpensivePedActiveTasks)(ped).join(", ") + ")", "interpolating(" + (0x0, o._IsInterpolatingFromScriptCams)() + ")"],
              secret: true,
              video: true
            });
          }, 0x3e8);
        };
      },
      [0x16c]: function (g, h, i) {
        var j = this && this.__importDefault || function (as) {
          return as && as.__esModule ? as : {
            default: as
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        i(0xa7);
        const k = j(i(0xf0)),
          l = i(0x9),
          m = i(0x292),
          n = i(0x256),
          o = i(0x15),
          p = j(i(0x230)),
          q = i(0x2d7),
          r = j(i(0x266)),
          s = i(0x95),
          t = j(i(0x146)),
          u = i(0x243),
          v = i(0x5f),
          w = i(0x27c),
          x = i(0x1f),
          y = i(0x1ff),
          z = i(0x163),
          aa = i(0x200),
          ab = i(0x110),
          ac = i(0x134),
          ad = i(0x2c3),
          ae = i(0x1e),
          af = i(0x387),
          ag = i(0x322),
          ah = i(0x11),
          ai = i(0x207),
          aj = i(0xfa),
          ak = i(0x33b),
          al = i(0x11a),
          am = i(0x1d8),
          an = i(0x68),
          ao = i(0x1cc),
          ap = i(0x3c8),
          aq = i(0x32c),
          ar = i(0x21a);
        class clientAC2 {
          send(as, at) {
            this.comms.sendMessage(as, at);
          }
          initialisation() {
            global.exports("ClientEP", m.ClientEP);
            t.default.schedule("i1", () => {
              global.exports("ClientEP", m.ClientEP);
            }, 0x3a98);
            this.onMessage("FiniAC:screenshot", async ax => {
              var ay;
              try {
                const az = await this.getScreenshit();
                this.sendMessage("FiniAC:screenshot:" + ax, {
                  success: true,
                  url: az
                });
              } catch (az) {
                this.sendMessage("FiniAC:screenshot:" + ax, {
                  success: false,
                  message: "Screenshot request failed: " + (null !== (ay = az.message) && void 0x0 !== ay ? ay : az)
                });
              }
            });
            this.onMessage("FiniAC:video", async ax => {
              var ay;
              try {
                const az = await this.getVideoClip();
                this.sendMessage("FiniAC:video:" + ax, {
                  success: true,
                  Cho: az
                });
              } catch (az) {
                this.sendMessage("FiniAC:video:" + ax, {
                  success: false,
                  message: "Video request failed: " + (null !== (ay = az.message) && void 0x0 !== ay ? ay : az)
                });
              }
            });
            this.onMessage("FiniAC:stream-request", async ax => {
              try {
                const {
                  result: ay
                } = await (0x0, u.fetchNui)("stream-request");
                this.sendMessage("FiniAC:stream-request:" + ax, ay);
              } catch (ay) {
                this.sendMessage("FiniAC:stream-request:" + ax, {
                  success: false,
                  message: "Failed to get stream"
                });
              }
            });
            this.onMessage("FiniAC:stream-start", async (ax, ay) => {
              try {
                const {
                  result: az
                } = await (0x0, u.fetchNui)("stream-start", {
                  data: ay
                });
                this.sendMessage("FiniAC:stream-start:" + ax, az);
              } catch (az) {
                this.sendMessage("FiniAC:stream-start:" + ax, {
                  success: false,
                  message: "Failed to start stream"
                });
              }
            });
            this.onMessage("entityResolution", ax => {
              const ay = {
                missing: [],
                mismatched: [],
                err: [],
                resolved: {}
              };
              for (const {
                netId: az,
                model: ba
              } of ax) try {
                if (!NetworkDoesEntityExistWithNetworkId(az)) {
                  ay.missing.push(az);
                  continue;
                }
                const getEntityFromNetworkId = NetworkGetEntityFromNetworkId(az);
                if (ba !== GetEntityModel(getEntityFromNetworkId)) {
                  ay.mismatched.push(az);
                  continue;
                }
                const entityArchetypeName = GetEntityArchetypeName(getEntityFromNetworkId);
                ay.resolved[az] = entityArchetypeName;
              } catch (bb) {
                ay.err.push(az);
              }
              this.sendMessage("entityResolution", ay);
            });
            (0x0, al.initEvents)();
            (0x0, an.initShotEvents)();
            (0x0, ao.initShotState)();
            (0x0, am.initShotTracking)();
            (0x0, al.onPlayerDied)(() => {
              this.lastDeathTime = Date.now();
            });
            (0x0, al.onPlayerKilled)(() => {
              this.lastDeathTime = Date.now();
            });
            (0x0, al.onPlayerSpawned)(() => {
              setTimeout(() => {
                this.lastSpawnTime = Date.now();
              }, 0x3e8);
            });
            on("FiniAC:WeaponWhitelist", (ax, ay = "") => {
              ax = parseInt(ax.toString()) ? parseInt(ax.toString()) : GetHashKey(ax.toString());
              this.locallyWhitelistedWeapons.push(ax);
              ay && emit(ay);
            });
            on(k.default.get("PlayerLoadEvent", "playerSpawned"), () => {
              if (this.isLoggedIn) {
                return;
              }
              const ax = k.default.get("LoginDelay", 0x5);
              setTimeout(() => {
                this.isLoggedIn = true;
              }, 0x3e8 * ax);
            });
            k.default.get("DebugLogs", false) && (this.isLoggedIn = true);
            try {
              globalThis.setMaxEventListeners(0xbb8);
              new p.default(this).performWaitHook();
            } catch (ax) {}
            v.clientState.subscribe("hasErr", () => {
              this.pushDetection({
                type: 0x4b,
                data: ["aim_err"],
                secret: true
              });
            });
            (0x0, w.initMoneyTracker)();
            v.clientState.subscribe("money", (ax, ay) => {
              this.state.update({
                money: ay
              });
            });
            this.state.subscribeAll(ax => {
              this.comms.sendMessage("state", ax);
            });
            let as = 0x0,
              at = false;
            t.default.schedule("i2", () => {
              var ax, ay;
              ay = void 0x0;
              const pedId = PlayerPedId();
              as++;
              const az = [0x61, 0x86],
                ba = [];
              for (const bb of az) GetIsTaskActive(pedId, bb) && ba.push(bb);
              if (as % 0x5 == 0x0) {
                try {
                  at = null !== (ay = null === (ax = global.exports.nass_paintball) || void 0x0 === ax ? void 0x0 : ax.inGame()) && void 0x0 !== ay && ay;
                } catch (bb) {}
              }
              const lastAimingAtMs = v.clientState.lastAimingAtMs;
              this.state.update({
                activeTasks: ba,
                paintball: at,
                lastAimingAtMs: lastAimingAtMs
              });
            }, 0x3e8);
            const au = k.default.get("license", null),
              av = k.default.get("IntervalScreenshotLicenses", []),
              aw = k.default.get("IntervalScreenshotInterval", 0x927c0);
            av.includes(au) && setInterval(async () => {
              try {
                const ax = await this.getScreenshotObjectUrl();
                this.capturedUrls.push(ax);
              } catch (ax) {}
            }, aw);
            this.timeInitialised = Date.now();
          }
          constructor() {
            this.detectionsList = [];
            this.lastSpawnTime = 0x0;
            this.lastDeathTime = 0x0;
            this.isLoggedIn = false;
            this.locallyWhitelistedWeapons = [];
            this.capturedUrls = [];
            this.state = (0x0, s.createSubscribable)({});
            this.timeInitialised = 0x0;
            this.clipInProgress = false;
            this.lastClipTime = Date.now();
            let as = true;
            on("FiniAC:ResetFuncs", (ba, bb) => {
              const bc = global,
                sendMessage = bc[ba],
                onMessage = bc[bb];
              sendMessage && onMessage && (this.sendMessage = sendMessage, this.onMessage = onMessage, this.comms = new r.default(sendMessage, onMessage), bc[ba] = void 0x0, bc[bb] = void 0x0, as && (this.initialisation(), as = false));
            });
            let at = k.default.get("RewindRecording", false);
            k.default.setHook("rewind", ba => {
              "rewindrecording" === ba.name.toLowerCase() && (at || true !== ba.value || ((0x0, u.fetchNui)("RewindEnable").catch(() => {}), at = true));
            });
            (0x0, u.initNui)({
              onFailure: (ba, bb) => {
                this.pushDetection({
                  type: 0xd,
                  data: ["NUI"],
                  debugData: [ba, JSON.stringify(bb)]
                });
              },
              onDevTools: ba => {
                return this.sendMessage("nuidt", ba);
              },
              constantRewind: at
            }).then(ba => {
              ba && this.sendMessage("clientinit", {
                sess: ba.sess,
                fp: ba.fp,
                timings: this.getTimings()
              });
            });
            (0x0, aq.menuDetection)(this);
            this.entityValidation();
            (0x0, x.aimbotDetection)(this);
            (0x0, x.passiveAimbotDetection)(this);
            (0x0, x.disableControllerAimLock)();
            (0x0, y.antiSilentAim)(this);
            (0x0, z.nativeHookDetection)(this);
            (0x0, aa.nativeVarianceDetection)(this);
            (0x0, ap.spoofedWeaponDetection)(this);
            (0x0, ar.antiTxEvents)(this);
            k.default.get("AntiNoclip", false) && ((0x0, ab.antiNoclip)(this), "gta5" === k.default.get("Game") && (0x0, ac.antiNoclipV2)(this), (0x0, ad.antiNoclipV3)(this));
            k.default.get("AntiSuperJump", true) && this.antiSuperJump();
            k.default.get("RenderClientIdentifier", true) && "gta5" === k.default.get("Game") && this.renderClientIdentifier();
            this.antiTp();
            this.antiFreecam();
            this.antiFreecamV4();
            (0x0, ae.antiFreecamV2)(this);
            (0x0, af.antiFreecamV5)(this);
            (0x0, ag.antiFreecamV6)(this);
            (0x0, ah.antiFreecamV7)(this);
            (0x0, ai.attachSanitization)();
            (0x0, aj.antiLaunch)(this);
            (0x0, ak.antiVehicleHijack)(this);
            console.log("Client Initialised...");
            let au = 0x0,
              av = 0x0,
              aw = new Set(),
              ax = new Set(),
              ay = false,
              az = false;
            t.default.schedule("c1", async () => {
              const pedId = PlayerPedId();
              if (k.default.get("AntiSpectate", true) && NetworkIsInSpectatorMode() && (this.isPedInWhitelistZone(pedId, "Spectate") || (await this.pushDetection({
                type: 0x3
              }))), k.default.get("AntiInvisible", true)) {
                const entityAlpha = GetEntityAlpha(pedId);
                (!IsEntityVisible(pedId) || entityAlpha < 0xc8) && !IsPedFatallyInjured(pedId) && this.isLoggedIn && (this.hasRecentlyDiedOrSpawned() || this.isPedInWhitelistZone(pedId, "InvisiblePed") || (await this.pushDetection({
                  type: 0x6
                })));
              }
              if (k.default.get("AntiVisionModifiers", true) && !IsPedInAnyVehicle(pedId, true) && "gta5" === k.default.get("Game") && (GetUsingnightvision() && (await this.pushDetection({
                type: 0x4
              })), GetUsingseethrough() && (await this.pushDetection({
                type: 0x5
              }))), k.default.get("AntiHitbox", false) && !az) {
                const be = [.60998106002808, 0.25000002980232, .94499999284744],
                  bf = [-.60951751470566, -0.25000002980232, -1.2999999523163],
                  bg = ["mp_m_freemode_01", "mp_f_freemode_01"].map(bi => {
                    return GetHashKey(bi);
                  }),
                  bh = Date.now() + 0x3e8;
                for (const bi of bg) {
                  for (RequestModel(bi); !HasModelLoaded(bi) && Date.now() < bh;) await (0x0, l.Wait)(0x0);
                  if (!HasModelLoaded(bi)) {
                    continue;
                  }
                  const [bj, bk] = GetModelDimensions(bi),
                    bl = (0x0, l.calculateSizeDifference)(be, bk),
                    bm = (0x0, l.calculateSizeDifference)(bf, bj);
                  if (bl >= 0.001 || bm >= 0.001) {
                    await this.pushDetection({
                      type: 0x2b,
                      data: ["modelHash(" + bi + ")", "min(" + bm.toFixed(0x4) + ")", "max(" + bl.toFixed(0x4) + ")"]
                    });
                    az = true;
                    break;
                  }
                }
              }
              {
                const entitySpeed = GetEntitySpeed(pedId),
                  be = k.default.get("PlayerMaxSpeed", 0x23) / 3.6;
                if (entitySpeed > be && be > 0x0 && !IsPedRagdoll(pedId) && !IsPedFalling(pedId) && !IsPedInParachuteFreeFall(pedId)) {
                  const bf = [0x1a5, 0x18c, 0x2e].some(bg => {
                    return GetIsTaskActive(pedId, bg);
                  });
                  (0x0, q.isMountedOrInVehicle)(pedId) || IsPedJumpingOutOfVehicle(pedId) || IsPedPerformingMeleeAction(pedId) || bf || this.isNearVehicle(pedId) || this.isNearBoat(pedId) || this.isPedUnderground(pedId) || (au++, au > 0x2 && (await this.pushDetection({
                    type: 0x11,
                    data: [Math.round(3.6 * entitySpeed) + "km/h"]
                  }), au = 0x0));
                }
              }
              if (k.default.get("AntiGodMode", true) && !this.isPedInWhitelistZone(pedId, "GodModePed") && ((GetPlayerInvincible(PlayerId()) || GetPlayerInvincible_2(PlayerId())) && this.isLoggedIn && -0x1 == GetRenderingCam() && (await this.pushDetection({
                type: 0x7,
                data: ["GetPlayerInvincible"]
              })), "gta5" === k.default.get("Game"))) {
                const be = GetEntityProofs(pedId).slice(0x1);
                be.includes(true) && (await this.pushDetection({
                  type: 0x7,
                  data: ["GetEntityProofs", JSON.stringify(be)]
                }));
              }
              const entityHealth = GetEntityHealth(pedId),
                ba = k.default.get("MaxHealth", 0xc8);
              if (ba > 0x0 && entityHealth > ba && this.pushDetection({
                type: 0x8,
                data: ["MaxHealth", "health(" + entityHealth + ")", "maxhealth(" + ba + ")"]
              }), "gta5" === k.default.get("Game")) {
                const pedArmour = GetPedArmour(pedId),
                  be = k.default.get("MaxArmour", 0x64);
                be > 0x0 && pedArmour > be && this.pushDetection({
                  type: 0x8,
                  data: ["MaxArmour", "armour(" + pedArmour + ")", "maxArmour(" + be + ")"]
                });
              }
              if (k.default.get("AntiFly", true) && !(0x0, q.isMountedOrInVehicle)(pedId) && !IsPedFalling(pedId) && !IsEntityDead(pedId) && !IsPedClimbing(pedId) && !IsPedSwimming(pedId) && !IsPedInParachuteFreeFall(pedId) && GetPedParachuteState(pedId) < 0x1 && this.isLoggedIn && !this.hasRecentlyDiedOrSpawned() && !this.isPedInWhitelistZone(pedId, "FlyHack")) {
                const entityHeightAboveGround = GetEntityHeightAboveGround(pedId),
                  [be] = GetWaterHeight(...GetEntityCoords(pedId));
                entityHeightAboveGround > k.default.get("MaxFlyHeight", 0x14) && !this.isNearVehicle(pedId) && !this.isPedUnderground(pedId) && !be && (await this.pushDetection({
                  type: 0x18,
                  data: [Math.round(entityHeightAboveGround) + "m"]
                }));
              }
              if (k.default.get("AntiInfiniteAmmo", true)) {
                SetPedInfiniteAmmoClip(PlayerPedId(), false);
                const selectedPedWeapon = GetSelectedPedWeapon(pedId);
                if (!k.default.get("InfiniteAmmoWeaponWhitelist", []).includes(selectedPedWeapon)) {
                  const [, be] = GetAmmoInClip(pedId, selectedPedWeapon),
                    [, bf] = GetAmmoInClip(pedId, selectedPedWeapon),
                    ammoInPedWeapon = GetAmmoInPedWeapon(pedId, selectedPedWeapon),
                    bg = k.default.get("AntiInfiniteAmmoMaxAmmo", 0xfa);
                  [be, bf, ammoInPedWeapon].some(bh => {
                    return bh > bg;
                  }) && (this.isPedInWhitelistZone(pedId, "InfiniteAmmo") || (await this.pushDetection({
                    type: 0x15,
                    data: ["weapon(" + selectedPedWeapon + ")", "ammo(" + be + ")", "totalAmmo(" + ammoInPedWeapon + ")", "maxAmmo(" + bf + ")"]
                  })));
                }
              }
              if (k.default.get("AntiFreecam3", false) && "gta5" === k.default.get("Game")) {
                if (!(IsGameplayCamRendering() && -0x1 == GetRenderingCam() && 0x0 == GetCamAnimCurrentPhase(-0x1) && IsFollowPedCamActive() && GetEntityAlpha(pedId) > 0xc8) || NetworkIsInSpectatorMode() || IsPlayerCamControlDisabled() || IsPauseMenuActive() || IsPlayerSwitchInProgress()) {
                  av = 0x0;
                } else {
                  if (IsEntityOnScreen(pedId) || IsPedInAnyVehicle(pedId, true) || IsPedDeadOrDying(pedId) || GetIsTaskActive(pedId, 0x86)) {
                    av = 0x0;
                  } else {
                    const gameplayCamCoord = GetGameplayCamCoord(),
                      entityCoords = GetEntityCoords(PlayerPedId()),
                      distance = (0x0, l.GetDistance)(...gameplayCamCoord, ...entityCoords, true),
                      followPedCamViewMode = GetFollowPedCamViewMode();
                    let be = 0x0;
                    0x0 === followPedCamViewMode && (be = 1.5);
                    0x1 === followPedCamViewMode && (be = 0x3);
                    0x2 === followPedCamViewMode && (be = 0x4);
                    (be > 0x0 && distance >= be || 0x0 === distance) && (av++, av >= 0x3 && (this.pushDetection({
                      type: 0x3f,
                      data: [],
                      debugData: ["zoom(" + followPedCamViewMode + ")", "distance(" + distance.toFixed(0x2) + "m)", "pedPos(" + entityCoords.map(bf => {
                        return bf.toFixed(0x2);
                      }).join(", ") + ")", "camPos(" + gameplayCamCoord.map(bf => {
                        return bf.toFixed(0x2);
                      }).join(", ") + ")", "anims(" + (0x0, q.getRunningAnimpostFxs)().join(", ") + ")", "swimming(" + IsPedSwimming(pedId) + ")", "tasks(" + (0x0, q.getExpensivePedActiveTasks)(pedId).join(", ") + ")"],
                      video: true
                    }), av = 0x0));
                  }
                }
              }
              if (k.default.get("AntiWeaponDamageModification", false) && "gta5" === k.default.get("Game")) {
                const id = PlayerId(),
                  pedId2 = PlayerPedId(),
                  [be, bf] = GetCurrentPedWeapon(pedId2, true);
                if (be && bf in n.WeaponHashToName) {
                  const bg = n.WeaponHashToName[bf];
                  if (!(bf in k.default.get("AntiWeaponDamageModificationWhitelist", {}))) {
                    const bh = n.WeaponDamageSettings[bg],
                      playerWeaponDamageModifier = GetPlayerWeaponDamageModifier(id),
                      weaponDamage = GetWeaponDamage(bf, null);
                    bh.mlti < playerWeaponDamageModifier && (ax.has(bf) || (ax.add(bf), await this.pushDetection({
                      type: 0x43,
                      data: [bg, "damage_multiplier", "" + playerWeaponDamageModifier + ">" + bh.mlti]
                    })));
                    bh.dmg < weaponDamage && (aw.has(bf) || (aw.add(bf), await this.pushDetection({
                      type: 0x43,
                      data: [bg, "damage_value", "" + weaponDamage + ">" + bh.dmg]
                    })));
                  }
                }
              }
              const bb = k.default.get("blacklistedWeapons", []);
              for (const [be, bf] of Object.entries(bb)) {
                const bg = parseInt(be);
                HasPedGotWeapon(pedId, bg, false) && (this.locallyWhitelistedWeapons.includes(bg) || this.isPedInWhitelistZone(pedId, "BlacklistedWeapon") || (await this.pushDetection({
                  type: 0x14,
                  data: ["weapon_in_hand", "weapon(" + bf + ")"]
                })));
              }
              const bc = k.default.get("blacklistedTextures", []).filter(be => {
                return HasStreamedTextureDictLoaded(be);
              });
              bc.length > 0x0 && (await this.pushDetection({
                type: 0x16,
                data: [...bc]
              }));
              const bd = k.default.get("MaxTalkerProximity", 0x0);
              if (bd > 0x0) {
                const be = MumbleGetTalkerProximity(pedId);
                be > bd && (await this.pushDetection({
                  type: 0x4c,
                  data: ["proximity(" + be.toFixed(0x2) + "m)"]
                }), MumbleSetTalkerProximity(bd));
              }
              if (k.default.get("AntiNoHeadshot", false) && !ay && this.isLoggedIn) {
                GetPedConfigFlag(pedId, 0x2) && (await this.pushDetection({
                  type: 0x4f,
                  data: [],
                  debugData: ["loggedIn(" + this.isLoggedIn + ")", "lastSpawnTime(" + this.lastSpawnTime + ")", "lastDeathTime(" + this.lastDeathTime + ")", "activeTasks(" + (0x0, q.getExpensivePedActiveTasks)(pedId).join(", ") + ")"]
                }), ay = true);
              }
              this.heartbeat(this.detectionsList);
            }, 0xfa0);
          }
          antiSuperJump() {
            let as = 0x0,
              at = 0x0,
              au = 0x0,
              av = false,
              aw = null,
              ax = null;
            t.default.schedule("d4", async () => {
              const ay = k.default.get("AntiSuperJumpLength", 0x190);
              if (ay <= 0x0) {
                return;
              }
              const pedId = PlayerPedId();
              if (IsPedJumping(pedId)) {
                av || (av = true, aw = GetEntityCoords(pedId));
                const entityCoords = GetEntityCoords(pedId);
                if (at = entityCoords[0x2] - aw[0x2], as++, 0xa * as > ay && at > 0x2) {
                  if (!ax) {
                    const az = this.getCaptureType(0x13);
                    ax = "screenshot" === az ? this.getScreenshit() : this.getVideoClip();
                  }
                  au = at;
                }
              } else {
                if (av) {
                  if (av = false, au > 0x2 && ax) {
                    let az;
                    try {
                      az = await ax;
                    } catch (ba) {
                      az = "Failed to get screenshot: : " + (ba.message || ba);
                    }
                    this.pushDetection({
                      type: 0x13,
                      data: ["jumpDuration(" + 0xa * as + "ms)", "jumpHeight(" + Math.round(au) + "m)"],
                      screenshot: az
                    });
                  }
                  as = 0x0;
                  at = 0x0;
                  au = 0x0;
                  ax = null;
                }
              }
            }, 0xa);
          }
          antiTp() {
            let as = [];
            const at = [],
              au = aw => {
                return aw.map(ax => {
                  return ax.toFixed(0x2);
                });
              },
              av = aw => {
                return au(aw).join(",");
              };
            t.default.schedule("d5", () => {
              if (!k.default.get("AntiWaypointTp", false)) {
                return;
              }
              const pedId = PlayerPedId(),
                entityCoords = GetEntityCoords(pedId),
                aw = (() => {
                  if (!IsWaypointActive()) {
                    return null;
                  }
                  if ("rdr3" === k.default.get("Game")) {
                    return GetWaypointCoords();
                  }
                  const firstBlipInfoId = GetFirstBlipInfoId(GetWaypointBlipEnumId());
                  return GetBlipCoords(firstBlipInfoId);
                })();
              if ((az => {
                if (!az) {
                  return false;
                }
                const [ba, bb] = az;
                if (0x0 === ba || 0x0 === bb) {
                  return false;
                }
                const bc = "" + ba + "," + bb;
                if (at.includes(bc)) {
                  return false;
                }
                const bd = Number.isInteger(ba) && Number.isInteger(bb) && ba < 0x3e8 && bb < 0x64 && ba > 0x0 && bb > 0x0;
                return bd && at.push(bc), bd;
              })(aw) && this.pushDetection({
                type: 0x35,
                data: ["invalid_waypoint", "toPos(" + entityCoords.join(",") + ")", "waypointPos(" + aw.join(",") + ")"],
                secret: true,
                video: true
              }), !aw) {
                return;
              }
              const distance = (0x0, l.GetDistance)(...entityCoords, ...aw, false),
                ax = k.default.get("AntiWaypointTpDistance", 0xc8),
                ay = Date.now();
              if (distance > ax) {
                const az = av(aw);
                as.some(ba => {
                  return av(ba.coords) === az;
                }) || as.push({
                  coords: aw,
                  fromPos: entityCoords,
                  startDistance: distance,
                  time: ay
                });
              }
              as = as.filter(az => {
                return ay - az.time < 0x7530;
              });
            }, 0x1f4);
            t.default.schedule("d6", () => {
              if (!k.default.get("AntiWaypointTp", false)) {
                return;
              }
              if (0x0 === as.length) {
                return;
              }
              const pedId = PlayerPedId(),
                entityCoords = GetEntityCoords(pedId),
                aw = Date.now();
              for (const ax of as) {
                const distance = (0x0, l.GetDistance)(...entityCoords, ...ax.coords, false);
                if (distance < 0x14) {
                  if (this.isPedInWhitelistZone(pedId, "Teleport")) {
                    return;
                  }
                  const ay = (aw - ax.time) / 0x3e8;
                  if (ay > 0x0) {
                    const az = ax.startDistance / ay;
                    if (az > 0x64) {
                      let ba = true;
                      if (IsPedInAnyVehicle(pedId, true)) {
                        const vehiclePedIsIn = GetVehiclePedIsIn(pedId, false);
                        NetworkGetEntityOwner(vehiclePedIsIn) != PlayerId() && (ba = false);
                      }
                      if (ba) {
                        const bb = as.map(bc => {
                          const bd = Math.round((aw - bc.time) / 0x3e8);
                          return "[" + au(bc.coords).join(",") + "@" + bd + "s," + Math.round(bc.startDistance) + "m]";
                        });
                        this.pushDetection({
                          type: 0x35,
                          data: ["teleport_to_waypoint", "distance(" + Math.round(distance) + "m)", "fromPos(" + au(ax.fromPos).join(",") + ")", "toPos(" + au(entityCoords).join(",") + ")"],
                          debugData: ["fromPos(" + au(ax.fromPos).join(",") + ")", "toPos(" + au(entityCoords).join(",") + ")", "waypointPos(" + au(ax.coords).join(",") + ")", "distance(" + Math.round(ax.startDistance) + "m)", "timeElapsed(" + ay.toFixed(0x2) + "s)", "avgSpeed(" + Math.round(az) + "m/s)", "distToWaypoint(" + Math.round(distance) + "m)", "waypoints(" + bb.join(",") + ")"],
                          video: true
                        });
                        as = [];
                        break;
                      }
                    }
                  }
                }
              }
            }, 0xbb8);
          }
          antiFreecam() {
            let as = 0x0,
              at = null;
            t.default.schedule("d7", async () => {
              if (!k.default.get("AntiFreecam", true)) {
                return;
              }
              const pedId = PlayerPedId(),
                finalRenderedCamCoord = GetFinalRenderedCamCoord(),
                entityCoords = GetEntityCoords(pedId),
                distance = (0x0, l.GetDistance)(...finalRenderedCamCoord, ...entityCoords, true);
              let au = 0xf;
              if ((0x0, q.isMountedOrInVehicle)(pedId) || IsCinematicCamRendering()) {
                au = 0x28;
                const vehiclePedIsIn = GetVehiclePedIsIn(pedId, false);
                0x0 !== vehiclePedIsIn && IsThisModelABoat(GetEntityModel(vehiclePedIsIn)) && (au = 0x46);
              }
              if (distance > au && !IsEntityDead(pedId) && this.isLoggedIn) {
                if (!this.isPedInWhitelistZone(pedId, "Freecam")) {
                  const av = at;
                  if (at = finalRenderedCamCoord, !av) {
                    return;
                  }
                  const aw = 3.6 * (0x0, l.GetDistance)(...av, ...finalRenderedCamCoord, true);
                  aw > k.default.get("AntiFreecamSpeedThreshold", 0x32) && (as++, as >= 0x2 && (as = 0x0, await this.pushDetection({
                    type: 0xa,
                    data: ["distance(" + Math.round(distance) + "m)", "speed(" + aw.toFixed(0x1) + "km/h)"]
                  })));
                }
              } else {
                as = 0x0;
              }
            }, 0x3e8);
          }
          antiFreecamV4() {
            let as = null,
              at = null,
              au = 0x0;
            const hashKey = GetHashKey("OBJECT");
            t.default.schedule("d8", () => {
              var av, aw;
              aw = void 0x0;
              if (!k.default.get("AntiFreecam4", true)) {
                return;
              }
              const pedId = PlayerPedId(),
                selectedPedWeapon = GetSelectedPedWeapon(pedId);
              if (!IsGameplayCamRendering() || IsGameplayCamShaking() || 0x4 === GetFollowPedCamViewMode() || GetIsTaskActive(pedId, 0xc8) || selectedPedWeapon == hashKey || IsEntityPlayingAnim(pedId, "cellphone@self", "selfie", 0x3)) {
                return;
              }
              const finalRenderedCamCoord = GetFinalRenderedCamCoord(),
                finalRenderedCamRot = GetFinalRenderedCamRot();
              let ax = 0x0,
                ay = 0x0;
              if (null !== as && null !== at) {
                const az = finalRenderedCamCoord[0x0] - as[0x0],
                  ba = finalRenderedCamCoord[0x1] - as[0x1],
                  bb = finalRenderedCamCoord[0x2] - as[0x2];
                ax = Math.sqrt(az * az + ba * ba + bb * bb);
                const bc = finalRenderedCamRot[0x0] - at[0x0],
                  bd = finalRenderedCamRot[0x1] - at[0x1],
                  be = finalRenderedCamRot[0x2] - at[0x2];
                ay = Math.sqrt(bc * bc + bd * bd + be * be);
                let bf = 0x7;
                const renderingCam = GetRenderingCam();
                -0x1 !== renderingCam && (bf = 0x19);
                let bg = false;
                try {
                  "started" === GetResourceState("lb-phone") && (bg = !!(null === (av = global.exports["lb-phone"]) || void 0x0 === av ? void 0x0 : av.IsOpen()));
                } catch (bi) {
                  bg = false;
                }
                let bh = false;
                try {
                  "started" === GetResourceState("roadphone") && (bh = !!(null === (aw = global.exports.roadphone) || void 0x0 === aw ? void 0x0 : aw.isPhoneOpen()));
                } catch (bi) {
                  bh = false;
                }
                if (ay > bf && ay < 0x168 - bf && 0x0 === ax && !bg && !bh && (au++, au >= 0x5)) {
                  const bi = (0x0, q.getRunningAnimpostFxs)(),
                    selectedPedWeapon2 = GetSelectedPedWeapon(pedId);
                  this.pushDetection({
                    type: 0x49,
                    data: [],
                    debugData: ["rotationChange(" + ay.toFixed(0x2) + ")", "coordinateChange(" + ax.toFixed(0x2) + ")", "renderingCam(" + renderingCam + ")", "weapon(" + selectedPedWeapon2 + ")", "anims(" + bi.join(", ") + ")", "tasks(" + (0x0, q.getExpensivePedActiveTasks)(pedId).join(", ") + ")", "lb(" + bg + ")"],
                    secret: true,
                    video: true
                  });
                  au = 0x0;
                }
              }
              as = finalRenderedCamCoord;
              at = finalRenderedCamRot;
            }, 0x3e8);
          }
          entityValidation() {
            if ("gta5" !== k.default.get("Game")) {
              return;
            }
            const as = {},
              at = new Set();
            t.default.schedule("d10", async () => {
              if (!k.default.get("AntiClientVehicleSpawner", false)) {
                return;
              }
              const gamePool = GetGamePool("CVehicle");
              for (const au of gamePool) {
                if (at.has(au)) {
                  continue;
                }
                at.add(au);
                const [av] = GetEntityScript(au);
                if (null === av) {
                  continue;
                }
                if (0x0 === av) {
                  continue;
                }
                let aw = null;
                if ("" === av) {
                  aw = "no-owner";
                } else {
                  if ([new RegExp("startup", ""), new RegExp("scr_.*", "")].some(ax => {
                    return ax.test(av);
                  })) {
                    aw = "bad-owner";
                  } else {
                    if (av in as) {
                      continue;
                    }
                    "missing" === GetResourceState(av) ? aw = "missing-owner" : as[av] = true;
                  }
                }
                if (aw) {
                  const entityCoords = GetEntityCoords(au),
                    entityCoords2 = GetEntityCoords(PlayerPedId()),
                    distance = (0x0, l.GetDistance)(...entityCoords, ...entityCoords2, true);
                  if (distance > 0x64) {
                    continue;
                  }
                  const entityScript = GetEntityScript(au),
                    getEntityOwner = NetworkGetEntityOwner(au),
                    id = PlayerId(),
                    playerServerId = GetPlayerServerId(getEntityOwner),
                    playerServerId2 = GetPlayerServerId(id);
                  if (playerServerId === playerServerId2) {
                    const entityModel = GetEntityModel(au),
                      ax = !!NetworkGetEntityIsLocal(au),
                      entityArchetypeName = GetEntityArchetypeName(au),
                      entityPopulationType = GetEntityPopulationType(au),
                      entityType = GetEntityType(au),
                      getEntityIsNetworked = NetworkGetEntityIsNetworked(au),
                      entityVelocity = GetEntityVelocity(au),
                      getEntityNetScriptId = NetworkGetEntityNetScriptId(au),
                      pedInVehicleSeat = GetPedInVehicleSeat(au, -0x1),
                      vehicleType = GetVehicleType(au);
                    let ay = [],
                      az = 0x0;
                    pedInVehicleSeat && (az = GetScriptTaskStatus(pedInVehicleSeat, 0x55966344), ay = (0x0, q.getExpensivePedActiveTasks)(pedInVehicleSeat));
                    await this.pushDetection({
                      type: 0x50,
                      data: ["hash(" + entityModel + ")"],
                      debugData: [aw, "name(" + entityArchetypeName + ")", "isLocal(" + ax + ")", "playerId(" + id + ")", "owner(" + getEntityOwner + ")", "hash(" + entityModel + ")", "resource(" + av + ")", "newResource(" + entityScript + ")", "popType(" + entityPopulationType + ")", "type(" + entityType + ")", "vehicleType(" + vehicleType + ")", "isNetworked(" + getEntityIsNetworked + ")", "ownerServerId(" + playerServerId + ")", "playerServerId(" + playerServerId2 + ")", "entityId(" + au + ")", "velocity(" + entityVelocity.map(ba => {
                        return ba.toFixed(0x1);
                      }).join(", ") + ")", "driverTasks(" + ay.join(", ") + ")", "scriptTaskStatus(" + az + ")", "position(" + entityCoords.map(ba => {
                        return ba.toFixed(0x1);
                      }).join(", ") + ")", "playerPos(" + entityCoords2.map(ba => {
                        return ba.toFixed(0x1);
                      }).join(", ") + ")", "distance(" + distance.toFixed(0x1) + "m)", "netScriptId(" + getEntityNetScriptId + ")"]
                    });
                  }
                }
              }
            }, 0x1388);
          }
          renderClientIdentifier() {
            const as = [[0.01, 0.01], [0.01, 0.03], [0.01, 0.05], [0.01, 0.99], [0.97, 0.01], [0.97, 0.03], [0.97, 0.05], [0.97, 0.07], [0.97, .95], [0.97, 0.97], [0.97, 0.99], [0.2, 0.001], [0.3, 0.001], [0.4, 0.001], [0.5, 0.001], [0.6, 0.001], [0.7, 0.001], [0.8, 0.001], [0.2, 0.99], [0.3, 0.99], [0.4, 0.99], [0.5, 0.99], [0.6, 0.99], [0.7, 0.99], [0.8, 0.99]],
              at = () => {
                const au = 0x3a98 * Math.random() + 0x2710,
                  av = 0x2 * au,
                  aw = k.default.get("license");
                if (!aw) {
                  return;
                }
                const ax = aw.substring(aw.length - 0xa),
                  ay = as[Math.floor(Math.random() * as.length)];
                this.renderText(ax, ay[0x0], ay[0x1], au, [0xff, 0xff, 0xff, 0x50], 0.15);
                setTimeout(() => {
                  at();
                }, au + av);
              };
            at();
          }
          isPedUnderground(as) {
            const entityCoords = GetEntityCoords(as),
              [at] = GetGroundZFor_3dCoord(entityCoords[0x0], entityCoords[0x1], entityCoords[0x2] - 0.5, false);
            return !at;
          }
          hasRecentlyDiedOrSpawned() {
            return new Date().getTime() - Math.max(this.lastDeathTime, this.lastSpawnTime) < 0x1388;
          }
          isNearVehicle(as, at = 0x8) {
            const gamePool = GetGamePool("CVehicle"),
              entityCoords = GetEntityCoords(as);
            return gamePool.some(au => {
              const entityCoords2 = GetEntityCoords(au);
              return (0x0, l.GetDistance)(...entityCoords, ...entityCoords2, true) < at;
            });
          }
          isNearBoat(as, at = 0x19) {
            const gamePool = GetGamePool("CVehicle"),
              entityCoords = GetEntityCoords(as);
            return gamePool.some(au => {
              if (!IsThisModelABoat(GetEntityModel(au))) {
                return false;
              }
              const entityCoords2 = GetEntityCoords(au);
              return (0x0, l.GetDistance)(...entityCoords, ...entityCoords2, true) < at;
            });
          }
          isPedInWhitelistZone(as, at) {
            try {
              const entityCoords = GetEntityCoords(as);
              return k.default.get("DetectionWhitelistSettings", []).some(au => {
                if (!au.whitelist.includes(at)) {
                  return false;
                }
                const position = au.position;
                return (0x0, l.GetDistance)(...entityCoords, ...position, true) < au.radius;
              });
            } catch (au) {
              return false;
            }
          }
          heartbeat(as) {
            const pedId = PlayerPedId(),
              at = (0x0, am.drainShots)(),
              au = Object.assign({
                player: {
                  pos: GetEntityCoords(pedId).map(Math.round),
                  weapon: GetSelectedPedWeapon(pedId)
                },
                detections: as,
                time: GetNetworkTime(),
                nonce: (0x0, l.RandomStr)(0x18)
              }, at.length ? {
                shots: at
              } : {});
            this.sendMessage("heartbeat", au);
            this.detectionsList = [];
          }
          getCaptureType(as) {
            const at = k.default.get("DetectionScreenCaptureTypes", {});
            let screenshot = "screenshot";
            return as in at && (screenshot = at[as]), screenshot;
          }
          async pushDetection(as) {
            var at;
            if (k.default.get("BypassedDetections", []).includes(as.type)) {
              return void this.detectionsList.push(Object.assign(Object.assign({}, as), {
                screenshot: void 0x0,
                captureStatus: "bypassed"
              }));
            }
            const au = this.detectionsList.find(aw => {
              return aw.type == as.type;
            });
            if (au) {
              return void this.detectionsList.push(Object.assign(Object.assign({}, as), {
                screenshot: void 0x0,
                captureStatus: "skipped_burst",
                captureOn: au.captureOn
              }));
            }
            if (as.screenshot || "gta5" !== k.default.get("Game")) {
              return void this.detectionsList.push(as);
            }
            as.captureOn = new Date().toISOString();
            let av = this.getCaptureType(as.type);
            if (as.video && (av = "video"), "video" === av && this.clipInProgress) {
              try {
                as.screenshot = await this.getScreenshit();
              } catch (aw) {
                as.captureStatus = "busy";
              }
              this.detectionsList.push(as);
            } else {
              try {
                as.screenshot = "video" == av ? await this.getVideoClip() : await this.getScreenshit();
              } catch (aw) {
                as.captureStatus = "failed";
                as.captureError = null !== (at = null == aw ? void 0x0 : aw.message) && void 0x0 !== at ? at : String(aw);
              }
              this.detectionsList.push(as);
            }
          }
          getUploadUrl() {
            return "" + k.default.get("ScreenshotIngestUrl", "https://ss.fini.dev/upload/") + "?serverid=" + k.default.get("ServerId", 0x0) + "&auth=" + k.default.get("ScreenshotToken", "");
          }
          getScreenshit() {
            return new Promise((as, at) => {
              if (k.default.get("LogCountExeeded", false)) {
                return at("Log count exceeded");
              }
              const au = this.getUploadUrl();
              (0x0, u.fetchNui)("SSUpload", {
                url: au
              }).then(av => {
                return as(av.url);
              }).catch(av => {
                at("Failed to get screenshot: " + av.message || 0x0);
              });
              setTimeout(() => {
                at("Failed to get screenshot: timed out");
              }, 0x3a98);
            });
          }
          getScreenshotObjectUrl() {
            return new Promise((as, at) => {
              if (k.default.get("LogCountExeeded", false)) {
                return at("Log count exceeded");
              }
              (0x0, u.fetchNui)("SSStore").then(au => {
                return as(au.url);
              }).catch(au => {
                return at("Failed to capture screenshot: " + (au.message || au));
              });
              setTimeout(() => {
                at("Failed to capture screenshot: timed out");
              }, 0x3a98);
            });
          }
          async getVideoClip() {
            if (k.default.get("LogCountExeeded", false)) {
              throw "Log count exceeded";
            }
            if (this.clipInProgress) {
              throw "already_recording (" + (Date.now() - this.lastClipTime) + "ms ago)";
            }
            this.clipInProgress = true;
            this.lastClipTime = Date.now();
            try {
              if (k.default.get("RewindRecording", false)) {
                try {
                  return await this.fetchRewindClip();
                } catch (as) {}
              }
              return await this.fetchLiveClip();
            } finally {
              this.clipInProgress = false;
            }
          }
          fetchRewindClip() {
            return new Promise((as, at) => {
              let au = false;
              const av = ax => {
                  au || (au = true, at(ax));
                },
                aw = this.getUploadUrl();
              (0x0, u.fetchNui)("GetRewindClip", {
                uploadUrl: aw
              }).then(ax => {
                var ay, az;
                az = void 0x0;
                (null == ax ? void 0x0 : ax.rewindUnavailable) ? av("rewind_unavailable: " + (null !== (ay = ax.message) && void 0x0 !== ay ? ay : "unknown")) : (null == ax ? void 0x0 : ax.url) ? (az = ax.url, au || (au = true, as(az))) : av("rewind_no_url");
              }).catch(ax => {
                return av("rewind_failed: " + (ax.message || ax));
              });
              setTimeout(() => {
                return av("rewind_timeout");
              }, 0x61a8);
            });
          }
          fetchLiveClip() {
            return new Promise((as, at) => {
              let au = false;
              const av = ax => {
                  au || (au = true, at(ax));
                },
                aw = this.getUploadUrl();
              (0x0, u.fetchNui)("GetClip", {
                duration: 0x1b58,
                uploadUrl: aw
              }).then(ax => {
                var ay;
                return ay = ax.url, void (au || (au = true, as(ay)));
              }).catch(ax => {
                return av("Failed to get video clip: " + (ax.message || ax));
              });
              setTimeout(() => {
                return av("Failed to get video clip: timed out");
              }, 0x7530);
            });
          }
          uploadScreenshotData(as) {
            return new Promise((at, au) => {
              if (k.default.get("LogCountExeeded", false)) {
                return au("Log count exceeded");
              }
              const av = (0x0, l.RandomStr)(0x18);
              SendNUIMessage({
                callbackUrl: av,
                type: "FiniAC:SSSend",
                url: this.getUploadUrl(),
                field: "screenshot",
                imageUri: as
              });
              RegisterRawNuiCallback(av, (aw, ax) => {
                ax({
                  success: true
                });
                try {
                  const ay = JSON.parse(aw.body);
                  at(ay.url);
                } catch (ay) {
                  au(ay.message);
                }
              });
              setTimeout(() => {
                au("Failed to upload screenshot: timed out");
              }, 0x3a98);
            });
          }
          renderText(as, at, au, av, aw = [0xff, 0xff, 0xff, 0xff], ax = 0.25) {
            "rdr3" !== k.default.get("Game") && t.default.schedule("rt", () => {
              SetTextFont(0x0);
              SetTextScale(ax, ax);
              SetTextColour(...aw);
              SetTextOutline();
              BeginTextCommandDisplayText("STRING");
              AddTextComponentSubstringPlayerName(as);
              EndTextCommandDisplayText(at, au);
            }, 0x0, av);
          }
          getTimings() {
            if (!k.default.get("ReportTimings", true)) {
              return null;
            }
            try {
              let setting = (0x0, o.GetSetting)(0x3ac),
                setting2 = (0x0, o.GetSetting)(0x3ad);
              if (!setting) {
                const as = Math.floor(Date.now() / 0x3e8);
                (0x0, o.SetSetting)(0x3ac, as);
                setting = as;
              }
              if (!setting2) {
                const as = Math.floor(0x77359400 * Math.random());
                (0x0, o.SetSetting)(0x3ad, as);
                setting2 = as;
              }
              return [setting, setting2];
            } catch (as) {
              return null;
            }
          }
        }
        h.default = clientAC;
        globalThis.ClientAC = clientAC;
        globalThis.Config = k.default;
      },
      [0x230]: (g, h, i) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        const j = (0x0, i(0x9).RandomStr)(0x10);
        h.default = class {
          constructor(clientAC) {
            this.clientAC = clientAC;
            global.exports("CheckAuth", (k, l) => {
              return k === j;
            });
            global.exports("ClientHook", this.performHook.bind(this));
            on("FiniAC:Client:WD", (k, l) => {
              k === j && this.clientAC.pushDetection({
                type: 0x4b,
                data: ["WaitDev", ...l.map(m => {
                  return JSON.stringify(m);
                })],
                secret: true
              });
            });
          }
          performWaitHook() {}
          performHook(k, l) {
            return [true, null];
          }
        };
      },
      [0x5f]: function (g, h, i) {
        var j = this && this.__importDefault || function (w) {
          return w && w.__esModule ? w : {
            default: w
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.clientState = void 0x0;
        h.getCameraMovement = function (w) {
          if (v < 0x2) {
            return {
              pitch: 0x0,
              yaw: 0x0,
              total: 0x0
            };
          }
          const x = r[(u - 0x1 + 0x64) % 0x64] - w;
          let y = 0x0,
            z = 0x0;
          const aa = Math.min(v, 0x64);
          for (let ab = 0x1; ab < aa; ab++) {
            const ac = (u - ab + 0x64) % 0x64,
              ad = (u - ab - 0x1 + 0x64) % 0x64;
            if (r[ad] < x) {
              break;
            }
            y += Math.abs(s[ac] - s[ad]);
            z += Math.abs(t[ac] - t[ad]);
          }
          return {
            pitch: y,
            yaw: z,
            total: y + z
          };
        };
        const k = j(i(0x146)),
          l = i(0x95),
          m = j(i(0xf0)),
          n = i(0x2d7);
        h.clientState = (0x0, l.createSubscribable)({
          lastShotAtMs: 0x0,
          lastShotFrame: 0x0,
          lastAimingAtMs: 0x0,
          lastCoverAtMs: 0x0,
          isAiming: false,
          isFiring: false,
          fovChangeAtMs: 0x0,
          hasErr: false,
          money: {
            cash: 0x0,
            bank: 0x0
          },
          weapon: 0x0,
          weaponGroup: 0x0,
          ped: 0x0,
          shoulderSwitchedAtMs: 0x0,
          playerShot: null,
          playerBulletImpact: null,
          playerHitPlayer: null,
          shot: null,
          pedCoords: [0x0, 0x0, 0x0],
          isInVehicle: false,
          cutsceneActiveAtMs: 0x0
        });
        let o = false,
          p = false,
          q = 0x0;
        const r = new Float64Array(0x64),
          s = new Float32Array(0x64),
          t = new Float32Array(0x64);
        let u = 0x0,
          v = 0x0;
        k.default.schedule("cs:f", () => {
          try {
            const w = "rdr3" === m.default.get("Game"),
              pedId = PlayerPedId();
            h.clientState.update({
              ped: pedId
            });
            const x = w ? IsPedShooting(pedId) : GetPedResetFlag(pedId, 0xe);
            x !== p && (p = x, h.clientState.update({
              isFiring: x
            }));
            x && h.clientState.update({
              lastShotAtMs: Date.now(),
              lastShotFrame: GetFrameCount()
            });
            const gameplayCamRot = GetGameplayCamRot(0x2);
            r[u] = Date.now();
            s[u] = gameplayCamRot[0x0];
            t[u] = gameplayCamRot[0x2];
            u = (u + 0x1) % 0x64;
            v < 0x64 && v++;
            const aimCamActive = IsAimCamActive();
            if (aimCamActive !== o && (o = aimCamActive, h.clientState.update({
              isAiming: o
            }), aimCamActive && h.clientState.update({
              lastAimingAtMs: Date.now()
            })), w) {
              IsDisabledControlJustPressed(0x0, 0x827e9ee8) && h.clientState.update({
                shoulderSwitchedAtMs: Date.now()
              });
            }
          } catch (w) {
            throw h.clientState.update({
              hasErr: true
            }), w;
          }
        }, 0x0);
        k.default.schedule("cs:s", () => {
          try {
            const ped = h.clientState.ped;
            (IsPedAimingFromCover(ped) || IsPedInCover(ped, false) || IsPedGoingIntoCover(ped)) && h.clientState.update({
              lastCoverAtMs: Date.now()
            });
            const finalRenderedCamFov = GetFinalRenderedCamFov();
            Math.abs(finalRenderedCamFov - q) > 1.5 && (q = finalRenderedCamFov, h.clientState.update({
              fovChangeAtMs: Date.now()
            }));
            const selectedPedWeapon = GetSelectedPedWeapon(ped);
            h.clientState.update({
              weapon: selectedPedWeapon,
              weaponGroup: GetWeapontypeGroup(selectedPedWeapon)
            });
            h.clientState.update({
              pedCoords: GetEntityCoords(ped),
              isInVehicle: (0x0, n.isMountedOrInVehicle)(ped)
            });
            IsCutsceneActive() && h.clientState.update({
              cutsceneActiveAtMs: Date.now()
            });
          } catch (w) {
            throw h.clientState.update({
              hasErr: true
            }), w;
          }
        }, 0x4b);
      },
      [0x2d7]: (g, h) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.getExpensivePedActiveTasks = void 0x0;
        h.isMountedOrInVehicle = function (i) {
          return IsPedInAnyVehicle(i, true) || IsPedOnMount(i);
        };
        h.getRunningAnimpostFxs = function () {
          const i = ["SwitchHUDIn", "SwitchHUDOut", "FocusIn", "FocusOut", "MinigameEndNeutral", "MinigameEndTrevor", "MinigameEndFranklin", "MinigameEndMichael", "MinigameTransitionOut", "MinigameTransitionIn", "SwitchShortNeutralIn", "SwitchShortFranklinIn", "SwitchShortTrevorIn", "SwitchShortMichaelIn", "SwitchOpenMichaelIn", "SwitchOpenFranklinIn", "SwitchOpenTrevorIn", "SwitchHUDMichaelOut", "SwitchHUDFranklinOut", "SwitchHUDTrevorOut", "SwitchShortFranklinMid", "SwitchShortMichaelMid", "SwitchShortTrevorMid", "DeathFailOut", "CamPushInNeutral", "CamPushInFranklin", "CamPushInMichael", "CamPushInTrevor", "SwitchSceneFranklin", "SwitchSceneTrevor", "SwitchSceneMichael", "SwitchSceneNeutral", "MP_Celeb_Win", "MP_Celeb_Win_Out", "MP_Celeb_Lose", "MP_Celeb_Lose_Out", "DeathFailNeutralIn", "DeathFailMPDark", "DeathFailMPIn", "MP_Celeb_Preload_Fade", "PeyoteEndOut", "PeyoteEndIn", "PeyoteIn", "PeyoteOut", "MP_race_crash", "SuccessFranklin", "SuccessTrevor", "SuccessMichael", "DrugsMichaelAliensFightIn", "DrugsMichaelAliensFight", "DrugsMichaelAliensFightOut", "DrugsTrevorClownsFightIn", "DrugsTrevorClownsFight", "DrugsTrevorClownsFightOut", "HeistCelebPass", "HeistCelebPassBW", "HeistCelebEnd", "HeistCelebToast", "MenuMGHeistIn", "MenuMGTournamentIn", "MenuMGSelectionIn", "ChopVision", "DMT_flight_intro", "DMT_flight", "DrugsDrivingIn", "DrugsDrivingOut", "SwitchOpenNeutralFIB5", "HeistLocate", "MP_job_load", "RaceTurbo", "MP_intro_logo", "HeistTripSkipFade", "MenuMGHeistOut", "MP_corona_switch", "MenuMGSelectionTint", "SuccessNeutral", "ExplosionJosh3", "SniperOverlay", "RampageOut", "Rampage", "Dont_tazeme_bro"],
            j = [];
          for (const k of i) AnimpostfxIsRunning(k) && j.push(k);
          return j;
        };
        h.getExpensivePedActiveTasks = i => {
          return Object.entries({
            CTaskHandsUp: 0x0,
            CTaskClimbLadder: 0x1,
            CTaskExitVehicle: 0x2,
            CTaskCombatRoll: 0x3,
            CTaskAimGunOnFoot: 0x4,
            CTaskMovePlayer: 0x5,
            CTaskPlayerOnFoot: 0x6,
            CTaskWeapon: 0x8,
            CTaskPlayerWeapon: 0x9,
            CTaskPlayerIdles: 0xa,
            CTaskAimGun: 0xc,
            CTaskComplex: 0xc,
            CTaskFSMClone: 0xc,
            CTaskMotionBase: 0xc,
            CTaskMove: 0xc,
            CTaskMoveBase: 0xc,
            CTaskNMBehaviour: 0xc,
            CTaskNavBase: 0xc,
            CTaskScenario: 0xc,
            CTaskSearchBase: 0xc,
            CTaskSearchInVehicleBase: 0xc,
            CTaskShockingEvent: 0xc,
            CTaskTrainBase: 0xc,
            CTaskVehicleFSM: 0xc,
            CTaskVehicleGoTo: 0xc,
            CTaskVehicleMissionBase: 0xc,
            CTaskVehicleTempAction: 0xc,
            CTaskPause: 0xe,
            CTaskDoNothing: 0xf,
            CTaskGetUp: 0x10,
            CTaskGetUpAndStandStill: 0x11,
            CTaskFallOver: 0x12,
            CTaskFallAndGetUp: 0x13,
            CTaskCrawl: 0x14,
            CTaskComplexOnFire: 0x19,
            CTaskDamageElectric: 0x1a,
            CTaskTriggerLookAt: 0x1c,
            CTaskClearLookAt: 0x1d,
            CTaskSetCharDecisionMaker: 0x1e,
            CTaskSetPedDefensiveArea: 0x1f,
            CTaskUseSequence: 0x20,
            CTaskMoveStandStill: 0x22,
            CTaskComplexControlMovement: 0x23,
            CTaskMoveSequence: 0x24,
            CTaskAmbientClips: 0x26,
            CTaskMoveInAir: 0x27,
            CTaskNetworkClone: 0x28,
            CTaskUseClimbOnRoute: 0x29,
            CTaskUseDropDownOnRoute: 0x2a,
            CTaskUseLadderOnRoute: 0x2b,
            CTaskSetBlockingOfNonTemporaryEvents: 0x2c,
            CTaskForceMotionState: 0x2d,
            CTaskSlopeScramble: 0x2e,
            CTaskGoToAndClimbLadder: 0x2f,
            CTaskClimbLadderFully: 0x30,
            CTaskRappel: 0x31,
            CTaskVault: 0x32,
            CTaskDropDown: 0x33,
            CTaskAffectSecondaryBehaviour: 0x34,
            CTaskAmbientLookAtEvent: 0x35,
            CTaskOpenDoor: 0x36,
            CTaskShovePed: 0x37,
            CTaskSwapWeapon: 0x38,
            CTaskGeneralSweep: 0x39,
            CTaskPolice: 0x3a,
            CTaskPoliceOrderResponse: 0x3b,
            CTaskPursueCriminal: 0x3c,
            CTaskArrestPed: 0x3e,
            CTaskArrestPed2: 0x3f,
            CTaskBusted: 0x40,
            CTaskFirePatrol: 0x41,
            CTaskHeliOrderResponse: 0x42,
            CTaskHeliPassengerRappel: 0x43,
            CTaskAmbulancePatrol: 0x44,
            CTaskPoliceWantedResponse: 0x45,
            CTaskSwat: 0x46,
            CTaskSwatWantedResponse: 0x48,
            CTaskSwatOrderResponse: 0x49,
            CTaskSwatGoToStagingArea: 0x4a,
            CTaskSwatFollowInLine: 0x4b,
            CTaskWitness: 0x4c,
            CTaskGangPatrol: 0x4d,
            CTaskArmy: 0x4e,
            CTaskShockingEventWatch: 0x50,
            CTaskShockingEventGoto: 0x52,
            CTaskShockingEventHurryAway: 0x53,
            CTaskShockingEventReactToAircraft: 0x54,
            CTaskShockingEventReact: 0x55,
            CTaskShockingEventBackAway: 0x56,
            CTaskShockingPoliceInvestigate: 0x57,
            CTaskShockingEventStopAndStare: 0x58,
            CTaskShockingNiceCarPicture: 0x59,
            CTaskShockingEventThreatResponse: 0x5a,
            CTaskTakeOffHelmet: 0x5c,
            CTaskCarReactToVehicleCollision: 0x5d,
            CTaskCarReactToVehicleCollisionGetOut: 0x5f,
            CTaskDyingDead: 0x61,
            CTaskWanderingScenario: 0x64,
            CTaskWanderingInRadiusScenario: 0x65,
            CTaskMoveBetweenPointsScenario: 0x67,
            CTaskChatScenario: 0x68,
            CTaskCowerScenario: 0x6a,
            CTaskDeadBodyScenario: 0x6b,
            CTaskSayAudio: 0x72,
            CTaskWaitForSteppingOut: 0x74,
            CTaskCoupleScenario: 0x75,
            CTaskUseScenario: 0x76,
            CTaskUseVehicleScenario: 0x77,
            CTaskUnalerted: 0x78,
            CTaskStealVehicle: 0x79,
            CTaskReactToPursuit: 0x7a,
            CTaskHitWall: 0x7d,
            CTaskCower: 0x7e,
            CTaskCrouch: 0x7f,
            CTaskMelee: 0x80,
            CTaskMoveMeleeMovement: 0x81,
            CTaskMeleeActionResult: 0x82,
            CTaskMeleeUpperbodyAnims: 0x83,
            CTaskMoVEScripted: 0x85,
            CTaskScriptedAnimation: 0x86,
            CTaskSynchronizedScene: 0x87,
            CTaskComplexEvasiveStep: 0x89,
            CTaskWalkRoundCarWhileWandering: 0x8a,
            CTaskComplexStuckInAir: 0x8c,
            CTaskWalkRoundEntity: 0x8d,
            CTaskMoveWalkRoundVehicle: 0x8e,
            CTaskReactToGunAimedAt: 0x90,
            CTaskDuckAndCover: 0x92,
            CTaskAggressiveRubberneck: 0x93,
            CTaskInVehicleBasic: 0x96,
            CTaskCarDriveWander: 0x97,
            CTaskLeaveAnyCar: 0x98,
            CTaskComplexGetOffBoat: 0x99,
            CTaskCarSetTempAction: 0x9b,
            CTaskBringVehicleToHalt: 0x9c,
            CTaskCarDrive: 0x9d,
            CTaskPlayerDrive: 0x9f,
            CTaskEnterVehicle: 0xa0,
            CTaskEnterVehicleAlign: 0xa1,
            CTaskOpenVehicleDoorFromOutside: 0xa2,
            CTaskEnterVehicleSeat: 0xa3,
            CTaskCloseVehicleDoorFromInside: 0xa4,
            CTaskInVehicleSeatShuffle: 0xa5,
            CTaskExitVehicleSeat: 0xa7,
            CTaskCloseVehicleDoorFromOutside: 0xa8,
            CTaskControlVehicle: 0xa9,
            CTaskMotionInAutomobile: 0xaa,
            CTaskMotionOnBicycle: 0xab,
            CTaskMotionOnBicycleController: 0xac,
            CTaskMotionInVehicle: 0xad,
            CTaskMotionInTurret: 0xae,
            CTaskReactToBeingJacked: 0xaf,
            CTaskReactToBeingAskedToLeaveVehicle: 0xb0,
            CTaskTryToGrabVehicleDoor: 0xb1,
            CTaskGetOnTrain: 0xb2,
            CTaskGetOffTrain: 0xb3,
            CTaskRideTrain: 0xb4,
            CTaskMountThrowProjectile: 0xbe,
            CTaskGoToCarDoorAndStandStill: 0xc3,
            CTaskMoveGoToVehicleDoor: 0xc4,
            CTaskSetPedInVehicle: 0xc5,
            CTaskSetPedOutOfVehicle: 0xc6,
            CTaskVehicleMountedWeapon: 0xc7,
            CTaskVehicleGun: 0xc8,
            CTaskVehicleProjectile: 0xc9,
            CTaskSmashCarWindow: 0xcc,
            CTaskMoveGoToPoint: 0xcd,
            CTaskMoveAchieveHeading: 0xce,
            CTaskMoveFaceTarget: 0xcf,
            CTaskComplexGoToPointAndStandStillTimed: 0xd0,
            CTaskMoveGoToPointAndStandStill: 0xd0,
            CTaskMoveFollowPointRoute: 0xd1,
            CTaskMoveSeekEntity_CEntitySeekPosCalculatorStandard: 0xd2,
            CTaskMoveSeekEntity_CEntitySeekPosCalculatorLastNavMeshIntersection: 0xd3,
            CTaskMoveSeekEntity_CEntitySeekPosCalculatorLastNavMeshIntersection2: 0xd4,
            CTaskMoveSeekEntity_CEntitySeekPosCalculatorXYOffsetFixed: 0xd5,
            CTaskMoveSeekEntity_CEntitySeekPosCalculatorXYOffsetFixed2: 0xd6,
            CTaskExhaustedFlee: 0xd7,
            CTaskGrowlAndFlee: 0xd8,
            CTaskScenarioFlee: 0xd9,
            CTaskSmartFlee: 0xda,
            CTaskFlyAway: 0xdb,
            CTaskWalkAway: 0xdc,
            CTaskWander: 0xdd,
            CTaskWanderInArea: 0xde,
            CTaskFollowLeaderInFormation: 0xdf,
            CTaskGoToPointAnyMeans: 0xe0,
            CTaskTurnToFaceEntityOrCoord: 0xe1,
            CTaskFollowLeaderAnyMeans: 0xe2,
            CTaskFlyToPoint: 0xe4,
            CTaskFlyingWander: 0xe5,
            CTaskGoToPointAiming: 0xe6,
            CTaskGoToScenario: 0xe7,
            CTaskSeekEntityAiming: 0xe9,
            CTaskSlideToCoord: 0xea,
            CTaskSwimmingWander: 0xeb,
            CTaskMoveTrackingEntity: 0xed,
            CTaskMoveFollowNavMesh: 0xee,
            CTaskMoveGoToPointOnRoute: 0xef,
            CTaskEscapeBlast: 0xf0,
            CTaskMoveWander: 0xf1,
            CTaskMoveBeInFormation: 0xf2,
            CTaskMoveCrowdAroundLocation: 0xf3,
            CTaskMoveCrossRoadAtTrafficLights: 0xf4,
            CTaskMoveWaitForTraffic: 0xf5,
            CTaskMoveGoToPointStandStillAchieveHeading: 0xf6,
            CTaskMoveGetOntoMainNavMesh: 0xfb,
            CTaskMoveSlideToCoord: 0xfc,
            CTaskMoveGoToPointRelativeToEntityAndStandStill: 0xfd,
            CTaskHelicopterStrafe: 0xfe,
            CTaskGetOutOfWater: 0x100,
            CTaskMoveFollowEntityOffset: 0x103,
            CTaskFollowWaypointRecording: 0x105,
            CTaskMotionPed: 0x108,
            CTaskMotionPedLowLod: 0x109,
            CTaskHumanLocomotion: 0x10c,
            CTaskMotionBasicLocomotionLowLod: 0x10d,
            CTaskMotionStrafing: 0x10e,
            CTaskMotionTennis: 0x10f,
            CTaskMotionAiming: 0x110,
            CTaskBirdLocomotion: 0x111,
            CTaskFlightlessBirdLocomotion: 0x112,
            CTaskFishLocomotion: 0x116,
            CTaskQuadLocomotion: 0x117,
            CTaskMotionDiving: 0x118,
            CTaskMotionSwimming: 0x119,
            CTaskMotionParachuting: 0x11a,
            CTaskMotionDrunk: 0x11b,
            CTaskRepositionMove: 0x11c,
            CTaskMotionAimingTransition: 0x11d,
            CTaskThrowProjectile: 0x11e,
            CTaskCover: 0x11f,
            CTaskMotionInCover: 0x120,
            CTaskAimAndThrowProjectile: 0x121,
            CTaskGun: 0x122,
            CTaskAimFromGround: 0x123,
            CTaskAimGunVehicleDriveBy: 0x127,
            CTaskAimGunScripted: 0x128,
            CTaskReloadGun: 0x12a,
            CTaskWeaponBlocked: 0x12b,
            CTaskEnterCover: 0x12c,
            CTaskExitCover: 0x12d,
            CTaskAimGunFromCoverIntro: 0x12e,
            CTaskAimGunFromCoverOutro: 0x12f,
            CTaskAimGunBlindFire: 0x130,
            CTaskCombatClosestTargetInArea: 0x133,
            CTaskCombatAdditionalTask: 0x134,
            CTaskInCover: 0x135,
            CTaskAimSweep: 0x139,
            CTaskSharkCircle: 0x13f,
            CTaskSharkAttack: 0x140,
            CTaskAgitated: 0x141,
            CTaskAgitatedAction: 0x142,
            CTaskConfront: 0x143,
            CTaskIntimidate: 0x144,
            CTaskShove: 0x145,
            CTaskShoved: 0x146,
            CTaskCrouchToggle: 0x148,
            CTaskRevive: 0x149,
            CTaskParachute: 0x14f,
            CTaskParachuteObject: 0x150,
            CTaskTakeOffPedVariation: 0x151,
            CTaskCombatSeekCover: 0x154,
            CTaskCombatFlank: 0x156,
            CTaskCombat: 0x157,
            CTaskCombatMounted: 0x158,
            CTaskMoveCircle: 0x159,
            CTaskMoveCombatMounted: 0x15a,
            CTaskSearch: 0x15b,
            CTaskSearchOnFoot: 0x15c,
            CTaskSearchInAutomobile: 0x15d,
            CTaskSearchInBoat: 0x15e,
            CTaskSearchInHeli: 0x15f,
            CTaskThreatResponse: 0x160,
            CTaskInvestigate: 0x161,
            CTaskStandGuardFSM: 0x162,
            CTaskPatrol: 0x163,
            CTaskShootAtTarget: 0x164,
            CTaskSetAndGuardArea: 0x165,
            CTaskStandGuard: 0x166,
            CTaskSeparate: 0x167,
            CTaskStayInCover: 0x168,
            CTaskVehicleCombat: 0x169,
            CTaskVehiclePersuit: 0x16a,
            CTaskVehicleChase: 0x16b,
            CTaskDraggingToSafety: 0x16c,
            CTaskDraggedToSafety: 0x16d,
            CTaskVariedAimPose: 0x16e,
            CTaskMoveWithinAttackWindow: 0x16f,
            CTaskMoveWithinDefensiveArea: 0x170,
            CTaskShootOutTire: 0x171,
            CTaskShellShocked: 0x172,
            CTaskBoatChase: 0x173,
            CTaskBoatCombat: 0x174,
            CTaskBoatStrafe: 0x175,
            CTaskHeliChase: 0x176,
            CTaskHeliCombat: 0x177,
            CTaskSubmarineCombat: 0x178,
            CTaskSubmarineChase: 0x179,
            CTaskPlaneChase: 0x17a,
            CTaskTargetUnreachable: 0x17b,
            CTaskTargetUnreachableInInterior: 0x17c,
            CTaskTargetUnreachableInExterior: 0x17d,
            CTaskStealthKill: 0x17e,
            CTaskWrithe: 0x17f,
            CTaskAdvance: 0x180,
            CTaskCharge: 0x181,
            CTaskMoveToTacticalPoint: 0x182,
            CTaskToHurtTransit: 0x183,
            CTaskAnimatedHitByExplosion: 0x184,
            CTaskNMRelax: 0x185,
            CTaskNMPose: 0x187,
            CTaskNMBrace: 0x188,
            CTaskNMBuoyancy: 0x189,
            CTaskNMInjuredOnGround: 0x18a,
            CTaskNMShot: 0x18b,
            CTaskNMHighFall: 0x18c,
            CTaskNMBalance: 0x18d,
            CTaskNMElectrocute: 0x18e,
            CTaskNMPrototype: 0x18f,
            CTaskNMExplosion: 0x190,
            CTaskNMOnFire: 0x191,
            CTaskNMScriptControl: 0x192,
            CTaskNMJumpRollFromRoadVehicle: 0x193,
            CTaskNMFlinch: 0x194,
            CTaskNMSit: 0x195,
            CTaskNMFallDown: 0x196,
            CTaskBlendFromNM: 0x197,
            CTaskNMControl: 0x198,
            CTaskNMDangle: 0x199,
            CTaskNMGenericAttach: 0x19c,
            CTaskNMDraggingToSafety: 0x19e,
            CTaskNMThroughWindscreen: 0x19f,
            CTaskNMRiverRapids: 0x1a0,
            CTaskNMSimple: 0x1a1,
            CTaskRageRagdoll: 0x1a2,
            CTaskJumpVault: 0x1a5,
            CTaskJump: 0x1a6,
            CTaskFall: 0x1a7,
            CTaskReactAimWeapon: 0x1a9,
            CTaskChat: 0x1aa,
            CTaskMobilePhone: 0x1ab,
            CTaskReactToDeadPed: 0x1ac,
            CTaskSearchForUnknownThreat: 0x1ae,
            CTaskBomb: 0x1b0,
            CTaskDetonator: 0x1b1,
            CTaskAnimatedAttach: 0x1b3,
            CTaskCutScene: 0x1b9,
            CTaskReactToExplosion: 0x1ba,
            CTaskReactToImminentExplosion: 0x1bb,
            CTaskDiveToGround: 0x1bc,
            CTaskReactAndFlee: 0x1bd,
            CTaskSidestep: 0x1be,
            CTaskCallPolice: 0x1bf,
            CTaskReactInDirection: 0x1c0,
            CTaskReactToBuddyShot: 0x1c1,
            CTaskVehicleGoToAutomobileNew: 0x1c6,
            CTaskVehicleGoToPlane: 0x1c7,
            CTaskVehicleGoToHelicopter: 0x1c8,
            CTaskVehicleGoToSubmarine: 0x1c9,
            CTaskVehicleGoToBoat: 0x1ca,
            CTaskVehicleGoToPointAutomobile: 0x1cb,
            CTaskVehicleGoToPointWithAvoidanceAutomobile: 0x1cc,
            CTaskVehiclePursue: 0x1cd,
            CTaskVehicleRam: 0x1ce,
            CTaskVehicleSpinOut: 0x1cf,
            CTaskVehicleApproach: 0x1d0,
            CTaskVehicleThreePointTurn: 0x1d1,
            CTaskVehicleDeadDriver: 0x1d2,
            CTaskVehicleCruiseNew: 0x1d3,
            CTaskVehicleCruiseBoat: 0x1d4,
            CTaskVehicleStop: 0x1d5,
            CTaskVehiclePullOver: 0x1d6,
            CTaskVehiclePassengerExit: 0x1d7,
            CTaskVehicleFlee: 0x1d8,
            CTaskVehicleFleeAirborne: 0x1d9,
            CTaskVehicleFleeBoat: 0x1da,
            CTaskVehicleFollowRecording: 0x1db,
            CTaskVehicleFollow: 0x1dc,
            CTaskVehicleBlock: 0x1dd,
            CTaskVehicleBlockCruiseInFront: 0x1de,
            CTaskVehicleBlockBrakeInFront: 0x1df,
            CTaskVehicleBlockBackAndForth: 0x1de,
            CTaskVehicleCrash: 0x1e1,
            CTaskVehicleLand: 0x1e2,
            CTaskVehicleLandPlane: 0x1e3,
            CTaskVehicleHover: 0x1e4,
            CTaskVehicleAttack: 0x1e5,
            CTaskVehicleAttackTank: 0x1e6,
            CTaskVehicleCircle: 0x1e7,
            CTaskVehiclePoliceBehaviour: 0x1e8,
            CTaskVehiclePoliceBehaviourHelicopter: 0x1e9,
            CTaskVehiclePoliceBehaviourBoat: 0x1ea,
            CTaskVehicleEscort: 0x1eb,
            CTaskVehicleHeliProtect: 0x1ec,
            CTaskVehiclePlayerDriveAutomobile: 0x1ee,
            CTaskVehiclePlayerDriveBike: 0x1ef,
            CTaskVehiclePlayerDriveBoat: 0x1f0,
            CTaskVehiclePlayerDriveSubmarine: 0x1f1,
            CTaskVehiclePlayerDriveSubmarineCar: 0x1f2,
            CTaskVehiclePlayerDriveAmphibiousAutomobile: 0x1f3,
            CTaskVehiclePlayerDrivePlane: 0x1f4,
            CTaskVehiclePlayerDriveHeli: 0x1f5,
            CTaskVehiclePlayerDriveAutogyro: 0x1f6,
            CTaskVehiclePlayerDriveDiggerArm: 0x1f7,
            CTaskVehiclePlayerDriveTrain: 0x1f8,
            CTaskVehiclePlaneChase: 0x1f9,
            CTaskVehicleNoDriver: 0x1fa,
            CTaskVehicleAnimation: 0x1fb,
            CTaskVehicleConvertibleRoof: 0x1fc,
            CTaskVehicleParkNew: 0x1fd,
            CTaskVehicleFollowWaypointRecording: 0x1fe,
            CTaskVehicleGoToNavmesh: 0x1ff,
            CTaskVehicleReactToCopSiren: 0x200,
            CTaskVehicleGotoLongRange: 0x201,
            CTaskVehicleWait: 0x202,
            CTaskVehicleReverse: 0x203,
            CTaskVehicleBrake: 0x204,
            CTaskVehicleHandBrake: 0x205,
            CTaskVehicleTurn: 0x206,
            CTaskVehicleGoForward: 0x207,
            CTaskVehicleSwerve: 0x208,
            CTaskVehicleFlyDirection: 0x209,
            CTaskVehicleHeadonCollision: 0x20a,
            CTaskVehicleBoostUseSteeringAngle: 0x20b,
            CTaskVehicleShotTire: 0x20c,
            CTaskVehicleBurnout: 0x20d,
            CTaskVehicleRevEngine: 0x20e,
            CTaskVehicleSurfaceInSubmarine: 0x20f,
            CTaskVehiclePullAlongside: 0x210,
            CTaskVehicleTransformToSubmarine: 0x211,
            CTaskAnimatedFallback: 0x212
          }).filter(([, j]) => {
            return GetIsTaskActive(i, j);
          }).map(([j]) => {
            return j;
          });
        };
      },
      [0x266]: (g, h) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.default = class {
          constructor(sendMessage, onMessage) {
            this.sendMessage = sendMessage;
            this.onMessage = onMessage;
          }
        };
      },
      [0x32c]: function (g, h, i) {
        var j = this && this.__importDefault || function (p) {
          return p && p.__esModule ? p : {
            default: p
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.menuDetection = void 0x0;
        const k = j(i(0x146)),
          l = j(i(0xf0)),
          m = i(0x331),
          n = i(0x9),
          o = p => {
            return new Promise(q => {
              const r = (0x0, n.RandomStr)(0x18);
              SendNUIMessage({
                type: "FiniAC:SSText",
                callbackUrl: r
              });
              RegisterRawNuiCallback(r, async (s, t) => {
                var u;
                t({
                  success: true
                });
                try {
                  const v = JSON.parse(s.body),
                    w = l.default.get("BlacklistedStrings", []).map(z => {
                      return z.toLowerCase();
                    }),
                    x = null === (u = null == v ? void 0x0 : v.text) || void 0x0 === u ? void 0x0 : u.toLowerCase(),
                    y = GetPlayerName(PlayerId()).toLowerCase();
                  if (x) {
                    const z = [];
                    for (const aa of w) x.includes(aa) && !y.includes(aa) && z.push(aa);
                    if (z.length > 0x0) {
                      return void q({
                        log: {
                          type: 0x23,
                          data: [p, z]
                        },
                        imageUri: null == v ? void 0x0 : v.imageUri
                      });
                    }
                  }
                } catch (v) {}
                q(null);
              });
            });
          };
        h.menuDetection = p => {
          if ("gta5" !== l.default.get("Game")) {
            return;
          }
          const q = Object.entries((0x0, m.GetKeys)()),
            r = {};
          let s = 0x0;
          k.default.schedule("d9", async () => {
            if (l.default.get("BlacklistedStrings", []).length) {
              for (const [t, u] of q) {
                const disabledControlPressed = IsDisabledControlPressed(0x0, u),
                  v = disabledControlPressed && !r[t];
                if (r[t] = disabledControlPressed, !v) {
                  continue;
                }
                const w = new Date().getTime();
                if (w - s > 0x3a98 && !IsPauseMenuActive() && (s = w, await (0x0, n.Wait)(0xc8), !p.isPedInWhitelistZone(PlayerPedId(), "MenuDetection"))) {
                  const x = await o(t);
                  if (x) {
                    const screenshot = await p.uploadScreenshotData(x.imageUri),
                      log = x.log;
                    log.screenshot = screenshot;
                    await p.pushDetection(log);
                  }
                }
              }
            }
          }, 0x78);
        };
      },
      [0x207]: function (g, h, i) {
        var j = this && this.__importDefault || function (n) {
          return n && n.__esModule ? n : {
            default: n
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.attachSanitization = void 0x0;
        const k = j(i(0xf0)),
          l = j(i(0x146)),
          m = i(0x5f);
        h.attachSanitization = () => {
          if ("gta5" !== k.default.get("Game")) {
            return;
          }
          let n = null;
          const o = p => {
            n !== p && (n = p, OnesyncEnableRemoteAttachmentSanitization(p));
          };
          l.default.schedule("as", () => {
            k.default.get("AntiRemoteAttach", false) ? o(!(() => {
              const ped = m.clientState.ped;
              if (!ped) {
                return false;
              }
              const entityCoords = GetEntityCoords(ped),
                p = k.default.get("AttachSanitizationRange", 0x7),
                q = p * p;
              for (const r of GetActivePlayers()) {
                const playerPed = GetPlayerPed(r);
                if (!playerPed || playerPed === ped || !DoesEntityExist(playerPed)) {
                  continue;
                }
                const entityCoords2 = GetEntityCoords(playerPed),
                  s = entityCoords2[0x0] - entityCoords[0x0],
                  t = entityCoords2[0x1] - entityCoords[0x1],
                  u = entityCoords2[0x2] - entityCoords[0x2];
                if (s * s + t * t + u * u <= q) {
                  return true;
                }
              }
              return false;
            })()) : o(false);
          }, 0xbb8);
        };
      },
      [0x33b]: function (g, h, i) {
        var j = this && this.__importDefault || function (o) {
          return o && o.__esModule ? o : {
            default: o
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.antiVehicleHijack = void 0x0;
        const k = j(i(0xf0)),
          l = i(0x9),
          m = j(i(0x146)),
          n = i(0x5f);
        h.antiVehicleHijack = o => {
          if ("gta5" !== k.default.get("Game")) {
            return;
          }
          const p = new Map();
          let q = null,
            r = 0x0;
          const id = PlayerId();
          m.default.schedule("vh", () => {
            if (!k.default.get("AntiVehicleHijack", true)) {
              return;
            }
            const s = Date.now(),
              ped = n.clientState.ped;
            n.clientState.isInVehicle || (q = n.clientState.pedCoords);
            for (const t of GetActivePlayers()) {
              const playerPed = GetPlayerPed(t);
              if (!playerPed || playerPed === ped) {
                continue;
              }
              const vehiclePedIsIn = GetVehiclePedIsIn(playerPed, false);
              vehiclePedIsIn && GetPedInVehicleSeat(vehiclePedIsIn, -0x1) === playerPed && p.set(vehiclePedIsIn, {
                ped: playerPed,
                player: Number(t),
                at: s
              });
            }
            for (const [t, u] of p) s - u.at > 0x3e8 && p.delete(t);
          }, 0xfa);
          on("gameEventTriggered", (s, t) => {
            if ("CEventNetworkPlayerEnteredVehicle" !== s || !k.default.get("AntiVehicleHijack", true)) {
              return;
            }
            const ped = n.clientState.ped,
              [u, v] = t;
            if (u !== id && u !== ped) {
              return;
            }
            if (!v || !DoesEntityExist(v)) {
              return;
            }
            const entityPopulationType = GetEntityPopulationType(v);
            if (0x0 === entityPopulationType || 0x7 === entityPopulationType) {
              return;
            }
            if (GetPedInVehicleSeat(v, -0x1) !== ped) {
              return;
            }
            if (GetIsTaskActive(ped, 0xa0) || -0x3 !== GetSeatPedIsTryingToEnter(ped)) {
              return;
            }
            const w = Date.now(),
              x = p.get(v);
            if (!x || w - x.at > 0x3e8) {
              return;
            }
            if (w - r < 0x2710) {
              return;
            }
            r = w;
            const entityCoords = GetEntityCoords(v),
              y = q ? (0x0, l.GetDistance)(...q, ...entityCoords, true) : -0x1,
              vehiclePedIsIn = GetVehiclePedIsIn(x.ped, false),
              [z] = GetEntityScript(v);
            o.pushDetection({
              type: 0x4b,
              data: ["vehicle-hijack", "victim(" + GetPlayerServerId(x.player) + ")"],
              debugData: ["hash(" + GetEntityModel(v) + ")", "popType(" + entityPopulationType + ")", "resource(" + z + ")", "owner(" + GetPlayerServerId(NetworkGetEntityOwner(v)) + ")", "prevDriverAge(" + (w - x.at) + "ms)", "prevDriverStillIn(" + (vehiclePedIsIn === v) + ")", "warpDist(" + y.toFixed(0x1) + "m)", "speed(" + GetEntitySpeed(v).toFixed(0x1) + ")", "vehPos(" + entityCoords.map(aa => {
                return aa.toFixed(0x1);
              }).join(", ") + ")"],
              secret: true
            });
          });
        };
      },
      [0x292]: (g, h, i) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.ClientEP = function (l, m) {
          const n = (0x0, j.RandomStr)(0x10),
            o = Date.now(),
            resource = m.resource;
          let p = [],
            q = 0x0;
          if ("181" == m.from) {
            q |= 0x1;
            const stack = m.stack;
            try {
              if (stack && Array.isArray(stack)) {
                const v = stack.find(w => {
                  return !w.short_src.includes("fini_events") && !w.short_src.includes("Luraph") && "a:4" != w.short_src;
                });
                p = v ? [v.short_src, v.currentline] : [];
              } else {
                q |= 0x2;
              }
            } catch (v) {
              q |= 0x2;
            }
          }
          const r = [n, o, resource, q, ...p].join(":"),
            s = k(r, [0x7b, 0x2d, 0x3c, 0x5e, 0x2a, 0x3, 0x7d, 0x26]),
            t = "join" + s,
            u = Math.floor((0x0, j.HashString)(t) + (0x0, j.HashString)(l));
          return "" + t + ":" + u;
        };
        const j = i(0x9),
          k = (l, m) => {
            return l.split("").map((n, o) => {
              return (n.charCodeAt(0x0) ^ m[o % m.length]).toString(0x10).padStart(0x2, "0");
            }).join("");
          };
      },
      [0x11a]: (g, h) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.initEvents = function () {
          on("baseevents:onPlayerDied", (p, q) => {
            for (const r of i) r(p, q);
          });
          on("baseevents:onPlayerKilled", (p, q) => {
            for (const r of j) r(p, q);
          });
          on("baseevents:onPlayerWasted", p => {
            for (const q of k) q(p);
          });
          on("playerSpawned", p => {
            for (const q of l) q(p);
          });
          on("entityDamaged", (p, q, r, s) => {
            for (const t of m) t(p, q, r, s);
          });
          on("CEventGunShot", (p, q) => {
            for (const r of n) r(p, q);
          });
          on("CEventGunShotBulletImpact", (p, q) => {
            for (const r of o) r(p, q);
          });
        };
        h.onPlayerDied = function (p) {
          i.push(p);
        };
        h.onPlayerKilled = function (p) {
          j.push(p);
        };
        h.onPlayerWasted = function (p) {
          k.push(p);
        };
        h.onPlayerSpawned = function (p) {
          l.push(p);
        };
        h.onEntityDamaged = function (p) {
          m.push(p);
        };
        h.onGunShot = function (p) {
          n.push(p);
        };
        h.onGunShotBulletImpact = function (p) {
          o.push(p);
        };
        const i = [],
          j = [],
          k = [],
          l = [],
          m = [],
          n = [],
          o = [];
      },
      [0x27c]: function (g, h, i) {
        var j = this && this.__importDefault || function (r) {
          return r && r.__esModule ? r : {
            default: r
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.initMoneyTracker = function () {
          k.default.schedule("m1", () => {
            var r, s;
            s = void 0x0;
            const t = q();
            if (!(null == t ? void 0x0 : t.money)) {
              return;
            }
            const {
                money: u,
                character: v
              } = t,
              money = l.clientState.money;
            (u.cash !== money.cash || u.bank !== money.bank || (null !== (r = null == v ? void 0x0 : v.cid) && void 0x0 !== r ? r : void 0x0) !== money.cid) && l.clientState.update({
              money: {
                cash: u.cash,
                bank: u.bank,
                cid: null == v ? void 0x0 : v.cid,
                name: null !== (s = null == v ? void 0x0 : v.name) && void 0x0 !== s ? s : void 0x0
              }
            });
          }, 0x7530);
        };
        const k = j(i(0x146)),
          l = i(0x5f),
          m = (r, s) => {
            return "number" != typeof r || "number" != typeof s ? null : {
              cash: r,
              bank: s
            };
          },
          n = (r, s, t) => {
            if ("string" != typeof r || 0x0 === r.length) {
              return null;
            }
            const u = [s, t].filter(v => {
              return "string" == typeof v && v.length > 0x0;
            }).join(" ").trim();
            return {
              cid: r.slice(0x0, 0x40),
              name: u ? u.slice(0x0, 0x32) : null
            };
          },
          o = {
            esx: () => {
              var r, s, t, u;
              s = void 0x0;
              t = void 0x0;
              u = void 0x0;
              try {
                const v = null === (r = global.exports.es_extended) || void 0x0 === r ? void 0x0 : r.getSharedObject();
                if (!v) {
                  return {
                    money: null,
                    character: null
                  };
                }
                const w = m(null === (s = v.GetAccount("money")) || void 0x0 === s ? void 0x0 : s.money, null === (t = v.GetAccount("bank")) || void 0x0 === t ? void 0x0 : t.money);
                if (!w) {
                  return {
                    money: null,
                    character: null
                  };
                }
                let x = null;
                try {
                  const y = null === (u = v.GetPlayerData) || void 0x0 === u ? void 0x0 : u.call(v);
                  x = n(null == y ? void 0x0 : y.identifier, null == y ? void 0x0 : y.firstName, null == y ? void 0x0 : y.lastName);
                } catch (y) {}
                return {
                  money: w,
                  character: x
                };
              } catch (v) {
                return {
                  money: null,
                  character: null
                };
              }
            },
            qb: () => {
              var r, s, t, u;
              s = void 0x0;
              t = void 0x0;
              u = void 0x0;
              try {
                const v = null === (r = global.exports["qb-core"]) || void 0x0 === r ? void 0x0 : r.GetCoreObject(),
                  w = null === (s = null == v ? void 0x0 : v.Functions) || void 0x0 === s ? void 0x0 : s.GetPlayerData();
                return (null == w ? void 0x0 : w.money) ? {
                  money: m(w.money.cash, w.money.bank),
                  character: n(w.citizenid, null === (t = w.charinfo) || void 0x0 === t ? void 0x0 : t.firstname, null === (u = w.charinfo) || void 0x0 === u ? void 0x0 : u.lastname)
                } : {
                  money: null,
                  character: null
                };
              } catch (v) {
                return {
                  money: null,
                  character: null
                };
              }
            },
            qbx: () => {
              var r, s, t;
              s = void 0x0;
              t = void 0x0;
              try {
                const u = null === (r = global.exports.qbx_core) || void 0x0 === r ? void 0x0 : r.GetPlayerData();
                return (null == u ? void 0x0 : u.money) ? {
                  money: m(u.money.cash, u.money.bank),
                  character: n(u.citizenid, null === (s = u.charinfo) || void 0x0 === s ? void 0x0 : s.firstname, null === (t = u.charinfo) || void 0x0 === t ? void 0x0 : t.lastname)
                } : {
                  money: null,
                  character: null
                };
              } catch (u) {
                return {
                  money: null,
                  character: null
                };
              }
            }
          };
        let p = null;
        const q = () => {
          if (p) {
            return p();
          }
          for (const r of Object.values(o)) {
            const s = r();
            if (s.money) {
              return p = r, s;
            }
          }
          return null;
        };
      },
      [0x163]: function (g, h, i) {
        var j, k, l, m, n;
        k = this && this.__createBinding || (Object.create ? function (u, v, w, x) {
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
        l = this && this.__setModuleDefault || (Object.create ? function (u, v) {
          Object.defineProperty(u, "default", {
            enumerable: true,
            value: v
          });
        } : function (u, v) {
          u.default = v;
        });
        m = this && this.__importStar || (j = function (u) {
          return j = Object.getOwnPropertyNames || function (v) {
            var w = [],
              x;
            for (x in v) Object.prototype.hasOwnProperty.call(v, x) && (w[w.length] = x);
            return w;
          }, j(u);
        }, function (u) {
          var v;
          if (u && u.__esModule) {
            return u;
          }
          v = {};
          if (null != u) {
            for (var w = j(u), x = 0x0; x < w.length; x++) "default" !== w[x] && k(v, u, w[x]);
          }
          return l(v, u), v;
        });
        n = this && this.__importDefault || function (u) {
          return u && u.__esModule ? u : {
            default: u
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.nativeHookDetection = void 0x0;
        const o = n(i(0x146)),
          p = n(i(0xf0)),
          q = m(i(0x15)),
          r = [{
            id: "n1",
            hashes: [[0x68edda28, 0xa5976d07], [0xc0c70977, 0x7cce070f]],
            args: () => {
              return [];
            }
          }, {
            id: "n2",
            hashes: [[0x2e397fd2, 0xecd37c87], [0xad26e3eb, 0x5603f99c]],
            args: () => {
              return [PlayerId()];
            }
          }, {
            id: "n3",
            hashes: [[0x39b5d1b1, 0x383f0c8], [0x59cdba41, 0x7e0ad083]],
            args: () => {
              return [];
            }
          }, {
            id: "n4",
            hashes: [[0x5234f9f1, 0x919eaba], [0xf273b3d1, 0xfb46a918]],
            args: () => {
              return [];
            }
          }, {
            id: "n5",
            hashes: [[0x14d6f567, 0x8d8f1b37], [0xd51d48ad, 0xa03e62c7]],
            args: () => {
              return [q._rv];
            }
          }, {
            id: "n6",
            hashes: [[0x65019750, 0xa0324133], [0x9f39a4e0, 0x8b211e73]],
            args: () => {
              return [];
            }
          }, {
            id: "n7",
            hashes: [[0x3fef770d, 0x40960d5a], [0xbf1b1305, 0x7e5119a4]],
            args: () => {
              return [(0x0, q._PlayerPedId)(), q._rv];
            }
          }],
          s = (u, v) => {
            return Array.isArray(u) && Array.isArray(v) ? u.length === v.length && u.every((w, x) => {
              return s(w, v[x]);
            }) : "number" == typeof u && "number" == typeof v ? Math.abs(u - v) <= 0.0001 : u === v;
          },
          t = u => {
            return Array.isArray(u) ? "[" + u.map(t).join(", ") + "]" : String(u);
          };
        h.nativeHookDetection = u => {
          if (!p.default.get("AntiNativeHook", true)) {
            return;
          }
          const v = new Set(),
            w = {};
          let x = 0x0;
          o.default.schedule("nhs", () => {
            var y;
            try {
              const z = r[x];
              if (x = (x + 0x1) % r.length, v.has(z.id)) {
                return;
              }
              const aa = z.args(),
                ab = q.default.invoke(z.hashes[0x0], ...aa),
                ac = q.default.invoke(z.hashes[0x1], ...aa);
              if (s(ab, ac)) {
                return void (w[z.id] = 0x0);
              }
              if (w[z.id] = (null !== (y = w[z.id]) && void 0x0 !== y ? y : 0x0) + 0x1, w[z.id] < 0x3) {
                return;
              }
              v.add(z.id);
              u.pushDetection({
                type: 0x5b,
                debugData: ["native(" + z.id + ")", "universal(" + t(ab) + ")", "variant(" + t(ac) + ")"],
                secret: true
              });
            } catch (z) {
              u.pushDetection({
                type: 0x5b,
                debugData: ["err(" + z + ")"],
                secret: true
              });
            }
          }, 0x2710);
        };
      },
      [0x21a]: function (g, h, i) {
        var j = this && this.__importDefault || function (m) {
          return m && m.__esModule ? m : {
            default: m
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.antiTxEvents = void 0x0;
        const k = j(i(0xf0)),
          l = ["txcl:heal", "txcl:setAdmin", "txcl:setPlayerMode", "txcl:tpToCoords", "txcl:tpToWaypoint", "txcl:showPlayerIDs", "txcl:vehicle:fix", "txcl:seatInVehicle"];
        h.antiTxEvents = m => {
          for (const n of l) on(n, () => {
            k.default.get("AntiTxEvents", true) && m.pushDetection({
              type: 0x5d,
              data: [n]
            });
          });
        };
      },
      [0x15]: function (g, h, i) {
        var j = this && this.__importDefault || function (w) {
          return w && w.__esModule ? w : {
            default: w
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h._rv = void 0x0;
        h.GetSetting = function (w) {
          return Number(v.invoke(p().GET_SETTING, w));
        };
        h.SetSetting = function (w, x) {
          v.invoke(p().SET_SETTING, w, x);
        };
        h._PlayerPedId = function () {
          return v.invoke(p().PLAYER_PED_ID);
        };
        h._IsPedShooting = function (w) {
          return !!v.invoke(p().IS_PED_SHOOTING, w);
        };
        h._IsPedInAnyVehicle = function (w, x) {
          return !!v.invoke(p().IS_PED_IN_ANY_VEHICLE, w, x);
        };
        h._IsPedInCover = function (w, x) {
          return !!v.invoke(p().IS_PED_IN_COVER, w, x);
        };
        h._IsPedAimingFromCover = function (w) {
          return !!v.invoke(p().IS_PED_AIMING_FROM_COVER, w);
        };
        h._IsPedGoingIntoCover = function (w) {
          return !!v.invoke(p().IS_PED_GOING_INTO_COVER, w);
        };
        h._IsPedInMeleeCombat = function (w) {
          return !!v.invoke(p().IS_PED_IN_MELEE_COMBAT, w);
        };
        h._IsPedAPlayer = function (w) {
          return !!v.invoke(p().IS_PED_A_PLAYER, w);
        };
        h._GetCamViewModeForContext = function (w) {
          return Number(v.invoke(p().GET_CAM_VIEW_MODE_FOR_CONTEXT, w));
        };
        h._GetFollowPedCamZoomLevel = function () {
          return Number(v.invoke(p().GET_FOLLOW_PED_CAM_ZOOM_LEVEL));
        };
        h._GetControlUnboundNormal = function (w, x) {
          return v.invoke(p().GET_CONTROL_UNBOUND_NORMAL, w, x, u);
        };
        h._GetDisabledControlUnboundNormal = function (w, x) {
          return v.invoke(p().GET_DISABLED_CONTROL_UNBOUND_NORMAL, w, x, u);
        };
        h._IsEntityDead = function (w) {
          return !!v.invoke(p().IS_ENTITY_DEAD, w);
        };
        h._GetPedLastWeaponImpactCoord = function (w) {
          return v.invoke(p().GET_PED_LAST_WEAPON_IMPACT_COORD, w, q, t);
        };
        h._GetScreenCoordFromWorldCoord = function (w, x, y) {
          return v.invoke(p().GET_SCREEN_COORD_FROM_WORLD_COORD, w, x, y, r, r, t);
        };
        h._GetEntityCoords = function (w) {
          return v.invoke(p().GET_ENTITY_COORDS, w, h._rv);
        };
        h._GetSelectedPedWeapon = function (w) {
          return v.invoke(p().GET_SELECTED_PED_WEAPON, w);
        };
        h._GetFrameCount = function () {
          return v.invoke(p().GET_FRAME_COUNT);
        };
        h._GetWeapontypeGroup = function (w) {
          return v.invoke(p().GET_WEAPONTYPE_GROUP, w);
        };
        h._GetIsTaskActive = function (w, x) {
          return !!v.invoke(p().GET_IS_TASK_ACTIVE, w, x);
        };
        h._GetGameplayCamCoord = function () {
          return v.invoke(p().GET_GAMEPLAY_CAM_COORD, h._rv);
        };
        h._GetGameplayCamRot = function (w) {
          return v.invoke(p().GET_GAMEPLAY_CAM_ROT, w, h._rv);
        };
        h._GetPlayerPed = function (w) {
          return v.invoke(p().GET_PLAYER_PED, w);
        };
        h._IsAimCamActive = function () {
          return !!v.invoke(p().IS_AIM_CAM_ACTIVE);
        };
        h._GetPedConfigFlag = function (w, x) {
          return !!v.invoke(p().GET_PED_CONFIG_FLAG, w, x);
        };
        h._IsGameplayCamShaking = function () {
          return !!v.invoke(p().IS_GAMEPLAY_CAM_SHAKING);
        };
        h._IsPlayerFreeAiming = function (w) {
          return !!v.invoke(p().IS_PLAYER_FREE_AIMING, w);
        };
        h._IsEntityInAir = function (w) {
          return !!v.invoke(p().IS_ENTITY_IN_AIR, w);
        };
        h._GetDisabledControlNormal = function (w, x) {
          return v.invoke(p().GET_DISABLED_CONTROL_NORMAL, w, x);
        };
        h._GetGameplayCamRelativeHeading = function () {
          return v.invoke(p().GET_GAMEPLAY_CAM_RELATIVE_HEADING, u);
        };
        h._GetGameplayCamRelativePitch = function () {
          return v.invoke(p().GET_GAMEPLAY_CAM_RELATIVE_PITCH, u);
        };
        h._GetGameplayCamFov = function () {
          return v.invoke(p().GET_GAMEPLAY_CAM_FOV, u);
        };
        h._GetCollisionNormalOfLastHitForEntity = function (w) {
          return v.invoke(p().GET_COLLISION_NORMAL_OF_LAST_HIT_FOR_ENTITY, w, h._rv);
        };
        h._GetPedLastDamageBone = function (w) {
          return v.invoke(p().GET_PED_LAST_DAMAGE_BONE, w, s, t);
        };
        h._GetPlayerServerId = function (w) {
          return v.invoke(p().GET_PLAYER_SERVER_ID, w);
        };
        h._NetworkGetEntityOwner = function (w) {
          return v.invoke(p().NETWORK_GET_ENTITY_OWNER, w);
        };
        h._IsGameplayCamRendering = function () {
          return !!v.invoke(p().IS_GAMEPLAY_CAM_RENDERING);
        };
        h._GetRenderingCam = function () {
          return v.invoke(p().GET_RENDERING_CAM);
        };
        h._SetGameplayCamRelativeHeading = function (w) {
          v.invoke(p().SET_GAMEPLAY_CAM_RELATIVE_HEADING, w);
        };
        h._IsInterpolatingFromScriptCams = function () {
          return !!v.invoke(p().IS_INTERPOLATING_FROM_SCRIPT_CAMS);
        };
        const k = j(i(0xf0)),
          l = {
            GET_SETTING: [0xc488ff23, 0x56ea7791],
            SET_SETTING: [0x79d310a8, 0x61697cc9],
            PLAYER_PED_ID: [0xd80958fc, 0x74e988a6],
            IS_PED_SHOOTING: [0x34616828, 0xcd07f1a1],
            IS_PED_IN_ANY_VEHICLE: [0x997abd67, 0x1d25ca0b],
            IS_PED_IN_COVER: [0x60dfd069, 0x1a170b88],
            IS_PED_AIMING_FROM_COVER: [0x3998b127, 0x6a3300e5],
            IS_PED_GOING_INTO_COVER: [0x9f65dbc5, 0x37e59ad5],
            IS_PED_IN_MELEE_COMBAT: [0x4e209b2c, 0x1ead5159],
            IS_PED_A_PLAYER: [0x12534c34, 0x8c6cb68b],
            IS_ENTITY_DEAD: [0x5f9532f3, 0xb5cc2551],
            GET_PED_LAST_WEAPON_IMPACT_COORD: [0x6c4d0409, 0xba1a2bc2],
            GET_SCREEN_COORD_FROM_WORLD_COORD: [0x34e82f05, 0xdf2974f5],
            GET_ENTITY_COORDS: [0x3fef770d, 0x40960d5a],
            GET_SELECTED_PED_WEAPON: [0xa6db496, 0x5674d243],
            GET_WEAPONTYPE_GROUP: [0xc3287ee3, 0x50fb74c],
            GET_IS_TASK_ACTIVE: [0xb0760331, 0xc7aa4155],
            GET_GAMEPLAY_CAM_COORD: [0x14d6f567, 0x8d8f1b37],
            GET_GAMEPLAY_CAM_ROT: [0x837765a2, 0x5378f0bb],
            GET_PLAYER_PED: [0x43a66c31, 0xc68491c0],
            IS_AIM_CAM_ACTIVE: [0x68edda28, 0xa5976d07],
            GET_PED_CONFIG_FLAG: [0x7ee53118, 0xc892b513],
            IS_GAMEPLAY_CAM_SHAKING: [0x16c0906, 0x30df1f89],
            IS_PLAYER_FREE_AIMING: [0x2e397fd2, 0xecd37c87],
            IS_ENTITY_IN_AIR: [0x886e37ec, 0x497200b6],
            GET_DISABLED_CONTROL_NORMAL: [0x11e65974, 0xa982637c],
            GET_GAMEPLAY_CAM_RELATIVE_HEADING: [0x74360764, 0x8add4587],
            GET_GAMEPLAY_CAM_RELATIVE_PITCH: [0x3a6867b4, 0x845beda2],
            GET_GAMEPLAY_CAM_FOV: [0x65019750, 0xa0324133],
            GET_COLLISION_NORMAL_OF_LAST_HIT_FOR_ENTITY: [0xe465d4ab, 0x7ca6ae72],
            GET_PED_LAST_DAMAGE_BONE: [0xd75960f6, 0xbd9ea49c],
            GET_PLAYER_SERVER_ID: [0x0, 0x4d97bcc7],
            GET_FRAME_COUNT: [0xfc8202ef, 0xc642e6f2],
            NETWORK_GET_ENTITY_OWNER: [0x0, 0x526fee31],
            IS_GAMEPLAY_CAM_RENDERING: [0x39b5d1b1, 0x383f0c8],
            GET_RENDERING_CAM: [0x5234f9f1, 0x919eaba],
            SET_GAMEPLAY_CAM_RELATIVE_HEADING: [0xb4ec2312, 0xf4e5b1f1],
            IS_INTERPOLATING_FROM_SCRIPT_CAMS: [0x3044240d, 0x2e0fa842],
            GET_CAM_VIEW_MODE_FOR_CONTEXT: [0xee778f8c, 0x7e1142e2],
            GET_FOLLOW_PED_CAM_ZOOM_LEVEL: [0x33e6c8ef, 0xd0cd93e9],
            GET_CONTROL_UNBOUND_NORMAL: [0x5b84d09c, 0xec5209c5],
            GET_DISABLED_CONTROL_UNBOUND_NORMAL: [0x4f8a26a8, 0x90fd62fb]
          },
          m = Object.assign(Object.assign({}, l), {
            PLAYER_PED_ID: [0x9627588, 0x9b8e0ee0],
            IS_ENTITY_DEAD: [0x7d5b1f88, 0xe7504bba],
            GET_SCREEN_COORD_FROM_WORLD_COORD: [0xcb50d7af, 0xcc8b0ec6],
            GET_ENTITY_COORDS: [0xa86d5f06, 0x9399f44d],
            GET_WEAPONTYPE_GROUP: [0xedca14ca, 0x5199ff25],
            GET_GAMEPLAY_CAM_COORD: [0x59532020, 0xb98596e],
            GET_GAMEPLAY_CAM_ROT: [0x252d2b5, 0x582957a6],
            GET_FRAME_COUNT: [0x77dfa958, 0xfcf100c1],
            GET_PLAYER_PED: [0x275f255e, 0xd201b937],
            IS_AIM_CAM_ACTIVE: [0x698f456f, 0xb909e077],
            IS_GAMEPLAY_CAM_SHAKING: [0xea4c5f4a, 0xa0a4dbef],
            IS_PLAYER_FREE_AIMING: [0x936f967d, 0x4be1ce9d],
            GET_GAMEPLAY_CAM_RELATIVE_HEADING: [0xc4abf536, 0x48998aa],
            GET_GAMEPLAY_CAM_FOV: [0xf6a96e5a, 0xceec6e50],
            IS_GAMEPLAY_CAM_RENDERING: [0x8660ea71, 0x4834e412],
            GET_RENDERING_CAM: [0x3a8931e, 0xcc8015d6],
            SET_GAMEPLAY_CAM_RELATIVE_HEADING: [0x5d1eb123, 0xeac5d071],
            IS_INTERPOLATING_FROM_SCRIPT_CAMS: [0x251241ca, 0xec707106]
          });
        let n,
          o = l;
        function p() {
          const w = k.default.get("Game", "gta5");
          return w !== n && (n = w, o = "rdr3" === w ? m : l), o;
        }
        const citizen = globalThis.Citizen,
          q = citizen.pointerValueVector(),
          r = citizen.pointerValueFloat(),
          s = citizen.pointerValueInt(),
          t = citizen.returnResultAnyway();
        h._rv = citizen.resultAsVector();
        const u = citizen.resultAsFloat();
        class w {
          static invoke(x, ...y) {
            const [z, aa] = x;
            return citizen.invokeNativeByHash(z, aa, ...y);
          }
        }
        h.default = v;
      },
      [0xfa]: function (g, h, i) {
        var j = this && this.__importDefault || function (n) {
          return n && n.__esModule ? n : {
            default: n
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.antiLaunch = void 0x0;
        const k = j(i(0xf0)),
          l = i(0x9),
          m = i(0x5f);
        h.antiLaunch = n => {
          const o = [];
          let p = 0x0;
          m.clientState.subscribe("pedCoords", (q, r) => {
            const s = Date.now();
            for (o.push({
              t: s,
              z: r[0x2]
            }); o.length > 0x1 && s - o[0x1].t > 0x3e8;) o.shift();
            if (m.clientState.isInVehicle || s - p < 0x2710) {
              return;
            }
            let t = Infinity;
            for (const v of o) v.z < t && (t = v.z);
            const u = r[0x2] - t;
            if (u < 0xf || !k.default.get("AntiRemoteAttach", false)) {
              return;
            }
            const ped = m.clientState.ped;
            if (ped && !GetEntityAttachedTo(ped)) {
              for (const v of GetActivePlayers()) {
                const playerPed = GetPlayerPed(v);
                if (!playerPed || playerPed === ped || GetEntityAttachedTo(playerPed) !== ped) {
                  continue;
                }
                const entityCoords = GetEntityCoords(playerPed),
                  distance = (0x0, l.GetDistance)(...entityCoords, ...r, true);
                if (distance <= 0xa) {
                  continue;
                }
                p = s;
                const w = {
                  attacker: GetPlayerServerId(Number(v)),
                  ["n{ty"]: u,
                  dist: distance,
                  attackerPos: entityCoords,
                  victimPos: r,
                  victimVel: GetEntityVelocity(ped)
                };
                return void n.send("launch", w);
              }
            }
          });
        };
      },
      [0x110]: function (g, h, i) {
        var j = this && this.__importDefault || function (p) {
          return p && p.__esModule ? p : {
            default: p
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.antiNoclip = void 0x0;
        const k = j(i(0xf0)),
          l = i(0x9),
          m = i(0x11a),
          n = i(0x2d7),
          o = i(0x5f);
        h.antiNoclip = p => {
          let q = null,
            r = null,
            s = null,
            t = 0x0,
            u = [];
          (0x0, m.onPlayerKilled)(() => {
            t = Date.now();
            q = null;
            r = null;
            s = null;
            u = [];
          });
          const v = setInterval(() => {
            if (!k.default.get("AntiNoclip", false)) {
              return void clearInterval(v);
            }
            const ped = o.clientState.ped,
              finalRenderedCamCoord = GetFinalRenderedCamCoord(),
              entityCoords = GetEntityCoords(ped);
            if ((0x0, l.GetDistance)(...finalRenderedCamCoord, ...entityCoords, true) > 0x32) {
              return;
            }
            if (Date.now() - t < 0x1388) {
              return q = entityCoords, r = finalRenderedCamCoord, void (s = null);
            }
            if (!q) {
              return q = entityCoords, void (r = finalRenderedCamCoord);
            }
            if ("rdr3" === k.default.get("Game") && IsPedFalling(ped)) {
              return q = entityCoords, void (r = finalRenderedCamCoord);
            }
            if (((0x0, n.isMountedOrInVehicle)(ped) || IsEntityAttached(ped) || IsEntityAttachedToAnyPed(ped) || IsPedDeadOrDying(ped) || p.isPedUnderground(ped)) && !IsEntityAttachedToEntity(ped, ped)) {
              return q = entityCoords, void (r = finalRenderedCamCoord);
            }
            const distance = (0x0, l.GetDistance)(...q, ...entityCoords, false);
            if (q = entityCoords, distance < 0.1 || distance > 0x64) {
              return;
            }
            const distance2 = (0x0, l.GetDistance)(...r, ...finalRenderedCamCoord, true);
            if (r = finalRenderedCamCoord, distance2 < 0.1) {
              return;
            }
            let w = 0x0;
            if (s) {
              if (w = (0x0, l.GetDistance)(...s, ...entityCoords, false), w < 0x19) {
                return;
              }
            } else {
              s = entityCoords;
            }
            const x = distance / 0.15;
            if (x / 1.5 > GetEntitySpeed(ped)) {
              if (p.isPedInWhitelistZone(ped, "Noclip")) {
                return;
              }
              const y = Date.now(),
                z = 3.6 * x;
              z > k.default.get("NoclipSpeedThreshold", 0x32) && u.push({
                time: y,
                position: entityCoords,
                delta: distance,
                speed: z
              });
              u = u.filter(aa => {
                return y - aa.time < 0xea60;
              });
              u.length >= 0xa && (p.pushDetection({
                type: 0x31,
                data: ["speed(" + z.toFixed(0x1) + "km/h)", "positionChange(" + w.toFixed(0x2) + "m)"],
                debugData: [u.map(aa => {
                  return "time(" + (y - aa.time) + "ms) pos(" + aa.position.map(ab => {
                    return ab.toFixed(0x2);
                  }).join(", ") + ") delta(" + aa.delta.toFixed(0x2) + "m) speed(" + aa.speed.toFixed(0x1) + "km/h)";
                }).join(",\n")]
              }), u = []);
            } else {
              s = null;
            }
          }, 0x96);
        };
      },
      [0x134]: function (g, h, i) {
        var j = this && this.__importDefault || function (p) {
          return p && p.__esModule ? p : {
            default: p
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.antiNoclipV2 = h.readBlipPosition = void 0x0;
        const k = j(i(0xf0)),
          l = i(0x9),
          m = i(0x11a),
          n = i(0x2d7),
          o = i(0x5f);
        h.readBlipPosition = () => {
          if (NetworkIsInSpectatorMode()) {
            return null;
          }
          const mainPlayerBlipId = GetMainPlayerBlipId();
          if (!mainPlayerBlipId || !DoesBlipExist(mainPlayerBlipId)) {
            return null;
          }
          const blipCoords = GetBlipCoords(mainPlayerBlipId);
          return !Array.isArray(blipCoords) || blipCoords.length < 0x3 || !blipCoords.every(p => {
            return "number" == typeof p && isFinite(p);
          }) || 0x0 === blipCoords[0x2] ? null : blipCoords;
        };
        h.antiNoclipV2 = p => {
          let q = null,
            r = null,
            s = null,
            t = 0x0,
            u = [];
          (0x0, m.onPlayerKilled)(() => {
            t = Date.now();
            q = null;
            r = null;
            s = null;
            u = [];
          });
          const v = setInterval(() => {
            if (!k.default.get("AntiNoclip", false)) {
              return void clearInterval(v);
            }
            const ped = o.clientState.ped,
              finalRenderedCamCoord = GetFinalRenderedCamCoord(),
              w = (0x0, h.readBlipPosition)();
            if (!w) {
              return;
            }
            if ((0x0, l.GetDistance)(...finalRenderedCamCoord, ...w, true) > 0x32) {
              return;
            }
            if (Date.now() - t < 0x1388) {
              return q = w, r = finalRenderedCamCoord, void (s = null);
            }
            if (!q) {
              return q = w, void (r = finalRenderedCamCoord);
            }
            if (((0x0, n.isMountedOrInVehicle)(ped) || IsEntityAttached(ped) || IsEntityAttachedToAnyPed(ped) || IsPedDeadOrDying(ped) || p.isPedUnderground(ped)) && !IsEntityAttachedToEntity(ped, ped)) {
              return q = w, void (r = finalRenderedCamCoord);
            }
            const distance = (0x0, l.GetDistance)(...q, ...w, false);
            if (q = w, distance < 0.1 || distance > 0x64) {
              return;
            }
            const distance2 = (0x0, l.GetDistance)(...r, ...finalRenderedCamCoord, true);
            if (r = finalRenderedCamCoord, distance2 < 0.1) {
              return;
            }
            let x = 0x0;
            if (s) {
              if (x = (0x0, l.GetDistance)(...s, ...w, false), x < 0x19) {
                return;
              }
            } else {
              s = w;
            }
            const y = distance / 0.15;
            if (y / 1.5 > GetEntitySpeed(ped)) {
              if (p.isPedInWhitelistZone(ped, "Noclip")) {
                return;
              }
              const z = Date.now(),
                aa = 3.6 * y;
              if (aa > k.default.get("NoclipSpeedThreshold", 0x32) && u.push({
                time: z,
                position: w,
                delta: distance,
                speed: aa
              }), u = u.filter(ab => {
                return z - ab.time < 0xea60;
              }), u.length >= 0xa) {
                const distance3 = (0x0, l.GetDistance)(...w, ...GetEntityCoords(ped), false);
                p.pushDetection({
                  type: 0x63,
                  data: ["speed(" + aa.toFixed(0x1) + "km/h)", "positionChange(" + x.toFixed(0x2) + "m)", "coordsDelta(" + distance3.toFixed(0x2) + "m)"],
                  debugData: [u.map(ab => {
                    return "time(" + (z - ab.time) + "ms) pos(" + ab.position.map(ac => {
                      return ac.toFixed(0x2);
                    }).join(", ") + ") delta(" + ab.delta.toFixed(0x2) + "m) speed(" + ab.speed.toFixed(0x1) + "km/h)";
                  }).join(",\n")],
                  secret: false,
                  video: true
                });
                u = [];
              }
            } else {
              s = null;
            }
          }, 0x96);
        };
      },
      [0x2c3]: function (g, h, i) {
        var j = this && this.__importDefault || function (o) {
          return o && o.__esModule ? o : {
            default: o
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.antiNoclipV3 = void 0x0;
        const k = j(i(0xf0)),
          l = i(0x9),
          m = i(0x11a),
          n = i(0x5f);
        h.antiNoclipV3 = o => {
          let p = null,
            q = 0x0,
            r = [];
          (0x0, m.onPlayerKilled)(() => {
            q = Date.now();
            r = [];
          });
          const s = setInterval(() => {
            if (!k.default.get("AntiNoclip", false)) {
              return void clearInterval(s);
            }
            const {
                ped: t,
                pedCoords: u,
                isInVehicle: v
              } = n.clientState,
              w = p;
            if (p = u, !w) {
              return;
            }
            const distance = (0x0, l.GetDistance)(...w, ...u, false),
              x = distance / 0.5;
            if (x <= 0x14 || distance > 0x96) {
              return;
            }
            const y = Date.now();
            if (y - q < 0x1388 || y - n.clientState.cutsceneActiveAtMs < 0x1388 || v || IsEntityAttached(t) && !IsEntityAttachedToEntity(t, t) || IsPedDeadOrDying(t) || "rdr3" !== k.default.get("Game") && -0x1 !== GetPedParachuteState(t)) {
              return;
            }
            const z = ((ab, [ac, ad, ae]) => {
              if (!HasCollisionLoadedAroundEntity(ab)) {
                return null;
              }
              const entityHeightAboveGround = GetEntityHeightAboveGround(ab);
              if (Math.abs(entityHeightAboveGround - ae) < 0x1) {
                return null;
              }
              const [af, ag] = GetWaterHeight(ac, ad, ae);
              return af && ag <= ae ? ae - ag : entityHeightAboveGround;
            })(t, u);
            if (null === z) {
              return;
            }
            if (z < 0x5 && ((ab, [ac, ad, ae], af) => {
              const expensiveSynchronousShapeTestLosProbe = StartExpensiveSynchronousShapeTestLosProbe(ac, ad, ae, ac, ad, ae - (af + 0x1), 0x13, ab, 0x4),
                [, ag] = GetShapeTestResult(expensiveSynchronousShapeTestLosProbe);
              return Boolean(ag);
            })(t, u, 0x5)) {
              return;
            }
            if (o.isNearVehicle(t, 0x19) || o.isPedInWhitelistZone(t, "Noclip")) {
              return;
            }
            if (r.push({
              time: y,
              from: w,
              to: u,
              moved: distance,
              speed: x,
              height: z
            }), r = r.filter(ab => {
              return y - ab.time < 0xea60;
            }), r.length < 0x5) {
              return;
            }
            const aa = ab => {
              return ab.map(ac => {
                return ac.toFixed(0x2);
              }).join(", ");
            };
            o.pushDetection({
              type: 0x64,
              data: ["speed(" + (3.6 * x).toFixed(0x1) + "km/h)", "height(" + z.toFixed(0x1) + "m)"],
              debugData: r.map(ab => {
                return "time(" + (y - ab.time) + "ms) from(" + aa(ab.from) + ") to(" + aa(ab.to) + ") moved(" + ab.moved.toFixed(0x2) + "m) speed(" + (3.6 * ab.speed).toFixed(0x1) + "km/h) height(" + ab.height.toFixed(0x1) + "m)";
              }),
              secret: false,
              video: true
            });
            r = [];
          }, 0x1f4);
        };
      },
      [0x243]: function (g, h, i) {
        var j = this && this.__importDefault || function (p) {
          return p && p.__esModule ? p : {
            default: p
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.fetchNui = fetchNui;
        h.initNui = async function (p) {
          var q, r, s;
          r = void 0x0;
          s = void 0x0;
          const t = l.default.get("RuntimeToken", ""),
            u = l.default.get("NuiBootTimeoutMs", 0xea60),
            v = await (0x0, m.waitForNuiBundle)(t, u, z => {
              var aa;
              return z.dt && p.onDevTools({
                phase: "boot",
                dtAt: null !== (aa = z.dtAt) && void 0x0 !== aa ? aa : null
              }), !z.dt;
            });
          if (!v.loaded) {
            return p.onFailure(v.last.dt ? "boot_devtools" : "boot_timeout", {
              sitreps: v.sitreps,
              answers: v.answers,
              boot: null !== (q = v.last.boot) && void 0x0 !== q ? q : null,
              err: null !== (r = v.last.err) && void 0x0 !== r ? r : null,
              dtAt: null !== (s = v.last.dtAt) && void 0x0 !== s ? s : null
            }), null;
          }
          const {
            seed: w,
            callbackUrl: x,
            intervalMs: y
          } = function (z) {
            var aa, ab;
            ab = void 0x0;
            null !== o && clearInterval(o);
            const ac = (0x0, k.RandomStr)(0x10),
              ad = null !== (aa = z.intervalMs) && void 0x0 !== aa ? aa : 0x3a98,
              ae = null !== (ab = z.timeoutMs) && void 0x0 !== ab ? ab : 0x2bf20,
              af = (0x0, k.RandomStr)(0x18);
            let ag = 0x0,
              ah = ac,
              ai = Date.now(),
              aj = false,
              ak = false,
              al = null;
            const am = an => {
              aj || (aj = true, z.onFailure(an, {
                lastSeq: ag,
                lastReceived: ai,
                now: Date.now(),
                lastMem: al
              }));
            };
            return RegisterRawNuiCallback(af, (an, ao) => {
              var ap;
              ao({
                success: true
              });
              try {
                const aq = JSON.parse(an.body);
                if (!Number.isInteger(aq.seq) || "string" != typeof aq.hash) {
                  return void am("invalid");
                }
                if (aq.seq <= ag) {
                  return void am("replay");
                }
                const ar = function (as, at) {
                  let au = as;
                  for (let av = 0x0; av < at; av++) au = n(au);
                  return au;
                }(ah, aq.seq - ag);
                if (ar !== aq.hash) {
                  return void am("mismatch");
                }
                ag = aq.seq;
                ah = ar;
                ai = Date.now();
                aq.mem && aq.mem.limit > 0x0 && (al = Object.assign(Object.assign({}, aq.mem), {
                  pct: aq.mem.used / aq.mem.limit
                }));
                aq.dt && !ak && (ak = true, z.onDevTools({
                  phase: "mxO",
                  dtAt: null !== (ap = aq.dtAt) && void 0x0 !== ap ? ap : null
                }));
              } catch (aq) {
                am("invalid");
              }
            }), o = setInterval(() => {
              Date.now() - ai > ae && am("timeout");
            }, ad), {
              seed: ac,
              callbackUrl: af,
              intervalMs: ad
            };
          }(p);
          return fetchNui("\ngJ#", {
            seed: w,
            heartbeatCallbackUrl: x,
            intervalMs: y,
            constantRewind: !!p.constantRewind
          });
        };
        const k = i(0x9),
          l = j(i(0xf0)),
          m = i(0x1c1);
        function fetchNui(p, q = null) {
          return new Promise((r, s) => {
            const t = (0x0, k.RandomStr)(0x18);
            SendNUIMessage(Object.assign({
              callbackUrl: t,
              type: "FiniAC:" + p
            }, null != q ? q : {}));
            RegisterRawNuiCallback(t, (u, v) => {
              v({
                success: true
              });
              try {
                const w = JSON.parse(u.body);
                r(w);
              } catch (w) {
                s(w);
              }
            });
          });
        }
        function n(p) {
          let q = 0x9e3779b9,
            r = 0x7f4a7c15;
          for (let s = 0x0; s < p.length; s++) {
            const t = p.charCodeAt(s);
            q = (q ^ t) + (q << 0x5 | q >>> 0x1b);
            r = r + t ^ (r << 0x7 | r >>> 0x19);
            q >>>= 0x0;
            r >>>= 0x0;
          }
          return ((q ^ r) >>> 0x0).toString(0x24) + (q + r >>> 0x0).toString(0x24);
        }
        let o = null;
      },
      [0xa7]: (g, h) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        const i = globalThis,
          citizen = i.Citizen;
        if ("function" == typeof (null == citizen ? void 0x0 : citizen.invokeNative)) {
          const j = citizen.pointerValueInt(),
            k = citizen.returnResultAnyway();
          void 0x0 === i.GetSelectedPedWeapon && (i.GetSelectedPedWeapon = l => {
            var m;
            const n = citizen.invokeNative("0x3A87E44BB9A01D54", l, j, k);
            return Array.isArray(n) ? Number(null !== (m = n[0x1]) && void 0x0 !== m ? m : 0x0) : 0x0;
          });
          void 0x0 === i.SetTextFont && (i.SetTextFont = l => {
            citizen.invokeNative("0xADA9255D", l);
          });
        }
        void 0x0 === i.GetFollowPedCamViewMode && (i.GetFollowPedCamViewMode = () => {
          return IsInFullFirstPersonMode() ? 0x4 : IsInCinematicMode() ? 0x3 : 0x2;
        });
        void 0x0 === i.IsPedInParachuteFreeFall && (i.IsPedInParachuteFreeFall = () => {
          return false;
        });
        void 0x0 === i.GetPedParachuteState && (i.GetPedParachuteState = () => {
          return 0x0;
        });
        void 0x0 === i.GetCamAnimCurrentPhase && (i.GetCamAnimCurrentPhase = () => {
          return 0x0;
        });
        void 0x0 === i.IsUsingKeyboard && (i.IsUsingKeyboard = j => {
          return IsUsingKeyboardAndMouse(j);
        });
        void 0x0 === i.GetPlayerInvincible_2 && (i.GetPlayerInvincible_2 = () => {
          return false;
        });
        void 0x0 === i.IsPedJumpingOutOfVehicle && (i.IsPedJumpingOutOfVehicle = () => {
          return false;
        });
        void 0x0 === i.NetworkGetEntityIsLocal && (i.NetworkGetEntityIsLocal = () => {
          return false;
        });
        void 0x0 === i.NetworkGetEntityNetScriptId && (i.NetworkGetEntityNetScriptId = () => {
          return 0x0;
        });
        void 0x0 === i.IsCinematicIdleCamRendering && (i.IsCinematicIdleCamRendering = () => {
          return false;
        });
        void 0x0 === i.GetFinalRenderedCamMotionBlurStrength && (i.GetFinalRenderedCamMotionBlurStrength = () => {
          return 0x0;
        });
        void 0x0 === i.GetWeaponRecoilShakeAmplitude && (i.GetWeaponRecoilShakeAmplitude = () => {
          return 0x0;
        });
        void 0x0 === i.GetWeaponAccuracySpread && (i.GetWeaponAccuracySpread = () => {
          return 0x0;
        });
        void 0x0 === i.GetEntityArchetypeName && (i.GetEntityArchetypeName = () => {
          return "";
        });
        void 0x0 === i.IsPedOnMount && (i.IsPedOnMount = () => {
          return false;
        });
        void 0x0 === i.IsPlayerInScope && (i.IsPlayerInScope = () => {
          return false;
        });
        void 0x0 === i.IsCutsceneActive && (i.IsCutsceneActive = () => {
          return false;
        });
      },
      [0x4e]: (g, h) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.SampleStats = void 0x0;
        h.SampleStats = class {
          constructor(capacity) {
            this.idx = 0x0;
            this.count = 0x0;
            this.sorted = null;
            this.capacity = capacity;
            this.buf = new Float64Array(capacity);
          }
          push(i) {
            this.buf[this.idx] = i;
            this.idx = (this.idx + 0x1) % this.capacity;
            this.count < this.capacity && this.count++;
            this.sorted = null;
          }
          get size() {
            return this.count;
          }
          clear() {
            this.idx = 0x0;
            this.count = 0x0;
            this.sorted = null;
          }
          getSorted() {
            if (this.sorted) {
              return this.sorted;
            }
            const sorted = new Array(this.count);
            for (let i = 0x0; i < this.count; i++) sorted[i] = this.buf[i];
            return sorted.sort((i, j) => {
              return i - j;
            }), this.sorted = sorted, sorted;
          }
          getP(i) {
            if (0x0 === this.count) {
              return 0x0;
            }
            const j = this.getSorted();
            if (0x1 === this.count) {
              return j[0x0];
            }
            const k = i / 0x64 * (this.count - 0x1),
              l = Math.floor(k),
              m = Math.ceil(k);
            return l === m ? j[l] : j[l] + (j[m] - j[l]) * (k - l);
          }
          get median() {
            return this.getP(0x32);
          }
          get mean() {
            if (0x0 === this.count) {
              return 0x0;
            }
            let i = 0x0;
            for (let j = 0x0; j < this.count; j++) i += this.buf[j];
            return i / this.count;
          }
          trimmedMean(i = 0xa) {
            if (this.count < 0x3) {
              return this.mean;
            }
            const j = this.getSorted(),
              k = Math.floor(i / 0x64 * this.count),
              l = k,
              m = this.count - k;
            if (l >= m) {
              return this.median;
            }
            let n = 0x0;
            for (let o = l; o < m; o++) n += j[o];
            return n / (m - l);
          }
          anomalyRate(i) {
            if (0x0 === this.count) {
              return 0x0;
            }
            let j = 0x0;
            for (let k = 0x0; k < this.count; k++) this.buf[k] > i && j++;
            return j / this.count;
          }
          countAbove(i) {
            let j = 0x0;
            for (let k = 0x0; k < this.count; k++) this.buf[k] > i && j++;
            return j;
          }
          get min() {
            if (0x0 === this.count) {
              return 0x0;
            }
            return this.getSorted()[0x0];
          }
          get max() {
            if (0x0 === this.count) {
              return 0x0;
            }
            return this.getSorted()[this.count - 0x1];
          }
          get stddev() {
            if (this.count < 0x2) {
              return 0x0;
            }
            const mean = this.mean;
            let i = 0x0;
            for (let j = 0x0; j < this.count; j++) {
              const k = this.buf[j] - mean;
              i += k * k;
            }
            return Math.sqrt(i / this.count);
          }
          summary() {
            return 0x0 === this.count ? "n=0" : "n=" + this.count + " avg=" + this.mean.toFixed(0x3) + " med=" + this.median.toFixed(0x3) + " p75=" + this.getP(0x4b).toFixed(0x3) + " p90=" + this.getP(0x5a).toFixed(0x3) + " trim=" + this.trimmedMean().toFixed(0x3) + " sd=" + this.stddev.toFixed(0x3);
          }
        };
      },
      [0x146]: (g, h) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        class j {
          static schedule(k, l, m, n) {
            const o = "number" == typeof n ? Date.now() + n : void 0x0;
            this.timers[m] || (this.timers[m] = []);
            this.timers[m].push({
              name: k,
              callback: l,
              endTime: o
            });
            this.intervalHandles[m] || (this.intervalHandles[m] = setInterval(() => {
              this.runInterval(m);
            }, m));
          }
          static runInterval(k) {
            const l = this.timers[k];
            if (!l || 0x0 === l.length) {
              return;
            }
            const profilerCheckedAt = Date.now();
            profilerCheckedAt - this.profilerCheckedAt > 0x3e8 && (this.profilerCheckedAt = profilerCheckedAt, this.profilerActive = ProfilerIsRecording());
            const profilerActive = this.profilerActive,
              m = [];
            for (const n of l) if (!(n.endTime && profilerCheckedAt >= n.endTime)) {
              profilerActive && ProfilerEnterScope(n.name);
              try {
                n.callback();
              } catch (o) {
                console.error(o);
              } finally {
                profilerActive && ProfilerExitScope();
              }
              m.push(n);
            }
            if (0x0 === m.length) {
              return clearInterval(this.intervalHandles[k]), delete this.intervalHandles[k], void delete this.timers[k];
            }
            this.timers[k] = m;
          }
        }
        i.timers = {};
        i.intervalHandles = {};
        i.profilerActive = false;
        i.profilerCheckedAt = 0x0;
        h.default = i;
      },
      [0x200]: function (g, h, i) {
        var j = this && this.__importDefault || function (y) {
          return y && y.__esModule ? y : {
            default: y
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.nativeVarianceDetection = void 0x0;
        const k = j(i(0x146)),
          l = j(i(0x11e)),
          m = j(i(0xf0)),
          n = i(0x5f),
          o = i(0x11a),
          p = i(0x9),
          q = i(0x134),
          r = i(0x15),
          hashKey = GetHashKey("WEAPON_UNARMED"),
          s = (y, z) => {
            y(() => {
              setTimeout(() => {
                return y(z);
              }, 0x0);
            });
          },
          t = new Set(["GROUP_PISTOL", "GROUP_SMG", "GROUP_RIFLE", "GROUP_MG", "GROUP_SHOTGUN", "GROUP_SNIPER"].map(y => {
            return GetHashKey(y);
          })),
          u = y => {
            return y.map(z => {
              return z.toFixed(0x2);
            }).join(", ");
          },
          v = (y, z) => {
            const [aa, ab] = GetGroundZFor_3dCoord(z[0x0], z[0x1], z[0x2], false);
            return ["inVehicle(" + GetPedConfigFlag(y, 0x3e) + ")", "vehicle(" + GetVehiclePedIsIn(y, false) + ")", "height(" + GetEntityHeightAboveGround(y).toFixed(0x2) + ")", "probe(" + aa + " " + ab.toFixed(0x2) + ")", "frozen(" + IsEntityPositionFrozen(y) + ")", "attached(" + IsEntityAttached(y) + ")", "dead(" + IsPedDeadOrDying(y) + ")", "ragdoll(" + IsPedRagdoll(y) + ")", "camDist(" + (0x0, p.GetDistance)(...GetFinalRenderedCamCoord(), ...z).toFixed(0x1) + ")", "interior(" + GetInteriorFromEntity(y) + ")", "collision(" + HasCollisionLoadedAroundEntity(y) + ")", "switch(" + IsPlayerSwitchInProgress() + ")"];
          },
          w = y => {
            return Math.max(0.01, 0.001 * y);
          },
          x = [0x1, 0x2];
        h.nativeVarianceDetection = y => {
          if ("gta5" !== m.default.get("Game")) {
            return;
          }
          if (!m.default.get("NativeVariance", false)) {
            return;
          }
          const z = new Set(),
            aa = ab => {
              const ac = ab[0x0];
              z.has(ac) || (z.add(ac), y.pushDetection({
                type: 0x60,
                debugData: ab,
                secret: true,
                video: true
              }));
            };
          (ab => {
            const ac = [];
            n.clientState.subscribe("lastShotAtMs", () => {
              if (IsPedShooting(n.clientState.ped) || ab(["sv1"]), IsPedInAnyVehicle(n.clientState.ped, true)) {
                return;
              }
              if (GetSelectedPedWeapon(n.clientState.ped) !== hashKey || !GetIsTaskActive(n.clientState.ped, 0x122)) {
                return void (ac.length = 0x0);
              }
              const ag = Date.now();
              for (; ac.length && ag - ac[0x0] > 0x1388;) ac.shift();
              ac.push(ag);
              ac.length >= 0x3 && ab(["sv:w", "shots(" + ac.length + ")", "spanMs(" + (ag - ac[0x0]) + ")", "current(" + GetCurrentPedWeapon(n.clientState.ped, true)[0x1] + ")", "cached(" + n.clientState.weapon + ")", "gunTask(" + GetIsTaskActive(n.clientState.ped, 0x122) + ")", "aimFlag(" + GetPedConfigFlag(n.clientState.ped, 0x4e) + ")", "frames(" + (GetFrameCount() - n.clientState.lastShotFrame) + ")"]);
            });
            const ad = new l.default(0x2710);
            let ae = [],
              af = null;
            (0x0, o.onGunShot)((ag, ah) => {
              if (ah !== n.clientState.ped) {
                return;
              }
              const ped = n.clientState.ped,
                weapon = n.clientState.weapon,
                [, ai] = GetAmmoInClip(ped, weapon),
                ammoInPedWeapon = GetAmmoInPedWeapon(ped, weapon),
                aj = af && af.weapon === weapon ? ai - af.clip : null,
                ak = af && af.weapon === weapon ? ammoInPedWeapon - af.total : null;
              if (af = {
                weapon: weapon,
                clip: ai,
                total: ammoInPedWeapon
              }, IsPedShooting(ped) || GetFrameCount() - n.clientState.lastShotFrame <= 0x1 || !t.has(n.clientState.weaponGroup) || !GetIsTaskActive(ped, 0x122) || GetPedConfigFlag(ped, 0x3e)) {
                return ad.reset("sv2"), void (ae = []);
              }
              ae.push(["flag=" + GetPedResetFlag(ped, 0xe), "aimTask=" + GetIsTaskActive(ped, 0x4), "aimFlag=" + GetPedConfigFlag(ped, 0x4e), "clip=" + ai + (null === aj ? "" : "(" + aj + ")"), "total=" + ammoInPedWeapon + (null === ak ? "" : "(" + ak + ")"), "attack=" + (IsDisabledControlPressed(0x0, 0x18) || IsControlPressed(0x0, 0x18)), "sinceFlag=" + (Date.now() - n.clientState.lastShotAtMs) + "ms", "witnesses=" + ag.length].join(" "));
              ad.increment("sv2");
              ad.isExceeded("sv2", 0x3) && (ad.reset("sv2"), ab(["sv2", "weapon(" + weapon + ")", "strikes(3)", "group(" + n.clientState.weaponGroup + ")", "aimCam(" + IsAimCamActive() + ")", "viewMode(" + GetFollowPedCamViewMode() + ")", "events(" + ae.join(" | ") + ")"]), ae = []);
            });
          })(aa);
          (ab => {
            let ac = 0x0,
              ad = [],
              ae = null,
              af = 0x0,
              ag = 0x0;
            (0x0, o.onGunShot)((ah, ai) => {
              ai === n.clientState.ped && (af = Date.now());
            });
            n.clientState.subscribe("playerShot", (ah, ai) => {
              ai && (ag = Date.now(), ac = 0x0, ad = []);
            });
            n.clientState.subscribe("lastShotAtMs", () => {
              if (!t.has(n.clientState.weaponGroup) || n.clientState.isInVehicle) {
                return ac = 0x0, void (ad = []);
              }
              const ped = n.clientState.ped,
                weapon = n.clientState.weapon;
              if (GetPedResetFlag(ped, 0x3e)) {
                return ab(["sv:suppressflag", "weapon(" + weapon + ")"]), ac = 0x0, void (ad = []);
              }
              const [, ah] = GetAmmoInClip(ped, weapon),
                ammoInPedWeapon = GetAmmoInPedWeapon(ped, weapon),
                ai = ae && ae.weapon === weapon ? ah - ae.clip : null,
                aj = ae && ae.weapon === weapon ? ammoInPedWeapon - ae.total : null;
              ae = {
                weapon: weapon,
                clip: ah,
                total: ammoInPedWeapon
              };
              const ak = Date.now();
              ad.push(["native=" + IsPedShooting(ped), "gunTask=" + GetIsTaskActive(ped, 0x122), "aimTask=" + GetIsTaskActive(ped, 0x4), "aimFlag=" + GetPedConfigFlag(ped, 0x4e), "clip=" + ah + (null === ai ? "" : "(" + ai + ")"), "total=" + ammoInPedWeapon + (null === aj ? "" : "(" + aj + ")"), "attack=" + (IsDisabledControlPressed(0x0, 0x18) || IsControlPressed(0x0, 0x18)), "rawEvent=" + (af ? ak - af + "ms" : "never"), "published=" + (ag ? ak - ag + "ms" : "never"), "silenced=" + IsPedCurrentWeaponSilenced(ped)].join(" "));
              ad.length > 0x5 && ad.shift();
              ac++;
              ac >= 0x5 && (ab(["sv:noevent", "fires(" + ac + ")", "weapon(" + weapon + ")", "group(" + n.clientState.weaponGroup + ")", "aimCam(" + IsAimCamActive() + ")", "viewMode(" + GetFollowPedCamViewMode() + ")", "frame(" + GetFrameCount() + ")", "lastShotFrame(" + n.clientState.lastShotFrame + ")", "fires(" + ad.join(" | ") + ")"]), ac = 0x0, ad = []);
            });
          })(aa);
          (ab => {
            let ac = 0x0;
            k.default.schedule("av", () => {
              const ped = n.clientState.ped;
              s(ad => {
                IsFirstPersonAimCamActive() && !IsAimCamActive() && ad(["av:fp"]);
              }, ab);
              !(GetIsTaskActive(ped, 0x6) && GetIsTaskActive(ped, 0x4) && GetPedConfigFlag(ped, 0x4e)) || IsAimCamActive() || IsFollowPedCamActive() || GetFollowPedCamViewMode() >= 0x3 || IsPlayerSwitchInProgress() ? ac = 0x0 : (ac++, ac >= 0x3 && (ac = 0x0, ab(["av:cam", "taskGun(" + GetIsTaskActive(ped, 0x122) + ")", "gameplayCam(" + IsGameplayCamRendering() + ")", "viewMode(" + GetFollowPedCamViewMode() + ")", "weapon(" + GetSelectedPedWeapon(ped) + ")"])));
              s(ad => {
                const ped2 = n.clientState.ped;
                GetIsTaskActive(ped2, 0x6) && GetFollowPedCamViewMode() < 0x3 && !IsFirstPersonAimCamActive() && GetIsTaskActive(ped2, 0x4) && GetPedConfigFlag(ped2, 0x4e) && GetSelectedPedWeapon(ped2) === hashKey && GetCurrentPedWeapon(ped2, true)[0x1] === hashKey && ad(["wv:aim", "current(" + GetCurrentPedWeapon(ped2, true)[0x1] + ")", "gunTask(" + GetIsTaskActive(ped2, 0x122) + ")", "aimCam(" + IsAimCamActive() + ")", "viewMode(" + GetFollowPedCamViewMode() + ")", "inCover(" + GetIsTaskActive(ped2, 0x135) + ")"]);
              }, ab);
            }, 0x3e8);
          })(aa);
          (ab => {
            let ac = null,
              ad = null,
              ae = [];
            k.default.schedule("cv", () => {
              s(ai => {
                const ped2 = n.clientState.ped;
                if (GetPedConfigFlag(ped2, 0x3e)) {
                  return;
                }
                const entityCoords2 = GetEntityCoords(ped2),
                  offsetFromEntityInWorldCoords = GetOffsetFromEntityInWorldCoords(ped2, 0x0, 0x0, 0x0),
                  distance = (0x0, p.GetDistance)(...entityCoords2, ...offsetFromEntityInWorldCoords);
                if (distance > 0.01) {
                  const aj = (0x0, q.readBlipPosition)();
                  ai(["cv:self", "coords(" + u(entityCoords2) + ")", "self(" + u(offsetFromEntityInWorldCoords) + ")", "delta(" + distance.toFixed(0x2) + ")", "blip(" + (aj ? u(aj) : null) + ")", ...v(ped2, entityCoords2)]);
                }
              }, ab);
              const ped = n.clientState.ped,
                entityCoords = GetEntityCoords(ped),
                af = (0x0, q.readBlipPosition)(),
                ag = ac,
                ah = ad;
              ac = entityCoords;
              ad = af;
              DoesEntityExist(ped) && 0x0 === GetVehiclePedIsIn(ped, false) && 0x0 === GetEntityAttachedTo(ped) && af && ah && ag && 0x0 === (0x0, p.GetDistance)(...ag, ...entityCoords) && !((0x0, p.GetDistance)(...ah, ...af) < 0x5) ? (ae.length || ae.push(ah), ae.push(af), ae.length <= 0x3 || (ab(["cv:blip", "coords(" + u(entityCoords) + ")", "blip(" + ae.map(u).join(" -> ") + ")", "self(" + u(GetOffsetFromEntityInWorldCoords(ped, 0x0, 0x0, 0x0)) + ")", ...v(ped, entityCoords)]), ae = [])) : ae = [];
            }, 0xbb8);
          })(aa);
          (ab => {
            let ac = 0x0;
            k.default.schedule("gv", () => {
              const interiorFromEntity = GetInteriorFromEntity(n.clientState.ped);
              if (0x0 !== interiorFromEntity) {
                return void (ac = 0x0);
              }
              const [ad, ae, af] = n.clientState.pedCoords,
                ag = 0x1e + 0x32 * Math.random(),
                ah = [af + ag, af, af - ag].map(aj => {
                  const [ak, al] = GetGroundZFor_3dCoord(ad, ae, aj, false);
                  return {
                    start: aj,
                    hit: ak,
                    ground: al
                  };
                });
              let ai = null;
              for (const aj of ah) aj.hit && aj.ground > aj.start + 0.5 && (ai = "aboveStart");
              for (let aj = 0x1; aj < ah.length && !ai; aj++) {
                const ak = ah[aj - 0x1],
                  al = ah[aj];
                ak.hit && al.hit && (al.ground > ak.ground + 0.01 ? ai = "inverted" : Math.abs(ak.ground - al.ground - ag) < 0.05 && (ai = "tracksArgument"));
              }
              ai ? (ac++, ac < 0x3 || (ac = 0x0, ab(["gv:probe", ai, "z(" + af.toFixed(0x2) + ")", "gap(" + ag.toFixed(0x2) + ")", ...ah.map((aj, ak) => {
                return "p" + ak + "(" + aj.start.toFixed(0x2) + " " + aj.hit + " " + aj.ground.toFixed(0x2) + ")";
              }), "height(" + GetEntityHeightAboveGround(n.clientState.ped).toFixed(0x2) + ")", "interior(" + interiorFromEntity + ")", "collision(" + HasCollisionLoadedAroundEntity(n.clientState.ped) + ")"]))) : ac = 0x0;
            }, 0xbb8);
          })(aa);
          (ab => {
            let ac = 0x0;
            k.default.schedule("ped", () => {
              const ped = n.clientState.ped,
                isTaskActive = GetIsTaskActive(ped, 0x1a7);
              IsPedFalling(ped) || GetPedResetFlag(ped, 0x13) || !isTaskActive || GetIsTaskActive(ped, 0x14f) || GetIsTaskActive(ped, 0x10) ? ac = 0x0 : (ac++, ac >= 0x3 && (ab(["ptv:fall", "native(" + IsPedFalling(ped) + ")", "flag(" + GetPedResetFlag(ped, 0x7d) + ")", "inAir(" + IsEntityInAir(ped) + ")", "ragdoll(" + IsPedRagdoll(ped) + ")", "highFall(" + GetIsTaskActive(ped, 0x18c) + ")", "height(" + GetEntityHeightAboveGround(ped).toFixed(0x2) + ")", "speed(" + GetEntitySpeed(ped).toFixed(0x2) + ")"]), ac = 0x0));
              !GetIsTaskActive(ped, 0x32) || IsPedVaulting(ped) || IsPedClimbing(ped) || ab(["ptv:vault"]);
              IsPedSwimming(ped) !== GetPedConfigFlag(ped, 0x41) && ab(["ptv:swimflag"]);
              GetIsTaskActive(ped, 0x119) && !IsPedSwimming(ped) && ab(["ptv:swimtask"]);
              s(ad => {
                const ped2 = n.clientState.ped,
                  isTaskActive2 = GetIsTaskActive(ped2, 0x14f),
                  pedParachuteState = GetPedParachuteState(ped2);
                Boolean(isTaskActive2) !== pedParachuteState >= 0x0 && ad(["ptv:para", "task(" + isTaskActive2 + ")", "state(" + pedParachuteState + ")"]);
              }, ab);
              const pedConfigFlag = GetPedConfigFlag(ped, 0x3e),
                pedInAnyVehicle = IsPedInAnyVehicle(ped, false);
              pedConfigFlag && !pedInAnyVehicle && ab(["ptv:veh"]);
              s(ad => {
                IsPedInAnyVehicle(ped, false) && !GetPedConfigFlag(ped, 0x3e) && ad(["ptv:vehhook"]);
              }, ab);
              0x0 === GetVehiclePedIsIn(ped, false) && pedInAnyVehicle && ab(["ptv:vehid"]);
            }, 0xbb8);
          })(aa);
          (ab => {
            k.default.schedule("iv", () => {
              s(ac => {
                const ped = n.clientState.ped;
                IsPedJumping(ped) !== GetPedResetFlag(ped, 0x12) && ac(["iv:jump"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped,
                  pedFalling = IsPedFalling(ped),
                  pedResetFlag = GetPedResetFlag(ped, 0x7d);
                pedFalling !== pedResetFlag && ac(["iv:fall", "native(" + pedFalling + ")", "flag(" + pedResetFlag + ")", "landing(" + GetPedResetFlag(ped, 0x13) + ")", "jumping(" + GetPedResetFlag(ped, 0x12) + ")", "taskFall(" + GetIsTaskActive(ped, 0x1a7) + ")", "taskJump(" + GetIsTaskActive(ped, 0x1a6) + ")", "taskHighFall(" + GetIsTaskActive(ped, 0x18c) + ")", "para(" + GetPedParachuteState(ped) + ")", "ragdoll(" + IsPedRagdoll(ped) + ")", "inVehicle(" + GetPedConfigFlag(ped, 0x3e) + ")", "height(" + GetEntityHeightAboveGround(ped).toFixed(0x2) + ")"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped;
                GetPedConfigFlag(ped, 0x4c) && !IsEntityInAir(ped) && ac(["iv:air"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped;
                IsPedInCover(ped, false) !== GetIsTaskActive(ped, 0x135) && ac(["iv:cover"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped;
                IsPedGoingIntoCover(ped) !== GetIsTaskActive(ped, 0x12c) && ac(["iv:covent"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped;
                IsPedAimingFromCover(ped) && !GetIsTaskActive(ped, 0x135) && ac(["iv:covaim"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped;
                IsPedInMeleeCombat(ped) !== GetIsTaskActive(ped, 0x80) && ac(["iv:melee"]);
              }, ab);
              s(ac => {
                const followPedCamViewMode = GetFollowPedCamViewMode(),
                  ad = (0x0, r._GetCamViewModeForContext)(0x0),
                  ae = (0x0, r._GetFollowPedCamZoomLevel)();
                followPedCamViewMode === ad && followPedCamViewMode === ae || ac(["vm:ctx", "mode(" + followPedCamViewMode + ")", "ctx(" + ad + ")", "zoom(" + ae + ")"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped,
                  pedClimbing = IsPedClimbing(ped),
                  pedResetFlag = GetPedResetFlag(ped, 0x11);
                Boolean(pedClimbing) !== Boolean(pedResetFlag) && ac(["iv:climb", "native(" + pedClimbing + ")", "flag(" + pedResetFlag + ")", "vaulting(" + GetPedResetFlag(ped, 0x62) + ")", "taskVault(" + GetIsTaskActive(ped, 0x32) + ")", "inVehicle(" + GetPedConfigFlag(ped, 0x3e) + ")"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped;
                IsPedShooting(ped) && !GetPedResetFlag(ped, 0xe) && ac(["iv:shoot"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped,
                  entityAttachedToAnyPed = IsEntityAttachedToAnyPed(ped),
                  entityAttachedTo = GetEntityAttachedTo(ped),
                  ad = 0x0 !== entityAttachedTo && IsEntityAPed(entityAttachedTo);
                Boolean(entityAttachedToAnyPed) !== Boolean(ad) && ac(["att:ped", "native(" + entityAttachedToAnyPed + ")", "parent(" + entityAttachedTo + ")", "parentIsPed(" + ad + ")", "attached(" + IsEntityAttached(ped) + ")"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped;
                if (!DoesEntityExist(ped)) {
                  return;
                }
                const entityModel = GetEntityModel(ped);
                IsPedModel(ped, entityModel) || ac(["mdl:ped", "model(" + entityModel + ")"]);
              }, ab);
              s(ac => {
                IsGameplayCamRendering() && IsCinematicCamRendering() && ac(["cam:excl", "renderingCam(" + GetRenderingCam() + ")"]);
              }, ab);
              s(ac => {
                HasModelLoaded(0x43) && ac(["mdl:loaded"]);
              }, ab);
              s(ac => {
                IsModelValid(0x43) && ac(["mdl:valid"]);
              }, ab);
              s(ac => {
                IsModelInCdimage(0x43) && ac(["mdl:cdimage"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped,
                  entitySpeed = GetEntitySpeed(ped),
                  entityVelocity = GetEntityVelocity(ped),
                  ad = Math.hypot(...entityVelocity);
                Math.abs(entitySpeed - ad) > w(ad) && ac(["spv:vel", "speed(" + entitySpeed + ")", "velocity(" + u(entityVelocity) + ")", "inVehicle(" + GetPedConfigFlag(ped, 0x3e) + ")"]);
              }, ab);
              s(ac => {
                const ped = n.clientState.ped,
                  pedConfigFlag = GetPedConfigFlag(ped, 0x3e),
                  ad = pedConfigFlag ? GetVehiclePedIsIn(ped, false) : ped;
                if (0x0 === ad) {
                  return;
                }
                const entityVelocity = GetEntityVelocity(ped),
                  entitySpeedVector = GetEntitySpeedVector(ad, false);
                (0x0, p.GetDistance)(...entityVelocity, ...entitySpeedVector) > w(Math.hypot(...entityVelocity)) && ac(["spv:vec", "velocity(" + u(entityVelocity) + ")", "vector(" + u(entitySpeedVector) + ")", "speed(" + GetEntitySpeed(ped) + ")", "inVehicle(" + pedConfigFlag + ")"]);
              }, ab);
            }, 0xbb8);
          })(aa);
          (ab => {
            k.default.schedule("wpv", () => {
              s(ac => {
                const [ad] = GetPosAlongGpsTypeRoute(true, 0xa, 0x0);
                ad && !IsWaypointActive() && DoesBlipExist(GetFirstBlipInfoId(0x8)) && ac(["wpv:gps"]);
              }, ab);
              s(ac => {
                const firstBlipInfoId = GetFirstBlipInfoId(0x8);
                if (DoesBlipExist(firstBlipInfoId)) {
                  const blipCoords = GetBlipCoords(firstBlipInfoId),
                    blipInfoIdCoord = GetBlipInfoIdCoord(firstBlipInfoId);
                  (Math.abs(blipCoords[0x0] - blipInfoIdCoord[0x0]) > 0.01 || Math.abs(blipCoords[0x1] - blipInfoIdCoord[0x1]) > 0.01) && ac(["wpv:coord"]);
                }
              }, ab);
            }, 0x1388);
          })(aa);
          (ab => {
            k.default.schedule("abs", () => {
              s(ac => {
                const usingKeyboard = IsUsingKeyboard(0x0),
                  usingKeyboard2 = IsUsingKeyboard(0x1),
                  usingKeyboard3 = IsUsingKeyboard(0x2);
                usingKeyboard === usingKeyboard2 && usingKeyboard === usingKeyboard3 || ac(["kb:arg", "k0(" + usingKeyboard + ")", "k1(" + usingKeyboard2 + ")", "k2(" + usingKeyboard3 + ")"]);
              }, ab);
              s(ac => {
                for (const ad of x) {
                  const disabledControlNormal = GetDisabledControlNormal(0x0, ad),
                    ae = (0x0, r._GetDisabledControlUnboundNormal)(0x0, ad),
                    af = Math.max(-0x1, Math.min(0x1, ae));
                  if (Math.abs(disabledControlNormal - af) > 1e-6) {
                    return void ac(["ctl:raw", "control(" + ad + ")", "normal(" + disabledControlNormal + ")", "unbound(" + ae + ")"]);
                  }
                }
              }, ab);
              s(ac => {
                for (const ad of x) {
                  if (!IsControlEnabled(0x0, ad)) {
                    continue;
                  }
                  DisableControlAction(0x0, ad, false);
                  const controlEnabled = IsControlEnabled(0x0, ad),
                    ae = (0x0, r._GetControlUnboundNormal)(0x0, ad);
                  if (EnableControlAction(0x0, ad, false), controlEnabled || 0x0 !== ae) {
                    return void ac(["ctl:own", "control(" + ad + ")", "enabled(" + controlEnabled + ")", "value(" + ae + ")"]);
                  }
                }
              }, ab);
            }, 0x1388);
          })(aa);
          (ab => {
            const ac = (ad, ae, af, ag) => {
              s(ah => {
                const ped = n.clientState.ped;
                if (!DoesEntityExist(ped)) {
                  return;
                }
                const ai = Boolean(ae(ped, ag));
                af(ped, ag, !ai);
                const aj = Boolean(ae(ped, ag));
                af(ped, ag, ai);
                const ak = Boolean(ae(ped, ag));
                aj !== ai && ak === ai || ah([ad, "before(" + ai + ")", "probe(" + aj + ")", "after(" + ak + ")"]);
              }, ab);
            };
            k.default.schedule("abs", () => {
              ac("rt:cfg", GetPedConfigFlag, SetPedConfigFlag, 0x199);
              ac("rt:reset", GetPedResetFlag, SetPedResetFlag, 0xc5);
              s(ad => {
                if (!MumbleIsConnected()) {
                  return;
                }
                const ped = n.clientState.ped,
                  ae = MumbleGetTalkerProximity(ped),
                  af = ae + 0.01;
                MumbleSetTalkerProximity(af);
                const ag = MumbleGetTalkerProximity(ped);
                MumbleSetTalkerProximity(ae);
                const ah = MumbleGetTalkerProximity(ped);
                (Math.abs(ag - af) > 0.005 || Math.abs(ah - ae) > 0.005) && ad(["rt:mumble", "before(" + ae + ")", "probe(" + ag + ")", "after(" + ah + ")", "connected(" + MumbleIsConnected() + ")"]);
              }, ab);
            }, 0x1388);
          })(aa);
          (ab => {
            let ac = 0x0;
            n.clientState.subscribe("lastShotAtMs", () => {
              if (n.clientState.isAiming || IsAimCamActive()) {
                return void (ac = 0x0);
              }
              const ped = n.clientState.ped;
              !GetPedConfigFlag(ped, 0x4e) || GetPedConfigFlag(ped, 0x3e) || 0x4 === (0x0, r._GetCamViewModeForContext)(0x0) || GetIsTaskActive(ped, 0x135) || GetIsTaskActive(ped, 0x14f) || IsPlayerSwitchInProgress() ? ac = 0x0 : (ac++, ac < 0x5 || (ac = 0x0, ab(["sv:noaim", "weapon(" + n.clientState.weapon + ")", "aimCam(" + IsAimCamActive() + ")", "taskGun(" + GetIsTaskActive(ped, 0x122) + ")", "aimTask(" + GetIsTaskActive(ped, 0x4) + ")", "onFoot(" + GetIsTaskActive(ped, 0x6) + ")", "switch(" + IsPlayerSwitchInProgress() + ")", "renderingCam(" + GetRenderingCam() + ")"])));
            });
          })(aa);
        };
      },
      [0x256]: (g, h) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.WeaponAttachments = h.WeaponHashToName = h.WeaponDamageSettings = void 0x0;
        h.WeaponDamageSettings = {
          weapon_pistol: {
            dmg: 0x1e,
            mlti: 0x1
          },
          weapon_pistol_mk2: {
            dmg: 0x20,
            mlti: 0x1
          },
          weapon_combatpistol: {
            dmg: 0x28,
            mlti: 0x1
          },
          weapon_appistol: {
            dmg: 0x1e,
            mlti: 0x1
          },
          weapon_pistol50: {
            dmg: 0x3c,
            mlti: 0x1
          },
          weapon_hl45pistol: {
            dmg: 0x1e,
            mlti: 0x1
          },
          weapon_microsmg: {
            dmg: 0x1e,
            mlti: 0x1
          },
          weapon_smg: {
            dmg: 0x1e,
            mlti: 0x1
          },
          weapon_smg_mk2: {
            dmg: 0x19,
            mlti: 0x1
          },
          weapon_assaultsmg: {
            dmg: 0x19,
            mlti: 0x1
          },
          weapon_assaultrifle: {
            dmg: 0x32,
            mlti: 0x1
          },
          weapon_ak47temp: {
            dmg: 0x16,
            mlti: 0x1
          },
          weapon_carbinerifle_mk2: {
            dmg: 0x2d,
            mlti: 0x1
          },
          weapon_carbinerifle: {
            dmg: 0x27,
            mlti: 0x1
          },
          weapon_advancedrifle: {
            dmg: 0x23,
            mlti: 0x1
          },
          weapon_mg: {
            dmg: 0x32,
            mlti: 0x1
          },
          weapon_combatmg: {
            dmg: 0x32,
            mlti: 0x1
          },
          weapon_pumpshotgun: {
            dmg: 0x23,
            mlti: 0x1
          },
          weapon_shotgunnl: {
            dmg: 0.005,
            mlti: 0x1
          },
          weapon_sawnoffshotgun: {
            dmg: 0x2d,
            mlti: 0x1
          },
          weapon_assaultshotgun: {
            dmg: 0x14,
            mlti: 0x1
          },
          weapon_bullpupshotgun: {
            dmg: 0x14,
            mlti: 0x1
          },
          weapon_stungun: {
            dmg: 0x1,
            mlti: 0x1
          },
          weapon_sniperrifle: {
            dmg: 0x69,
            mlti: 0x1
          },
          weapon_heavysniper: {
            dmg: 0xdc,
            mlti: 0x1
          },
          weapon_remotesniper: {
            dmg: 0x65,
            mlti: 0x1
          },
          weapon_snspistol: {
            dmg: 0x1c,
            mlti: 0x1
          },
          weapon_gusenberg: {
            dmg: 0x22,
            mlti: 0x1
          },
          weapon_specialcarbine: {
            dmg: 0x20,
            mlti: 0x1
          },
          weapon_heavypistol: {
            dmg: 0x2d,
            mlti: 0x1
          },
          weapon_bullpuprifle: {
            dmg: 0x20,
            mlti: 0x1
          },
          weapon_vintagepistol: {
            dmg: 0x22,
            mlti: 0x1
          },
          weapon_musket: {
            dmg: 0.2,
            mlti: 0x1
          },
          weapon_heavyshotgun: {
            dmg: 0x7d,
            mlti: 0x1
          },
          weapon_marksmanrifle: {
            dmg: 0x41,
            mlti: 0x1
          },
          weapon_combatpdw: {
            dmg: 0x1c,
            mlti: 0x1
          },
          weapon_marksmanpistol: {
            dmg: 0xdc,
            mlti: 0x1
          },
          weapon_machinepistol: {
            dmg: 0x1b,
            mlti: 0x1
          },
          weapon_revolver: {
            dmg: 0xa0,
            mlti: 0x1
          },
          weapon_doubleaction: {
            dmg: 0x51,
            mlti: 0x1
          },
          weapon_dbshotgun: {
            dmg: 0x28,
            mlti: 0x1
          },
          weapon_compactrifle: {
            dmg: 0x22,
            mlti: 0x1
          },
          weapon_autoshotgun: {
            dmg: 0x1b,
            mlti: 0x1
          },
          weapon_minismg: {
            dmg: 0x19,
            mlti: 0x1
          }
        };
        h.WeaponHashToName = Object.keys(h.WeaponDamageSettings).reduce((i, j) => {
          return i[GetHashKey(j)] = j, i;
        }, {});
        h.WeaponAttachments = {
          weapon_pistol: [{
            component: "COMPONENT_PISTOL_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_PISTOL_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_FLSH",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_SUPP_02",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_appistol: [{
            component: "COMPONENT_APPISTOL_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_APPISTOL_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_FLSH",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_SUPP",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_heavypistol: [{
            component: "COMPONENT_HEAVYPISTOL_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_HEAVYPISTOL_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_FLSH",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_SUPP",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_assaultrifle: [{
            component: "COMPONENT_ASSAULTRIFLE_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_ASSAULTRIFLE_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_AR_FLSH",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_SCOPE_MACRO",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_AR_SUPP_02",
            mult: 0x1,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_AR_AFGRIP",
            mult: 0x0,
            acc: 1.2
          }],
          weapon_smg: [{
            component: "COMPONENT_SMG_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_SMG_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_AR_FLSH",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_SCOPE_MACRO_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_SUPP",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_pumpshotgun: [{
            component: "COMPONENT_PUMPSHOTGUN_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_AR_FLSH",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_SR_SUPP",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_carbinerifle: [{
            component: "COMPONENT_BEOWULF_BODY_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_BODY_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_BODY_03",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_BODY_04",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_BODY_05",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_BODY_06",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_BODY_07",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_BODY_08",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_BODY_09",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_BODY_10",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_CLIP_03",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_CLIP_04",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_CLIP_05",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_CLIP_06",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_CLIP_07",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_CLIP_08",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_CLIP_09",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_CLIP_10",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_FLSH_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_FLSH_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_FLSH_03",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_FLSH_04",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_BEOWULF_FLSH_05",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_SUPP_01",
            mult: 0x1,
            acc: 0x0
          }, {
            component: "COMPONENT_AR15_SUPP_02",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_combatpistol: [{
            component: "COMPONENT_COMBATPISTOL_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_COMBATPISTOL_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_FLSH",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_SUPP",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_minismg: [{
            component: "COMPONENT_MINISMG_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_MINISMG_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }],
          weapon_microsmg: [{
            component: "COMPONENT_MICROSMG_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_MICROSMG_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_FLSH",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_SCOPE_MACRO",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_AR_SUPP_02",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_pistol50: [{
            component: "COMPONENT_PISTOL50_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_PISTOL50_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_FLSH",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_AR_SUPP_02",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_dbshotgun: [{
            component: "COMPONENT_DOUBLEBARREL_BARREL_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_DOUBLEBARREL_BARREL_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_DOUBLEBARREL_BARREL_03",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_DOUBLEBARREL_BARREL_04",
            mult: 0x0,
            acc: 1.7000000476838
          }, {
            component: "COMPONENT_DOUBLEBARREL_BARREL_05",
            mult: 0x0,
            acc: 0x2
          }, {
            component: "COMPONENT_DBSHOTGUN_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }],
          weapon_ak47temp: [{
            component: "COMPONENT_ASSAULTRIFLE_TMP_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }],
          weapon_compactrifle: [{
            component: "COMPONENT_COMPACTRIFLE_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_COMPACTRIFLE_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_COMPACTRIFLE_CLIP_03",
            mult: 0x0,
            acc: 0x0
          }],
          weapon_gusenberg: [{
            component: "COMPONENT_GUSENBERG_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_GUSENBERG_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }],
          weapon_machinepistol: [{
            component: "COMPONENT_MACHINEPISTOL_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_MACHINEPISTOL_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_MACHINEPISTOL_CLIP_03",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_SUPP",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_snspistol: [{
            component: "COMPONENT_SNSPISTOL_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_SNSPISTOL_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_GUNRUN_MK2_UPGRADE",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_doubleaction: [{
            component: "COMPONENT_DOUBLEACTION_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }],
          weapon_revolver: [{
            component: "COMPONENT_REVOLVER_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_GUNRUN_MK2_UPGRADE",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_musket: [{
            component: "COMPONENT_MUSKET_CLIP_01",
            mult: 0x1,
            acc: 0x0
          }],
          weapon_hl45pistol: [{
            component: "COMPONENT_PISTOL50_CLIP_01",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_PISTOL50_CLIP_02",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_PI_FLSH",
            mult: 0x0,
            acc: 0x0
          }, {
            component: "COMPONENT_AT_AR_SUPP_02",
            mult: 0x1,
            acc: 0x0
          }]
        };
      },
      [0x68]: function (g, h, i) {
        var j = this && this.__importDefault || function (t) {
          return t && t.__esModule ? t : {
            default: t
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.projectImpact = h.nextFrame = void 0x0;
        h.initShotEvents = function () {
          if ("rdr3" === k.default.get("Game", "gta5")) {
            return;
          }
          (0x0, m.onGunShot)((t, u) => {
            const ped = l.clientState.ped;
            if (u !== ped) {
              return;
            }
            const v = Date.now(),
              w = v - p;
            if (w >= 0x0 && w < 0xa) {
              return;
            }
            if (!o(ped)) {
              return;
            }
            p = v;
            const [x] = (0x0, n._GetPedLastWeaponImpactCoord)(ped);
            r = x;
            const y = {
              time: v,
              frame: (0x0, n._GetFrameCount)(),
              weapon: l.clientState.weapon,
              weaponGroup: l.clientState.weaponGroup,
              shooterPos: (0x0, n._GetEntityCoords)(ped),
              camCoord: (0x0, n._GetGameplayCamCoord)(),
              camRot: (0x0, n._GetGameplayCamRot)(0x2),
              impactAvailableAtShot: x
            };
            l.clientState.update({
              playerShot: y
            });
          });
          (0x0, m.onGunShotBulletImpact)(async (t, u) => {
            const ped = l.clientState.ped;
            if (u !== ped) {
              return;
            }
            const v = Date.now(),
              w = v - q;
            if (w >= 0x0 && w < 0xa) {
              return;
            }
            const x = (0x0, n._GetFrameCount)(),
              [y, z] = (0x0, n._GetPedLastWeaponImpactCoord)(ped);
            if (!y || !z || s(z)) {
              return;
            }
            q = v;
            r && (await (0x0, h.nextFrame)());
            const aa = Object.assign({
              time: v,
              frame: x,
              impactCoord: z
            }, (0x0, h.projectImpact)(z));
            l.clientState.update({
              playerBulletImpact: aa
            });
          });
          (0x0, m.onEntityDamaged)((t, u, v, w) => {
            const ped = l.clientState.ped;
            if (u !== ped) {
              return;
            }
            if (!(0x0, n._IsPedAPlayer)(t)) {
              return;
            }
            const [, x] = (0x0, n._GetPedLastDamageBone)(t),
              [y, z] = (0x0, n._GetPedLastWeaponImpactCoord)(ped),
              aa = y && z && !s(z) ? z : null,
              ab = {
                time: Date.now(),
                frame: (0x0, n._GetFrameCount)(),
                victim: t,
                victimServerId: (0x0, n._GetPlayerServerId)((0x0, n._NetworkGetEntityOwner)(t)),
                victimPos: (0x0, n._GetEntityCoords)(t),
                bone: x,
                weapon: v,
                weaponGroup: v === l.clientState.weapon ? l.clientState.weaponGroup : (0x0, n._GetWeapontypeGroup)(v),
                baseDamage: w,
                shooterPos: (0x0, n._GetEntityCoords)(ped),
                victimHealth: GetEntityHealth(t) + GetPedArmour(t),
                impactCoordAtDamage: aa,
                isPedShootingAtDamage: o(ped)
              };
            l.clientState.update({
              playerHitPlayer: ab
            });
          });
        };
        const k = j(i(0xf0)),
          l = i(0x5f),
          m = i(0x11a),
          n = i(0x15),
          o = t => {
            return GetPedResetFlag(t, 0xe);
          };
        let p = 0x0,
          q = 0x0,
          r = false;
        h.nextFrame = () => {
          return new Promise(t => {
            return setTimeout(() => {
              return setTimeout(t, 0x0);
            }, 0x0);
          });
        };
        h.projectImpact = t => {
          const [u, v, w] = (0x0, n._GetScreenCoordFromWorldCoord)(t[0x0], t[0x1], t[0x2]);
          return {
            onScreen: !!u,
            screenX: u ? v : null,
            screenY: u ? w : null,
            crosshairDist: u ? Math.hypot(v - 0.5, w - 0.5) : null
          };
        };
        const s = t => {
          return 0x0 === t[0x0] || 0x0 === t[0x1] || 0x0 === t[0x2];
        };
      },
      [0x1d8]: function (g, h, i) {
        var j = this && this.__importDefault || function (o) {
          return o && o.__esModule ? o : {
            default: o
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.initShotTracking = function () {
          l.clientState.subscribe("shot", (o, p) => {
            k.default.get("ShotTracking", false) && p && p.hitPlayer && p.bone && null !== p.victimServerId && p.victimPos && (m.length >= 0x100 && m.shift(), m.push({
              timestamp: p.time,
              bone: p.bone,
              weapon: p.weapon,
              shooterPos: n(p.shooterPos),
              victimPos: n(p.victimPos),
              victimServerId: p.victimServerId,
              crosshairDist: null === p.crosshairDist ? null : Math.round(0x3e8 * p.crosshairDist)
            }));
          });
        };
        h.drainShots = function () {
          if (0x0 === m.length) {
            return [];
          }
          return m.splice(0x0, m.length);
        };
        const k = j(i(0xf0)),
          l = i(0x5f),
          m = [],
          n = o => {
            return [Math.round(o[0x0]), Math.round(o[0x1]), Math.round(o[0x2])];
          };
      },
      [0x1cc]: (g, h, i) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.initShotState = function () {
          j.clientState.subscribe("playerShot", (u, v) => {
            v && (t(v.time), n.length >= 0x8 && n.shift(), n.push({
              shot: v,
              suppressed: false,
              resolved: false,
              resolvedAt: 0x0,
              published: false,
              impact: null,
              hit: null
            }));
          });
          j.clientState.subscribe("playerBulletImpact", (u, impact) => {
            var v;
            if (!impact) {
              return;
            }
            const resolvedAt = Date.now();
            t(resolvedAt);
            let w = null;
            for (let y = n.length - 0x1; y >= 0x0; y--) {
              const z = n[y];
              if (!z.resolved && !z.published && z.shot.frame === impact.frame) {
                w = z;
                break;
              }
            }
            if (w || (w = null !== (v = n.find(y => {
              return !y.resolved && !y.published && y.shot.frame < impact.frame;
            })) && void 0x0 !== v ? v : null), !w) {
              return;
            }
            if (w.impact = impact, w.resolved = true, w.resolvedAt = resolvedAt, w.hit) {
              return void s(w);
            }
            const x = w;
            setTimeout(() => {
              x.published || s(x);
            }, 0x32);
          });
          j.clientState.subscribe("playerHitPlayer", (u, hit) => {
            var v, w, x;
            w = void 0x0;
            x = void 0x0;
            if (!hit) {
              return;
            }
            t(hit.time);
            const y = r(hit);
            q(p, hit.victim, hit.victimHealth);
            const z = ac => {
                return !ac.published && !ac.hit && ac.shot.weapon === hit.weapon;
              },
              aa = null !== (x = null !== (w = null !== (v = n.find(ac => {
                return z(ac) && ac.shot.frame === hit.frame;
              })) && void 0x0 !== v ? v : n.find(ac => {
                return z(ac) && !ac.resolved && ac.shot.frame < hit.frame;
              })) && void 0x0 !== w ? w : n.find(ac => {
                return z(ac) && ac.resolved && hit.frame - ac.shot.frame <= 0x2 && hit.frame > ac.shot.frame;
              })) && void 0x0 !== x ? x : null;
            if (aa) {
              return aa.hit = hit, q(o, hit.victim, hit.time), aa.resolved ? void s(aa) : void setTimeout(() => {
                aa.published || s(aa);
              }, 0x64);
            }
            if (y) {
              return;
            }
            const ab = {
              time: hit.time,
              frame: hit.frame,
              weapon: hit.weapon,
              weaponGroup: hit.weaponGroup,
              shooterPos: hit.shooterPos,
              camCoord: (0x0, k._GetGameplayCamCoord)(),
              camRot: (0x0, k._GetGameplayCamRot)(0x2),
              impactAvailableAtShot: false
            };
            if (hit.impactCoordAtDamage && hit.isPedShootingAtDamage) {
              const impactCoordAtDamage = hit.impactCoordAtDamage;
              return q(o, hit.victim, hit.time), void (0x0, l.nextFrame)().then(() => {
                s({
                  shot: ab,
                  suppressed: true,
                  resolved: true,
                  resolvedAt: hit.time,
                  published: false,
                  impact: Object.assign({
                    time: hit.time,
                    frame: hit.frame,
                    impactCoord: impactCoordAtDamage
                  }, (0x0, l.projectImpact)(impactCoordAtDamage)),
                  hit: hit
                });
              });
            }
            s({
              shot: ab,
              suppressed: false,
              resolved: true,
              resolvedAt: hit.time,
              published: false,
              impact: null,
              hit: hit
            });
          });
        };
        const j = i(0x5f),
          k = i(0x15),
          l = i(0x68),
          m = i(0x9),
          n = [],
          o = new Map(),
          p = new Map(),
          q = (u, v, w) => {
            u.size >= 0x40 && !u.has(v) && u.delete(u.keys().next().value);
            u.set(v, w);
          },
          r = u => {
            const v = o.get(u.victim);
            if (void 0x0 !== v && u.time - v < 0x1f4) {
              return true;
            }
            const w = p.get(u.victim);
            return void 0x0 !== w && u.victimHealth >= w;
          },
          s = u => {
            var v, w, x, y, z, aa, ab, ac, ad, ae, af, ag, ah, ai, aj, ak;
            w = void 0x0;
            x = void 0x0;
            y = void 0x0;
            z = void 0x0;
            aa = void 0x0;
            ab = void 0x0;
            ac = void 0x0;
            ad = void 0x0;
            ae = void 0x0;
            af = void 0x0;
            ag = void 0x0;
            ah = void 0x0;
            ai = void 0x0;
            aj = void 0x0;
            ak = void 0x0;
            u.published = true;
            const al = n.indexOf(u);
            -0x1 !== al && n.splice(al, 0x1);
            const am = null !== (w = null === (v = u.impact) || void 0x0 === v ? void 0x0 : v.impactCoord) && void 0x0 !== w ? w : null,
              an = {
                time: u.shot.time,
                frame: u.shot.frame,
                weapon: u.shot.weapon,
                weaponGroup: u.shot.weaponGroup,
                shooterPos: u.shot.shooterPos,
                camCoord: u.shot.camCoord,
                camRot: u.shot.camRot,
                impactCoord: am,
                crosshairDist: null !== (y = null === (x = u.impact) || void 0x0 === x ? void 0x0 : x.crosshairDist) && void 0x0 !== y ? y : null,
                onScreen: null !== (aa = null === (z = u.impact) || void 0x0 === z ? void 0x0 : z.onScreen) && void 0x0 !== aa && aa,
                hitDist: am ? (0x0, m.GetDistance)(...am, ...u.shot.shooterPos, true) : null,
                impactAvailableAtShot: u.shot.impactAvailableAtShot,
                eventsSuppressed: u.suppressed,
                hitPlayer: null !== u.hit,
                victim: null !== (ac = null === (ab = u.hit) || void 0x0 === ab ? void 0x0 : ab.victim) && void 0x0 !== ac ? ac : null,
                victimServerId: null !== (ae = null === (ad = u.hit) || void 0x0 === ad ? void 0x0 : ad.victimServerId) && void 0x0 !== ae ? ae : null,
                victimPos: null !== (ag = null === (af = u.hit) || void 0x0 === af ? void 0x0 : af.victimPos) && void 0x0 !== ag ? ag : null,
                bone: null !== (ai = null === (ah = u.hit) || void 0x0 === ah ? void 0x0 : ah.bone) && void 0x0 !== ai ? ai : null,
                baseDamage: null !== (ak = null === (aj = u.hit) || void 0x0 === aj ? void 0x0 : aj.baseDamage) && void 0x0 !== ak ? ak : null
              };
            j.clientState.update({
              shot: an
            });
          },
          t = u => {
            for (let v = n.length - 0x1; v >= 0x0; v--) {
              const w = n[v];
              w.published ? n.splice(v, 0x1) : w.resolved && u - w.resolvedAt > 0x32 ? s(w) : u - w.shot.time > 0x190 && (w.hit ? s(w) : n.splice(v, 0x1));
            }
          };
      },
      [0x3c8]: function (g, h, i) {
        var j = this && this.__importDefault || function (n) {
          return n && n.__esModule ? n : {
            default: n
          };
        };
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.spoofedWeaponDetection = void 0x0;
        const k = j(i(0xf0)),
          l = i(0x5f),
          m = i(0x15);
        h.spoofedWeaponDetection = n => {
          if (!k.default.get("AntiSpoofedWeapon", false)) {
            return;
          }
          const hashKey = GetHashKey("WEAPON_UNARMED");
          l.clientState.subscribe("lastShotAtMs", () => {
            if (l.clientState.weapon !== hashKey) {
              return;
            }
            const ped = l.clientState.ped;
            (0x0, m._GetSelectedPedWeapon)(ped) === hashKey && n.pushDetection({
              type: 0x5c,
              data: ["weapon(unarmed)"],
              secret: true
            });
          });
        };
      },
      [0x9]: (g, h) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.TrustScoreToNumber = h.GetDistance = h.HashString = h.calculateSizeDifference = h.Wait = h.RandomStr = void 0x0;
        h.RandomStr = i => {
          let j = "";
          for (let k = 0x0; k < i; k++) j += "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".charAt(Math.floor(0x3e * Math.random()));
          return j;
        };
        h.Wait = i => {
          return new Promise(j => {
            return setTimeout(j, i);
          });
        };
        h.calculateSizeDifference = (i, j) => {
          var k, l;
          const m = (k = j, i.map((n, o) => {
            return n - k[o];
          }));
          k = void 0x0;
          l = void 0x0;
          return Math.abs((l = m, Math.sqrt(l.reduce((n, o) => {
            return n + o * o;
          }, 0x0))));
        };
        h.HashString = i => {
          let j = 0x0;
          for (let k = 0x0; k < i.length; k++) j += i.charCodeAt(k) * i.charCodeAt(k);
          return j;
        };
        h.GetDistance = (i, j, k, l, m, n, o = true) => {
          const p = l - i,
            q = m - j,
            r = n - k;
          return Math.sqrt(q * q + p * p + (o ? r * r : 0x0));
        };
        h.TrustScoreToNumber = i => {
          switch (i) {
            case "+\t7":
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
      [0xf0]: (g, h) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        class k {
          static get(l, m = void 0x0) {
            let n = i.configData[l.toLowerCase()];
            return null == n && (n = m), n;
          }
          static setHook(l, m) {
            i.hooks[l] = m;
          }
          static setClientHook(l, m, n) {
            i.clientHooks[l] = {
              name: l,
              hook: m,
              deps: n,
              depsLower: n ? n.map(o => {
                return o.toLowerCase();
              }) : []
            };
          }
          static iterClientHooks() {
            return Object.values(i.clientHooks);
          }
          static set ServerOnlyConfig(l) {
            i.serverOnlyKeys = new Set(l.map(m => {
              return m.toLowerCase();
            }));
          }
          static isServerOnly(l) {
            return i.serverOnlyKeys.has(l.toLowerCase());
          }
          static stripServerOnly(l) {
            const m = {};
            for (const n of Object.keys(l)) i.serverOnlyKeys.has(n) || (m[n] = l[n]);
            return m;
          }
          static getConfigData() {
            return i.configData;
          }
          static set(l, m) {
            if ("string" == typeof l) {
              return void (i.configData[l.toLowerCase()] = m);
            }
            if (!l || "object" != typeof l) {
              return {};
            }
            const n = {};
            for (const o of Object.keys(l)) {
              const p = o.toLowerCase();
              let q = l[o];
              for (const r of Object.values(i.hooks)) {
                const s = r({
                  name: o,
                  value: q
                }, n);
                void 0x0 !== s && (q = s);
              }
              j(i.configData[p], q) || (n[p] = q);
            }
            return Object.assign(i.configData, n), n;
          }
          static getAllValues() {
            return JSON.stringify(i.configData);
          }
        }
        function j(l, m) {
          if (l === m) {
            return true;
          }
          if (null === l || null === m || void 0x0 === l || void 0x0 === m) {
            return false;
          }
          if ("object" != typeof l || "object" != typeof m) {
            return false;
          }
          try {
            return JSON.stringify(l) === JSON.stringify(m);
          } catch (n) {
            return false;
          }
        }
        i.configData = {};
        i.serverOnlyKeys = new Set();
        i.hooks = {};
        i.clientHooks = {};
        h.default = i;
      },
      [0x1c1]: (g, h, i) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.waitForNuiBundle = function (k, l, m) {
          return new Promise(n => {
            const o = (0x0, j.RandomStr)(0x18),
              p = Date.now(),
              q = {
                loaded: false,
                last: {},
                sitreps: 0x0,
                answers: 0x0
              },
              r = () => {
                clearInterval(t);
                n(q);
              };
            RegisterNuiCallback(o, (u, v) => {
              const last = null != u ? u : {};
              q.answers++;
              q.last = last;
              const w = m(last);
              v(w ? {
                token: k
              } : {});
              "loaded" === last.boot && (q.loaded = true);
              !q.loaded && w || r();
            });
            const s = () => {
              q.sitreps++;
              SendNUIMessage({
                type: "FiniAC",
                cb: o
              });
            };
            s();
            const t = setInterval(() => {
              if (!q.loaded) {
                return Date.now() - p > l ? (q.last.err && FiniACReportError(q.last.err, "nui:boot"), void r()) : void s();
              }
            }, 0x7d0);
          });
        };
        const j = i(0x9);
      },
      [0x11e]: (g, h) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.default = class {
          constructor(interval) {
            this.interval = interval;
            this.counter = {};
          }
          increment(i) {
            this.incrementBy(i, 0x1);
          }
          incrementBy(i, j) {
            this.counter[i] || (this.counter[i] = []);
            this.counter[i].push({
              timestamp: Date.now(),
              value: j
            });
            this.cleanup(i);
          }
          getTotal(i) {
            var j, k;
            k = void 0x0;
            return this.cleanup(i), null !== (k = null === (j = this.counter[i]) || void 0x0 === j ? void 0x0 : j.reduce((l, m) => {
              return l + m.value;
            }, 0x0)) && void 0x0 !== k ? k : 0x0;
          }
          getValues() {
            return this.counter;
          }
          isExceeded(i, j) {
            return this.getTotal(i) >= j;
          }
          reset(i) {
            this.counter[i] = [];
          }
          setInterval(interval) {
            this.interval = interval;
          }
          cleanup(i) {
            var j, k;
            k = void 0x0;
            const l = Date.now();
            this.counter[i] = null !== (k = null === (j = this.counter[i]) || void 0x0 === j ? void 0x0 : j.filter(m => {
              return m.timestamp > l - this.interval;
            })) && void 0x0 !== k ? k : [];
          }
        };
      },
      [0x95]: (g, h) => {
        function i(j, k) {
          return Array.isArray(j) && Array.isArray(k) ? function (l, m) {
            if (!Array.isArray(l) || !Array.isArray(m)) {
              return false;
            }
            if (l.length !== m.length) {
              return false;
            }
            for (let n = 0x0; n < l.length; n++) if (l[n] !== m[n]) {
              return false;
            }
            return true;
          }(j, k) : j === k;
        }
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.createSubscribable = function (j) {
          const k = new Map(),
            l = new Set(),
            m = Object.assign({}, j),
            n = (t, u, v) => {
              const w = k.get(t);
              w && w.forEach(x => {
                var y;
                try {
                  x(u, v);
                } catch (z) {
                  console.error("[state] subscriber error", null !== (y = null == z ? void 0x0 : z.message) && void 0x0 !== y ? y : z);
                }
              });
            },
            o = (t, u) => {
              k.has(t) || k.set(t, new Set());
              const v = k.get(t);
              v && v.add(u);
            },
            p = (t, u) => {
              const v = k.get(t);
              v && v.delete(u);
            },
            q = t => {
              l.add(t);
            },
            r = t => {
              l.delete(t);
            },
            s = t => {
              const u = {};
              for (const v in t) if (Object.prototype.hasOwnProperty.call(t, v)) {
                const w = v,
                  x = m[w],
                  y = t[w];
                void 0x0 === y || i(x, y) || (m[w] = y, n(w, x, y), u[w] = y);
              }
              Object.keys(u).length > 0x0 && l.forEach(v => {
                return v(u);
              });
            };
          return new Proxy(m, {
            get: (t, u) => {
              return "subscribe" === u ? o : "subscribeAll" === u ? q : "unsubscribe" === u ? p : "unsubscribeAll" === u ? r : "update" === u ? s : t[u];
            },
            set: (t, u, v) => {
              const w = u,
                x = t[w];
              return i(x, v) || (t[w] = v, n(w, x, v), l.size > 0x0 && l.forEach(y => {
                return y({
                  [w]: v
                });
              })), true;
            }
          });
        };
      },
      [0x331]: (g, h) => {
        Object.defineProperty(h, "__esModule", {
          value: true
        });
        h.GetKeys = function () {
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
            ".": 0x51,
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
      }
    },
    f;
  f = {};
  (function h(g) {
    var i = f[g],
      j;
    if (void 0x0 !== i) {
      return i.exports;
    }
    j = f[g] = {
      exports: {}
    };
    return e[g].call(j.exports, j, j.exports, h), j.exports;
  })(0x16c);
})();