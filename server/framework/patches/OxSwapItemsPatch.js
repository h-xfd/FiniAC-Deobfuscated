"use strict";

/**
 * ox_inventory patch: detects players moving items out of another player's
 * inventory when that player is not in a robbable state.
 */
const Patch = require("../FrameworkPatch").default;
const Logger = require("../../util/Logger").default;
const PlayersModule = require("../../player/Players");
const { Profiler } = require("../../util/Profiler");
const FiniACModule = require("../../index");
const Config = require("../../config/Config").default;

// NOTE: the original bundle exported an undefined identifier (`r`) while the class was
// declared as `s` (obfuscator artefact); the class itself is exported here.
class OxSwapItemsPatch extends Patch {
  constructor() {
    super();
  }

  set(oxInventory) {
    this.oxInventory = oxInventory;
    if (Config.get("FrameworkAntiInventoryStealing", false)) {
      this.oxInventory?.registerHook("swapItems", this.swapItems.bind(this));
    }
    Logger.debug("OxInventoryExtension: SwapItemsPatch applied");
  }

  swapItems(payload) {
    if (payload.fromType !== "player" || payload.toType !== "player") {
      return;
    }
    Profiler.enter("swapItems");

    Profiler.enter("getIntentory:target");
    const targetInventory = this.oxInventory.GetInventory(payload.toInventory);
    Profiler.exit();
    const targetSource = targetInventory?.player?.source;
    if (targetSource !== payload.source) {
      Profiler.exit();
      return;
    }

    Profiler.enter("getPlayer:target");
    const target = PlayersModule.default.get(targetSource);
    Profiler.exit();
    if (!target) {
      Logger.debug(`swapItems: target ${targetSource} not found`);
      Profiler.exit();
      return;
    }

    Profiler.enter("isAdmin:target");
    const targetIsAdmin = target.isAdmin();
    Profiler.exit();
    if (targetIsAdmin) {
      Logger.debug(`swapItems: target ${target} is admin`);
      Profiler.exit();
      return;
    }

    const targetGroups = targetInventory?.player?.groups;
    const targetGroupNames = Object.keys(targetGroups);
    if (targetGroupNames.some((group) => typeof group == "string" && group.toLowerCase().includes("police"))) {
      Logger.debug(`swapItems: target ${target} is police`);
      Profiler.exit();
      return;
    }

    Profiler.enter("getIntentory:source");
    const sourceInventory = this.oxInventory.GetInventory(payload.fromInventory);
    Profiler.exit();
    const sourceSource = sourceInventory?.player?.source;
    if (!sourceSource) {
      Profiler.exit();
      return;
    }
    if (sourceSource === targetSource) {
      Profiler.exit();
      return;
    }

    Profiler.enter("getPlayer:source");
    const sourcePlayer = PlayersModule.default.get(sourceSource);
    Profiler.exit();
    if (!sourcePlayer) {
      Profiler.exit();
      return;
    }

    Profiler.enter("getState:source");
    const statebag = sourcePlayer.Statebag;
    const robbableStates = {
      canSteal: statebag.canSteal,
      dead: statebag.dead,
      isDead: statebag.isDead,
      laststand: statebag.laststand
    };
    Profiler.exit();

    if (!Object.values(robbableStates).some((state) => state)) {
      FiniACModule.default.addClientDetection(target.Id, {
        type: 75,
        data: [
          "swapItems",
          `source(${sourcePlayer})`,
          `target(${target})`,
          `targetGroups(${JSON.stringify(targetGroupNames)})`,
          `robbableStates(${JSON.stringify(robbableStates)})`,
          `payload(${JSON.stringify(payload)})`
        ],
        secret: true
      });
    }
    Profiler.exit();
  }
}

exports.default = OxSwapItemsPatch;
