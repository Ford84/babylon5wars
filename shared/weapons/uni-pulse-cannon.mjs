// Source-reviewed fighter-only weapon; do not treat as a ship Pulse mode.
export default {
  "id": "uni-pulse-cannon",
  "name": "Uni-Pulse Cannon",
  "class": "Particle",
  "weaponClass": "particle",
  "damage": "1d6+4",
  "damageMode": "standard",
  "rangePenaltyPerHex": -2,
  "fireControl": null,
  "rechargeTurns": 1,
  "rateOfFire": "once per turn",
  "interceptable": true,
  "interceptRating": -1,
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "3: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth starfury.pdf",
    "sha256": "7d67a8d3b00c0691122c6fca069358f9cacf824965a8227d6c0e8839f094713b",
    "reference": "Weapon Data; Rules Compendium PDF p75 (Standard damage); generic fighter interception rating −1 per gun"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": true
  }
};
export const behaviours=[];
export const modeOverrides={};
