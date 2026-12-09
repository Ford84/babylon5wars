export default {
  "id": "lightning-gun",
  "technologyOrigin": "first-one",
  "name": "Lightning Gun",
  "class": "Electromagnetic",
  "mode": "Standard",
  "modes": [
    "Standard"
  ],
  "powerRequired": 1,
  "maximumRange": null,
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    4,
    4,
    7
  ],
  "intercept": -4,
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
  "damage": "1d5+8",
  "damageDice": {
    "count": 1,
    "sides": 5,
    "bonus": 8,
    "perHex": 0
  },
  "firingOptions": [
    {
      "turns": 1,
      "shots": 2,
      "damageDice": {
        "count": 1,
        "sides": 5,
        "bonus": 8,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={};
