export default {
  "id": "discharge-cannon",
  "technologyOrigin": "first-one",
  "name": "Discharge Cannon",
  "class": "Electromagnetic",
  "mode": "Raking",
  "modes": [
    "Raking"
  ],
  "powerRequired": 5,
  "maximumRange": null,
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 2,
  "fireControl": [
    2,
    3,
    4
  ],
  "intercept": -2,
  "armingTurns": 1,
  "vorlonDynamicOnly": true,
  "source": {
    "publication": "Agents of Gaming Wars of the Ancients",
    "revision": "Version 1: 2E/WA",
    "reference": "Original SCS p1; Kitchen Sink 8.6.5.1, 8.6.6.2\u20133"
  },
  "verification": {
    "sourceReviewed": true,
    "registeredForShipFire": false,
    "readyForCombat": false
  },
  "damage": "4d10+5",
  "damageDice": {
    "count": 4,
    "sides": 10,
    "bonus": 5,
    "perHex": 0
  },
  "firingOptions": [
    {
      "turns": 1,
      "shots": 4,
      "damageDice": {
        "count": 4,
        "sides": 10,
        "bonus": 5,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={"rakingVolleySize": 10};
