export default {
  "id": "vortex-disruptor",
  "name": "Vortex Disruptor",
  "class": "Electromagnetic",
  "modes": [
    "Special"
  ],
  "powerRequired": 8,
  "maximumRange": null,
  "damage": "Destroys jump point; no ship damage roll",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    0,
    0,
    0
  ],
  "intercept": null,
  "armingTurns": 3,
  "rateOfFire": "1 per 3 turns",
  "firingOptions": [
    {
      "turns": 3,
      "shots": 1
    }
  ],
  "specialRules": {
    "jumpPointTargetOnly": true,
    "rulebookBaseHit": 20,
    "printedCardBaseHit": 24
  },
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet, Shadow Cruiser",
    "revision": "Version 2: 2E/SF",
    "page": 1,
    "archiveMember": "Shadows/Ships of the Fleet/shadow cruiser.pdf",
    "sha256": "86ae9bec7c12802ec61aeeb85f0ace54634d14ed764f0664db3c966b46649343",
    "reference": "Weapon Data; Compendium PDF pp84–86"
  },
  "verification": {
    "sourceReviewed": true,
    "registeredForShipFire": false,
    "readyForCombat": false,
    "blockedBy": [
      "Dedicated jump-point target and transit integration; base hit discrepancy"
    ]
  }
};
export const behaviours=[];
export const modeOverrides={};
