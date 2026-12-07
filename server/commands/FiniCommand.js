"use strict";

/**
 * Console-only `fini` command with sub-commands for event protection install/uninstall,
 * entity recording, manual detections and whitelist zone generation.
 */
const EntityManager = require("../core/ServerChecks").default;
const Logger = require("../util/Logger").default;
const EventProtection = require("../events/EventProtection").default;
const Players = require("../player/Players").default;
const FiniACModule = require("../index");
const { Hastebin } = require("../util/Hastebin");

/** Key used in the command tree for "any argument" handlers. */
const ANY = "command.any";

// NOTE: in the original bundle the class was declared as `s` but referenced and exported
// as `r` (obfuscator artefact); a single class name is used here.
class FiniCommand {
  static init() {
    const eventProtectionTree = () => ({
      install: {
        all: FiniCommand.EventProtectionInstallAll,
        [ANY]: FiniCommand.EventProtectionInstallAny
      },
      uninstall: {
        all: FiniCommand.EventProtectionUninstallAll,
        [ANY]: FiniCommand.EventProtectionUninstallAny
      },
      i: {
        all: FiniCommand.EventProtectionInstallAll,
        [ANY]: FiniCommand.EventProtectionInstallAny
      },
      list: FiniCommand.EventProtectionList
    });
    const commandTree = {
      eventprotection: eventProtectionTree(),
      ep: eventProtectionTree(),
      entities: {
        record: FiniCommand.EntitiesRecord,
        show: FiniCommand.EntitiesList
      },
      detect: {
        [ANY]: FiniCommand.Detect
      },
      zone: {
        [ANY]: FiniCommand.WhitelistZone
      }
    };
    RegisterCommand("fini", function (source, args, rawCommand) {
      if (source != 0) {
        Logger.error(`Invalid command source for '${rawCommand}'`);
        return;
      }
      let node = commandTree;
      for (let i = 0; i < args.length; i++) {
        const current = node;
        let next = current[args[i].toLowerCase()];
        let matchedAny = false;
        if (!next) {
          if (!current[ANY]) {
            break;
          }
          matchedAny = true;
          next = current[ANY];
        }
        node = next;
        if (typeof node == "function") {
          // "any" handlers also receive the matched argument.
          node(...args.slice(i + (matchedAny ? 0 : 1)));
          return;
        }
      }
      Logger.warn(`Command not found, possible options: ${Object.keys(node).map((key) => key != ANY ? key : "[argument]").join(", ")}`);
    }, true);
  }

  static async EventProtectionInstallAll() {
    await EventProtection.injectAllResources();
    Logger.info("Event protection install finished.");
  }

  static async EventProtectionInstallAny(...args) {
    const resourceName = args[0];
    const numResources = GetNumResources();
    for (let i = 0; i < numResources; i++) {
      const resource = GetResourceByFindIndex(i);
      if (resource.toLowerCase() == resourceName.toLowerCase()) {
        try {
          await EventProtection.injectResource(resource);
          Logger.info(`Event protection installed for ${resourceName}`);
        } catch (error) {
          Logger.error(error.message);
        }
        return;
      }
    }
    Logger.warn(`No resources found with name "${resourceName}"`);
  }

  static async EventProtectionUninstallAll() {
    await EventProtection.uninstallAllResources();
    Logger.info("Event protection uninstall finished.");
  }

  static async EventProtectionUninstallAny(...args) {
    const resourceName = args[0];
    const numResources = GetNumResources();
    for (let i = 0; i < numResources; i++) {
      const resource = GetResourceByFindIndex(i);
      if (resource.toLowerCase() == resourceName.toLowerCase()) {
        try {
          await EventProtection.uninstallResource(resource);
          Logger.info(`Event protection uninstalled for ${resourceName}`);
        } catch (error) {
          Logger.error(error.message);
        }
        return;
      }
    }
  }

  static EventProtectionList() {
    const installed = EventProtection.listInstalledResouces();
    if (installed.length) {
      Logger.info("Event protection is installed for:");
      for (const resource of installed) {
        Logger.info(`- ${resource}`);
      }
    } else {
      Logger.info("Event protection is not installed for any resources");
    }
  }

  static EntitiesRecord() {
    Logger.info("Started recording entities, use 'fini entities show' to view them");
    EntityManager.EntityRecordingStarted = Date.now();
  }

  static EntitiesList() {
    const elapsed = Date.now() - EntityManager.EntityRecordingStarted;
    const entities = Array.from(EntityManager.SpawnedEntities);
    Logger.info(`Recorded ${entities.length} entities in ${Math.round(elapsed / 1000)}s`);
    new Hastebin(JSON.stringify(entities, null, 2)).save().then((url) => {
      Logger.info(`Entity list: ${url}`);
    }).catch((error) => {
      Logger.error(`Failed to create upload entity list: ${error}`);
    });
  }

  /** `fini detect <license|source> <type> [...data]` */
  static Detect(...args) {
    const identifier = args.shift();
    if (!identifier) {
      Logger.error("Invalid source or license");
      return;
    }
    const player = Players.getPlayerByLicense(identifier);
    if (!player) {
      Logger.error(`Player ${identifier} not found, maybe they are an admin or still loading in?`);
      return;
    }
    if (!player.isConnected()) {
      Logger.error(`Player ${identifier} is not connected`);
      return;
    }
    const withVideo = FiniACModule.default.CommandDetectionTypesWithVideos.has(args[0]);
    FiniACModule.default.addClientDetection(player.Id, {
      type: 45,
      data: args,
      video: withVideo
    });
  }

  /** `fini zone <license|source> <Type1,Type2,...>` */
  static WhitelistZone(...args) {
    const identifier = args.shift();
    if (!identifier) {
      Logger.error("Invalid source or license");
      return;
    }
    const player = Players.getPlayerByLicense(identifier);
    if (!player) {
      Logger.error(`Player ${identifier} not found, maybe they are an admin or still loading in?`);
      return;
    }
    let whitelist = [];
    const zoneTypes = args.shift();
    if (!zoneTypes) {
      Logger.info("You must provide a zone type for whitelisting. Valid options: \"AntiFly, AntiFreecam, AntiGodMode, AntiInvisible, AntiSpectate, MaxDamageModifier, MenuDetection, Explosion, Props\"");
      Logger.info("Command example usage: fini zone 16 Props,Explosion,MenuDetection");
      return;
    }
    whitelist = zoneTypes.split(",");
    const playerPed = GetPlayerPed(player.Id);
    if (!playerPed) {
      Logger.error(`Player ${identifier} is not connected`);
      return;
    }
    const position = GetEntityCoords(playerPed).map((coord) => Math.round(coord));
    Logger.info(`Whitelisting zone for ${player}`);
    new Hastebin(JSON.stringify({
      position: position,
      radius: 75,
      whitelist: whitelist
    }, null, 4)).save().then((url) => {
      Logger.info(`Whitelisting zone: ${url}`);
    }).catch((error) => {
      Logger.error(`Failed to upload whitelisting zone: ${error}`);
    });
  }
}

exports.default = FiniCommand;
