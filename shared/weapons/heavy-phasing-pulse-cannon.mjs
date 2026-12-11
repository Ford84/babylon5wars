export default {
  "id": "heavy-phasing-pulse-cannon",
  "technologyOrigin": "first-one",
  "name": "Heavy Phasing Pulse Cannon",
  "class": "Molecular",
  "modes": [
    "Pulse"
  ],
  "powerRequired": 5,
  "maximumRange": null,
  "damage": "18 damage, 1d5 pulses; maximum 6 pulses",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 2,
  "fireControl": [
    6,
    4,
    2
  ],
  "intercept": -2,
  "armingTurns": 3,
  "rateOfFire": "1 per 3 turns",
  "maximumPulses": 6,
  "groupingRange": 3,
  "firingOptions": [
    {
      "turns": 3,
      "shots": 1,
      "pulse": {
        "damagePerPulse": 18,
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
    "publication": "Agents of Gaming — Ships of the Fleet, Shadow Destroyer",
    "revision": "Version 2: 2E/SF",
    "page": 1,
    "archiveMember": "Shadows/Ships of the Fleet/shadow destroyer.pdf",
    "sha256": "a83a192f6993ce7c4df4f7f8ea53ece66148e6707967adbf222828e427ed71d4",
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
