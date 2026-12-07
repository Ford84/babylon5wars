// Dag'Kur official card. Basic-missile range is specific to this reviewed Narn installation.
const record={
  "id": "class-s-missile-rack",
  "name": "Class-S Missile Rack",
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
  "maximumLaunchRange": 15,
  "maximumTravelRange": 45,
  "maximumRange": 15,
  "magazine": true,
  "firingOptions": [{"shots":1,"turns":2,"fixedDamage":20}],
  "source": {
    "publication": "Agents of Gaming — SOTM",
    "revision": "1: 2E/S9",
    "page": 1,
    "archiveMember": "Narn (official)/SOTM/dagkur.pdf",
    "sha256": "f2754b555b023a729a360ccae76f21c6d47d67c6486ab4c5b35aa49185b6b8a8",
    "reference": "Dag'Kur Weapon Data; Second Edition Rules Compendium, Missiles and Class-S Missile Rack"
  },
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "reviewScope": "Existing finite magazine, launch adapter and critical replay; Stage 3 default Basic Missile installation; verify real hull integration"
  }
};
export default record;
export const behaviours=[];
export const modeOverrides={};
export const NARN_BASIC_MISSILE=Object.freeze({id:'basic-missile',name:'Basic Missile',fixedDamage:20,maximumLaunchRange:15,maximumTravelRange:45,missileAttackBonus:3,source:record.source});
export const ballisticProfile=Object.freeze({...record,...NARN_BASIC_MISSILE,id:record.id,name:record.name,ammunitionId:NARN_BASIC_MISSILE.id,magazine:true,saturationStep:4,fireControl:Object.freeze([...record.fireControl])});
