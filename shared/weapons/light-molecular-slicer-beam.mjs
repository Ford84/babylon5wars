export default {
  "id": "light-molecular-slicer-beam",
  "technologyOrigin": "first-one",
  "name": "Light Molecular Slicer Beam",
  "class": "Molecular",
  "modes": [
    "Raking"
  ],
  "powerRequired": 10,
  "maximumRange": null,
  "damage": "4D10+4 / 6D10+6 / 8D10+8",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 3,
  "fireControl": [
    6,
    4,
    2
  ],
  "intercept": null,
  "armingTurns": 1,
  "rateOfFire": "1 per turn; charge up to 3 turns",
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1,
      "damageDice": {
        "count": 4,
        "sides": 10,
        "bonus": 4,
        "perHex": 0
      }
    },
    {
      "turns": 2,
      "shots": 1,
      "damageDice": {
        "count": 6,
        "sides": 10,
        "bonus": 6,
        "perHex": 0
      }
    },
    {
      "turns": 3,
      "shots": 1,
      "damageDice": {
        "count": 8,
        "sides": 10,
        "bonus": 8,
        "perHex": 0
      }
    }
  ],
  "specialRules": {
    "divisibleSlicer": true,
    "ignoresPermanentArmour": true,
    "attackerSelectsFighter": true,
    "nonInterceptable": true
  },
  "source": {
    "publication": "Agents of Gaming, Wars of the Ancients — Shadow Patrol Cruiser",
    "revision": "Version 1: 2E/WA",
    "page": 1,
    "archiveMember": "Shadows/Wars of the Ancients/shadow patrol cruiser.pdf",
    "sha256": "ddd2cee843250f9122eec15be5f889624855ccbd0c28e3246f083cac7e2729b1",
    "reference": "Compendium PDF pp84–85; Shadow Strike Destroyer Version 4: 2E/V4 confirms card"
  },
  "verification": {
    "sourceReviewed": true,
    "registeredForShipFire": false,
    "readyForCombat": false,
    "blockedBy": [],
    "notes": "Core weapon adapters implemented on disabled Shadow development branch; consolidated merge gate and source hull battle acceptance outstanding."
  }
};
export const behaviours=['variable-charge'];
export const modeOverrides={rakingVolleySize:10,armourMode:'ignore',interceptable:false};
