"use strict";

const Config = require("../config/Config").default;

/** txAdmin client events that a regular client should never receive. */
const TX_EVENTS = [
  "txcl:heal",
  "txcl:setAdmin",
  "txcl:setPlayerMode",
  "txcl:tpToCoords",
  "txcl:tpToWaypoint",
  "txcl:showPlayerIDs",
  "txcl:vehicle:fix",
  "txcl:seatInVehicle",
];

/** Report (type 93) any triggered txAdmin client event while "AntiTxEvents" is on. */
exports.antiTxEvents = (clientAC) => {
  for (const eventName of TX_EVENTS) {
    on(eventName, () => {
      if (Config.get("AntiTxEvents", true)) {
        clientAC.pushDetection({
          type: 93,
          data: [eventName],
        });
      }
    });
  }
};
