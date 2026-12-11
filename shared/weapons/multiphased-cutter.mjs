export default {
  "id": "multiphased-cutter",
  "technologyOrigin": "first-one",
  "name": "Multiphased Cutter",
  "class": "Molecular",
  "modes": [
    "Standard"
  ],
  "powerRequired": 4,
  "maximumRange": null,
  "damage": "2d10+2",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 2,
  "fireControl": [
    3,
    3,
    6
  ],
  "intercept": -2,
  "armingTurns": 1,
  "rateOfFire": "3 per turn",
  "firingOptions": [
    {
      "turns": 1,
      "shots": 3,
      "damageDice": {
        "count": 2,
        "sides": 10,
        "bonus": 2,
        "perHex": 0
      }
    }
  ],
  "specialRules": {
    "sharedShotSlots": 3
  },
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet, Shadow Destroyer",
    "revision": "Version 2: 2E/SF",
    "page": 1,
    "archiveMember": "Shadows/Ships of the Fleet/shadow destroyer.pdf",
    "sha256": "a83a192f6993ce7c4df4f7f8ea53ece66148e6707967adbf222828e427ed71d4",
    "reference": "Weapon Data; Second Edition Rules Compendium PDF pp85–86"
  },
  "verification": {
    "sourceReviewed": true,
    "registeredForShipFire": false,
    "readyForCombat": false,
    "blockedBy": [],
    "notes": "Source card registered on disabled Shadow development branch; integrated gate and source hull battle acceptance outstanding."
  }
};
export const behaviours=[];
export const modeOverrides={};
