"use strict";

const { RandomStr } = require("../util/Utils");

/**
 * Handshake with the NUI page: repeatedly posts a "FiniAC" message carrying a
 * one-off callback name until the page answers with `boot: "loaded"` or the
 * timeout elapses.
 *
 * @param {string} token token handed to the page when `validate` accepts its reply
 * @param {number} timeoutMs give up after this long
 * @param {(reply: object) => boolean} validate
 * @returns {Promise<{loaded: boolean, last: object, sitreps: number, answers: number}>}
 */
exports.waitForNuiBundle = function (token, timeoutMs, validate) {
  return new Promise((resolve) => {
    const callbackName = RandomStr(24);
    const startedAt = Date.now();
    const status = {
      loaded: false,
      last: {},
      sitreps: 0,
      answers: 0,
    };
    const finish = () => {
      clearInterval(retryInterval);
      resolve(status);
    };

    RegisterNuiCallback(callbackName, (data, cb) => {
      const last = data != null ? data : {};
      status.answers++;
      status.last = last;
      const accepted = validate(last);
      cb(accepted ? { token } : {});
      if (last.boot === "loaded") {
        status.loaded = true;
      }
      if (status.loaded || !accepted) {
        finish();
      }
    });

    const sendSitrep = () => {
      status.sitreps++;
      SendNUIMessage({
        type: "FiniAC",
        cb: callbackName,
      });
    };
    sendSitrep();

    const retryInterval = setInterval(() => {
      if (!status.loaded) {
        if (Date.now() - startedAt > timeoutMs) {
          if (status.last.err) {
            FiniACReportError(status.last.err, "nui:boot");
          }
          finish();
          return;
        }
        sendSitrep();
      }
    }, 2000);
  });
};
