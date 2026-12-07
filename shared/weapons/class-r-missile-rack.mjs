const record={
  "id": "class-r-missile-rack",
  "name": "Class-R Missile Rack",
  "class": "Ballistic",
  "modes": [
    "Standard"
  ],
  "powerRequired": 0,
  "capacity": 20,
  "rangePenaltyPerHex": 0,
  "fireControl": [
    3,
    3,
    3
  ],
  "intercept": null,
  "armingTurns": 1,
  "rateOfFire": "1 per turn",
  "damage": "20",
  "fixedDamage": 20,
  "maximumRange": 20,
  "maximumLaunchRange": 20,
  "maximumTravelRange": 60,
  "magazine": true,
  "firingOptions": [
    {
      "shots": 1,
      "turns": 1,
      "fixedDamage": 20
    }
  ],
  "source": {
    "publication": "Agents of Gaming rules compiled in Kitchen Sink",
    "revision": "2013 compilation",
    "page": 136,
    "archiveMember": "aogwarskitchensink.pdf",
    "sha256": "5d233f73b3a1aff701d9d157417ab29ced8080d887e5aad25b4e8c7b2ed7faf2",
    "reference": "Kitchen Sink p136 printed weapon card; Compendium printed p104 19–20 magazine critical."
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Printed rack card and magazine rules; hull acceptance required"
  }
};
export default record;
export const behaviours=[];
export const modeOverrides={};
export const ballisticProfile=Object.freeze({...record,ammunitionId:'basic-missile',missileType:'B',missileAttackBonus:3,saturationStep:4,fireControl:Object.freeze([...record.fireControl])});
