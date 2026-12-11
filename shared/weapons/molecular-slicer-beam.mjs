export default {
  "id": "molecular-slicer-beam",
  "name": "Molecular Slicer Beam",
  "class": "Molecular",
  "modes": [
    "Raking"
  ],
  "powerRequired": 12,
  "maximumRange": null,
  "damage": "8D10+12 / 12D10+24 / 16D10+36",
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
        "Raking"
      ]
    },
    {
      "turns": 2,
      "shots": 1,
      "damageDice": {
        "count": 12,
        "sides": 10,
        "bonus": 24,
        "perHex": 0
      },
      "allowedModes": [
        "Raking"
      ]
    },
    {
      "turns": 3,
      "shots": 1,
      "damageDice": {
        "count": 16,
        "sides": 10,
        "bonus": 36,
        "perHex": 0
      },
      "allowedModes": [
        "Raking"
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
      "Full defensive allocation integration and source hull acceptance"
    ]
  }
};
export const behaviours=["variable-charge"];
export const modeOverrides={"rakingVolleySize":15,"armourMode":"ignore","interceptable":false};
