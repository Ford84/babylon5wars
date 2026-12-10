export default {
  "id": "discharge-pulsar",
  "technologyOrigin": "first-one",
  "name": "Discharge Pulsar",
  "class": "Electromagnetic",
  "mode": "Pulse",
  "modes": [
    "Pulse"
  ],
  "powerRequired": 4,
  "maximumRange": null,
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 2,
  "fireControl": [
    2,
    3,
    5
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
  "damage": "12 damage per pulse; 1d3 pulses, max 4",
  "maximumPulses": 4,
  "groupingRange": 3,
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1,
      "pulse": {
        "damagePerPulse": 12,
        "baseDice": {
          "count": 1,
          "sides": 3
        },
        "maximumPulses": 4,
        "volleyCountBonus": true
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={};
