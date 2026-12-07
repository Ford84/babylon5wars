// Official Narn SCS. Dedicated ballistic adapter; no conventional weapon fire.
const record={
  "id": "ion-torpedo",
  "name": "Ion Torpedo",
  "class": "Ballistic",
  "modes": [
    "Standard"
  ],
  "powerRequired": 4,
  "maximumRange": 50,
  "maximumLaunchRange": 50,
  "maximumTravelRange": 50,
  "rangePenaltyPerHex": 0,
  "fireControl": [
    3,
    1,
    -4
  ],
  "intercept": null,
  "armingTurns": 2,
  "rateOfFire": "1 per 2 turns",
  "damage": "15",
  "fixedDamage": 15,
  "capacity": 1,
  "generated": true,
  "saturationStep": 4,
  "missileAttackBonus": 0,
  "firingOptions": [
    {
      "shots": 1,
      "turns": 2,
      "fixedDamage": 15
    }
  ],
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Narn (official)/Ships of the Fleet/narn bin'tak dreadnought.pdf",
    "sha256": "5a809173fc65e2f625930dd0abbf4a7784dc6eb391d5e9bfcfd4e40ceb9edfe3",
    "reference": "Weapon Data; 2E Rules Compendium, Torpedoes and Basic Weapon Criticals"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Source-reviewed runtime adapter; actual hull import and focused integration checks"
  }
};
export default record;
export const behaviours=[];
export const modeOverrides={};
export const ballisticProfile=Object.freeze({...record,generated:true,fireControl:Object.freeze([...record.fireControl])});
