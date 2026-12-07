// Original Earth Alliance SCS weapon card; see source metadata.
export default {
  "id": "interceptor-mk-ii",
  "name": "Interceptor Mk-II",
  "class": "Particle",
  "modes": [
    "Standard"
  ],
  "powerRequired": 2,
  "maximumRange": null,
  "damage": "1d10+8",
  "rangePenaltyPerHex": -2,
  "rangeHexesPerStep": 1,
  "fireControl": [
    null,
    null,
    8
  ],
  "intercept": -4,
  "armingTurns": 1,
  "rateOfFire": "1 per turn",
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "3: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth omega.pdf",
    "sha256": "518ec9a6f62b6faf1e2cc7fcb49733396be39dfee913fbc0bae21894dabfe6d6",
    "reference": "Weapon Data; Compendium PDF p73, Interceptor"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "blockedBy": [
      "Energy-web integration across all attack tiers, public state, mode lifecycle and critical handling"
    ]
  },
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1,
      "damageDice": {
        "count": 1,
        "sides": 10,
        "bonus": 8,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={};
