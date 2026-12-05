// Source-reviewed staged weapon card. Do not promote before the special rule is implemented.
export default {
  "id": "molecular-disruptor",
  "name": "Molecular Disruptor",
  "class": "Molecular",
  "modes": [
    "Raking"
  ],
  "powerRequired": 6,
  "maximumRange": null,
  "damage": "2d10+30",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    4,
    2,
    -4
  ],
  "intercept": null,
  "armingTurns": 4,
  "rateOfFire": "1 per 4 turns",
  "firingOptions": [
    {
      "turns": 4,
      "shots": 1,
      "damageDice": {
        "count": 2,
        "sides": 10,
        "bonus": 30,
        "perHex": 0
      }
    }
  ],
  "specialRules": {
    "structureArmourReduction": {
      "amount": 1,
      "per": "successful-hit",
      "target": "ship-facing-structure",
      "timing": "critical-hit-step",
      "permanent": true,
      "requiresDamageToStructure": false,
      "minimumArmour": 0,
      "excludesAdvancedArmour": true
    }
  },
  "source": {
    "publication": "Agents of Gaming, Ships of the Fleet — Minbari Tigara Attack Cruiser SCS",
    "revision": "Version 2: 2E/SF",
    "page": 1,
    "archiveMember": "Minbari/Ships of the Fleet/minbari tigara attack cruiser.pdf",
    "sha256": "c46a399eb6486a9e789168c204b239cd00d1f730048b0f21b92a56956ce81115",
    "reference": "Weapon Data; Second Edition Rules Compendium PDF p83, Molecular Disruptor; Kitchen Sink p98 §8.5.2; Advanced Armor rule (Kitchen Sink)",
    "printedModes": [
      "Raking",
      "Piercing"
    ],
    "rulesTextModes": [
      "Raking"
    ],
    "modeDiscrepancy": "Tigara card prints R, P; both rules descriptions list Raking only. Retain both readings and do not enable Piercing without an explicit rules decision."
  },
  "verification": {
    "sourceReviewed": true,
    "registeredForShipFire": false,
    "readyForCombat": false,
    "blockedBy": [
      "delayed-facing-structure-armour-reduction",
      "firing-mode-source-discrepancy"
    ],
    "notes": "Special rules are descriptive source data, not executable behaviour. No Plasma Stream armour erosion substitution."
  }
};
export const behaviours=[];
export const modeOverrides={rakingVolleySize:10};
