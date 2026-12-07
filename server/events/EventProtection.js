"use strict";

/**
 * Server-side event protection: installs the event-protection shim into resource
 * manifests, validates per-event tokens (EPv2), runs event validators, honeypot
 * (blacklisted) events, code-injection heuristics, and the "Event AI" item-reward check.
 */
const FiniACModule = require("../index");
const Config = require("../config/Config").default;
const Logger = require("../util/Logger").default;
const Players = require("../player/Players").default;
const { HashString } = require("../util/Helpers");
const FileLogger = require("../util/FileLogger").default;
const path = require("path");
const fs = require("fs");
const { shellWriteFile } = require("../util/ShellFs");
const { Profiler } = require("../util/Profiler");
const EntityManager = require("../core/ServerChecks").default;
const { EventValidators } = require("./EventValidators");
const NetEvents = require("./Events").default;

/** Events that are always whitelisted (merged into EPWhitelistedEvents). */
const BUILTIN_WHITELISTED_EVENTS = [
  "playerDropped",
  "playerConnecting",
  "playerJoining",
  "respawnPlayerPedEvent",
  "gameEventTriggered",
  "populationPedCreating",
  "rconCommand",
  "__cfx_internal:httpResponse",
  "__cfx_internal:commandFallback",
  "__cfx_internal:serverPrint",
  "__cfx_internal:pbRlScSession",
  "FiniAC:AP",
  "FiniAC:ClientStarted",
  "FiniAC:Init",
  "iYLAvlOt",
  "FRXFZXat",
  "InteractSound_SV:PlayOnSource",
  "baseevents:enteringVehicle",
  "baseevents:leftVehicle",
  "FiniAC:RequestInitialisation",
  "FiniAC:V3:H",
  "FiniAC:V3"
];

const manifestWriteError = (resource) => new Error(`Failed to write manifest for '${resource}' - Have you added 'add_unsafe_child_process_permission ${GetCurrentResourceName()}' to your server.cfg?`);

const FAIL = () => ({
  passed: false,
  stripToken: true
});
const PASS_STRIP = () => ({
  passed: true,
  stripToken: true
});

// NOTE: in the original bundle the class was declared as `z` but referenced and exported
// as `y` (obfuscator artefact); a single class name is used here.
class EventProtection {
  /** (Re)installs listeners for blacklisted "honeypot" events. */
  static setHoneypotTriggers(eventNames) {
    if (EventProtection.installedHoneypots) {
      for (const [eventName, handler] of Object.entries(EventProtection.installedHoneypots)) {
        removeEventListener(eventName, handler);
      }
    }
    EventProtection.installedHoneypots = {};
    for (const eventName of eventNames) {
      const handler = (...args) => {
        if (source) {
          FiniACModule.default.addClientDetection(source?.toString(), {
            type: 37,
            data: [eventName, JSON.stringify(args).substring(0, 1000)]
          });
        } else {
          Logger.warn(`Honeypot trigger (${eventName}) called without source`);
        }
      };
      EventProtection.installedHoneypots[eventName] = handler;
      addEventListener(eventName, handler, true);
    }
  }

  /** Returns all resources except this one and a few built-in exclusions. */
  static getAllResources() {
    const excluded = [GetCurrentResourceName(), "monitor", "chat", "_cfx_internal", "interact-sound"];
    const resources = [];
    const numResources = GetNumResources();
    for (let i = 0; i < numResources; i++) {
      const resource = GetResourceByFindIndex(i);
      if (!excluded.includes(resource)) {
        resources.push(resource);
      }
    }
    return resources;
  }

  /**
   * Returns `[manifestFileName, manifestContents]` for a resource.
   * @throws if neither fxmanifest.lua nor __resource.lua exist
   */
  static getManifestData(resource) {
    let manifestName = "fxmanifest.lua";
    let contents = LoadResourceFile(resource, manifestName);
    if (!contents?.length) {
      manifestName = "__resource.lua";
      contents = LoadResourceFile(resource, manifestName);
      if (!contents?.length) {
        throw new Error(`Couldn't find manifest file in "${resource}"`);
      }
    }
    return [manifestName, contents];
  }

