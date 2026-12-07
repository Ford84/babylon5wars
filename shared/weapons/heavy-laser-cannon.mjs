// Official AoG Narn source card; ship activation is separate.
export default {
  "id": "heavy-laser-cannon",
  "name": "Heavy Laser Cannon",
  "class": "Laser",
  "modes": [
    "Raking",
    "Sustained"
  ],
  "powerRequired": 6,
  "maximumRange": null,
  "damage": "4d10+20",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 3,
  "fireControl": [
    3,
    2,
    -4
  ],
  "intercept": null,
  "armingTurns": 4,
  "rateOfFire": "1 per 4 turns",
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Narn (official)/Ships of the Fleet/narn bin'tak dreadnought.pdf",
    "sha256": "5a809173fc65e2f625930dd0abbf4a7784dc6eb391d5e9bfcfd4e40ceb9edfe3",
    "reference": "Weapon Data; Compendium Heavy Laser Cannon and Sustained Mode"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  },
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
  ],
  "sustainedTurns": 2
};
export const behaviours=[];
export const modeOverrides={"rakingVolleySize":10};
