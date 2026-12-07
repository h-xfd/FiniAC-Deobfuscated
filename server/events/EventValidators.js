"use strict";

/**
 * Per-event validators for known (often exploited) third-party resource events.
 * Each validator receives the event args array and returns true when the call is
 * suspicious (which triggers an EventValidation detection in EventProtection).
 *
 * The validator table below was cleaned up mechanically (param `args`, positional
 * destructured args `arg0`, `arg1`, ...), with the original logic unchanged.
 */
const Config = require("../config/Config").default;
const Players = require("../player/Players").default;
const Counter = require("../util/CounterIndex").default;
const Utils = require("../util/Utils").default;

/** Substrings that mark an item name as valuable (weapons, ammo, money). */
const BAD_ITEM_KEYWORDS = ["weapon_", "ammo_", "money", "cash"];
/** Substrings that whitelist otherwise "bad" item names. */
const SAFE_ITEM_KEYWORDS = ["weapon_flashlight", "weapon_petrolcan", "weapon_nightstick", "money_shot", "moneyshot"];

/** Returns true for item names that look like weapons / ammo / money. */
const IsBadItem = (itemName) => {
  if (!itemName || typeof itemName != "string") {
    return false;
  }
  const lower = itemName.toLowerCase();
  return !SAFE_ITEM_KEYWORDS.some((keyword) => lower.includes(keyword)) &&
    BAD_ITEM_KEYWORDS.some((keyword) => lower.includes(keyword));
};

