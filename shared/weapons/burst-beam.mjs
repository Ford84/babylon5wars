// Official AoG source card. Dedicated zero-damage Special resolution.
export default {
  "id": "burst-beam",
  "name": "Burst Beam",
  "class": "Electromagnetic",
  "modes": [
    "Special"
  ],
  "powerRequired": 3,
  "armingTurns": 1,
  "maximumRange": null,
  "rangePenaltyPerHex": -2,
  "fireControl": [
    2,
    2,
    4
  ],
  "intercept": null,
  "damage": "None",
  "rateOfFire": "1 per turn",
  "firingOptions": [{"turns":1,"shots":1}],
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Narn (official)/Ships of the Fleet/narn thentus frigate.pdf",
    "sha256": "7339d5e61388613b3ba01d1fdb5a33bbc1c388fc0f6c7b373f4fcf2f8600c6ba",
    "reference": "SCS Standard; Compendium Electro-Burst Beam Special, pp87–88"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Source-reviewed guided Special replay; focused Thentus integration checks"
  }
};
export const behaviours=[];
export const modeOverrides={};
