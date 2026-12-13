// Source-reviewed conventional weapon; shared Standard/Raking rules.
export default {
  "id": "light-particle-cannon",
  "name": "Light Particle Cannon",
  "class": "Particle",
  "modes": [
    "Raking"
  ],
  "powerRequired": 5,
  "maximumRange": null,
  "damage": "2d10+8",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    4,
    2,
    0
  ],
  "intercept": -2,
  "armingTurns": 2,
  "rateOfFire": "1 per 2 turns",
  "firingOptions": [
    {
      "turns": 2,
      "shots": 1,
      "damageDice": {
        "count": 2,
        "sides": 10,
        "bonus": 8,
        "perHex": 0
      }
    }
  ],
  "source": {
    "publication": "Privateer Cestus Attack Ship — Variants 6 (Historical Repair Team, 2005)",
    "revision": "Version 1: 2E/V6",
    "page": 1,
    "archiveMember": "Variants-6/centauri privateer cestus attack ship.pdf",
    "sha256": "9edb2bc80012617b29e40117d60be47fe25e54b6b1c1ab724106b1b4f1cda91e",
    "reference": "SCS Weapon Data: power diamond 5 on Cestus, Dux and Liuli v1 2E/V6 p1; Kitchen Sink PDF p74 §8.2.4.1",
    "classification": "expanded-candidate-unverified"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  }
};
export const behaviours=[];
export const modeOverrides={"rakingVolleySize":10};
