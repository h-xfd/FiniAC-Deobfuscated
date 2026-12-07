"use strict";

/**
 * Weapon tables: expected base damage per weapon, hash -> name lookup and
 * known attachment components with their damage multiplier / accuracy flags.
 */

/** weapon name -> { dmg: base damage, mlti: multiplier } */
exports.WeaponDamageSettings = {
  weapon_pistol: {
    dmg: 30,
    mlti: 1
  },
  weapon_pistol_mk2: {
    dmg: 32,
    mlti: 1
  },
  weapon_combatpistol: {
    dmg: 40,
    mlti: 1
  },
  weapon_appistol: {
    dmg: 30,
    mlti: 1
  },
  weapon_pistol50: {
    dmg: 60,
    mlti: 1
  },
  weapon_hl45pistol: {
    dmg: 30,
    mlti: 1
  },
  weapon_microsmg: {
    dmg: 30,
    mlti: 1
  },
  weapon_smg: {
    dmg: 30,
    mlti: 1
  },
  weapon_smg_mk2: {
    dmg: 25,
    mlti: 1
  },
  weapon_assaultsmg: {
    dmg: 25,
    mlti: 1
  },
  weapon_assaultrifle: {
    dmg: 50,
    mlti: 1
  },
  weapon_ak47temp: {
    dmg: 22,
    mlti: 1
  },
  weapon_carbinerifle_mk2: {
    dmg: 45,
    mlti: 1
  },
  weapon_carbinerifle: {
    dmg: 39,
    mlti: 1
  },
  weapon_advancedrifle: {
    dmg: 35,
    mlti: 1
  },
  weapon_mg: {
    dmg: 50,
    mlti: 1
  },
  weapon_combatmg: {
    dmg: 50,
    mlti: 1
  },
  weapon_pumpshotgun: {
    dmg: 35,
    mlti: 1
  },
  weapon_shotgunnl: {
    dmg: 0.005,
    mlti: 1
  },
  weapon_sawnoffshotgun: {
    dmg: 45,
    mlti: 1
  },
  weapon_assaultshotgun: {
    dmg: 20,
    mlti: 1
  },
  weapon_bullpupshotgun: {
    dmg: 20,
    mlti: 1
  },
  weapon_stungun: {
    dmg: 1,
    mlti: 1
  },
  weapon_sniperrifle: {
    dmg: 105,
    mlti: 1
  },
  weapon_heavysniper: {
    dmg: 220,
    mlti: 1
  },
  weapon_remotesniper: {
    dmg: 101,
    mlti: 1
  },
  weapon_snspistol: {
    dmg: 28,
    mlti: 1
  },
  weapon_gusenberg: {
    dmg: 34,
    mlti: 1
  },
  weapon_specialcarbine: {
    dmg: 32,
    mlti: 1
  },
  weapon_heavypistol: {
    dmg: 45,
    mlti: 1
  },
  weapon_bullpuprifle: {
    dmg: 32,
    mlti: 1
  },
  weapon_vintagepistol: {
    dmg: 34,
    mlti: 1
  },
  weapon_musket: {
    dmg: 0.2,
    mlti: 1
  },
  weapon_heavyshotgun: {
    dmg: 125,
    mlti: 1
  },
  weapon_marksmanrifle: {
    dmg: 65,
    mlti: 1
  },
  weapon_combatpdw: {
    dmg: 28,
    mlti: 1
  },
  weapon_marksmanpistol: {
    dmg: 220,
    mlti: 1
  },
  weapon_machinepistol: {
    dmg: 27,
    mlti: 1
  },
  weapon_revolver: {
    dmg: 160,
    mlti: 1
  },
  weapon_doubleaction: {
    dmg: 81,
    mlti: 1
  },
  weapon_dbshotgun: {
    dmg: 40,
    mlti: 1
  },
  weapon_compactrifle: {
    dmg: 34,
    mlti: 1
  },
  weapon_autoshotgun: {
    dmg: 27,
    mlti: 1
  },
  weapon_minismg: {
    dmg: 25,
    mlti: 1
  }
};

/** GetHashKey(weaponName) -> weaponName */
exports.WeaponHashToName = Object.keys(exports.WeaponDamageSettings).reduce((map, weaponName) => {
  map[GetHashKey(weaponName)] = weaponName;
  return map;
}, {});

