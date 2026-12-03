// Immutable reviewed White Star v3 source records. The explicit allowlist in
// weapon-catalog registers these two cards for ship-fire use. Source readiness
// flags remain false until end-to-end battle activation is verified.
export const IMPORTED_WEAPONS=Object.freeze([
  {
    "id": "improved-neutron-laser",
    "name": "Improved Neutron Laser",
    "class": "Laser",
    "modes": [
      "Raking",
      "Piercing",
      "Sustained"
    ],
    "sustainedTurns": 3,
    "powerRequired": 7,
    "maximumRange": null,
    "damage": "4d10+18",
    "rangePenaltyPerHex": -1,
    "rangeHexesPerStep": 4,
    "fireControl": [
      5,
      4,
      1
    ],
    "intercept": null,
    "armingTurns": 3,
    "firingOptions": [
      {
        "turns": 3,
        "shots": 1,
        "damageDice": {
          "count": 4,
          "sides": 10,
          "bonus": 18,
          "perHex": 0
        }
      }
    ],
    "mounts": 1,
    "source": {
      "publication": "Minbari White Star (Standard Model) SCS — Ships of the Fleet",
      "revision": "Version 3: 2E/SF",
      "page": 1,
      "archiveMember": "Minbari/Ships of the Fleet/minbari white star.pdf",
      "sha256": "8ef07e110a120416172d846b6dbb775083e139af610f3fcc0290e79a00aabd7c",
      "reference": "Weapon Data; Kitchen Sink PDF p87 §8.3.4.1"
    },
    "verification": {
      "sourceReviewed": true,
      "readyForCombat": false
    }
  },
  {
    "id": "molecular-pulsar",
    "name": "Molecular Pulsar",
    "class": "Molecular",
    "modes": [
      "Pulse"
    ],
    "powerRequired": 2,
    "maximumRange": null,
    "damage": "10 damage, 1d5 pulses; maximum 7 pulses",
    "rangePenaltyPerHex": -1,
    "rangeHexesPerStep": 1,
    "fireControl": [
      4,
      3,
      2
    ],
    "intercept": -2,
    "armingTurns": 2,
    "maximumPulses": 7,
    "groupingRange": 3,
    "firingOptions": [
      {
        "turns": 2,
        "shots": 1,
        "pulse": {
          "damagePerPulse": 10,
          "baseDice": {
            "count": 1,
            "sides": 5
          },
          "maximumPulses": 7,
          "volleyCountBonus": true
        }
      },
      {
        "turns": 1,
        "shots": 1,
        "pulse": {
          "damagePerPulse": 10,
          "baseDice": {
            "count": 1,
            "sides": 3
          },
          "volleyCountBonus": false
        }
      }
    ],
    "mounts": 4,
    "source": {
      "publication": "Minbari White Star (Standard Model) SCS — Ships of the Fleet",
      "revision": "Version 3: 2E/SF",
      "page": 1,
      "archiveMember": "Minbari/Ships of the Fleet/minbari white star.pdf",
      "sha256": "8ef07e110a120416172d846b6dbb775083e139af610f3fcc0290e79a00aabd7c",
      "reference": "Weapon Data; Kitchen Sink PDF pp98–99 §8.5.1"
    },
    "verification": {
      "sourceReviewed": true,
      "readyForCombat": false
    }
  }
]);
