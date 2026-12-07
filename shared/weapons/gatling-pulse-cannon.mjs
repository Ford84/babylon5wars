// Source-reviewed fighter-only weapon; do not treat as a ship Pulse mode.
export default {
  "id": "gatling-pulse-cannon",
  "name": "Gatling Pulse Cannon",
  "class": "Particle",
  "weaponClass": "particle",
  "damage": "2d6+6",
  "damageMode": "standard",
  "rangePenaltyPerHex": -2,
  "fireControl": null,
  "rechargeTurns": 1,
  "rateOfFire": "once per turn",
  "interceptable": true,
  "interceptRating": -2,
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "3: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth thunderbolt.pdf",
    "sha256": "ce55f98d43368b85898267e1f134bb5aa966c18cf024547241719a857dcf0773",
    "reference": "Weapon Data; Kitchen Sink §8.2.18 (Standard damage); printed interception rating −2"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  }
};
export const behaviours=[];
export const modeOverrides={};
