"use strict";

const Scheduler = require("../util/Scheduler").default;
const Config = require("../config/Config").default;
const { GetKeys } = require("../data/Keys");
const { RandomStr, Wait } = require("../util/Utils");

/**
 * Ask the NUI page to OCR a screenshot ("FiniAC:SSText") and resolve with a
 * type-35 log if the text contains a blacklisted string not part of the
 * player's own name; resolves null otherwise.
 */
const scanScreenText = (keyName) =>
  new Promise((resolve) => {
    const callbackUrl = RandomStr(24);
    SendNUIMessage({
      type: "FiniAC:SSText",
      callbackUrl,
    });
    RegisterRawNuiCallback(callbackUrl, async (request, respond) => {
      respond({ success: true });
      try {
        const body = JSON.parse(request.body);
        const blacklist = Config.get("BlacklistedStrings", []).map((s) => s.toLowerCase());
        const text = body?.text?.toLowerCase();
        const playerName = GetPlayerName(PlayerId()).toLowerCase();
        if (text) {
          const matches = [];
          for (const entry of blacklist) {
            if (text.includes(entry) && !playerName.includes(entry)) {
              matches.push(entry);
            }
          }
          if (matches.length > 0) {
            resolve({
              log: {
                type: 35,
                data: [keyName, matches],
              },
              imageUri: body?.imageUri,
            });
            return;
          }
        }
      } catch (err) {}
      resolve(null);
    });
  });

/**
 * GTA5 only: when a typical menu key is newly pressed (at most every 15 s,
 * not in pause menu), wait 200 ms then OCR the screen for blacklisted
 * strings; on a match upload the screenshot and push the detection.
 */
exports.menuDetection = (clientAC) => {
  if (Config.get("Game") !== "gta5") {
    return;
  }
  const keys = Object.entries(GetKeys());
  const pressedState = {};
  let lastScanAt = 0;
  Scheduler.schedule("d9", async () => {
    if (Config.get("BlacklistedStrings", []).length) {
      for (const [keyName, control] of keys) {
        const disabledControlPressed = IsDisabledControlPressed(0, control);
        const justPressed = disabledControlPressed && !pressedState[keyName];
        pressedState[keyName] = disabledControlPressed;
        if (!justPressed) {
          continue;
        }
        const now = new Date().getTime();
        if (now - lastScanAt > 15000 && !IsPauseMenuActive()) {
          lastScanAt = now;
          await Wait(200);
          if (!clientAC.isPedInWhitelistZone(PlayerPedId(), "MenuDetection")) {
            const result = await scanScreenText(keyName);
            if (result) {
              const screenshot = await clientAC.uploadScreenshotData(result.imageUri);
              const log = result.log;
              log.screenshot = screenshot;
              await clientAC.pushDetection(log);
            }
          }
        }
      }
    }
  }, 120);
};
