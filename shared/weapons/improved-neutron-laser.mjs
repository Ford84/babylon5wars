// Reviewed source card; activation remains controlled by the catalogue.
export default {
  "id": "improved-neutron-laser",
  "name": "Improved Neutron Laser",
  "class": "Laser",
  "modes": [
    "Raking",
    "Piercing",
    "Sustained"
  ],
  "sustainedTurns": 3,
  "powerRequired": 7,
  "maximumRange": null,
  "damage": "4d10+18",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 4,
  "fireControl": [
    5,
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
        "bonus": 18,
        "perHex": 0
      }
    }
  ],
  "mounts": 1,
  "source": {
    "publication": "Minbari White Star (Standard Model) SCS — Ships of the Fleet",
    "revision": "Version 3: 2E/SF",
    "page": 1,
    "archiveMember": "Minbari/Ships of the Fleet/minbari white star.pdf",
    "sha256": "8ef07e110a120416172d846b6dbb775083e139af610f3fcc0290e79a00aabd7c",
    "reference": "Weapon Data; Kitchen Sink PDF p87 §8.3.4.1"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  }
};
export const behaviours=[];
export const modeOverrides={"rakingVolleySize":10};
