// Official AoG Narn source card; ship activation is separate.
export default {
  "id": "medium-pulse-cannon",
  "name": "Medium Pulse Cannon",
  "class": "Particle",
  "modes": [
    "Pulse"
  ],
  "powerRequired": 3,
  "maximumRange": null,
  "damage": "10 damage, 1d5 pulses; maximum 6 pulses",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    4,
    3,
    1
  ],
  "intercept": -2,
  "armingTurns": 2,
  "rateOfFire": "1 per 2 turns",
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Narn (official)/Ships of the Fleet/narn g'sten war cruiser.pdf",
    "sha256": "a08b6ae1db62ff454037476850a480f6da63e8df769b06a327daa4898aba6a08",
    "reference": "Weapon Data; Compendium Pulse Mode"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  },
  "maximumPulses": 6,
  "groupingRange": 4,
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
};
export const behaviours=[];
export const modeOverrides={};
