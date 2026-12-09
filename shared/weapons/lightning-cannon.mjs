// Printed single-prong / unboosted baseline. All combat requires server-minted modern profile.
export default {
  "id": "lightning-cannon",
  "technologyOrigin": "first-one",
  "name": "Lightning Cannon",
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
    5,
    5,
    8
  ],
  "intercept": -4,
  "armingTurns": 1,
  "damage": "1d10+8",
  "damageDice": {
    "count": 1,
    "sides": 10,
    "bonus": 8,
    "perHex": 0
  },
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1,
      "damageDice": {
        "count": 1,
        "sides": 10,
        "bonus": 8,
        "perHex": 0
      }
    }
  ],
  "vorlonDynamicOnly": true,
  "source": {
    "publication": "Agents of Gaming Ships of the Fleet",
    "revision": "Version 2: 2E/SF",
    "reference": "Vorlon Battle Destroyer SCS p.1; Rules Compendium PDF pp89–90"
  },
  "verification": {
    "sourceReviewed": true,
    "registeredForShipFire": false,
    "readyForCombat": false
  }
};
export const behaviours=[];
export const modeOverrides={};
