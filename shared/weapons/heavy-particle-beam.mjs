// Source-reviewed conventional weapon; shared Standard/Raking rules.
export default {
  "id": "heavy-particle-beam",
  "name": "Heavy Particle Beam",
  "class": "Particle",
  "modes": [
    "Standard"
  ],
  "powerRequired": 2,
  "maximumRange": null,
  "damage": "2d10+6",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 1,
  "fireControl": [
    4,
    3,
    2
  ],
  "intercept": -2,
  "armingTurns": 1,
  "rateOfFire": "1 per turn",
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
  ],
  "source": {
    "publication": "Lupa Attack Boats — Variants 4",
    "revision": "Version 2: 2E/V4",
    "page": 1,
    "archiveMember": "Variants-4/centauri lupa attack boats.pdf",
    "sha256": "db6440e5f757570da6d506cb73a72ac0e0aa2d864bbb0c6700c5d42a25249782",
    "reference": "SCS Weapon Data and power diamond; ordinary Particle Beams, Kitchen Sink PDF p72 §8.2.1",
    "classification": "official-aog"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  }
};
export const behaviours=[];
export const modeOverrides={};
