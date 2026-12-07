const record={
  "id": "class-b-missile-rack",
  "name": "Class-B Missile Rack",
  "class": "Ballistic",
  "modes": [
    "Standard"
  ],
  "powerRequired": 0,
  "capacity": 60,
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
  "maximumRange": 30,
  "maximumLaunchRange": 30,
  "maximumTravelRange": 70,
  "magazine": true,
  "firingOptions": [
    {
      "shots": 1,
      "turns": 1,
      "fixedDamage": 20
    }
  ],
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth osat.pdf",
    "sha256": "4b121d2ece0ff10579fa3bfcfce240faa92c31d7863cee842c9827506a048b35",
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
