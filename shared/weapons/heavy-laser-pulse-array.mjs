export default {
  "id": "heavy-laser-pulse-array",
  "name": "Heavy Laser/Pulse Array",
  "class": "Laser",
  "modes": [
    "Raking",
    "Sustained",
    "Pulse"
  ],
  "powerRequired": 6,
  "maximumRange": null,
  "damage": "4d10+20 (Laser) / 15 damage, 1d5 pulses; maximum 6 pulses (Pulse)",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 3,
  "fireControl": [
    3,
    2,
    -4
  ],
  "intercept": -1,
  "armingTurns": 4,
  "rateOfFire": "1 per 4 or 3 turns, by next mode",
  "maximumPulses": 6,
  "groupingRange": 4,
  "firingOptions": [
    {
      "turns": 4,
      "shots": 1,
      "damageDice": {
        "count": 4,
        "sides": 10,
        "bonus": 20,
        "perHex": 0
      }
    },
    {
      "turns": 3,
      "shots": 1,
      "pulse": {
        "damagePerPulse": 15,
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
        "Raking",
        "Sustained"
      ],
      "armingTurns": 4,
      "rateOfFire": "1 per 4 turns",
      "damage": "4d10+20",
      "rangeHexesPerStep": 3,
      "fireControl": [
        3,
        2,
        -4
      ],
      "intercept": null,
      "firingOptions": [
        {
          "turns": 4,
          "shots": 1,
          "damageDice": {
            "count": 4,
            "sides": 10,
            "bonus": 20,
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
      "armingTurns": 3,
      "rateOfFire": "1 per 3 turns",
      "damage": "15 damage, 1d5 pulses; maximum 6 pulses",
      "rangeHexesPerStep": 2,
      "fireControl": [
        4,
        3,
        -1
      ],
      "intercept": -1,
      "firingOptions": [
        {
          "turns": 3,
          "shots": 1,
          "pulse": {
            "damagePerPulse": 15,
            "baseDice": {
              "count": 1,
              "sides": 5
            },
            "maximumPulses": 6,
            "volleyCountBonus": true
          }
        }
      ]
    },
    "Sustained": {
      "class": "Laser",
      "modes": [
        "Raking",
        "Sustained"
      ],
      "armingTurns": 4,
      "rateOfFire": "1 per 4 turns",
      "damage": "4d10+20",
      "rangeHexesPerStep": 3,
      "fireControl": [
        3,
        2,
        -4
      ],
      "intercept": null,
      "firingOptions": [
        {
          "turns": 4,
          "shots": 1,
          "damageDice": {
            "count": 4,
            "sides": 10,
            "bonus": 20,
            "perHex": 0
          }
        }
      ]
    }
  },
  "sustainedTurns": 2,
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth omega command destroyer.pdf",
    "sha256": "e10007d9f4ea987dfb554127e16b5d6d9402b4649d759984321e699766685aa1",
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
