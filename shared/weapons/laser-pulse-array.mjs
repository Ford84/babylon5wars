export default {
  "id": "laser-pulse-array",
  "name": "Laser/Pulse Array",
  "class": "Laser",
  "modes": [
    "Raking",
    "Pulse"
  ],
  "powerRequired": 5,
  "maximumRange": null,
  "damage": "3d10+12 (Laser) / 10 damage, 1d5 pulses; maximum 6 pulses (Pulse)",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 2,
  "fireControl": [
    3,
    2,
    -3
  ],
  "intercept": -2,
  "armingTurns": 3,
  "rateOfFire": "1 per 3 or 2 turns, by next mode",
  "maximumPulses": 6,
  "groupingRange": 4,
  "firingOptions": [
    {
      "turns": 3,
      "shots": 1,
      "damageDice": {
        "count": 3,
        "sides": 10,
        "bonus": 12,
        "perHex": 0
      }
    },
    {
      "turns": 2,
      "shots": 1,
      "pulse": {
        "damagePerPulse": 10,
        "baseDice": {
          "count": 1,
          "sides": 5
        },
        "maximumPulses": 6,
        "volleyCountBonus": true
      }
    }
  ],
  "modeProfiles": {
    "Raking": {
      "class": "Laser",
      "modes": [
        "Raking"
      ],
      "armingTurns": 3,
      "rateOfFire": "1 per 3 turns",
      "damage": "3d10+12",
      "rangeHexesPerStep": 2,
      "fireControl": [
        3,
        2,
        -3
      ],
      "intercept": null,
      "firingOptions": [
        {
          "turns": 3,
          "shots": 1,
          "damageDice": {
            "count": 3,
            "sides": 10,
            "bonus": 12,
            "perHex": 0
          }
        }
      ]
    },
    "Pulse": {
      "class": "Particle",
      "modes": [
        "Pulse"
      ],
      "armingTurns": 2,
      "rateOfFire": "1 per 2 turns",
      "damage": "10 damage, 1d5 pulses; maximum 6 pulses",
      "rangeHexesPerStep": 1,
      "fireControl": [
        4,
        3,
        1
      ],
      "intercept": -2,
      "firingOptions": [
        {
          "turns": 2,
          "shots": 1,
          "pulse": {
            "damagePerPulse": 10,
            "baseDice": {
              "count": 1,
              "sides": 5
            },
            "maximumPulses": 6,
            "volleyCountBonus": true
          }
        }
      ]
    }
  },
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "3: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth nova.pdf",
    "sha256": "d215f237e0a582829694b2155359d6af87e51d6579cd16ad3f1fd052f51cbdf4",
    "reference": "Original weapon data; Compendium printed pp76–77, firing mode and next-shot interval"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "One physical weapon; mode-specific profile and shared arming history; ship acceptance separate"
  }
};
export const behaviours=[];
export const modeOverrides={rakingVolleySize:10};
