const record={
  "id": "class-lh-missile-rack",
  "name": "Class-LH Missile Rack",
  "class": "Ballistic",
  "modes": [
    "Standard"
  ],
  "powerRequired": 0,
  "capacity": 20,
  "rangePenaltyPerHex": 0,
  "fireControl": [
    4,
    4,
    4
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
    "publication": "Agents of Gaming — Official SCS",
    "revision": "2: 2E/SF2",
    "page": 1,
    "archiveMember": "Ships of the Fleet/earth apollo bombardment cruiser.pdf",
    "sha256": "e0ed29fc11ef11f9ef94d3a9d472ac397cb6670cfb7e69a2128ab57017573fb4",
    "reference": "Apollo Alpha card; Warlock Alpha card; 2E Compendium missile rack general natural-20 magazine rule (no LH exception printed)."
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Ordinary missile rack critical rule; no LH-specific exception printed. Shared finite magazine and ballistic launch adapter."
  }
};
export default record;
export const behaviours=[];
export const modeOverrides={};
export const ballisticProfile=Object.freeze({...record,ammunitionId:'basic-missile',missileType:'B',missileAttackBonus:3,saturationStep:4,fireControl:Object.freeze([...record.fireControl])});
