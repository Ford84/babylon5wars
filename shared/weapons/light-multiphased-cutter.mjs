export default {
  "id": "light-multiphased-cutter",
  "technologyOrigin": "first-one",
  "name": "Light Multiphased Cutter",
  "class": "Molecular",
  "modes": [
    "Standard"
  ],
  "powerRequired": 3,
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
  "rateOfFire": "1 per turn",
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1,
      "damageDice": {
        "count": 2,
        "sides": 10,
        "bonus": 2,
        "perHex": 0
      }
    }
  ],
  "specialRules": {
    "sharedShotSlots": 1
  },
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet, Earth Alliance Shadow Omega",
    "revision": "Version 2: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth shadow omega.pdf",
    "sha256": "9720c7b77ac4644e3e5b9a30a0e9212c7781b715e23d8f364d4688b91b12aa47",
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