  static async injectAllResources() {
    const resources = EventProtection.getAllResources();
    for (const resource of resources) {
      try {
        await EventProtection.injectResource(resource);
        Logger.info(`EventProtection installed for ${resource}`);
      } catch (error) {
        Logger.warn(error.message);
      }
    }
  }

  static async uninstallAllResources() {
    const resources = EventProtection.getAllResources();
    for (const resource of resources) {
      try {
        await EventProtection.uninstallResource(resource);
        Logger.info(`EventProtection uninstalled for ${resource}`);
      } catch (error) {
        Logger.warn(error.message);
      }
    }
  }

  static listInstalledResouces() {
    const installed = [];
    const resources = EventProtection.getAllResources();
    for (const resource of resources) {
      try {
        const [, manifest] = EventProtection.getManifestData(resource);
        if (EventProtection.files.map((file) => file.name).filter((name) => manifest.includes(name)).length) {
          installed.push(resource);
        }
      } catch (error) {
        Logger.warn(error.message);
      }
    }
    return installed;
  }

  /** Prepends `shared_scripts { ... }` with the protection files to a resource's manifest. */
  static async injectResource(resource) {
    const [manifestName, manifest] = EventProtection.getManifestData(resource);
    const filesToAdd = [];
    let matchingFileTypes = 0;
    for (const file of EventProtection.files) {
      if (manifest.includes(file.search)) {
        matchingFileTypes++;
        const fileName = file.name;
        if (manifest.includes(fileName)) {
          continue;
        }
        filesToAdd.push(file);
      }
    }
    if (!matchingFileTypes) {
      throw new Error(`No lua or js files found in '${resource}'`);
    }
    if (!filesToAdd.length) {
      throw new Error(`Event protection already installed for '${resource}'`);
    }
    const newManifest = `shared_scripts { ${filesToAdd.map((file) => `'${file.name}'`).join(", ")} }\n\n${manifest}`;
    const resourcePath = GetResourcePath(resource);
    const manifestPath = path.join(resourcePath, manifestName);
    if (!(await shellWriteFile(manifestPath, newManifest))) {
      throw manifestWriteError(resource);
    }
  }

  /** Removes the protection files from a resource's manifest. */
  static async uninstallResource(resource) {
    const [manifestName, manifest] = EventProtection.getManifestData(resource);
    const installedFiles = EventProtection.files.map((file) => file.name).filter((name) => manifest.includes(name));
    if (!installedFiles.length) {
      throw new Error(`Uninstall event protection for "${resource}" failed, no manifest changes found`);
    }
    let newManifest = manifest;
    for (let fileName of installedFiles) {
      fileName = fileName.replace(".", "\\.");
      for (const quote of ["'", "\""]) {
        newManifest = newManifest.replace(new RegExp(`${quote}${fileName}${quote}\\s*,?`), "");
      }
    }
    newManifest = newManifest.replace(new RegExp("shared_scripts\\s*\\{\\s*\\}\\n?", ""), "");
    const resourcePath = GetResourcePath(resource);
    const manifestPath = path.join(resourcePath, manifestName);
    if (!(await shellWriteFile(manifestPath, newManifest))) {
      throw manifestWriteError(resource);
    }
  }

  static init() {
    const ensureStatsLogger = () => {
      if (!EventProtection.statsLogger) {
        EventProtection.statsLogger = new FileLogger(path.join(GetResourcePath(GetCurrentResourceName()), "events.stats.csv"), {
          onNewFile: (logger) => {
            logger.write("timestamp,eventName,count", false);
          }
        });
      }
    };
    if (Config.get("EPLogEventStats", false)) {
      ensureStatsLogger();
    }
    EventProtection.enableEventValidation();
    NetEvents.onAllNet(EventProtection.eventReceived);
    setInterval(() => {
      try {
        if (!Config.get("EPLogEventStats", false)) {
          return;
        }
        ensureStatsLogger();
        const stats = EventProtection.stats;
        EventProtection.stats = {};
        const timestamp = new Date().toISOString();
        const eventNames = Object.keys(stats).sort();
        for (const eventName of eventNames) {
          const count = stats[eventName];
          if (count) {
            EventProtection.statsLogger.write(`${timestamp},${eventName},${count}`, false);
          }
        }
        Logger.debug("Event stats logged");
      } catch (error) {
        Logger.debug("Error logging event stats", error);
      }
    }, 60000);
  }

