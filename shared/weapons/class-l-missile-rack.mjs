const record={
  "id": "class-l-missile-rack",
  "name": "Class-L Missile Rack",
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
  "armingTurns": 2,
  "rateOfFire": "1 per 2 turns",
  "damage": "20",
  "fixedDamage": 20,
  "maximumRange": 30,
  "maximumLaunchRange": 30,
  "maximumTravelRange": 70,
  "magazine": true,
  "firingOptions": [
    {
      "shots": 1,
      "turns": 2,
      "fixedDamage": 20
    }
  ],
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth sagittairus.pdf",
    "sha256": "a1043d1ddfd34df16c8465d8dcac7070c676fc9b755b0db834c4c692daf0a99b",
    "reference": "Original weapon data; 2E Compendium PDF pp103–107"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Shared finite magazine and ballistic launch adapter; ship-level acceptance required"
  }
};
export default record;
export const behaviours=[];
export const modeOverrides={};
export const ballisticProfile=Object.freeze({...record,ammunitionId:'basic-missile',missileType:'B',missileAttackBonus:3,saturationStep:4,missileFighterModifier:0,fireControl:Object.freeze([...record.fireControl])});