/** weapon name -> list of { component, mult, acc } */
exports.WeaponAttachments = {
  weapon_pistol: [{
    component: "COMPONENT_PISTOL_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_PISTOL_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_FLSH",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_SUPP_02",
    mult: 1,
    acc: 0
  }],
  weapon_appistol: [{
    component: "COMPONENT_APPISTOL_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_APPISTOL_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_FLSH",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_SUPP",
    mult: 1,
    acc: 0
  }],
  weapon_heavypistol: [{
    component: "COMPONENT_HEAVYPISTOL_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_HEAVYPISTOL_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_FLSH",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_SUPP",
    mult: 1,
    acc: 0
  }],
  weapon_assaultrifle: [{
    component: "COMPONENT_ASSAULTRIFLE_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_ASSAULTRIFLE_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_AR_FLSH",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_SCOPE_MACRO",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_AR_SUPP_02",
    mult: 1,
    acc: 0
  }, {
    component: "COMPONENT_AT_AR_AFGRIP",
    mult: 0,
    acc: 1.2
  }],
  weapon_smg: [{
    component: "COMPONENT_SMG_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_SMG_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_AR_FLSH",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_SCOPE_MACRO_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_SUPP",
    mult: 1,
    acc: 0
  }],
  weapon_pumpshotgun: [{
    component: "COMPONENT_PUMPSHOTGUN_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_AR_FLSH",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_SR_SUPP",
    mult: 1,
    acc: 0
  }],
  weapon_carbinerifle: [{
    component: "COMPONENT_BEOWULF_BODY_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_BODY_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_BODY_03",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_BODY_04",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_BODY_05",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_BODY_06",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_BODY_07",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_BODY_08",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_BODY_09",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_BODY_10",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AR15_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AR15_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AR15_CLIP_03",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AR15_CLIP_04",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AR15_CLIP_05",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AR15_CLIP_06",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AR15_CLIP_07",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AR15_CLIP_08",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AR15_CLIP_09",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AR15_CLIP_10",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_FLSH_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_FLSH_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_FLSH_03",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_FLSH_04",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_BEOWULF_FLSH_05",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AR15_SUPP_01",
    mult: 1,
    acc: 0
  }, {
    component: "COMPONENT_AR15_SUPP_02",
    mult: 1,
    acc: 0
  }],
  weapon_combatpistol: [{
    component: "COMPONENT_COMBATPISTOL_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_COMBATPISTOL_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_FLSH",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_SUPP",
    mult: 1,
    acc: 0
  }],
  weapon_minismg: [{
    component: "COMPONENT_MINISMG_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_MINISMG_CLIP_02",
    mult: 0,
    acc: 0
  }],
  weapon_microsmg: [{
    component: "COMPONENT_MICROSMG_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_MICROSMG_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_FLSH",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_SCOPE_MACRO",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_AR_SUPP_02",
    mult: 1,
    acc: 0
  }],
  weapon_pistol50: [{
    component: "COMPONENT_PISTOL50_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_PISTOL50_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_FLSH",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_AR_SUPP_02",
    mult: 1,
    acc: 0
  }],
  weapon_dbshotgun: [{
    component: "COMPONENT_DOUBLEBARREL_BARREL_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_DOUBLEBARREL_BARREL_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_DOUBLEBARREL_BARREL_03",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_DOUBLEBARREL_BARREL_04",
    mult: 0,
    acc: 1.7000000476838
  }, {
    component: "COMPONENT_DOUBLEBARREL_BARREL_05",
    mult: 0,
    acc: 2
  }, {
    component: "COMPONENT_DBSHOTGUN_CLIP_01",
    mult: 0,
    acc: 0
  }],
  weapon_ak47temp: [{
    component: "COMPONENT_ASSAULTRIFLE_TMP_CLIP_01",
    mult: 0,
    acc: 0
  }],
  weapon_compactrifle: [{
    component: "COMPONENT_COMPACTRIFLE_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_COMPACTRIFLE_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_COMPACTRIFLE_CLIP_03",
    mult: 0,
    acc: 0
  }],
  weapon_gusenberg: [{
    component: "COMPONENT_GUSENBERG_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_GUSENBERG_CLIP_02",
    mult: 0,
    acc: 0
  }],
  weapon_machinepistol: [{
    component: "COMPONENT_MACHINEPISTOL_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_MACHINEPISTOL_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_MACHINEPISTOL_CLIP_03",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_SUPP",
    mult: 1,
    acc: 0
  }],
  weapon_snspistol: [{
    component: "COMPONENT_SNSPISTOL_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_SNSPISTOL_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_GUNRUN_MK2_UPGRADE",
    mult: 1,
    acc: 0
  }],
  weapon_doubleaction: [{
    component: "COMPONENT_DOUBLEACTION_CLIP_01",
    mult: 0,
    acc: 0
  }],
  weapon_revolver: [{
    component: "COMPONENT_REVOLVER_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_GUNRUN_MK2_UPGRADE",
    mult: 1,
    acc: 0
  }],
  weapon_musket: [{
    component: "COMPONENT_MUSKET_CLIP_01",
    mult: 1,
    acc: 0
  }],
  weapon_hl45pistol: [{
    component: "COMPONENT_PISTOL50_CLIP_01",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_PISTOL50_CLIP_02",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_PI_FLSH",
    mult: 0,
    acc: 0
  }, {
    component: "COMPONENT_AT_AR_SUPP_02",
    mult: 1,
    acc: 0
  }]
};
