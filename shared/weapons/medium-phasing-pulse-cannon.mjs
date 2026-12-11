export default {
  "id": "medium-phasing-pulse-cannon",
  "technologyOrigin": "first-one",
  "name": "Medium Phasing Pulse Cannon",
  "class": "Molecular",
  "modes": [
    "Pulse"
  ],
  "powerRequired": 4,
  "maximumRange": null,
  "damage": "13 damage, 1d5 pulses; maximum 6 pulses",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    6,
    4,
    2
  ],
  "intercept": -3,
  "armingTurns": 2,
  "rateOfFire": "1 per 2 turns",
  "maximumPulses": 6,
  "groupingRange": 3,
  "firingOptions": [
    {
      "turns": 2,
      "shots": 1,
      "pulse": {
        "damagePerPulse": 13,
        "baseDice": {
          "count": 1,
          "sides": 5
        },
        "maximumPulses": 6,
        "volleyCountBonus": true
      }
    }
  ],
  "specialRules": {
    "phasingPulse": true
  },
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet, Shadow Scout",
    "revision": "Version 2: 2E/SF",
    "page": 1,
    "archiveMember": "Shadows/Ships of the Fleet/shadow scout.pdf",
    "sha256": "599b327c64603e82e6d03cfd5e0229dc753e7cb8ddee90fee2da3ebe4d62b94a",
    "reference": "Weapon Data; Second Edition Rules Compendium PDF pp85–86"
  },
  "verification": {
    "sourceReviewed": true,
    "registeredForShipFire": false,
    "readyForCombat": false,
    "blockedBy": [],
    "notes": "Source card registered on disabled Shadow development branch; integrated gate and source hull battle acceptance outstanding."
  }
};
export const behaviours=[];
export const modeOverrides={};
