"use strict";

const Scheduler = require("../util/Scheduler").default;
const { clientState } = require("./ClientState");

const EMPTY_RESULT = () => ({ money: null, character: null });

/** {cash, bank} when both are numbers, else null. */
const toMoney = (cash, bank) => (typeof cash !== "number" || typeof bank !== "number" ? null : { cash, bank });

/** {cid, name} from a character identifier and first/last name, or null without an id. */
const toCharacter = (cid, firstName, lastName) => {
  if (typeof cid !== "string" || cid.length === 0) {
    return null;
  }
  const name = [firstName, lastName]
    .filter((part) => typeof part === "string" && part.length > 0)
    .join(" ")
    .trim();
  return {
    cid: cid.slice(0, 64),
    name: name ? name.slice(0, 50) : null,
  };
};

/** Framework adapters, tried in order until one yields money data. */
const FRAMEWORK_READERS = {
  esx: () => {
    try {
      const esx = global.exports.es_extended?.getSharedObject();
      if (!esx) {
        return EMPTY_RESULT();
      }
      const money = toMoney(esx.GetAccount("money")?.money, esx.GetAccount("bank")?.money);
      if (!money) {
        return EMPTY_RESULT();
      }
      let character = null;
      try {
        const playerData = esx.GetPlayerData?.call(esx);
        character = toCharacter(playerData?.identifier, playerData?.firstName, playerData?.lastName);
      } catch (err) {}
      return { money, character };
    } catch (err) {
      return EMPTY_RESULT();
    }
  },
  qb: () => {
    try {
      const core = global.exports["qb-core"]?.GetCoreObject();
      const playerData = core?.Functions?.GetPlayerData();
      return playerData?.money
        ? {
            money: toMoney(playerData.money.cash, playerData.money.bank),
            character: toCharacter(playerData.citizenid, playerData.charinfo?.firstname, playerData.charinfo?.lastname),
          }
        : EMPTY_RESULT();
    } catch (err) {
      return EMPTY_RESULT();
    }
  },
  qbx: () => {
    try {
      const playerData = global.exports.qbx_core?.GetPlayerData();
      return playerData?.money
        ? {
            money: toMoney(playerData.money.cash, playerData.money.bank),
            character: toCharacter(playerData.citizenid, playerData.charinfo?.firstname, playerData.charinfo?.lastname),
          }
        : EMPTY_RESULT();
    } catch (err) {
      return EMPTY_RESULT();
    }
  },
};

/** The first reader that returned money; reused afterwards. */
let activeReader = null;

const readFrameworkData = () => {
  if (activeReader) {
    return activeReader();
  }
  for (const reader of Object.values(FRAMEWORK_READERS)) {
    const result = reader();
    if (result.money) {
      activeReader = reader;
      return result;
    }
  }
  return null;
};

/** Every 30 s, mirror framework money/character into `clientState.money` when it changes. */
exports.initMoneyTracker = function () {
  Scheduler.schedule("m1", () => {
    const data = readFrameworkData();
    if (!data?.money) {
      return;
    }
    const { money: frameworkMoney, character } = data;
    const money = clientState.money;
    if (
      frameworkMoney.cash !== money.cash ||
      frameworkMoney.bank !== money.bank ||
      (character?.cid ?? undefined) !== money.cid
    ) {
      clientState.update({
        money: {
          cash: frameworkMoney.cash,
          bank: frameworkMoney.bank,
          cid: character?.cid,
          name: character?.name ?? undefined,
        },
      });
    }
  }, 30000);
};
