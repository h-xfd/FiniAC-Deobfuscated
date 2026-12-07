"use strict";

/**
 * Miscellaneous helpers: hashing, distances, Discord id dates, trust scores,
 * connection cards / HTML templates and detection whitelist zones.
 */
const Config = require("../config/Config").default;
const Logger = require("./Logger").default;

// NOTE: in the original bundle the class was declared as `o` but referenced and exported
// as `n` (obfuscator artefact); a single class name is used here.
class Utils {
  /** 64-bit non-cryptographic string hash (cyrb53-style), returned as 16 hex chars. */
  static stringHash(str, seed = 0) {
    let h1 = 3735928559 ^ seed;
    let h2 = 1103547991 ^ seed;
    for (let i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
    h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
  }

  static getDistance(x1, y1, z1, x2, y2, z2, useZ = true) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dz = z2 - z1;
    // NOTE: original formula multiplies dx*dx by (useZ ? dz*dz : 1) instead of adding dz*dz;
    // preserved as-is.
    return Math.sqrt(dy * dy + dx * dx * (useZ ? dz * dz : 1));
  }

  /** Returns the creation timestamp (ms) encoded in a Discord snowflake id. */
  static discordIdToDate(discordId) {
    const binary = parseInt(discordId).toString(2);
    const missingBits = 64 - binary.length;
    const timestampBits = binary.substring(0, 42 - missingBits);
    return parseInt(timestampBits, 2) + 1420070400000;
  }

  static async Wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Distance between two players, using the minimum of the server-side ped coords
   * and the client-reported positions (if available).
   */
  static getPlayersDistance(playerA, playerB, useZ = true) {
    if (!playerA || !playerB) {
      return 0;
    }
    const pedA = GetPlayerPed(playerA.Id);
    const pedB = GetPlayerPed(playerB.Id);
    const coordsA = GetEntityCoords(pedA);
    const coordsB = GetEntityCoords(pedB);
    const pedDistance = Utils.getDistance(...coordsA, ...coordsB, useZ);
    if (!playerA.Position || !playerB.Position) {
      return pedDistance;
    }
    const positionDistance = Utils.getDistance(...playerA.Position, ...playerB.Position, useZ);
    return Math.min(pedDistance, positionDistance);
  }

  static trustScoreToNumber(trustScore) {
    switch (trustScore) {
      case "red":
      case "off":
        return 0;
      case "orange":
        return 1;
      case "yellow":
        return 2;
      case "lime":
        return 3;
      case "green":
        return 4;
      default:
        return -1;
    }
  }

  /**
   * Returns `[adaptiveCard, declineKickReason]` for the terms-of-service prompt.
   */
  static getTosCard(language = "english") {
    const translations = {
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
    };
    const t = translations[language] || translations.english;
    return [{
      type: "AdaptiveCard",
      body: [{
        type: "Container",
        items: [{
          type: "TextBlock",
          size: "Large",
          weight: "Bolder",
          text: t.title,
          spacing: "padding"
        }, {
          type: "TextBlock",
          text: t.text,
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
              title: t.accept,
              id: "accept"
            }, {
              type: "Action.Submit",
              title: t.decline,
              id: "decline"
            }]
          }]
        }]
      }],
      $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
      version: "text"
    }, t.declineKickReason];
  }

  /**
   * Returns the HTML shown to a banned player.
   * @param identifiers player identifiers (license is displayed)
   * @param contactMessage server-defined contact message
   * @param style "normal" | "no-branding" (anything else returns undefined)
   * @param language "english" | "german" | "traditionalChinese"
   */
  static getBanTemplate(identifiers, contactMessage, style, language = "english") {
    let bannedText = "You have been permanently banned from this server.";
    if (language == "german") {
      bannedText = "Du wurdest dauerhaft von diesem Server gebannt.";
    } else if (language == "traditionalChinese") {
      bannedText = "您已被永久禁止加入此伺服器。";
    }
    contactMessage = contactMessage.replace(new RegExp("(?:\\r\\n|\\r|\\n)", "g"), "<br>");
    if (style === "normal") {
      return "\n      <div style=\"font-weight: 400; display: flex; flex-direction: column; gap: 5px;\">\n        <span style=\"margin: 0; line-height: 1.3;\">" + bannedText + "\n" + contactMessage + "</span>\n        <span style=\"margin: 0;\">License ID: " + identifiers.license + "</span>\n      </div>\n      <div style=\"display: flex;\">\n        <img src=\"https://s3.fini.dev/fini-logo.png\" alt style=\"height: 125px;\">\n        <div style=\"margin-left: 50px;\">\n          <h3 style=\"font-weight: 600;\">FiniAC</h3>\n          <span style=\"font-size: 0.8em;\">https://discord.gg/finiac</span>\n        </div>\n      </div>\n    ";
    }
    if (style == "no-branding") {
      return "\n      <div style=\"font-weight: 400; display: flex; flex-direction: column; gap: 5px;\">\n        <span style=\"margin: 0; line-height: 1.3;\">" + contactMessage + "</span>\n        <span style=\"margin: 0;\">License ID: " + identifiers.license + "</span>\n      </div>\n    ";
    }
    return undefined;
  }

  /** Returns the HTML shown when a player's TrustScore is too low. */
  static getTrustScoreTemplate(customMessage) {
    return "\n      <div style=\"font-weight: 400; display: flex; flex-direction: column;\">\n        <span style=\"font-size: 1.1em;\">Your FiniAC TrustScore is too low to join this server.</span>\n        <span style=\"line-height: 1.3; font-size: 1em;\">" + (customMessage ? customMessage.replace(new RegExp("(?:\\\\r\\\\n|\\\\r|\\\\n|\\r\\n|\\r|\\n)", "g"), "<br>") : "Your TrustScore is lower than what is required by the server.<br/>Read more about FiniAC TrustScore <a href=\"https://fini.ac/trustscore\">here</a>.") + "</span>\n        " + (customMessage ? "<span style=\"margin-top: 20px; line-height: 1.3; font-size: 0.8em;\">Learn more about FiniAC TrustScore <a href=\"https://fini.ac/trustscore\">here</a>.</span>" : "") + "\n      </div>\n      <div style=\"display: flex;\">\n        <img src=\"https://s3.fini.dev/fini-logo.png\" alt style=\"height: 125px;\">\n        <div style=\"margin-left: 50px;\">\n          <h3 style=\"font-weight: 600;\">FiniAC</h3>\n          <span style=\"font-size: 0.8em;\">https://discord.gg/finiac</span>\n        </div>\n      </div>\n    ";
  }
}

/**
 * Returns whether `position` lies inside a configured whitelist zone for `detection`.
 */
Utils.isPosInWhitelistZone = (position, detection) => {
  try {
    return Config.get("DetectionWhitelistSettings", []).some((zone) => {
      if (!zone.whitelist.includes(detection)) {
        return false;
      }
      const zonePosition = zone.position;
      return Utils.getDistance(...position, ...zonePosition, true) < zone.radius;
    });
  } catch (error) {
    Logger.warn("Couldn't check whitelist zone (1)", detection);
    return false;
  }
};

exports.default = Utils;
