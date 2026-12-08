// Official Hecate Beta weapon card; fixed single-volley damage, no damage dice.
export default {
  "id": "light-bolter",
  "name": "Light Bolter",
  "class": "Particle",
  "modes": [
    "Standard"
  ],
  "powerRequired": 2,
  "maximumRange": null,
  "damage": "12",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    2,
    2,
    3
  ],
  "intercept": -1,
  "armingTurns": 1,
  "rateOfFire": "1 per 1 turn",
  "source": {
    "publication": "Agents of Gaming \u2014 Variants 3",
    "revision": "Version 1: 2E/V3",
    "page": 1,
    "archiveMember": "Variants-3/earth hecate-beta cruiser.pdf",
    "sha256": "4d5ab381598efad856c131128019e4fc09a1a2ebcfedf4f2531dc25c45c1b72b",
    "classification": "official-aog",
    "reference": "Original SCS Weapon Data; Kitchen Sink \u00a7\u00a77.3, 8.2.22"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  },
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1,
      "fixedDamage": 12,
      "damageDice": {
        "count": 0,
        "sides": 10,
        "bonus": 12,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={};
