// Source-reviewed weapon; promote only after acceptance of Flash integration.
export default {
  "id": "antimatter-converter",
  "name": "Antimatter Converter",
  "class": "Antimatter",
  "modes": [
    "Flash"
  ],
  "powerRequired": 5,
  "maximumRange": null,
  "damage": "(4 × X) + 2",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    4,
    4,
    -6
  ],
  "intercept": null,
  "armingTurns": 3,
  "rateOfFire": "1 per 3 turns",
  "firingOptions": [
    {
      "turns": 3,
      "shots": 1,
      "accuracyDamage": {
        "multiplier": 4,
        "bonus": 2,
        "maximumX": null
      }
    }
  ],
  "specialRules": {
    "flashCollateral": true,
    "accuracyDamage": true
  },
  "source": {
    "publication": "Agents of Gaming, Ships of the Fleet — Minbari Tigara Attack Cruiser SCS",
    "revision": "Version 2: 2E/SF",
    "page": 1,
    "archiveMember": "Minbari/Ships of the Fleet/minbari tigara attack cruiser.pdf",
    "sha256": "c46a399eb6486a9e789168c204b239cd00d1f730048b0f21b92a56956ce81115",
    "reference": "Weapon Data; Kitchen Sink §§5.6.5, 7.4.4, 8.9, 8.9.1; Rules Compendium Flash Mode and Antimatter Weapons"
  },
  "verification": {
    "sourceReviewed": true,
    "registeredForShipFire": false,
    "readyForCombat": false,
    "blockedBy": [
      "flash-guided-and-browser-acceptance"
    ],
    "notes": "Runtime implementation under review; no hull may be activated on this staged record."
  }
};
export const behaviours=['accuracy-damage'];
export const modeOverrides={};
