// Official AoG Narn source card; ship activation is separate.
export default {
  "id": "mag-gun",
  "name": "Mag Gun",
  "class": "Plasma",
  "modes": [
    "Flash"
  ],
  "powerRequired": 8,
  "maximumRange": null,
  "damage": "8d10+10",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    6,
    2,
    null
  ],
  "intercept": null,
  "armingTurns": 3,
  "rateOfFire": "1 per 3 turns",
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Narn (official)/Ships of the Fleet/narn bin'tak dreadnought.pdf",
    "sha256": "5a809173fc65e2f625930dd0abbf4a7784dc6eb391d5e9bfcfd4e40ceb9edfe3",
    "reference": "Weapon Data; Compendium Mag Gun, Flash Mode"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Source-reviewed runtime adapter; actual hull import and focused integration checks"
  },
  "firingOptions": [
    {
      "turns": 3,
      "shots": 1,
      "damageDice": {
        "count": 8,
        "sides": 10,
        "bonus": 10,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={};
