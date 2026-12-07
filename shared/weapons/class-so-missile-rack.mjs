const record={
  "id": "class-so-missile-rack",
  "name": "Class-SO Missile Rack",
  "class": "Ballistic",
  "modes": [
    "Standard"
  ],
  "powerRequired": 0,
  "capacity": 12,
  "rangePenaltyPerHex": 0,
  "fireControl": [
    2,
    2,
    2
  ],
  "intercept": null,
  "armingTurns": 2,
  "rateOfFire": "1 per 2 turns",
  "damage": "20",
  "fixedDamage": 20,
  "maximumRange": 20,
  "maximumLaunchRange": 20,
  "maximumTravelRange": 60,
  "magazine": true,
  "firingOptions": [
    {
      "shots": 1,
      "turns": 2,
      "fixedDamage": 20
    }
  ],
  "source": {
    "publication": "Agents of Gaming — Official SCS",
    "revision": "1: 2E/DW",
    "page": 1,
    "archiveMember": "Dilgar Invasion/earth olympus-alpha corvette.pdf",
    "sha256": "e64f32a3e0c2f88e137e4a79b480d56061025616b996785d56484c76483833b1",
    "reference": "Olympus Alpha weapon data; Kitchen Sink §8.11.3.1.1"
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
