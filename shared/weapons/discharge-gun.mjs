// Printed single-prong / unboosted baseline. All combat requires server-minted modern profile.
export default {
  "id": "discharge-gun",
  "technologyOrigin": "first-one",
  "name": "Discharge Gun",
  "class": "Electromagnetic",
  "mode": "Raking",
  "modes": [
    "Raking"
  ],
  "powerRequired": 2,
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
  "damage": "2d10+2",
  "damageDice": {
    "count": 2,
    "sides": 10,
    "bonus": 2,
    "perHex": 0
  },
  "firingOptions": [
    {
      "turns": 1,
      "shots": 4,
      "damageDice": {
        "count": 2,
        "sides": 10,
        "bonus": 2,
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
export const modeOverrides={"rakingVolleySize":10};
