// Original Earth Alliance SCS weapon card; see source metadata.
export default {
  "id": "interceptor-prototype",
  "name": "Interceptor Prototype",
  "class": "Particle",
  "modes": [
    "Standard"
  ],
  "powerRequired": 1,
  "maximumRange": null,
  "damage": "1d10+3",
  "rangePenaltyPerHex": -2,
  "rangeHexesPerStep": 1,
  "fireControl": [
    null,
    null,
    4
  ],
  "intercept": -2,
  "armingTurns": 1,
  "rateOfFire": "1 per turn",
  "source": {
    "publication": "Agents of Gaming — Variants-3",
    "revision": "1: 2E/V3",
    "page": 1,
    "archiveMember": "Variants-3/earth artemis alpha.pdf",
    "sha256": "b65859b9f2da2fb4b04605429cb0633472c3ac020e30ffa0172ae36973b9c106",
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
        "bonus": 3,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={};