  /** Pushes event-protection config to convars / other handlers after a config change. */
  static configChanges() {
    const blockEvents = Config.get("EPBlockEvents", false);
    SetConvar("FiniAC:EPCancelEvents", blockEvents.toString());
    const logAllEvents = Config.get("EPLogAllEvents", false);
    SetConvar("FiniAC:EPLogEvents", logAllEvents.toString());
    const extraChecks = Config.get("EPDoExtraChecks", false);
    SetConvar("FiniAC:EPExtraChecks", extraChecks.toString());
    const blacklistedEvents = Config.get("BlacklistedEvents", []);
    EventProtection.setHoneypotTriggers(blacklistedEvents);
    let whitelistedEvents = Config.get("EPWhitelistedEvents", {});
    whitelistedEvents = {
      ...whitelistedEvents,
      ...BUILTIN_WHITELISTED_EVENTS.reduce((acc, eventName) => {
        acc[eventName] = true;
        return acc;
      }, {})
    };
    Config.set("EPWhitelistedEvents", whitelistedEvents);
    const whitelistedNames = Object.keys(whitelistedEvents);
    emit("FiniAC:EPWhitelistedEvents", [...whitelistedNames]);
  }

  /** Registers net handlers that run the configured validators for specific events. */
  static enableEventValidation() {
    const eventValidators = EventValidators;
    for (const [eventName, validators] of Object.entries(eventValidators)) {
      NetEvents.onNet(eventName, (...args) => {
        const src = source.toString();
        if (Config.get("EPV3EventValidation", true) && src) {
          for (const validator of validators) {
            try {
              if (validator(args)) {
                FiniACModule.default.addClientDetection(src, {
                  type: 71,
                  data: [eventName, JSON.stringify(args)],
                  secret: false
                });
              }
            } catch (error) {
              Logger.debug("Error validating event", eventName, error);
            }
          }
        }
      });
    }
  }

