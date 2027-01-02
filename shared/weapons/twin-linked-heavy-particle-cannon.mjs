// Custom linked variant. Staged until linked raking is supported in ship fire.
export default {
  "id": "twin-linked-heavy-particle-cannon",
  "name": "Twin-linked Heavy Particle Cannon",
  "class": "Particle",
  "modes": [
    "Raking"
  ],
  "powerRequired": 18,
  "maximumRange": null,
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 3,
  "fireControl": [
    6,
    4,
    0
  ],
  "intercept": null,
  "armingTurns": 6,
  "firingOptions": [
    {
      "turns": 6,
      "shots": 1,
      "damageDice": {
        "count": 6,
        "sides": 10,
        "bonus": 60,
        "perHex": 0
      }
    }
  ],
  "behaviours": [],
  "source": {
    "publication": "Custom linked variant of EA Heavy Orbital Satellites — Ships of the Fleet, Version 2: 2E/SF",
    "reference": "Heavy Particle Cannon source card and 2E Rules Compendium, Linked Mode. Power is doubled for two guns. This is a custom profile.",
    "baseWeaponId": "heavy-particle-cannon"
  },
  "damageDice": {
    "count": 6,
    "sides": 10,
    "bonus": 60,
    "perHex": 0
  },
  "damage": "2 x (6d10+60)",
  "rateOfFire": "1 per 6 turn(s)",
  "behaviour": {
    "armourMode": "normal",
    "rakingVolleySize": 10
  },
  "linkedGuns": 2,
  "linkedFire": {
    "hitRolls": 1,
    "sharedLocation": true,
    "separateVolleys": true,
    "baseMode": "Raking"
  },
  "artwork": {
    "iconId": "twin-linked-heavy-particle-cannon-icon",
    "cardId": "custom-card-twin-linked-heavy-particle-cannon"
  },
  "verification": {
    "sourceReviewed": true,
    "registeredForShipFire": false,
    "readyForCombat": false,
    "note": "Custom profile. Linked raking resolution requires implementation and tests before ship fire."
  }
};
export const behaviours=[];
export const modeOverrides={rakingVolleySize:10};
