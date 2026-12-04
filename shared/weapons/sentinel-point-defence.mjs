// Source-reviewed weapon definition. Staged only: special mechanics must be implemented before promotion.
export default {
  "id": "sentinel-point-defence",
  "name": "Sentinel Point Defence",
  "printedName": "Sentinel Point Defense",
  "class": "Particle",
  "modes": [
    "Defensive"
  ],
  "powerRequired": 1,
  "maximumRange": null,
  "damage": null,
  "rangePenaltyPerHex": null,
  "fireControl": [
    null,
    null,
    null
  ],
  "intercept": -3,
  "armingTurns": 1,
  "rateOfFire": "1 per turn",
  "firingOptions": [
    {
      "turns": 1,
      "shots": 1
    }
  ],
  "source": {
    "publication": "Centauri Kendari Fleet Scout — Wars of the Centauri Republic",
    "revision": "Version 3: 2E/WCR",
    "page": 1,
    "archiveMember": "Wars of the Centauri Republic/centauri kendari fleet scout.pdf",
    "sha256": "6ba980b4470bb747b6fc2e05cb3680c43fb3cba4f30e6757061005ed19009451",
    "reference": "Weapon Data; Kitchen Sink §8.2.13.1 p79"
  },
  "specialRules": {
    "offensiveFire": false,
    "protectFriendlyUnits": true,
    "requireDefenderBetweenAttackerAndTarget": true,
    "requireArcAndReadiness": true,
    "combineWithOtherSentinels": false
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "blockedBy": [
      "defensive-only declarations",
      "friendly interception geometry",
      "non-stacking Sentinel interception"
    ]
  }
};
export const behaviours=[];
export const modeOverrides={};