  /**
   * Called for every received net event: stats, logging, code-inject check and Event AI.
   */
  static eventReceived(sender, eventName, args) {
    if (eventName.startsWith("FiniAC")) {
      return;
    }
    Profiler.enter(`eventReceived:${eventName}`);
    if (Config.get("EPLogEventStats", false)) {
      EventProtection.stats[eventName] = (EventProtection.stats[eventName] ?? 0) + 1;
    }
    if (Config.get("EPLogAllEvents", false)) {
      Profiler.enter("logEvent");
      if (![new RegExp("FiniAC.*", "")].some((pattern) => pattern.test(eventName))) {
        const logAllArgs = Config.get("EPLogAllArgs", false);
        let hasToken = false;
        if (args.length > 0) {
          const lastArg = args[args.length - 1];
          if (typeof lastArg == "string" && lastArg.startsWith("bApg")) {
            hasToken = true;
          }
        }
        const loggedArgs = logAllArgs && hasToken ? args : args.slice(0, -1);
        EntityManager.TriggerLogger.write({
          sender: sender,
          // NOTE: odd key below looks like an obfuscation artefact; preserved as-is.
          ["?Y41\"c-=y"]: eventName,
          args: loggedArgs
        });
      }
      Profiler.exit();
    }
    if (Config.get("EPV3AntiCodeInject", false) && EventProtection.isPotentialCodeInject(eventName, args)) {
      FiniACModule.default.addClientDetection(sender, {
        type: 89,
        data: [`eventName(${eventName})`, `args(${JSON.stringify(args)})`]
      });
      CancelEvent();
    }
    if (!Config.get("EPV3EventAI", false)) {
      Profiler.exit();
      return;
    }
    const player = Players.get(sender);
    if (!player) {
      Profiler.exit();
      return;
    }
    try {
      if (Config.get("EPV3EventAIWhitelist", []).includes(eventName)) {
        Profiler.exit();
        return;
      }
      const wordPattern = (word) => new RegExp(`(\\b|_)${word}(\\b|_)`);
      const badItemPatterns = [
        new RegExp("weapon_", ""),
        new RegExp("ammo_", ""),
        wordPattern("money"),
        wordPattern("cash"),
        wordPattern("gold"),
        wordPattern("jewel"),
        new RegExp("diamond", ""),
        new RegExp("platinum", "")
      ];
      if (Config.get("EnterpriseSpecialMode", false)) {
        badItemPatterns.push(
          new RegExp("markedbills", ""),
          wordPattern("drug"),
          wordPattern("meth"),
          wordPattern("weed"),
          new RegExp("packagedcoca", ""),
          new RegExp("coke_brick", ""),
          wordPattern("crack"),
          new RegExp("ecstasy", ""),
          wordPattern("shroom"),
          wordPattern("baggy")
        );
      }
      const configFilePatterns = [new RegExp(".*config.*\\.lua", "i"), new RegExp("crafting.lua", "i")];
      const ignoredValuePatterns = [new RegExp("bApg.*", "")];
      const isBadItem = (value) => typeof value == "string" &&
        !ignoredValuePatterns.some((pattern) => pattern.test(value)) &&
        badItemPatterns.some((pattern) => pattern.test(value.toLowerCase()));
      const ignoredEvents = [
        new RegExp("inventory:server:GiveItem", ""),
        new RegExp("jim-shops:GetItem", ""),
        new RegExp("nextgenfivem_crafting.*", ""),
        new RegExp("rev-core:cb:server:rev-crafting:server:craftItem", ""),
        new RegExp("core_inventory:server:giveItem", ""),
        new RegExp("cb-businesses:server:CraftItem", ""),
        new RegExp("QBCore:Player:SetPlayerData", ""),
        new RegExp("dreams_crafting:craftItem", ""),
        new RegExp("cfx-trj-school-core:AddItem", ""),
        new RegExp("op_advancedrobberies:server:giveItem", ""),
        new RegExp("unionheist:server:reward", ""),
        new RegExp("cdev_lib:TriggerServerCallback:cdev_pets:inventory:addItem", ""),
        new RegExp("drc_storerobbery:takeReward", "")
      ];
      const rewardEventPatterns = [
        new RegExp(".*giveItem.*", "i"),
        new RegExp(".*addItem.*", "i"),
        new RegExp(".*getItem.*", "i"),
        new RegExp(".*toggleItem.*", "i"),
        new RegExp(".*craftItem.*", "i"),
        new RegExp(".*giveReward.*", "i"),
        new RegExp(".*reward.*", "i")
      ];
      if (!rewardEventPatterns.some((pattern) => pattern.test(eventName)) || ignoredEvents.some((pattern) => pattern.test(eventName))) {
        Profiler.exit();
        return;
      }

      Profiler.enter("checkBadItems");
      const candidateArgs = args.filter((arg) => typeof arg == "string" || Array.isArray(arg));
      const badItemsFound = [];
      for (const arg of candidateArgs) {
        if (typeof arg == "string" && isBadItem(arg)) {
          badItemsFound.push(arg);
          break;
        }
        if (Array.isArray(arg)) {
          for (const item of arg) {
            if (typeof item == "string" && isBadItem(item)) {
              badItemsFound.push(item);
              break;
            }
          }
        }
      }
      Profiler.exit();
      if (!badItemsFound.length) {
        Profiler.exit();
        return;
      }

      /** Guesses the owning resource from the event name prefix (before the first ":"). */
      const guessResourceName = (name) => {
        if (!EventProtection.resourceNameCache) {
          EventProtection.resourceNameCache = new Set(EventProtection.getAllResources());
        }
        const prefix = name.split(":")[0];
        if (EventProtection.resourceNameCache.has(prefix)) {
          return prefix;
        }
        const lower = prefix.toLowerCase();
        if (EventProtection.resourceNameCache.has(lower)) {
          return lower;
        }
        const dashed = prefix.replace("_", "-");
        if (EventProtection.resourceNameCache.has(dashed)) {
          return dashed;
        }
        const underscored = prefix.replace("-", "_");
        return EventProtection.resourceNameCache.has(underscored) ? underscored : null;
      };
      let resourceName = null;
      if (EventProtection.eventNameToResourceCache[eventName]) {
        resourceName = EventProtection.eventNameToResourceCache[eventName];
      } else {
        Profiler.enter("getResourceName");
        resourceName = guessResourceName(eventName);
        Profiler.exit();
        if (!resourceName) {
          Profiler.exit();
          return;
        }
        EventProtection.eventNameToResourceCache[eventName] = resourceName;
      }

      /** Recursively collects config-like lua files of the resource. */
      const getResourceConfigFiles = () => {
        const resourcePath = GetResourcePath(resourceName);
        if (!resourcePath) {
          return [];
        }
        const walk = (dir) => {
          const found = [];
          try {
            const entries = fs.readdirSync(dir);
            for (const entry of entries) {
              const fullPath = path.join(dir, entry);
              const stat = fs.statSync(fullPath);
              if (stat.isDirectory()) {
                found.push(...walk(fullPath));
              } else if (stat.isFile()) {
                const lowerName = entry.toLowerCase();
                if (configFilePatterns.some((pattern) => pattern.test(lowerName))) {
                  try {
                    const contents = fs.readFileSync(fullPath, "utf8");
                    found.push({
                      filename: entry,
                      contents: contents
                    });
                  } catch (error) {
                    Logger.debug(`Could not read config file: ${fullPath} - ${error}`);
                  }
                }
              }
            }
          } catch (error) {
            Logger.debug(`Could not access directory: ${dir} - ${error}`);
          }
          return found;
        };
        return walk(resourcePath);
      };
      if (!EventProtection.configFileCache[resourceName]) {
        Profiler.enter("getResourceFiles");
        EventProtection.configFileCache[resourceName] = getResourceConfigFiles();
        Profiler.exit();
      }
      const configFiles = EventProtection.configFileCache[resourceName];
      if (!configFiles.length) {
        Profiler.exit();
        return;
      }

      Profiler.enter("cmpContents");
      for (const item of badItemsFound) {
        for (const file of configFiles) {
          if (file.contents.toLowerCase().includes(item.toLowerCase())) {
            Profiler.exit();
            Profiler.exit();
            return;
          }
        }
      }
      Profiler.exit();
      EventProtection.eventAiNumber++;
      if (EventProtection.eventAiNumber > 1000) {
        Profiler.exit();
        return;
      }
      FiniACModule.default.addClientDetection(player.Id, {
        type: 72,
        data: [`eventName(${eventName})`, `args(${JSON.stringify(args)})`],
        debugData: [
          `resource(${resourceName})`,
          `badItemsFound(${JSON.stringify(badItemsFound)})`,
          `configPaths(${JSON.stringify(configFiles.map((file) => file.filename))})`
        ]
      });
    } catch (error) {
      Logger.debug("Error in eventReceived", error);
    }
    Profiler.exit();
  }

