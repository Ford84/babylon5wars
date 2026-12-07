// Official AoG Narn source card; ship activation is separate.
export default {
  "id": "medium-laser-cannon",
  "name": "Medium Laser Cannon",
  "class": "Laser",
  "modes": [
    "Raking"
  ],
  "powerRequired": 5,
  "maximumRange": null,
  "damage": "3d10+12",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 2,
  "fireControl": [
    3,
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
    "archiveMember": "Narn (official)/Ships of the Fleet/narn thentus frigate.pdf",
    "sha256": "7339d5e61388613b3ba01d1fdb5a33bbc1c388fc0f6c7b373f4fcf2f8600c6ba",
    "reference": "Weapon Data; Compendium Medium Laser Cannon"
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
        "bonus": 12,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={"rakingVolleySize":10};
