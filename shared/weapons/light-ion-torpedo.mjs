// Official Tarza SCS; one launch and one reload per fighter per turn.
export default Object.freeze({
  "id": "light-ion-torpedo",
  "name": "Light Ion Torpedo",
  "class": "Ballistic",
  "capacity": 4,
  "launchRate": 1,
  "reloadRate": 1,
  "points": 8,
  "range": 20,
  "fireControl": [
    0,
    0,
    0
  ],
  "missileAttackBonus": 0,
  "fixedDamage": 10,
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Narn (official)/Ships of the Fleet/narn tarza torpedo fighters.pdf",
    "sha256": "e14e3fe3809de74f9db35e1e84aabefed4cb09ad3b721f3dec7eb41191dda3cc",
    "reference": "Weapon Data; 2E Rules Compendium, Light Ion Torpedo"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": true,
    "reviewScope": "Tarza 20 hex launch/travel, 10 damage, finite ammunition and no inherent +3"
  }
});