  /** Heuristic check for HTML/JS/SQL injection payloads in event args. */
  static isPotentialCodeInject(eventName, args) {
    if (["kub_trucking:server:setUserProfileURL"].includes(eventName)) {
      return false;
    }
    const patterns = [
      new RegExp("<script\\b.*(>|$)", "gim"),
      new RegExp("<img\\b.*(>|$)", "gim"),
      new RegExp("<a\\b.*(>|$)", "gim"),
      new RegExp("<iframe\\b.*(>|$)", "gim"),
      new RegExp("<meta\\b.*(>|$)", "gim"),
      new RegExp("function\\s+\\w+\\s*\\(.*\\)", "gi"),
      new RegExp("SELECT\\s+.*\\s+FROM\\s+", "gi"),
      new RegExp("UPDATE\\s+.{1,40}\\s+SET\\s+", "gi"),
      new RegExp("DELETE\\s+FROM\\s+.{1,40}", "gi")
    ];
    const candidateArgs = args.filter((arg) => typeof arg == "string" || Array.isArray(arg));
    for (const arg of candidateArgs) {
      const json = JSON.stringify(arg);
      if (patterns.some((pattern) => pattern.test(json))) {
        return true;
      }
    }
    return false;
  }

  static isNewPlayerOrAdmin(player) {
    if (!player) {
      return true;
    }
    if (player.isAdmin()) {
      return true;
    }
    const timeInitialised = player.TimeInitialised;
    if (!timeInitialised) {
      return true;
    }
    return Date.now() - timeInitialised < Config.get("EPNewPlayerTimeout", 25000);
  }

