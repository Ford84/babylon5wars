// Official Earth Alliance fighter control sheets; page 1 of each original PDF.
// All six damage-track lengths were counted on the original graphics.
import {basicFighterMissileInstallation} from './fighter-ammunition.mjs';
import Y_FIGHTER_MISSILE from './weapons/y-fighter-missile.mjs';
import {fighterWeapon} from './weapon-catalog.mjs';
const flightChart=[{relative:'5 or more above',fraction:'0'},{relative:'3–4 above',fraction:'1/6'},{relative:'1–2 above',fraction:'1/3'},{relative:'0–2 below',fraction:'1/2'},{relative:'3–4 below',fraction:'2/3'},{relative:'5–6 below',fraction:'5/6'},{relative:'7 or more below',fraction:'all'}];
export const EARTH_FIGHTER_SOURCES=Object.freeze([
 {
  ...{
    "id": "earth-tiger-starfury-v2-2e-sf2",
    "scsImage": "/images/earth-tiger-starfury-v2-schematic.svg",
    "name": "Tiger-Class Starfury Heavy Fighter",
    "faction": "Earth Alliance",
    "class": "heavy fighter",
    "serviceYear": 2203,
    "fighterCount": 6,
    "flightsPerPrintedSheet": 8,
    "combatPoints": 47,
    "fullFlightCombatPoints": 282,
    "rammingFactor": 18,
    "structureBoxes": 11,
    "jinkingLimit": 6,
    "freeThrust": 8,
    "initiativeBonus": 16,
    "offensiveBonus": 3,
    "defence": {
      "forward": 8,
      "aft": 8,
      "port": 6,
      "starboard": 6
    },
    "armour": {
      "forward": 2,
      "aft": 1,
      "port": 2,
      "starboard": 2
    },
    "turnCostDivisor": 3,
    "turnDelay": 0,
    "accelerationCost": 1,
    "decelerationCost": 1,
    "pivotCost": 1,
    "rollCost": 1,
    "source": {
      "publication": "Agents of Gaming — Ships of the Fleet",
      "revision": "2: 2E/SF2",
      "page": 1,
      "archiveMember": "Ships of the Fleet/earth tiger starfury.pdf",
      "sha256": "89d391b0290cf9839c9a701a302b05fb97141315362d6de5568a3bbed766948e"
    },
    "selectable": true,
    "specialRules": {
      "nonAtmospheric": true
    },
    "verification": {
      "sourceReviewed": true
    }
  },
  weapon:fighterWeapon('uni-pulse-cannon',2,true,{firingArc:'standard-fighter-forward'}),
  flightLevelCombat:flightChart.map(row=>({...row}))
 },
 {
  ...{
    "id": "earth-nova-starfury-v2-2e-sf2",
    "scsImage": "/images/earth-nova-starfury-v2-schematic.svg",
    "name": "Nova-Class Starfury Heavy Fighter",
    "faction": "Earth Alliance",
    "class": "heavy fighter",
    "serviceYear": 2230,
    "fighterCount": 6,
    "flightsPerPrintedSheet": 8,
    "combatPoints": 52,
    "fullFlightCombatPoints": 312,
    "rammingFactor": 20,
    "structureBoxes": 12,
    "jinkingLimit": 6,
    "freeThrust": 10,
    "initiativeBonus": 16,
    "offensiveBonus": 4,
    "defence": {
      "forward": 8,
      "aft": 8,
      "port": 6,
      "starboard": 6
    },
    "armour": {
      "forward": 2,
      "aft": 2,
      "port": 2,
      "starboard": 2
    },
    "turnCostDivisor": 3,
    "turnDelay": 0,
    "accelerationCost": 1,
    "decelerationCost": 1,
    "pivotCost": 1,
    "rollCost": 1,
    "source": {
      "publication": "Agents of Gaming — Ships of the Fleet",
      "revision": "2: 2E/SF2",
      "page": 1,
      "archiveMember": "Ships of the Fleet/earth nova starfury.pdf",
      "sha256": "d6416671ea0a2e974f96dfaa6393b0603f69c5412a034ef9482ae88baf3b3fd3"
    },
    "selectable": true,
    "specialRules": {
      "nonAtmospheric": true
    },
    "verification": {
      "sourceReviewed": true
    }
  },
  weapon:fighterWeapon('uni-pulse-cannon',2,true,{firingArc:'standard-fighter-forward'}),
  flightLevelCombat:flightChart.map(row=>({...row}))
 },
 {
  ...{
    "id": "earth-starfury-v3-2e-sf",
    "scsImage": "/images/earth-starfury-v3-schematic.svg",
    "name": "Starfury Heavy Fighter",
    "faction": "Earth Alliance",
    "class": "heavy fighter",
    "serviceYear": 2244,
    "fighterCount": 6,
    "flightsPerPrintedSheet": 8,
    "combatPoints": 57,
    "fullFlightCombatPoints": 342,
    "rammingFactor": 22,
    "structureBoxes": 13,
    "jinkingLimit": 6,
    "freeThrust": 12,
    "initiativeBonus": 16,
    "offensiveBonus": 5,
    "defence": {
      "forward": 8,
      "aft": 8,
      "port": 6,
      "starboard": 6
    },
    "armour": {
      "forward": 3,
      "aft": 2,
      "port": 2,
      "starboard": 2
    },
    "turnCostDivisor": 3,
    "turnDelay": 0,
    "accelerationCost": 1,
    "decelerationCost": 1,
    "pivotCost": 1,
    "rollCost": 1,
    "source": {
      "publication": "Agents of Gaming — Ships of the Fleet",
      "revision": "3: 2E/SF",
      "page": 1,
      "archiveMember": "Ships of the Fleet/earth starfury.pdf",
      "sha256": "7d67a8d3b00c0691122c6fca069358f9cacf824965a8227d6c0e8839f094713b"
    },
    "selectable": true,
    "specialRules": {
      "nonAtmospheric": true
    },
    "verification": {
      "sourceReviewed": true
    }
  },
  weapon:fighterWeapon('uni-pulse-cannon',2,true,{firingArc:'standard-fighter-forward'}),
  flightLevelCombat:flightChart.map(row=>({...row}))
 },
 {
  ...{
    "id": "earth-badger-v2-2e-sf",
    "scsImage": "/images/earth-badger-v2-schematic.svg",
    "name": "Badger Long-Range Fighter",
    "faction": "Earth Alliance",
    "class": "heavy fighter",
    "serviceYear": 2255,
    "fighterCount": 6,
    "flightsPerPrintedSheet": 8,
    "combatPoints": 70,
    "fullFlightCombatPoints": 420,
    "rammingFactor": 25,
    "structureBoxes": 15,
    "jinkingLimit": 6,
    "freeThrust": 10,
    "initiativeBonus": 17,
    "offensiveBonus": 6,
    "defence": {
      "forward": 9,
      "aft": 9,
      "port": 6,
      "starboard": 6
    },
    "armour": {
      "forward": 3,
      "aft": 3,
      "port": 2,
      "starboard": 2
    },
    "turnCostDivisor": 3,
    "turnDelay": 0,
    "accelerationCost": 1,
    "decelerationCost": 1,
    "pivotCost": 1,
    "rollCost": 1,
    "source": {
      "publication": "Agents of Gaming — Ships of the Fleet",
      "revision": "2: 2E/SF",
      "page": 1,
      "archiveMember": "Ships of the Fleet/earth badger.pdf",
      "sha256": "1ede9d0ebd04f6246b7789bf9b0a7688daa69e650d0f7b3e9fb37500e3003c61"
    },
    "selectable": true,
    "specialRules": {
      "nonAtmospheric": true
    },
    "sourceEquipment": {
      "tailGun": {
        "weaponId": "uni-pulse-cannon",
        "guns": 1,
        "linked": false,
        "firingArc": "reverse-fighter-arc"
      },
      "missile": {
        "name": "Basic Fighter Missile",
        "capacity": 8,
        "launchRate": 2,
        "points": 8,
        "damage": 10,
        "range": 10
      }
    },
    "verification": {
      "sourceReviewed": true,
      "blockedBy": []
    }
  },
  ammunitionWeapon:basicFighterMissileInstallation(8),
  // Independent tail gun; the Badger sheet prints no additional firing modifier.
  tailWeapon:fighterWeapon('uni-pulse-cannon',1,false,{firingArc:'reverse-fighter-arc',name:'Uni-Pulse Tail Gun'}),
  weapon:fighterWeapon('uni-pulse-cannon',2,true,{firingArc:'standard-fighter-forward'}),
  flightLevelCombat:flightChart.map(row=>({...row}))
 },
 {
  ...{
    "id": "earth-thunderbolt-v3-2e-sf",
    "scsImage": "/images/earth-thunderbolt-v3-schematic.svg",
    "name": "Thunderbolt Assault Fighter",
    "faction": "Earth Alliance",
    "class": "heavy fighter",
    "serviceYear": 2259,
    "fighterCount": 6,
    "flightsPerPrintedSheet": 8,
    "combatPoints": 80,
    "fullFlightCombatPoints": 480,
    "rammingFactor": 24,
    "structureBoxes": 15,
    "jinkingLimit": 6,
    "freeThrust": 13,
    "initiativeBonus": 16,
    "offensiveBonus": 5,
    "defence": {
      "forward": 8,
      "aft": 8,
      "port": 7,
      "starboard": 7
    },
    "armour": {
      "forward": 3,
      "aft": 2,
      "port": 2,
      "starboard": 2
    },
    "turnCostDivisor": 3,
    "turnDelay": 0,
    "accelerationCost": 1,
    "decelerationCost": 1,
    "pivotCost": 1,
    "rollCost": 1,
    "source": {
      "publication": "Agents of Gaming — Ships of the Fleet",
      "revision": "3: 2E/SF",
      "page": 1,
      "archiveMember": "Ships of the Fleet/earth thunderbolt.pdf",
      "sha256": "ce55f98d43368b85898267e1f134bb5aa966c18cf024547241719a857dcf0773"
    },
    "selectable": true,
    "sourceEquipment": {
      "missile": {
        "name": "Basic Fighter Missile",
        "capacity": 6,
        "launchRate": 2,
        "points": 8,
        "damage": 10,
        "range": 10
      },
      "navigator": {
        "points": 10,
        "initiativeBonus": 1,
        "missileGuidance": true
      }
    },
    "verification": {
      "sourceReviewed": true,
      "blockedBy": []
    }
  },
  navigatorOption:Object.freeze({points:10,initiativeBonus:1,missileGuidance:true}),
  // Atlas of EA Wars p32: both missiles launched by one fighter in a turn must share a target.
  ammunitionWeapon:Object.freeze({...basicFighterMissileInstallation(6),oneTargetPerFighter:true}),
  weapon:fighterWeapon('gatling-pulse-cannon',1,false,{firingArc:'standard-fighter-forward'}),
  flightLevelCombat:flightChart.map(row=>({...row}))
 },
 {
  ...{
    "id": "earth-starfury-gamma-v1-2e-sf2",
    "scsImage": "/images/earth-starfury-gamma-v1-schematic.svg",
    "name": "Anti-Raider Starfury (Aurora Gamma Model)",
    "faction": "Earth Alliance",
    "class": "heavy fighter",
    "serviceYear": 2259,
    "fighterCount": 6,
    "flightsPerPrintedSheet": 8,
    "combatPoints": 61,
    "fullFlightCombatPoints": 366,
    "rammingFactor": 22,
    "structureBoxes": 13,
    "jinkingLimit": 6,
    "freeThrust": 12,
    "initiativeBonus": 16,
    "offensiveBonus": 5,
    "defence": {
      "forward": 8,
      "aft": 8,
      "port": 6,
      "starboard": 6
    },
    "armour": {
      "forward": 3,
      "aft": 2,
      "port": 2,
      "starboard": 2
    },
    "turnCostDivisor": 3,
    "turnDelay": 0,
    "accelerationCost": 1,
    "decelerationCost": 1,
    "pivotCost": 1,
    "rollCost": 1,
    "source": {
      "publication": "Agents of Gaming — Ships of the Fleet",
      "revision": "1: 2E/SF2",
      "page": 1,
      "archiveMember": "Ships of the Fleet/earth starfury gamma.pdf",
      "sha256": "0102fa4166fa05afb36d8c0daf19b970d4beed15e3b162520881292c7bd9600e"
    },
    "selectable": true,
    "specialRules": {
      "nonAtmospheric": true
    },
    "sourceEquipment": {
      "economicCostBonus": 4,
      "missile": {
        "name": "Y-missile",
        "capacity": 4,
        "points": 2,
        "damage": 6,
        "range": 8,
        "dogfight": true
      }
    },
    "verification": {
      "sourceReviewed": true,
      "blockedBy": []
    }
  },
  ammunitionWeapon:Y_FIGHTER_MISSILE,
  weapon:fighterWeapon('uni-pulse-cannon',2,true,{firingArc:'standard-fighter-forward'}),
  flightLevelCombat:flightChart.map(row=>({...row}))
 }
]);
// Incomplete source records must not be reachable through runtime flight lookup.
export const EARTH_FIGHTER_CATALOG=Object.freeze(EARTH_FIGHTER_SOURCES.filter(f=>f.selectable===true));
export const EARTH_STAGED_FIGHTERS=Object.freeze(EARTH_FIGHTER_SOURCES.filter(f=>f.selectable===false));
