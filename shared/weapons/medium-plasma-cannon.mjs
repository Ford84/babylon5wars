// Source-reviewed weapon definition. Staged only: special mechanics must be implemented before promotion.
export default {
  "id": "medium-plasma-cannon",
  "name": "Medium Plasma Cannon",
  "class": "Plasma",
  "modes": [
    "Standard"
  ],
  "powerRequired": 3,
  "maximumRange": null,
  "damage": "3d10+4 (-1 per 2 hexes)",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    3,
    1,
    -5
  ],
  "intercept": null,
  "armingTurns": 3,
  "rateOfFire": "1 per 3 turns",
  "firingOptions": [
    {
      "turns": 3,
      "shots": 1,
      "damageDice": {
        "count": 3,
        "sides": 10,
        "bonus": 4,
        "perHex": -1,
        "rangeHexesPerStep": 2
      }
    }
  ],
  "source": {
    "publication": "Centauri Ventrus Light Cruiser — Variants-6",
    "revision": "Version 1: 2E/V6",
    "page": 1,
    "archiveMember": "Variants-6/centauri ventrus lt cruiser.pdf",
    "sha256": "225d4095e6d072b93d440f23698418667789d463e2516f503fec6c49a76237b0",
    "reference": "Weapon Data; 2E Rules Compendium PDF p79; Kitchen Sink §8.4.1.3 p92"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "blockedBy": [
      "damage loss per two hexes, including range rounding and display"
    ]
  }
};
export const behaviours=[];
export const modeOverrides={};
