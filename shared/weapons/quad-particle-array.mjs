export default {
  "id": "quad-particle-array",
  "name": "Quad Particle Array",
  "class": "Particle",
  "modes": [
    "Standard"
  ],
  "powerRequired": 4,
  "maximumRange": null,
  "damage": "1d10+6",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    4,
    4,
    4
  ],
  "intercept": -2,
  "armingTurns": 1,
  "rateOfFire": "4 per turn",
  "firingOptions": [
    {
      "turns": 1,
      "shots": 4,
      "damageDice": {
        "count": 1,
        "sides": 10,
        "bonus": 6,
        "perHex": 0
      }
    }
  ],
  "source": {
    "publication": "Agents of Gaming — Variants 4, Upgraded Orion Starbase",
    "revision": "3: 2E/V4",
    "page": 1,
    "archiveMember": "Variants-4/earth orion-upgraded starbase.pdf",
    "sha256": "2b15ccbab213187fc778829d5ceb0dadc5016cc4d3ff69472d1111b52c73e471",
    "reference": "SCS Quad Particle Beam; 2E Compendium printed p71, Quad Particle Array"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Four independent SPBs; no Abbai overheat or shared-target restriction. Base hull acceptance separate."
  }
};
export const behaviours=['quad-particle-array'];
export const modeOverrides={};
