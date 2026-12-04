// Source-reviewed weapon definition. Uses existing conventional fire rules; hull activation is separate.
export default {
  "id": "tactical-laser",
  "name": "Tactical Laser",
  "class": "Laser",
  "modes": [
    "Raking"
  ],
  "powerRequired": 4,
  "maximumRange": null,
  "damage": "2d10+8",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 2,
  "fireControl": [
    2,
    1,
    -5
  ],
  "intercept": null,
  "armingTurns": 2,
  "rateOfFire": "1 per 2 turns",
  "firingOptions": [
    {
      "turns": 2,
      "shots": 1,
      "damageDice": {
        "count": 2,
        "sides": 10,
        "bonus": 8,
        "perHex": 0
      }
    }
  ],
  "source": {
    "publication": "Centauri Ventrus Light Cruiser — Variants-6",
    "revision": "Version 1: 2E/V6",
    "page": 1,
    "archiveMember": "Variants-6/centauri ventrus lt cruiser.pdf",
    "sha256": "225d4095e6d072b93d440f23698418667789d463e2516f503fec6c49a76237b0",
    "reference": "Weapon Data; Kitchen Sink §8.3.5.4 p88"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  }
};
export const behaviours=[];
export const modeOverrides={"rakingVolleySize":10};
