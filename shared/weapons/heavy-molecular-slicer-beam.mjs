export default {
  "id": "heavy-molecular-slicer-beam",
  "name": "Heavy Molecular Slicer Beam",
  "class": "Molecular",
  "modes": [
    "Raking",
    "Piercing"
  ],
  "powerRequired": 16,
  "maximumRange": null,
  "damage": "8D10+12 / 16D10+24 / 24D10+36",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 3,
  "fireControl": [
    8,
    6,
    4
  ],
  "intercept": -2,
  "armingTurns": 1,
  "rateOfFire": "1 per turn; charge up to 3 turns",
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1,
      "damageDice": {
        "count": 8,
        "sides": 10,
        "bonus": 12,
        "perHex": 0
      },
      "allowedModes": [
        "Raking",
        "Piercing"
      ]
    },
    {
      "turns": 2,
      "shots": 1,
      "damageDice": {
        "count": 16,
        "sides": 10,
        "bonus": 24,
        "perHex": 0
      },
      "allowedModes": [
        "Raking",
        "Piercing"
      ]
    },
    {
      "turns": 3,
      "shots": 1,
      "damageDice": {
        "count": 24,
        "sides": 10,
        "bonus": 36,
        "perHex": 0
      },
      "allowedModes": [
        "Piercing"
      ],
      "piercingStandard": true,
      "fireControl": [
        4,
        2,
        0
      ]
    }
  ],
  "specialRules": {
    "divisibleSlicer": true,
    "ignoresPermanentArmour": true,
    "attackerSelectsFighter": true,
    "nonInterceptable": true,
    "defensiveAllocation": true
  },
  "source": {
    "publication": "Agents of Gaming — Wars of the Ancients, Shadow Battle Cruiser",
    "revision": "Version 1: 2E/WA",
    "page": 1,
    "archiveMember": "Shadows/Wars of the Ancients/shadow battlecruiser.pdf",
    "sha256": "da3fd6e96157a08b18e1712ca15e34c6d7a2ab40b88ea9306355842896f1e4aa",
    "reference": "Weapon Data; Wars of the Ancients printed p59 explicitly permits single-turn Piercing; original Battle Cruiser card lists Raking only. Staged profile follows the book."
  },
  "verification": {
    "sourceReviewed": true,
    "registeredForShipFire": false,
    "readyForCombat": false,
    "blockedBy": [
      "Piercing (Standard) and charge-specific FC/EW integration; source discrepancy review"
    ]
  }
};
export const behaviours=["variable-charge"];
export const modeOverrides={"rakingVolleySize":15,"armourMode":"ignore","interceptable":false};
