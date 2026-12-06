// Source-reviewed SCS card; hull activation remains separate.
export default {
  "id": "fusion-cannon",
  "name": "Fusion Cannon",
  "class": "Molecular",
  "modes": [
    "Standard"
  ],
  "powerRequired": 1,
  "maximumRange": null,
  "damage": "1d10+9",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    3,
    3,
    4
  ],
  "intercept": -2,
  "armingTurns": 1,
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1,
      "damageDice": {
        "count": 1,
        "sides": 10,
        "bonus": 9,
        "perHex": 0
      }
    }
  ],
  "source": {
    "publication": "Agents of Gaming, Ships of the Fleet, Minbari Sharlin and Tinashi SCS",
    "revision": "Version 3: 2E/SF",
    "page": 1,
    "reference": "Weapon Data; cross-checked against both published SCS transcriptions",
    "referenceUrl": "https://www.scribd.com/document/725510683/Babylon-5-Wars-2E-Original"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  }
};
export const behaviours=[];
export const modeOverrides={};
