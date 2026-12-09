// Source-reviewed conventional weapon; shared Standard/Raking rules.
export default {
  "id": "imperial-laser",
  "name": "Imperial Laser",
  "class": "Laser",
  "modes": [
    "Raking"
  ],
  "powerRequired": 5,
  "maximumRange": null,
  "damage": "4d10+8",
  "rangePenaltyPerHex": -1,
  "rangeHexesPerStep": 3,
  "fireControl": [
    3,
    2,
    -5
  ],
  "intercept": null,
  "armingTurns": 4,
  "rateOfFire": "1 per 4 turns",
  "firingOptions": [
    {
      "turns": 4,
      "shots": 1,
      "damageDice": {
        "count": 4,
        "sides": 10,
        "bonus": 8,
        "perHex": 0
      }
    }
  ],
  "source": {
    "publication": "Centaurum Battleship — Wars of the Centauri Republic",
    "revision": "Version 2: 2E/WCR",
    "page": 1,
    "archiveMember": "Wars of the Centauri Republic/centauri centaurum battleship.pdf",
    "sha256": "070bde9898189db4be17275f4313bbc79bc4fb1dcdcdc04aa1be82f707776376",
    "reference": "SCS p1 Weapon Data power diamond (5); confirmed across nine Centauri Imperial Laser cards; Kitchen Sink PDF p88 §8.3.5.3",
    "classification": "expanded-candidate-unverified"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false
  }
};
export const behaviours=[];
export const modeOverrides={"rakingVolleySize":10};
