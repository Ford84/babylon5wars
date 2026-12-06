// Official AoG Narn source card; ship activation is separate.
export default {
  "id": "heavy-plasma-cannon",
  "name": "Heavy Plasma Cannon",
  "class": "Plasma",
  "modes": [
    "Standard"
  ],
  "powerRequired": 5,
  "maximumRange": null,
  "damage": "4d10+8 (-1 per 2 hexes)",
  "rangePenaltyPerHex": -2,
  "rangeHexesPerStep": 3,
  "fireControl": [
    3,
    1,
    -5
  ],
  "intercept": null,
  "armingTurns": 3,
  "rateOfFire": "1 per 3 turns",
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Narn (official)/Ships of the Fleet/narn rothan plasma destroyer.pdf",
    "sha256": "9c56a81273e1ec919f84b6eb03bbe18a264e8b9b3e418ab2bd795b04a3244846",
    "reference": "Weapon Data; Compendium Plasma Cannons"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  },
  "firingOptions": [
    {
      "turns": 3,
      "shots": 1,
      "damageDice": {
        "count": 4,
        "sides": 10,
        "bonus": 8,
        "perHex": -1,
        "rangeHexesPerStep": 2,
        "rangeRounding": "ceil"
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={};
