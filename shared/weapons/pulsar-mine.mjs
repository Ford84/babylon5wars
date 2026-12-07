// Official AoG source card. Automatic craft-movement weapon, never available for conventional fire.
export default {
  "id": "pulsar-mine",
  "name": "Pulsar Mine",
  "class": "Particle",
  "modes": [
    "Standard"
  ],
  "powerRequired": 4,
  "armingTurns": 1,
  "maximumRange": 2,
  "fixedDamage": 8,
  "rangePenaltyPerHex": 0,
  "fireControl": [
    null,
    null,
    4
  ],
  "intercept": null,
  "damage": "8",
  "rateOfFire": "1 per turn",
  "firingOptions": [{"turns":1,"shots":1}],
  "maxTargetsPerTurn": 18,
  "movementOnly": true,
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Narn (official)/Ships of the Fleet/narn g'karith patrol cruiser.pdf",
    "sha256": "8398e611dbc858141b0e77a0a41f1562df907221ed038f14ac565026f4561bd4",
    "reference": "SCS Pulse (Special); Compendium Standard, pp74–75"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Source-reviewed automatic craft movement adapter; focused GKarith integration checks"
  }
};
export const behaviours=[];
export const modeOverrides={};
