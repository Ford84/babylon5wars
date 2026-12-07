// Original Earth Alliance SCS weapon card; see source metadata.
export default {
  "id": "railgun",
  "name": "Railgun",
  "class": "Matter",
  "modes": [
    "Standard"
  ],
  "powerRequired": 6,
  "maximumRange": null,
  "damage": "3d10+3",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 2,
  "fireControl": [
    2,
    2,
    -3
  ],
  "intercept": null,
  "armingTurns": 3,
  "rateOfFire": "1 per 3 turns",
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth artemis heavy frigate.pdf",
    "sha256": "b40663c8448bd205989c691083310f125783240f59ddedcc93abea6eec340326",
    "reference": "Weapon Data; Compendium PDF p92, Railgun; ordinary scenarios only (unlimited ammunition)"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  },
  "firingOptions": [
    {
      "turns": 3,
      "shots": 1,
      "damageDice": {
        "count": 3,
        "sides": 10,
        "bonus": 3,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={};
