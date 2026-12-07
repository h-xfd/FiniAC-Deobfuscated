"use strict";

const { RandomStr } = require("../util/Utils");

/** Per-session secret other resources must present to `CheckAuth`. */
const authSecret = RandomStr(16);

/**
 * Registers the `CheckAuth` / `ClientHook` exports and listens for the
 * "FiniAC:Client:WD" (wait-dev) event, reporting it as a secret detection.
 */
class ClientHooks {
  constructor(clientAC) {
    this.clientAC = clientAC;
    global.exports("CheckAuth", (secret, unused) => secret === authSecret);
    global.exports("ClientHook", this.performHook.bind(this));
    on("FiniAC:Client:WD", (secret, args) => {
      if (secret === authSecret) {
        this.clientAC.pushDetection({
          type: 75,
          data: ["WaitDev", ...args.map((arg) => JSON.stringify(arg))],
          secret: true,
        });
      }
    });
  }

  performWaitHook() {}

  performHook(name, args) {
    return [true, null];
  }
}

exports.default = ClientHooks;
