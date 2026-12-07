// Original Poseidon SCS, v2 2E/SF p1.
export default {
  "id": "heavy-interceptor-battery",
  "name": "Heavy Interceptor Battery",
  "class": "Particle",
  "modes": [
    "Standard"
  ],
  "powerRequired": 3,
  "maximumRange": null,
  "damage": "2d10+6",
  "rangePenaltyPerHex": -2,
  "rangeHexesPerStep": 1,
  "fireControl": [
    null,
    null,
    10
  ],
  "intercept": -4,
  "armingTurns": 1,
  "rateOfFire": "1 per turn",
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth poseidon.pdf",
    "sha256": "4d43134e4f96795a2cb83f08386071b874b1f201419d60cfb23e2e4baf480edd",
    "reference": "Poseidon Alpha weapon data; Compendium PDF p73; Atlas of EA Wars printed p16"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Existing immediate mode-switch adapter; candidate pending real hull acceptance"
  },
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1,
      "damageDice": {
        "count": 2,
        "sides": 10,
        "bonus": 6,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={};
