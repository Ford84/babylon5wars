// Source-reviewed weapon card; runtime uses deferred structure armour reduction.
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
    "modeDiscrepancy": "Tigara card prints R, P; both rules descriptions specify Raking. Project decision: follow the rulebooks and treat Piercing as an SCS error."
  },
  "verification": {
    "sourceReviewed": true,
    "registeredForShipFire": true,
    "readyForCombat": false,
    "blockedBy": [],
    "notes": "Deferred facing structure armour reduction is implemented; hull activation and battle acceptance remain separate."
  }
};
export const behaviours=['deferred-structure-armour-reduction'];
export const modeOverrides={rakingVolleySize:10};