const normalize = (text) => text.toLowerCase().trim();
const includesNormalized = (haystack, needle) => normalize(haystack).includes(normalize(needle));
const secondsToMs = (seconds) => Math.max(1, Math.floor(1000 * seconds));
const getSourceId = () => source?.toString() || null;
const tryParseJson = (value) => {
  if (typeof value != "string") {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};
/** Recursively checks whether a value contains any positive number. */
const hasPositiveNumber = (value) => {
  if (typeof value == "number") {
    return value > 0;
  }
  if (Array.isArray(value)) {
    return value.some((entry) => hasPositiveNumber(entry));
  }
  if (!value || typeof value != "object") {
    return false;
  }
  return Object.values(value).some((entry) => hasPositiveNumber(entry));
};

/**
 * Validator factory: flags a source that triggers the event more than `max` times in `time` seconds.
 */
const rateLimit = ({ max, time }) => {
  const counter = new Counter(secondsToMs(time));
  return () => {
    const src = getSourceId();
    if (!src) {
      return false;
    }
    counter.increment(src);
    return counter.isExceeded(src, max);
  };
};

/**
 * Validator factory: flags a source whose summed money amount exceeds `max` within `time` seconds.
 * @param by arg index of the amount, or a function extracting it from the args
 */
const moneyLimit = ({ max, time, by }) => {
  const counter = new Counter(secondsToMs(time));
  return (args) => {
    const src = getSourceId();
    if (!src) {
      return false;
    }
    const rawAmount = ((eventArgs, selector) => {
      if (typeof selector == "number") {
        return eventArgs[selector];
      }
      try {
        return selector(eventArgs);
      } catch {
        return;
      }
    })(args, by);
    const amount = typeof rawAmount == "number" ? rawAmount : Number(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return false;
    }
    counter.incrementBy(src, amount);
    return counter.isExceeded(src, max);
  };
};

/**
 * Validator factory describing the expected arg layout.
 * @param {string[]} layout per-arg kind: "unk" | "true" | "false" | "item" | "amount" | "json"
 * @param options { badItems, maxAmount, minAmount, strictTypes, allowedItems, deniedItems,
 *   jsonIncludes, jsonExcludes, jsonCheck }
 *
 * NOTE: a mismatching "true"/"false" arg returns false (not suspicious) immediately, and an
 * allowed item also returns false immediately; this is the original behaviour.
 */
const validate = (layout, options = {}) => {
  return (args) => {
    const hasItem = layout.includes("item");
    const hasAmount = layout.includes("amount");
    const checkBadItems = options.badItems ?? hasItem;
    const maxAmount = options.maxAmount ?? (hasAmount ? 1000 : undefined);
    for (let i = 0; i < layout.length; i += 1) {
      const kind = layout[i];
      const value = args[i];
      if (kind === "unk") {
        continue;
      }
      if (kind === "true") {
        if (value !== true) {
          return false;
        }
        continue;
      }
      if (kind === "false") {
        if (value !== false) {
          return false;
        }
        continue;
      }
      if (kind === "item") {
        if (typeof value != "string") {
          if (options.strictTypes) {
            return true;
          }
          continue;
        }
        if (options.allowedItems?.some((item) => includesNormalized(value, item))) {
          return false;
        }
        if (options.deniedItems?.some((item) => includesNormalized(value, item))) {
          return true;
        }
        if (checkBadItems && IsBadItem(value)) {
          return true;
        }
        continue;
      }
      if (kind === "amount") {
        if (typeof value != "number") {
          if (options.strictTypes) {
            return true;
          }
          continue;
        }
        if (typeof options.minAmount == "number" && value < options.minAmount) {
          return true;
        }
        if (typeof maxAmount == "number" && value > maxAmount) {
          return true;
        }
        continue;
      }
      if (kind === "json") {
        if (value == null) {
          if (options.strictTypes) {
            return true;
          }
          continue;
        }
        const json = typeof value == "string" ? value : JSON.stringify(value);
        const normalizedJson = normalize(json || "");
        if (options.jsonIncludes?.some((text) => !normalizedJson.includes(normalize(text)))) {
          return true;
        }
        if (options.jsonExcludes?.some((text) => normalizedJson.includes(normalize(text)))) {
          return true;
        }
        if (options.jsonCheck) {
          const parsed = tryParseJson(value);
          try {
            if (options.jsonCheck(parsed, args)) {
              return true;
            }
          } catch {
            if (options.strictTypes) {
              return true;
            }
          }
        }
      }
    }
    return false;
  };
};

/** First arg is a bad item name. */
const firstArgIsBadItem = (args) => {
  const [itemName] = args;
  return typeof itemName == "string" && IsBadItem(itemName);
};

/**
 * Validator factory: weapon/ammo items are always suspicious; money/cash items are summed
 * per source and flagged above `max` within `time` seconds.
 */
const itemMoneyLimit = ({ max, time, itemIndex = 0, amountIndex = 1 }) => {
  const counter = new Counter(secondsToMs(time));
  return (args) => {
    const itemName = args[itemIndex];
    if (typeof itemName != "string") {
      return false;
    }
    const lower = itemName.toLowerCase();
    if (["weapon_", "ammo_"].some((keyword) => lower.includes(keyword))) {
      return true;
    }
    if (!new RegExp("money|cash", "").test(lower)) {
      return false;
    }
    const rawAmount = args[amountIndex];
    const amount = typeof rawAmount == "number" ? rawAmount : Number(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return false;
    }
    const src = getSourceId();
    if (!src) {
      return false;
    }
    counter.incrementBy(src, amount);
    return counter.isExceeded(src, max);
  };
};

/** First arg is an object with negative `costs`. */
const hasNegativeCosts = (args) => {
  const [data] = args;
  return !!data && typeof data == "object" && typeof data.costs == "number" && data.costs < 0;
};

/** Validator factory: arg at `index` is a negative number. */
const negativeNumberAt = (index = 0) => {
  return (args) => {
    const value = args[index];
    return typeof value == "number" && value < 0;
  };
};

/** First arg maps to objects whose `AddItems` contain bad items or counts above 1000. */
const hasBadAddItems = (args) => {
  const [data] = args;
  if (!data || typeof data != "object") {
    return false;
  }
  for (const entry of Object.values(data)) {
    const addItems = entry?.AddItems;
    if (!addItems) {
      continue;
    }
    const items = Array.isArray(addItems) ? addItems : Object.values(addItems);
    for (const item of items) {
      if (item) {
        if (typeof item.item == "string" && IsBadItem(item.item)) {
          return true;
        }
        if (typeof item.count == "number" && item.count > 1000) {
          return true;
        }
      }
    }
  }
  return false;
};

/** Validator factory: `[itemName, amount]` with a bad item, or amount above `maxAmount`. */
const badItemOrAmountOver = (maxAmount) => {
  return (args) => {
    const [itemName, amount] = args;
    return !(typeof itemName != "string" || !IsBadItem(itemName)) || typeof amount == "number" && amount > maxAmount;
  };
};

/**
 * jim-style `toggleItem(give, item, amount)` events (optionally prefixed by a numeric arg):
 * giving a bad item or an amount above 1000 is suspicious.
 */
const badToggleItem = (args) => {
  const isActionArg = (value) => typeof value == "boolean" || value == null || value === 0 || value === 1 ||
    typeof value == "string" && ["give", "add", "remove", "take"].includes(value.toLowerCase());
  const offset = typeof args[0] == "number" && typeof args[2] == "string" && isActionArg(args[1]) ? 1 : 0;
  const give = args[offset];
  const itemName = args[offset + 1];
  const rawAmount = args[offset + 2];
  const isRemove = give === false || give === 0;
  if (!isRemove && typeof itemName == "string" && IsBadItem(itemName)) {
    return true;
  }
  const amount = typeof rawAmount == "string" ? Number(rawAmount) : rawAmount;
  return !!(typeof amount == "number" && Number.isFinite(amount) && amount > 1000);
};

/** Validator factory: first arg is a number >= `threshold`. */
const firstArgAtLeast = (threshold) => {
  return (args) => {
    const [amount] = args;
    return typeof amount == "number" && amount >= threshold;
  };
};

/** Crafting "GetItem": first arg is a bad item (except "moneyshot"). */
const badCraftingItem = (args) => {
  const [itemName] = args;
  return !["moneyshot"].includes(itemName) && typeof itemName == "string" && IsBadItem(itemName);
};

const toArray = (value) => Array.isArray(value) ? value : Object.values(value || {});

/** Shop purchase payload with bad items, free bulk items, or a non-positive total. */
const badShopPurchase = (args) => {
  const [, second] = args;
  const order = typeof second == "object" ? second : args[0];
  if (!order?.items) {
    return false;
  }
  const items = toArray(order.items);
  for (const item of items) {
    if (item?.name) {
      if (IsBadItem(item.name)) {
        return true;
      }
      if (typeof item.price == "number" && item.price <= 0 && typeof item.quantity == "number" && item.quantity > 10) {
        return true;
      }
    }
  }
  return typeof order.total == "number" && order.total <= 0 && items.length > 0;
};

let takeCoralCounter = new Counter(10000);
let cryptoExchangeCounter = new Counter(10000);
let deliveryItemsCounter = new Counter(60000);
let sellStationCounter = new Counter(300000);
let spearShotCounter = new Counter(60000);

exports.IsBadItem = IsBadItem;
exports.rateLimit = rateLimit;
exports.moneyLimit = moneyLimit;
exports.validate = validate;

/** Event name -> list of validators (any returning true flags the call). */
exports.EventValidators = {
  ["ak47_business:processed"]: [validate(["item", "amount"])],
  ["ak47_qb_whitewidowv2:addcannabis"]: [validate(["amount"])],
  ["ak47_leafnlatte:addcannabis"]: [validate(["amount"])],
  ["ak47_dmission:GiveItem"]: [validate(["item", "amount"])],
  ["apex_koi:client:addItem"]: [validate(["item", "amount"])],
  ["apex_thetown:client:addItem"]: [validate(["item", "amount"])],
  ["apex_peckerwood:client:addItem"]: [validate(["item", "amount"])],
  ["apex_beachclub:client:addItem"]: [validate(["item", "amount"])],
  ["apex_bahama:client:addItem"]: [validate(["item", "amount"])],
  ["apex_tacofarmer:client:addItem"]: [validate(["item", "amount"])],
  ["apex_mirrorpark:server:giveItem"]: [validate(["item", "unk", "amount"])],
  ["apex_casino:server:giveItem"]: [validate(["item", "amount"])],
  ["t1ger_lib:server:addItem"]: [validate(["item", "amount"])],
  ["waytoocerti_3dprinter:CompletePurchase"]: [validate(["item"])],
  ["xmmx-bahamas:Making:GetItem"]: [validate(["item"])],
  ["xmmx_letscookplus:GetItem"]: [validate(["item"])],
  ["qs-miner:givePickaxeToPlayer"]: [validate(["item"])],
  ["jim-recycle:TradeItems"]: [validate(["json"], {
    jsonExcludes: BAD_ITEM_KEYWORDS
  })],
  ["ak47_whitewidowv2:process"]: [validate(["item", "json", "amount", "unk"], {
    jsonCheck: data => !hasPositiveNumber(data)
  })],
  ["ak47_khusbites:process"]: [validate(["item", "json", "amount", "unk"], {
    jsonCheck: data => !hasPositiveNumber(data)
  })],
  ["ak47_marijuana_farm:process"]: [validate(["item", "json", "amount", "unk"], {
    jsonCheck: data => !hasPositiveNumber(data)
  })],
  ["ak47_weedshop:process"]: [validate(["item", "json", "amount", "unk"], {
    jsonCheck: data => !hasPositiveNumber(data)
  })],
  ["ak47_leafnlatte:process"]: [validate(["item", "json", "amount", "unk"], {
    jsonCheck: data => !hasPositiveNumber(data)
  })],
  ["ak47_khusland:process"]: [validate(["item", "json", "amount", "unk"], {
    jsonCheck: data => !hasPositiveNumber(data)
  })],
  ["ak47_cannabiscafev2:process"]: [validate(["item", "json", "amount", "unk"], {
    jsonCheck: data => !hasPositiveNumber(data)
  })],
  ["17mov_construction:endJob_sv"]: [rateLimit({
    max: 10,
    time: 60
  })],
  ["Pug:client:GiveFirstPlaceReward"]: [rateLimit({
    max: 2,
    time: 60
  })],
  ["3fe-fishing:server:sharkKilled"]: [rateLimit({
    max: 3,
    time: 300
  })],
  ["3fe-fishing:server:giveSpear"]: [rateLimit({
    max: 3,
    time: 60
  })],
  ["3fe-fishing:server:spearShot"]: [args => {
    const [arg0] = args;
    if (arg0 !== true) {
      return false;
    }
    const src = source?.toString();
    return !!src && (spearShotCounter.increment(src), spearShotCounter.isExceeded(src, 30));
  }],
  ["3fe-fishing:server:rollFish"]: [rateLimit({
    max: 20,
    time: 60
  })],
  ["3fe-fishing:server:finalize"]: [rateLimit({
    max: 20,
    time: 60
  })],
  ["3fe-fishing:server:netFinalize"]: [rateLimit({
    max: 20,
    time: 60
  })],
  ["3fe-fishing:server:crabFinalize"]: [rateLimit({
    max: 30,
    time: 60
  })],
  ["3fe-fishing:server:zoneInitialBurst"]: [rateLimit({
    max: 10,
    time: 60
  })],
  ["ak47_dmission:returnMoney"]: [moneyLimit({
    max: 100000,
    time: 60,
    by: 0
  })],
  ["stg-goldpanning:collect"]: [firstArgAtLeast(51)],
  ["decrypto:server:givecash"]: [firstArgAtLeast(50000)],
  ["kvl-rescue:addmoney"]: [firstArgAtLeast(50000)],
  ["esxgarages:payhealth"]: [firstArgAtLeast(50000)],
  ["esx_advancedgarage:payhealth"]: [firstArgAtLeast(50000)],
  ["DE_garbage:pay"]: [firstArgAtLeast(25000)],
  ["esx_carthief:pay"]: [firstArgAtLeast(100000)],
  ["driftcounter:payDrift"]: [firstArgAtLeast(25000)],
  ["plt_farmer:MissionComplate"]: [firstArgAtLeast(100000)],
  ["scratchcard:givePrizeMoney"]: [firstArgAtLeast(100000)],
  ["esx_uber:pay"]: [firstArgAtLeast(25000)],
  ["pwasher:pay"]: [firstArgAtLeast(10000)],
  ["myMinijobCore:pay"]: [firstArgAtLeast(25000)],
  ["pd_moneygun:server:recieveMoney"]: [firstArgAtLeast(100000)],
  ["burgerjob:payment"]: [firstArgAtLeast(10000)],
  ["delivery:giveRewardlashes"]: [firstArgAtLeast(25000)],
  ["delivery:giveRewardnails"]: [firstArgAtLeast(25000)],
  ["delivery:giveRewardCaps"]: [firstArgAtLeast(25000)],
  ["fuelstations:server:pay"]: [firstArgAtLeast(50000)],
  ["qb-carauction:server:GiveComm"]: [firstArgAtLeast(100000)],
  ["mc9-lsd:pickedUpAcid"]: [firstArgAtLeast(50)],
  ["qb-garbagejob:server:PayShift"]: [firstArgAtLeast(25000)],
  ["yoda-garbage:getPayment"]: [firstArgAtLeast(100000)],
  ["scratchcard:done"]: [firstArgAtLeast(100000)],
  ["angelicxs-CivilianJobs:Server:Payment"]: [firstArgAtLeast(1000001)],
  ["qb-trashsearch:server:givemoney"]: [firstArgAtLeast(100000)],
  ["cdn-fuel:station:server:Withdraw"]: [firstArgAtLeast(100000000)],
  ["bt-cashregister:receiptSold"]: [firstArgAtLeast(1000000)],
  ["delivery:giveRewardShoes"]: [firstArgAtLeast(1000000)],
  ["wx_hospital:buyBandages"]: [firstArgAtLeast(101)],
  ["angelicxs-CivilianJobs:Server:GainItem"]: [badItemOrAmountOver(1000)],
  ["angelicxs-CivilianJobs:Server:GainItemMaterial"]: [badItemOrAmountOver(1000)],
  ["angelicxs-CivilianJobs:Server:CancelAction"]: [badItemOrAmountOver(1000)],
  ["boii-consumables:sv:AddItem"]: [badItemOrAmountOver(1000)],
  ["boii-moneylaunderer:sv:AddItem"]: [badItemOrAmountOver(1000)],
  ["mt-restaurants:server:AddItem"]: [badItemOrAmountOver(1000)],
  ["Pug:SV:AddItem"]: [badItemOrAmountOver(1000)],
  ["nk:barbeque:addItem"]: [badItemOrAmountOver(1000)],
  ["tvrpdrugs:server:addItem"]: [badItemOrAmountOver(1000)],
  ["ez_lib:server:AddItem"]: [badItemOrAmountOver(1000)],
  ["zat-snrbuns_shops:server:additem"]: [badItemOrAmountOver(1000)],
  ["lusty94_smoking:server:returnItems"]: [badItemOrAmountOver(1000)],
  ["qb-advancedrugs:giveItem"]: [badItemOrAmountOver(1000)],
  ["solos-weed:server:itemadd"]: [badItemOrAmountOver(1000)],
  ["Ranjit-EmsBag:Server:AddItem"]: [badItemOrAmountOver(1000)],
  ["devcore_smokev2:server:AddItem"]: [badItemOrAmountOver(1000)],
  ["boii-whitewidow:server:AddItem"]: [badItemOrAmountOver(1000)],
  ["savana-restaurant:giveItem"]: [badItemOrAmountOver(1000)],
  ["horizon_paymentsystem:giveItem"]: [badItemOrAmountOver(1000)],
  ["solos-joints:server:itemadd"]: [badItemOrAmountOver(1000)],
  ["weedroll:additem"]: [badItemOrAmountOver(1000)],
  ["kaves_drugsv2:server:giveItem"]: [badItemOrAmountOver(1000)],
  ["qb-drugs:server:giveDrugs"]: [badItemOrAmountOver(1000)],
  ["uwucafe:addItem"]: [badItemOrAmountOver(1000)],
  ["mt-UwUCafe:Server:AddItem"]: [badItemOrAmountOver(1000)],
  ["camperv:server:giveItem"]: [badItemOrAmountOver(1000)],
  ["QBCore:Server:AddItem"]: [badItemOrAmountOver(1000)],
  ["qb-clothingbag:Server:AddItem"]: [badItemOrAmountOver(1000)],
  ["ak4y-advancedFishing:addItem"]: [badItemOrAmountOver(1000)],
  ["blackmarket:giveItem"]: [badItemOrAmountOver(100)],
  ["sv-cards:additem"]: [badItemOrAmountOver(100)],
  ["fanonx-hunting:server:giveReward"]: [badItemOrAmountOver(50)],
  ["truckrobbery:addItem"]: [badItemOrAmountOver(50)],
  ["BJCore:Server:AddItem"]: [badItemOrAmountOver(100)],
  ["pl_rustybrowns:servercraftitem"]: [badItemOrAmountOver(50)],
  ["SolsticeMoonshineV2:server:AddItem"]: [badItemOrAmountOver(100)],
  ["mc9-cyberbar:server:AddItem"]: [badItemOrAmountOver(50)],
  ["Pug:server:GiveFish"]: [badItemOrAmountOver(50)],
  ["t1ger_minerjob:washingReward"]: [badItemOrAmountOver(100)],
  ["apex_galaxy:server:giveItem"]: [badItemOrAmountOver(100)],
  ["apex_pearls:server:giveItem"]: [badItemOrAmountOver(50)],
  ["mt_hunting:server:AddItems"]: [badItemOrAmountOver(50)],
  ["k_fraud2:AddItem"]: [badItemOrAmountOver(50)],
  ["qb-heist:addItem"]: [badItemOrAmountOver(50)],
  ["qb-fishing:server:givereward"]: [badItemOrAmountOver(50)],
  ["devcore_needs_v2:server:AddItem"]: [firstArgIsBadItem],
  ["rpuk:failedItemUsage"]: [firstArgIsBadItem],
  PugFishToggleItem: [badToggleItem],
  ["jim-mining:server:toggleItem"]: [badToggleItem],
  ["jim-catcafe:server:toggleItem"]: [badToggleItem],
  ["jim-consumables:server:toggleItem"]: [badToggleItem],
  ["jim-mechanic:server:toggleItem"]: [badToggleItem],
  ["jim-burgershot:server:toggleItem"]: [badToggleItem],
  ["jim-bars:server:toggleItem"]: [badToggleItem],
  ["jim-multijobs:server:toggleItem"]: [badToggleItem],
  ["jim-payments:server:toggleItem"]: [badToggleItem],
  ["xmmx_letscookplus:server:toggleItem"]: [badToggleItem],
  ["jim-beanmachine:server:toggleItem"]: [badToggleItem],
  ["jim-pizzathis:server:toggleItem"]: [badToggleItem],
  ["jim-vanillaunicorn:Crafting:GetItem"]: [badCraftingItem],
  ["jim-upnatomhorny:Crafting:GetItem"]: [badCraftingItem],
  ["jim-pizzathis:Crafting:GetItem"]: [badCraftingItem],
  ["jim-burgershot:Crafting:GetItem"]: [badCraftingItem],
  ["jim-beanmachine:Crafting:GetItem"]: [badCraftingItem],
  ["jim-bars:Crafting:GetItem"]: [badCraftingItem],
  ["jim-bakery:Crafting:GetItem"]: [badCraftingItem],
  ["AdminMenu:giveCash"]: [() => true],
  ["jim-recycle:server:toggleItem"]: [args => {
    const [arg0, arg1, arg2] = args;
    return !(!arg0 || typeof arg1 != "string" || typeof arg2 != "number" || !IsBadItem(arg1) || arg0 === "dumpster" || arg1 === "black_money");
  }],
  ["xmmx_bridge:server:toggleItem"]: [badToggleItem],
  ["jim-mining:Crafting:GetItem"]: [args => {
    const [arg0, arg1] = args;
    if (arg1 && typeof arg0 == "string") {
      if (arg1[arg0]) {
        const value = arg1[arg0];
        if (!value) {
          return true;
        }
        let total = 0;
        for (const key in value) {
          const value2 = value[key];
          if (typeof value2 == "number" && value2 > 0) {
            total += value2;
          }
        }
        if (total <= 0) {
          return true;
        }
      }
      if (IsBadItem(arg0)) {
        return true;
      }
    }
    return false;
  }],
  ["jim-catcafe:Crafting:GetItem"]: [args => {
    const [arg0, arg1] = args;
    return !(!arg1 || typeof arg0 != "string" || !IsBadItem(arg0));
  }],
  ["jim-popsdiner:Crafting:MakeItem"]: [args => {
    const [arg0] = args;
    return !(!arg0 || typeof arg0.item != "string" || !IsBadItem(arg0.item));
  }],
  ["jim-shops:ShopOpen"]: [args => {
    const [arg0, arg1, arg2] = args;
    if (arg0 === "shop" && arg2) {
      const list = Array.isArray(arg2.items) ? arg2.items : Object.values(arg2.items || {});
      if (!list?.length) {
        return false;
      }
      for (const entry of list) {
        const lower = entry?.name?.toLowerCase();
        if (lower && IsBadItem(lower) && entry.price <= 0) {
          return true;
        }
      }
    }
    return false;
  }],
  ["jim-shops:GetItem"]: [args => {
    const [arg0, arg1, arg2, arg3] = args;
    if (!arg3?.products) {
      return false;
    }
    const list = Array.isArray(arg3.products) ? arg3.products : Object.values(arg3.products);
    if (typeof arg2 == "string") {
      const lower = arg2.toLowerCase(),
        value = list.find(entry => entry?.name?.toLowerCase() === lower);
      if (!value) {
        return false;
      }
      if (IsBadItem(lower)) {
        const value2 = arg3.label?.toLowerCase() || "";
        if (value.price <= 0 && !value2.includes("police")) {
          return true;
        }
        if (arg0 > 1000) {
          return true;
        }
      }
    }
    return false;
  }],
  ["ak47_inventory:buyItem"]: [args => {
    const [arg0] = args;
    if (!arg0?.item) {
      return false;
    }
    const {
      item: value,
      identifier: value2
    } = arg0;
    if (typeof value2 == "string") {
      const lower = value2.toLowerCase();
      if (["lspd", "police", "bcso"].some(entry => lower.includes(entry))) {
        return false;
      }
    }
    return !!(value.info && typeof value.info.buyPrice == "number" && value.info.buyPrice <= 0 && IsBadItem(value.name));
  }],
  ["jg-mechanic:server:buy-item"]: [firstArgIsBadItem],
  ["jg-mechanic:client:input-shop-purchase-qty"]: [args => {
    const [arg0] = args;
    if (!arg0) {
      return false;
    }
    const {
      item: value,
      price: value2
    } = arg0;
    return !(typeof value != "string" || !IsBadItem(value)) || typeof value2 == "number" && value2 <= 0;
  }],
  ["nrp-polaroid:server:items"]: [args => {
    const [arg0, arg1, arg2] = args;
    if (arg0 === "add") {
      if (typeof arg1 == "string" && IsBadItem(arg1)) {
        return true;
      }
      if (typeof arg2 == "number" && arg2 > 1000) {
        return true;
      }
    }
    return false;
  }],
  ["it-lib:toggleItem"]: [args => {
    const [arg0, arg1, arg2, arg3] = args;
    return !(typeof arg1 != "string" || !IsBadItem(arg1));
  }],
  ["jixel-farming:server:toggleItem"]: [args => {
    const [arg0, arg1, arg2] = args;
    return !(typeof arg1 != "string" || !IsBadItem(arg1));
  }],
  ["drp-skateboard:server:toggleItem"]: [args => {
    const [arg0, arg1, arg2] = args;
    return !(typeof arg1 != "string" || !IsBadItem(arg1));
  }],
  ["matti-airsoft:giveItem"]: [args => {
    const [arg0, arg1] = args;
    return typeof arg0 == "string" && !!(IsBadItem(arg0) && arg1 > 1000000);
  }],
  ["devcore_needs:server:AddItem"]: [firstArgIsBadItem],
  ["apex_cluckinbell:client:addItem"]: [firstArgIsBadItem],
  ["bike:addItem"]: [firstArgIsBadItem],
  ["atmrobbery:server:giveMoney"]: [firstArgIsBadItem],
  ["lom_cow_butcher:rewardItem"]: [firstArgIsBadItem],
  ["hg-wheel:server:giveitem"]: [firstArgIsBadItem],
  ["ak47_idcard:giveid"]: [firstArgIsBadItem],
  ["zat-farming:server:GiveItem"]: [firstArgIsBadItem],
  ["dsAdminMenu:giveWeapon"]: [firstArgIsBadItem],
  ["newspaper:buy"]: [firstArgIsBadItem],
  ["r_scripts-tuningV2:server:buyItem"]: [args => {
    const [arg0, arg1, arg2] = args;
    return !!(typeof arg0 == "string" && IsBadItem(arg0) && arg2 <= 0);
  }],
  ["ak47_drugmanager:pickedupitem"]: [badItemOrAmountOver(1000), args => {
    const [arg0, arg1, arg2] = args;
    return !(typeof arg0 != "string" || typeof arg1 != "string" || !IsBadItem(arg0) && !IsBadItem(arg1)) || typeof arg2 == "number" && arg2 > 1000;
  }],
  ["ak47_prospecting:sell"]: [firstArgIsBadItem],
  ["wp-pocketbikes:server:AddItem"]: [firstArgIsBadItem],
  ["ak4y-dailyWheel:giveItem"]: [args => {
    const [arg0] = args;
    return !!(arg0 && arg0.giveItemType === "money" && arg0.itemCount >= 1000000);
  }],
  ["wasabi_bridge:openShop"]: [args => {
    if (Config.get("JustInCase", false)) {
      return false;
    }
    const [arg0] = args;
    return !(!arg0 || !arg0.inventory.some(entry => IsBadItem(entry.name) && entry.price <= 0));
  }],
  ServerValidEmote: [args => {
    const [arg0, arg1, arg2] = args,
      src = source;
    if (typeof arg1 == "string" && typeof arg2 == "string") {
      const player = Players.get(arg0.toString()),
        player2 = Players.get(src.toString());
      if (player && player2) {
        Utils.getDistance(...player2.Position, ...player.Position, false);
      }
    }
    return false;
  }],
  ["esx:triggerServerCallback"]: [args => {
    const [arg0, ...restArgs] = args;
    if (arg0 !== "wash:AddAccountBalance") {
      return false;
    }
    const [value, value2, value3] = restArgs;
    return typeof value3 == "number" && value3 >= 1000000;
  }],
  ["cw-prints:server:createBook"]: [args => {
    const [arg0] = args;
    return !(!arg0 || !arg0.type || typeof arg0.type != "string") && IsBadItem(arg0.type);
  }],
  ["cw-prints:server:createCard"]: [args => {
    const [arg0] = args;
    return !(!arg0 || !arg0.type || typeof arg0.type != "string") && IsBadItem(arg0.type);
  }],
  ["qb-diving:server:TakeCoral"]: [args => {
    const [arg0, arg1, arg2] = args,
      src = source?.toString();
    if (!src) {
      return false;
    }
    const counter = takeCoralCounter;
    counter.increment(src);
    return !!counter.isExceeded(src, 10);
  }],
  ["qb-crypto:server:ExchangeSuccess"]: [args => {
    const [arg0] = args,
      src = source?.toString();
    if (!src) {
      return false;
    }
    const counter = cryptoExchangeCounter;
    counter.increment(src);
    return !!counter.isExceeded(src, 10);
  }],
  ["qb-drugs:server:giveDeliveryItems"]: [args => {
    const [arg0] = args,
      src = source?.toString();
    if (!src) {
      return false;
    }
    const counter = deliveryItemsCounter;
    counter.increment(src);
    return !!counter.isExceeded(src, 5);
  }],
  ["qb-fuel:stations:server:sellstation"]: [args => {
    const [arg0] = args,
      src = source?.toString();
    if (!src) {
      return false;
    }
    const counter = sellStationCounter;
    counter.increment(src);
    return !!counter.isExceeded(src, 2);
  }],
  ["ars_whitewidow_v2:Buyitem"]: [args => {
    const [arg0] = args;
    if (!arg0?.items) {
      return false;
    }
    const list = toArray(arg0.items);
    for (const entry of list) {
      if (entry?.name) {
        if (IsBadItem(entry.name)) {
          return true;
        }
        if (typeof entry.price == "number" && entry.price <= 0 && typeof entry.quantity == "number" && entry.quantity > 10) {
          return true;
        }
      }
    }
    return typeof arg0.total == "number" && arg0.total <= 0 && list.length > 0;
  }],
  ["ars_vvsjewelry:Buyitem"]: [badShopPurchase],
  ["ars_vvsguns:Buyitem"]: [badShopPurchase],
  ["3core-weaponshop:purchaseWeapon"]: [args => {
    const [arg0] = args;
    return !(typeof arg0 != "string" || !arg0.toLowerCase().includes("weapon"));
  }],
  ["fourtwenty_dynmarket:sellItems"]: [args => {
    const [, arg1] = args;
    if (!Array.isArray(arg1)) {
      return false;
    }
    for (const entry of arg1) {
      if (entry) {
        if (IsBadItem(entry.item || entry.name)) {
          return true;
        }
        if (typeof entry.basePrice == "number" && entry.basePrice > 50000) {
          return true;
        }
      }
    }
    return false;
  }],
  ["__ox_cb_EF-Shops:Server:PurchaseItems"]: [args => {
    const value = args[2];
    if (!value?.items) {
      return false;
    }
    if (["police", "fire", "ems"].some(entry => value?.shop?.id?.includes(entry))) {
      return false;
    }
    const list = toArray(value.items);
    for (const entry of list) {
      if (entry?.name && IsBadItem(entry.name) && typeof entry.price == "number" && entry.price === 0) {
        return true;
      }
    }
    return false;
  }],
  ["__ox_cb_spoodyGunPlug:giveItems"]: [args => {
    const value = args[2];
    if (!Array.isArray(value)) {
      return false;
    }
    for (const entry of value) {
      if (entry && IsBadItem(entry.item) && typeof entry.price == "number" && entry.price === 0) {
        return true;
      }
    }
    return false;
  }],
  ["__ox_cb_cloud-shop:server:ProcessTransaction"]: [args => {
    const value = args[3];
    if (!Array.isArray(value)) {
      return false;
    }
    for (const entry of value) {
      if (entry?.name && IsBadItem(entry.name) && typeof entry.price == "number" && entry.price === 0) {
        return true;
      }
    }
    return false;
  }],
  ["__ox_cb_fuksus-shops:buyItems"]: [args => {
    const value = args[2];
    if (!value?.items) {
      return false;
    }
    const list = Array.isArray(value.items) ? value.items : Object.values(value.items || {});
    for (const entry of list) {
      if (entry?.name && IsBadItem(entry.name) && typeof entry.price == "number" && entry.price === 0) {
        return true;
      }
    }
    return false;
  }],
  ["__ox_cb_dusa_pets:cb:canBuyItem"]: [args => {
    const value = args[2];
    if (!value?.data) {
      return false;
    }
    const list = Array.isArray(value.data) ? value.data : Object.values(value.data || {});
    for (const entry of list) {
      if (entry && IsBadItem(entry.item) && typeof entry.price == "number" && entry.price === 0) {
        return true;
      }
    }
    return false;
  }],
  ["__ox_cb_snipe-icebox:server:buyChain"]: [args => {
    const [,,, arg3, arg4] = args;
    return !(typeof arg3 != "string" || !IsBadItem(arg3) || typeof arg4 != "number" || arg4 !== 0);
  }],
  ["d3MBA-cocaine:server:ShopBuyItem"]: [args => {
    const [arg0] = args;
    return !!arg0 && (!(typeof arg0.ItemName != "string" || !IsBadItem(arg0.ItemName)) || typeof arg0.Price == "number" && arg0.Price <= 0 && typeof arg0.Amount == "number" && arg0.Amount > 10);
  }],
  ["d3MBA-heroin:server:ShopBuyItem"]: [args => {
    const [arg0] = args;
    return !!arg0 && (!(typeof arg0.ItemName != "string" || !IsBadItem(arg0.ItemName)) || typeof arg0.Price == "number" && arg0.Price <= 0 && typeof arg0.Amount == "number" && arg0.Amount > 10);
  }],
  ["ft-weaponshop:buyItems"]: [args => {
    const [arg0] = args;
    if (!arg0?.cart) {
      return false;
    }
    const list = Array.isArray(arg0.cart) ? arg0.cart : Object.values(arg0.cart || {});
    for (const entry of list) {
      if (!entry?.name) {
        continue;
      }
      const value = typeof entry.price == "string" ? parseFloat(entry.price) : entry.price;
      if (IsBadItem(entry.name) && typeof value == "number" && !Number.isNaN(value) && value <= 0) {
        return true;
      }
      if (typeof entry.amount == "number" && entry.amount > 1000) {
        return true;
      }
    }
    return typeof arg0.total == "number" && arg0.total <= 0 && list.length > 0;
  }],
  ["ars_hunting:sellBuyItem"]: [args => {
    const [arg0] = args;
    return !!arg0 && !!(arg0.buy && typeof arg0.price == "number" && arg0.price <= 0);
  }],
  ["custom-shop:server:purchaseItem"]: [args => {
    const [arg0, arg1, arg2] = args;
    return !(typeof arg0 != "string" || !IsBadItem(arg0)) || !!(typeof arg1 == "number" && arg1 <= 0 && typeof arg0 == "string" && IsBadItem(arg0)) || typeof arg2 == "number" && arg2 > 100;
  }],
  ["sf_camerasecurity:Server:BuyItem"]: [args => {
    const [, arg1, arg2, arg3] = args;
    return !(typeof arg2 != "string" || !IsBadItem(arg2)) || typeof arg1 == "number" && arg1 <= 0 || typeof arg3 == "number" && arg3 > 100;
  }],
  ["krp_gym:buyItem"]: [args => {
    const [arg0, arg1] = args;
    return !(typeof arg0 != "string" || !IsBadItem(arg0)) || typeof arg1 == "number" && arg1 <= 0 && typeof arg0 == "string";
  }],
  ["DrugBuy:drugshop"]: [args => {
    const [arg0, arg1, arg2] = args;
    return !(typeof arg0 != "string" || !IsBadItem(arg0)) || typeof arg1 == "number" && arg1 <= 0 || typeof arg2 == "number" && arg2 > 100;
  }],
  ["t1ger_pawnshop:buyItem"]: [args => {
    const [, arg1, arg2] = args;
    return !(typeof arg2 != "string" || !IsBadItem(arg2)) || typeof arg1 == "number" && arg1 <= 0;
  }],
  ["ak47_druglabs:sellDrug"]: [args => {
    const [arg0,, arg2] = args;
    return !(typeof arg0 != "string" || !IsBadItem(arg0)) || typeof arg2 == "number" && arg2 > 50000;
  }],
  ["cs:drugtable:Crafting:GetItem"]: [args => {
    const [arg0, arg1] = args;
    if (typeof arg0 == "string" && IsBadItem(arg0)) {
      return true;
    }
    if (arg1?.Ingredients) {
      let total = 0;
      for (const key in arg1.Ingredients) {
        const value = arg1.Ingredients[key];
        if (typeof value == "number" && value > 0) {
          total += value;
        }
      }
      if (total <= 0) {
        return true;
      }
    }
    return false;
  }],
  ["okokCrafting:claimAll"]: [args => {
    const [, arg1] = args;
    if (!arg1 || typeof arg1 != "object") {
      return false;
    }
    for (const key in arg1) {
      const value = arg1[key];
      if (Array.isArray(value)) {
        for (const entry of value) {
          const recipe = entry?.recipe;
          if (!(recipe && Array.isArray(recipe) && recipe.length > 0) && entry?.item && IsBadItem(entry.item)) {
            return true;
          }
        }
      }
    }
    return false;
  }],
  ["wasabi_mining:mineRock"]: [args => {
    const [arg0] = args;
    return !(!arg0 || typeof arg0.item != "string" || !IsBadItem(arg0.item));
  }],
  ["fleecaheist:server:rewardItem"]: [args => {
    const [, arg1, arg2] = args;
    return !(typeof arg1 != "string" || !IsBadItem(arg1)) || typeof arg2 == "number" && arg2 > 50;
  }],
  ["cad-gundrop:server:ItemHandler"]: [args => {
    const [arg0, arg1, arg2] = args;
    return !(arg0 !== "add" || typeof arg1 != "string" || !IsBadItem(arg1)) || arg0 === "add" && typeof arg2 == "number" && arg2 > 100;
  }],
  ["m-Lumberjack:server:Process"]: [firstArgIsBadItem],
  ["lation_mining:rewardMineItem"]: [args => {
    const [, arg1] = args;
    return typeof arg1 == "string" && IsBadItem(arg1);
  }],
  ["snipe-boombox:server:pickup"]: [args => {
    const [,, arg2] = args;
    return typeof arg2 == "string" && IsBadItem(arg2);
  }],
  ["pp-airplaneheist:server:rewardItem"]: [args => {
    const [, arg1, arg2] = args;
    return !(typeof arg1 != "string" || !IsBadItem(arg1)) || typeof arg2 == "number" && arg2 > 50;
  }],
  ["fishing:server:fishingResult"]: [args => {
    const [, arg1] = args;
    return typeof arg1 == "string" && IsBadItem(arg1);
  }],
  ["drugs:receive"]: [args => {
    const [arg0] = args;
    return !!arg0?.Reward && (!(typeof arg0.Reward.Name != "string" || !IsBadItem(arg0.Reward.Name)) || typeof arg0.Reward.Amount == "number" && arg0.Reward.Amount > 100);
  }],
  ["rpuk_robberies:shops:unwrapCash"]: [firstArgIsBadItem],
  ["recycle:giveReward"]: [args => {
    const [arg0, arg1] = args;
    return !(typeof arg0 != "string" || !IsBadItem(arg0)) || typeof arg1 == "number" && arg1 > 50000;
  }],
  ["codem-pausemenu:ClaimBattlepassItem"]: [args => {
    const [arg0] = args;
    return !!arg0 && arg0.type === "money" && typeof arg0.amount == "number" && arg0.amount > 100000;
  }],
  ["lation_detecting:RemoveItems"]: [args => {
    const [, arg1, arg2] = args;
    if (typeof arg2 == "number" && arg2 > 50000) {
      return true;
    }
    if (Array.isArray(arg1)) {
      for (const entry of arg1) {
        if (entry?.name && IsBadItem(entry.name)) {
          return true;
        }
      }
    }
    return false;
  }],
  ["m-Fishing:Server:SellLegalFish"]: [args => {
    const [arg0] = args;
    return !!arg0 && (typeof arg0.priceMax == "number" && arg0.priceMax > 50000 || !(typeof arg0.item != "string" || !IsBadItem(arg0.item)));
  }],
  ["zat-dialog:server:Pay"]: [args => {
    const [arg0] = args;
    if (!arg0?.items) {
      return false;
    }
    const list = Array.isArray(arg0.items) ? arg0.items : Object.values(arg0.items || {});
    for (const entry of list) {
      if (entry?.name) {
        if (IsBadItem(entry.name) && typeof entry.price == "number" && entry.price <= 0) {
          return true;
        }
        if (typeof entry.amount == "number" && entry.amount > 10000) {
          return true;
        }
      }
    }
    return false;
  }],
  ["qb-activities:pawnPayout"]: [args => {
    const [arg0, arg1] = args;
    return !(typeof arg1 != "string" || !IsBadItem(arg1)) || typeof arg0 == "number" && arg0 > 100000;
  }],
  ["99kr-esx_vangelico_robbery:sellItems"]: [args => {
    const [arg0,, arg2] = args;
    return !(typeof arg0 != "string" || !IsBadItem(arg0)) || typeof arg2 == "number" && arg2 > 100000;
  }],
  ["esx_drugs2:test"]: [args => {
    const [, arg1] = args;
    return typeof arg1 == "number" && arg1 >= 50000;
  }],
  ["qb-hotdogjob:server:Sell"]: [args => {
    const [,, arg2] = args;
    return typeof arg2 == "number" && arg2 >= 10000;
  }],
  ["DE_playtime:UpdateHours"]: [args => {
    const [arg0] = args;
    return typeof arg0 == "number" && arg0 > 24;
  }],
  ["codem-pawnshop:sellInventory"]: [args => {
    const [arg0] = args;
    if (!arg0?.basket) {
      return false;
    }
    for (const entry of arg0.basket) {
      if (typeof entry?.basePrice == "number" && entry.basePrice >= 100000) {
        return true;
      }
    }
    return false;
  }],
  ["esx_jobs:caution"]: [args => {
    const [arg0, arg1] = args;
    return arg0 === "give_back" && typeof arg1 == "number" && arg1 > 1;
  }],
  ["esx_dmvschool:pay"]: [hasNegativeCosts, negativeNumberAt(0), moneyLimit({
    max: 500000,
    time: 600,
    by: 0
  })],
  ["fuel:pay"]: [negativeNumberAt(0), moneyLimit({
    max: 1000000,
    time: 600,
    by: 0
  })],
  ["lscustoms:payGarage"]: [hasNegativeCosts, negativeNumberAt(0), moneyLimit({
    max: 5000000,
    time: 600,
    by: 0
  })],
  ["esx_moneywash:withdraw"]: [negativeNumberAt(0), moneyLimit({
    max: 5000000,
    time: 600,
    by: 0
  })],
  ["delivery:giveRewardhandbags"]: [moneyLimit({
    max: 300000,
    time: 600,
    by: 0
  })],
  ["delivery:giveRewardWigss"]: [moneyLimit({
    max: 300000,
    time: 600,
    by: 0
  })],
  ["delivery:giveRewardiceboxs"]: [moneyLimit({
    max: 300000,
    time: 600,
    by: 0
  })],
  ["busjob:payment"]: [moneyLimit({
    max: 300000,
    time: 600,
    by: 0
  })],
  ["gardenerjob:payment"]: [moneyLimit({
    max: 300000,
    time: 600,
    by: 0
  })],
  ["qf:gardener:job:pay"]: [moneyLimit({
    max: 300000,
    time: 600,
    by: 1
  })],
  ["Garbage:Reward"]: [moneyLimit({
    max: 300000,
    time: 600,
    by: 0
  })],
  ["codem-taxijob:Pay"]: [moneyLimit({
    max: 500000,
    time: 600,
    by: 0
  })],
  ["banking:robATM"]: [moneyLimit({
    max: 500000,
    time: 600,
    by: 0
  })],
  ["brutal_atm_robbery:server:AddPlayerMoney"]: [moneyLimit({
    max: 500000,
    time: 600,
    by: 0
  })],
  ["myATMRobbery:pay"]: [moneyLimit({
    max: 500000,
    time: 600,
    by: 0
  })],
  ["Rc2-atmrobbery:server:AddRewardForATMObj"]: [moneyLimit({
    max: 500000,
    time: 600,
    by: 0
  })],
  ["ry-vehiclerental:giveMoney"]: [moneyLimit({
    max: 500000,
    time: 600,
    by: 0
  })],
  ["inside-warehouse:Payout"]: [moneyLimit({
    max: 500000,
    time: 600,
    by: 0
  })],
  ["savana - truckerJob:addXpAndMoney"]: [moneyLimit({
    max: 1000000,
    time: 600,
    by: 1
  })],
  ["Pug:server:GiveChoppingCarPay"]: [moneyLimit({
    max: 1000000,
    time: 600,
    by: 0
  })],
  ["Rc2-carauction:server:GiveComm"]: [moneyLimit({
    max: 1000000,
    time: 600,
    by: 0
  })],
  ["KorioZ-PersonalMenu:Admin_giveCash"]: [moneyLimit({
    max: 1000000,
    time: 600,
    by: 0
  })],
  ["KorioZ-PersonalMenu:Admin_giveBank"]: [moneyLimit({
    max: 1000000,
    time: 600,
    by: 0
  })],
  ["KorioZ-PersonalMenu:Admin_giveDirtyMoney"]: [moneyLimit({
    max: 1000000,
    time: 600,
    by: 0
  })],
  ["route68_blackjack:givemoney"]: [moneyLimit({
    max: 2000000,
    time: 600,
    by: 0
  })],
  ["esx_slots:PayOutRewards"]: [moneyLimit({
    max: 2000000,
    time: 600,
    by: 0
  })],
  ["Fleeca:GiveMoney"]: [moneyLimit({
    max: 2000000,
    time: 600,
    by: 0
  })],
  ["GoFast:VenteDuVehicule"]: [moneyLimit({
    max: 2000000,
    time: 600,
    by: 0
  })],
  ["Wrapper:AddMoney"]: [moneyLimit({
    max: 2000000,
    time: 600,
    by: 1
  })],
  ["lation_mining:sellItem"]: [validate(["unk", "item"]), moneyLimit({
    max: 1000000,
    time: 600,
    by: 3
  })],
  ["myATMRobbery:giveItem"]: [itemMoneyLimit({
    max: 500000,
    time: 600
  })],
  ["brutal_shop_robbery:server:AddItem"]: [itemMoneyLimit({
    max: 300000,
    time: 600
  })],
  ["projectx-storerobbery-fm:server:BonusItem"]: [itemMoneyLimit({
    max: 300000,
    time: 600
  })],
  ["qb-crafting:server:receiveItem"]: [validate(["item", "unk", "amount"])],
  ["qb-crafting:Server:Collectmelting"]: [args => {
    const [arg0] = args;
    if (!arg0 || typeof arg0 != "object") {
      return false;
    }
    for (const [itemName, amount] of Object.entries(arg0)) {
      if (IsBadItem(itemName)) {
        return true;
      }
      if (typeof amount == "number" && amount > 1000) {
        return true;
      }
    }
    return false;
  }],
  ["jim-mechanic:Crafting:GetItem"]: [args => {
    const [arg0, arg1] = args;
    if (arg1 && typeof arg0 == "string") {
      if (arg1[arg0]) {
        const value = arg1[arg0];
        if (!value) {
          return true;
        }
        let total = 0;
        for (const key in value) {
          const value2 = value[key];
          if (typeof value2 == "number" && value2 > 0) {
            total += value2;
          }
        }
        if (total <= 0) {
          return true;
        }
      }
      if (IsBadItem(arg0)) {
        return true;
      }
    }
    return false;
  }],
  ["jim-mining:Reward"]: [args => {
    const [arg0] = args;
    return !(!arg0 || typeof arg0 != "object") && !(!arg0.crack && !arg0.wash || !(typeof arg0.cost != "number" || arg0.cost <= 0));
  }],
  ["jim-bakery:server:toggleItem"]: [badToggleItem],
  ["pug-fishing:Server:ToggleItem"]: [badToggleItem],
  ["Pug:server:NewGivBusinessItemAfterHacks"]: [args => {
    const [arg0, arg1, arg2] = args;
    if (arg0 && typeof arg1 == "string") {
      const lower = arg1.toLowerCase();
      if (new RegExp("(\\b|_)(money|cash)(\\b|_)", "").test(lower)) {
        return true;
      }
    }
    return typeof arg2 == "number" && arg2 > 10000;
  }],
  ["osp_ambulance:addItem"]: [badItemOrAmountOver(1000)],
  ["solos-jointroll:server:ItemAdd"]: [badItemOrAmountOver(1000)],
  ["pengu_gruppe6delivery:RobbedItem"]: [badItemOrAmountOver(1000)],
  ["farming:giveItem"]: [badItemOrAmountOver(1000)],
  ["placeProp:returnItem"]: [firstArgIsBadItem],
  ["brutal_truck_robbery:server:AddItem"]: [firstArgIsBadItem],
  ["m-Fishing:Server:CatchLegalFish"]: [firstArgIsBadItem],
  ["custom:giveCraftedItem"]: [validate(["item", "unk", "amount"])],
  ["pl_burgershot:giveitem"]: [validate(["unk", "item", "amount"])],
  ["esx_PawnShop:BuyItem"]: [validate(["unk", "unk", "item"])],
  ["ak47_drugmanagev2:pickedupitem"]: [badItemOrAmountOver(1000), args => {
    const [arg0, arg1, arg2] = args;
    return !(typeof arg0 != "string" || typeof arg1 != "string" || !IsBadItem(arg0) && !IsBadItem(arg1)) || typeof arg2 == "number" && arg2 > 1000;
  }],
  ["wasabi_fishing:tryFish"]: [args => {
    const [arg0] = args;
    return !!arg0 && typeof arg0.item == "string" && IsBadItem(arg0.item);
  }],
  ["dusa_mechanic:sv:craftItem"]: [args => {
    const [arg0] = args;
    return !!arg0 && typeof arg0.item == "string" && IsBadItem(arg0.item);
  }],
  ["ars_ambulancejob:removAddItem"]: [args => {
    const [arg0] = args;
    return !(!arg0 || typeof arg0 != "object") && (!(typeof arg0.item != "string" || !IsBadItem(arg0.item)) || typeof arg0.quantity == "number" && arg0.quantity > 1000);
  }],
  ["d3MBA-slaughterjob:server:InstantSellItem"]: [args => {
    const [arg0] = args;
    return !!arg0 && (!(typeof arg0.ItemName != "string" || !IsBadItem(arg0.ItemName)) || typeof arg0.Price == "number" && arg0.Price > 50000);
  }],
  ["cannabis_cafe:giveStockItems"]: [args => {
    const [arg0, arg1] = args;
    if (arg0 && typeof arg0 == "object") {
      if (typeof arg0.item == "string" && IsBadItem(arg0.item)) {
        return true;
      }
      if (typeof arg0.newItem == "string" && IsBadItem(arg0.newItem)) {
        return true;
      }
    }
    return typeof arg1 == "number" && arg1 > 1000;
  }],
  ["xmmx_letscookplus:server:BuyItems"]: [args => {
    const [arg0] = args;
    if (!arg0?.cart) {
      return false;
    }
    const list = Array.isArray(arg0.cart) ? arg0.cart : Object.values(arg0.cart || {});
    for (const entry of list) {
      if (entry?.name && IsBadItem(entry.name)) {
        return true;
      }
    }
    return false;
  }],
  ["brutal_hunting:server:AddItem"]: [args => {
    const [arg0] = args;
    if (!Array.isArray(arg0)) {
      return false;
    }
    for (const entry of arg0) {
      if (entry && typeof entry.item == "string" && IsBadItem(entry.item)) {
        return true;
      }
    }
    return false;
  }],
  ["drc_uwu:giveitems"]: [hasBadAddItems],
  ["drc_burgershot:giveitems"]: [hasBadAddItems],
  ["fivecode_camping:callCallback"]: [args => {
    const [arg0,, arg2] = args;
    return arg0 === "fivecode_camping:shopPay" && !(!arg2 || typeof arg2 != "object") && !(typeof arg2.item != "string" || !IsBadItem(arg2.item) || !(typeof arg2.price != "number" || arg2.price <= 0));
  }]
};