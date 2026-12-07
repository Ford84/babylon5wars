// Original Earth Alliance SCS weapon card; see source metadata.
export default {
  "id": "light-laser-cannon",
  "name": "Light Laser Cannon",
  "class": "Laser",
  "modes": [
    "Raking"
  ],
  "powerRequired": 3,
  "maximumRange": null,
  "damage": "2d10+7",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    2,
    1,
    -2
  ],
  "intercept": null,
  "armingTurns": 2,
  "rateOfFire": "1 per 2 turns",
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth tethys laser variant.pdf",
    "sha256": "9fde7971a484ecaaf53a9b36af491772f72cc7183fee4ddcb3a5ac28272d3dec",
    "reference": "Weapon Data; Compendium Raking Mode, Laser Cannons"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  },
  "firingOptions": [
    {
      "turns": 2,
      "shots": 1,
      "damageDice": {
        "count": 2,
        "sides": 10,
        "bonus": 7,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={"rakingVolleySize":10};
