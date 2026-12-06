// Source-reviewed SCS card; hull activation remains separate.
export default {
  "id": "neutron-laser",
  "name": "Neutron Laser",
  "class": "Laser",
  "modes": [
    "Raking",
    "Piercing",
    "Sustained"
  ],
  "powerRequired": 6,
  "maximumRange": null,
  "damage": "4d10+15",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 4,
  "fireControl": [
    4,
    4,
    1
  ],
  "intercept": null,
  "armingTurns": 3,
  "firingOptions": [
    {
      "turns": 3,
      "shots": 1,
      "damageDice": {
        "count": 4,
        "sides": 10,
        "bonus": 15,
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
  },
  "sustainedTurns": 2
};
export const behaviours=[];
export const modeOverrides={"rakingVolleySize":10};
