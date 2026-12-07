const record={
  "id": "class-a-missile-rack",
  "name": "Class-A Missile Rack",
  "class": "Ballistic",
  "modes": [
    "Standard"
  ],
  "powerRequired": 0,
  "capacity": 20,
  "rangePenaltyPerHex": 0,
  "fireControl": [
    0,
    0,
    4
  ],
  "intercept": null,
  "armingTurns": 1,
  "rateOfFire": "1 per turn",
  "damage": "15",
  "fixedDamage": 15,
  "maximumRange": 15,
  "maximumLaunchRange": 15,
  "maximumTravelRange": 45,
  "magazine": true,
  "firingOptions": [
    {
      "shots": 1,
      "turns": 1,
      "fixedDamage": 15
    }
  ],
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth hyperion aegis cruiser.pdf",
    "sha256": "70518d2be08b13e03ee88d63f84e94756b09e986d0e0d4ca72ecaea5192cc89a",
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
export const ballisticProfile=Object.freeze({...record,ammunitionId:'ship-missile-A',missileType:'A',missileAttackBonus:3,saturationStep:4,missileFighterModifier:3,fireControl:Object.freeze([...record.fireControl])});
