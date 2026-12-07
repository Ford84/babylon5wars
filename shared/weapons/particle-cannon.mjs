// Original Earth Alliance SCS weapon card; see source metadata.
export default {
  "id": "particle-cannon",
  "name": "Particle Cannon",
  "class": "Particle",
  "modes": [
    "Raking"
  ],
  "powerRequired": 7,
  "maximumRange": null,
  "damage": "2d10+15",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 2,
  "fireControl": [
    5,
    4,
    2
  ],
  "intercept": -1,
  "armingTurns": 2,
  "rateOfFire": "1 per 2 turns",
  "source": {
    "publication": "Agents of Gaming — Dilgar Invasion",
    "revision": "1: 2E/DW",
    "page": 1,
    "archiveMember": "Dilgar Invasion/earth hyperion-alpha cruiser.pdf",
    "sha256": "39a14cb29937393391b42d23338981e0ce1d32de6e047b55b2e87e83653f50a4",
    "reference": "Weapon Data; Compendium PDF p68, Particle Cannon"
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
        "bonus": 15,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={"rakingVolleySize":10};
