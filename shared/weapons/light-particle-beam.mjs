// Source-reviewed weapon definition. Uses existing conventional fire rules; hull activation is separate.
export default {
  "id": "light-particle-beam",
  "name": "Light Particle Beam",
  "class": "Particle",
  "modes": [
    "Standard"
  ],
  "powerRequired": 1,
  "maximumRange": null,
  "damage": "1d10+4",
  "rangePenaltyPerHex": -2,
  "rangeHexesPerStep": 1,
  "fireControl": [
    3,
    3,
    3
  ],
  "intercept": -2,
  "armingTurns": 1,
  "rateOfFire": "1 per turn",
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1,
      "damageDice": {
        "count": 1,
        "sides": 10,
        "bonus": 4,
        "perHex": 0
      }
    }
  ],
  "source": {
    "publication": "Centauri Kendari Fleet Scout — Wars of the Centauri Republic",
    "revision": "Version 3: 2E/WCR",
    "page": 1,
    "archiveMember": "Wars of the Centauri Republic/centauri kendari fleet scout.pdf",
    "sha256": "6ba980b4470bb747b6fc2e05cb3680c43fb3cba4f30e6757061005ed19009451",
    "reference": "Weapon Data (also Ventrus v1 2E/V6 p1); Kitchen Sink §8.2.1.2 p72"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  }
};
export const behaviours=[];
export const modeOverrides={};
