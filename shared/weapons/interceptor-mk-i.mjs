// Original Earth Alliance SCS weapon card; see source metadata.
export default {
  "id": "interceptor-mk-i",
  "name": "Interceptor Mk-I",
  "class": "Particle",
  "modes": [
    "Standard"
  ],
  "powerRequired": 1,
  "maximumRange": null,
  "damage": "1d10+5",
  "rangePenaltyPerHex": -2,
  "rangeHexesPerStep": 1,
  "fireControl": [
    null,
    null,
    6
  ],
  "intercept": -3,
  "armingTurns": 1,
  "rateOfFire": "1 per turn",
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth artemis heavy frigate.pdf",
    "sha256": "b40663c8448bd205989c691083310f125783240f59ddedcc93abea6eec340326",
    "reference": "Weapon Data; Compendium PDF p73, Interceptor"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Stage 3 candidate: shared mode lifecycle, public energy-web state and source-reviewed offensive card; hull integration verification required"
  },
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1,
      "damageDice": {
        "count": 1,
        "sides": 10,
        "bonus": 5,
        "perHex": 0
      }
    }
  ]
};
export const behaviours=[];
export const modeOverrides={};
