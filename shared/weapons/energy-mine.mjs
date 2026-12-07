// Official AoG source card. Staged; never available for conventional fire.
const record={
  "id": "energy-mine",
  "name": "Energy Mine",
  "class": "Ballistic",
  "modes": [
    "Flash"
  ],
  "powerRequired": 4,
  "armingTurns": 2,
  "minimumRange": 1,
  "maximumRange": 50,
  "centreDamage": 30,
  "adjacentDamage": 10,
  "baseHitNumber": 15,
  "rangePenaltyPerHex": 0,
  "fireControl": [null, null, null],
  "intercept": null,
  "damage": "30/10",
  "rateOfFire": "1 per 2 turns",
  "proximity": true,
  "firingOptions": [{"shots":1,"turns":2,"fixedDamage":30}],
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Narn (official)/Ships of the Fleet/narn bin'tak dreadnought.pdf",
    "sha256": "5a809173fc65e2f625930dd0abbf4a7784dc6eb391d5e9bfcfd4e40ceb9edfe3",
    "reference": "Weapon Data; Compendium PDF pp104,109"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Source-reviewed runtime adapter; actual hull import and focused integration checks"
  }
};
export default record;
export const ballisticProfile=Object.freeze({...record,generated:true,capacity:1,maximumLaunchRange:50,maximumTravelRange:50});
export const behaviours=[];
export const modeOverrides={interceptable:false};