  static detect(eventName, reason, eventData, whitelistName) {
    const { sender } = eventData;
    let args = eventData.args;
    if (typeof args == "object" && !Array.isArray(args)) {
      args = Object.values(args);
    }
    Logger.debug(`ServerEP ${eventName} from ${sender}: detected ${reason}`);
    let argsJson = "";
    try {
      argsJson = JSON.stringify(args);
    } catch (error) {
      argsJson = `<cannot stringify, length: ${args.length}>`;
    }
    const resourceInfo = [`toResource(${eventData.resource})`];
    if (eventData.senderResource) {
      resourceInfo.push(`fromResource(${eventData.senderResource})`);
    }
    const data = [`eventName(${eventName})`, `detectionReason(${reason})`, ...resourceInfo, `args(${argsJson})`];
    if (whitelistName) {
      data.push(`whitelistName(${whitelistName})`);
    }
    FiniACModule.default.addClientDetection(sender, {
      type: 33,
      data: data
    });
  }

  /** Returns whether a resource is escrowed (has a `.fxap` file). Cached. */
  static isFxap(resource) {
    if (EventProtection.fxapResources.has(resource)) {
      return true;
    }
    const resourcePath = GetResourcePath(resource);
    if (resourcePath && fs.existsSync(path.join(resourcePath, ".fxap"))) {
      EventProtection.fxapResources.add(resource);
      return true;
    }
    return false;
  }

  /**
   * Validates the EPv2 token appended to event args.
   * @returns {{passed: boolean, stripToken: boolean}}
   */
  static handleServerEP(eventName, eventData) {
    const { sender } = eventData;
    let { args } = eventData;
    if (!sender || ["FiniAC:V3:H", "FiniAC:V3"].includes(eventName)) {
      return {
        passed: true,
        stripToken: false
      };
    }
    emit("FiniAC:EPv2:EventReceived", sender, eventName, args);
    if (typeof args == "object" && !Array.isArray(args)) {
      args = Object.values(args);
    }
    const token = args[args.length - 1];
    const whitelistedEvents = Config.get("EPWhitelistedEvents", {});
    const isWhitelisted = eventName in whitelistedEvents || eventData.resource in whitelistedEvents;
    const missingToken = !token || typeof token != "string" || !token.startsWith("bApg");
    const player = Players.get(sender);
    if (missingToken) {
      const newOrAdmin = EventProtection.isNewPlayerOrAdmin(player);
      if (!isWhitelisted && !newOrAdmin) {
        if (EventProtection.EventValidatorEvents.has(eventName) && eventData.from === "js") {
          return {
            passed: true,
            stripToken: false
          };
        }
        EventProtection.detect(eventName, "missing-token", eventData);
      }
      return {
        passed: isWhitelisted || newOrAdmin,
        stripToken: false
      };
    }
    if (isWhitelisted) {
      return PASS_STRIP();
    }
    const [tokenPrefix, encryptedPayload, tokenHash] = token.split(":");
    const hashInput = `${tokenPrefix}:${encryptedPayload}`;
    if (Math.floor(HashString(hashInput) + HashString(eventName)) !== parseInt(tokenHash)) {
      EventProtection.detect(eventName, "invalid-token", eventData);
      return FAIL();
    }
    const payloadParts = EventProtection.decryptToken(encryptedPayload, [123, 45, 60, 94, 42, 3, 125, 38]).split(":");
    const [nonce, , senderResource, flags, callerFile, callerLine] = payloadParts;
    eventData.senderResource = senderResource;
    const nonceKey = `${nonce}${eventData.resource}${eventData.from}`;
    if (EventProtection.seenNonces[nonceKey]) {
      EventProtection.detect(eventName, "reused-token", eventData);
      return FAIL();
    }
    EventProtection.seenNonces[nonceKey] = true;
    const runtime = 1 & ~parseInt(flags) ? "js" : "lua";
    const flagBit2Set = !(2 & ~parseInt(flags));
    if (Config.get("EPV2DoExtraChecks", true) && runtime == "lua") {
      if (flagBit2Set) {
        EventProtection.detect(eventName, "missing-token-2", eventData);
        return FAIL();
      }
      if (!callerFile || typeof callerFile != "string" || !callerLine) {
        EventProtection.detect(eventName, "invalid-token-1", eventData);
        return FAIL();
      }
      const fileParts = callerFile.split("@");
      if (fileParts.length !== 2) {
        const fxap = EventProtection.isFxap(senderResource);
        if (fxap && callerFile == "?" && callerLine == "-1" && Config.get("EPAutoAllowFxap", true)) {
          Logger.debug("ServerEP fxap event allowed", eventName, senderResource, `isFxap(${fxap})`);
          return PASS_STRIP();
        }
        if (callerFile == "/scripting/lua/scheduler.lua#nui" && callerLine == "4") {
          return PASS_STRIP();
        }
        Logger.debug("ServerEP invalid file", eventName, senderResource, callerFile, callerLine);
        EventProtection.detect(eventName, "invalid-token-2", eventData);
        return FAIL();
      }
      const callerResource = fileParts[1].split("/")[0];
      const relativeFile = callerFile.substring(callerResource.length + 2);
      const callSite = `${eventName}@${callerResource}/${relativeFile}:${callerLine}`;
      if (callSite in whitelistedEvents) {
        Logger.debug(`ServerEP ${eventName} from ${sender}: ${callSite} is whitelisted`);
        return PASS_STRIP();
      }
      Logger.debug(`ServerEP checking ${eventName} from ${sender}: ${callSite}`);
      if (callSite in EventProtection.fxapCheckedEvents) {
        return PASS_STRIP();
      }
      const resourcePath = GetResourcePath(callerResource);
      if (!resourcePath) {
        Logger.debug("ServerEP invalid resource", eventName, senderResource);
        EventProtection.detect(eventName, "invalid-resource", eventData);
        return FAIL();
      }
      const filePath = path.join(resourcePath, relativeFile);
      if (!fs.existsSync(filePath)) {
        Logger.debug("ServerEP invalid file path", eventName, filePath);
        EventProtection.detect(eventName, "invalid-token-3", eventData, callSite);
        return FAIL();
      }
      const line = fs.readFileSync(filePath, "utf8").split("\n")[parseInt(callerLine) - 1];
      if (!line) {
        Logger.debug("ServerEP invalid line", eventName, filePath, callerLine, line);
        EventProtection.detect(eventName, "invalid-token-4", eventData, callSite);
        return FAIL();
      }
      if (!["TriggerServerEvent", "emitNet"].some((fn) => line.includes(fn))) {
        Logger.debug("ServerEP invalid call", eventName, filePath, callerLine, line);
        EventProtection.detect(eventName, "invalid-token-5", eventData, callSite);
        return FAIL();
      }
      EventProtection.fxapCheckedEvents[callSite] = true;
    }
    return PASS_STRIP();
  }

  /** Profiled wrapper around handleServerEP; always passes unless EPBlockEvents is on. */
  static ServerEP(eventName, eventData) {
    Profiler.enter(`EPv2:${eventName}`);
    const result = EventProtection.handleServerEP(eventName, eventData);
    Profiler.exit();
    if (!Config.get("EPBlockEvents", false)) {
      result.passed = true;
    }
    return result;
  }
}
EventProtection.files = [{
  name: `@${GetCurrentResourceName()}/fini_events.js`,
  search: ".js"
}, {
  name: `@${GetCurrentResourceName()}/fini_events.lua`,
  search: ".lua"
}];
EventProtection.statsLogger = null;
EventProtection.stats = {};
EventProtection.EventValidatorEvents = new Set([...Object.keys(EventValidators), "__ox_cb_ox_inventory:openInventory", "inventory:server:OpenInventory"]);
EventProtection.configFileCache = {};
EventProtection.resourceNameCache = null;
EventProtection.eventNameToResourceCache = {};
EventProtection.eventAiNumber = 0;
EventProtection.seenNonces = {};
EventProtection.fxapResources = new Set();
EventProtection.fxapCheckedEvents = {};
/** XORs hex-encoded bytes with a repeating key and returns the resulting string. */
EventProtection.decryptToken = new Function(["bytes", "key"], "return bytes\n      .match(/.{2}/g)\n      .map((hex, index) => \n        parseInt(hex, 16) ^ key[index % key.length]\n      )\n      .map(num => String.fromCharCode(num))\n      .join('')");

exports.default = EventProtection;
