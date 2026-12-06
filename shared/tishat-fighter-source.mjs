// Original Minbari Tishat FCS; source and guided gameplay accepted for fleet selection.
import LIGHT_FUSION_CANNON from './weapons/light-fusion-cannon.mjs';
export const TISHAT_SOURCE=Object.freeze({...{
  "id": "minbari-tishat-v2-2e-sf",
  "name": "Tishat Medium Fighter",
  "faction": "Minbari",
  "class": "medium fighter",
  "serviceYear": 1880,
  "fighterCount": 6,
  "flightsPerPrintedSheet": 8,
  "combatPoints": 85,
  "fullFlightCombatPoints": 510,
  "rammingFactor": 21,
  "structureBoxes": 9,
  "jinkingLimit": 8,
  "freeThrust": 14,
  "initiativeBonus": 19,
  "offensiveBonus": 6,
  "defence": {
    "forward": 6,
    "aft": 6,
    "port": 7,
    "starboard": 7
  },
  "turnCostDivisor": 3,
  "turnDelay": 0,
  "accelerationCost": 1,
  "decelerationCost": 1,
  "pivotCost": 1,
  "rollCost": 1,
  "armour": {
    "forward": 3,
    "aft": 3,
    "port": 3,
    "starboard": 3
  },
  "flightLevelCombat": [
    {
      "relative": "5 or more above",
      "fraction": "0"
    },
    {
      "relative": "3–4 above",
      "fraction": "1/6"
    },
    {
      "relative": "1–2 above",
      "fraction": "1/3"
    },
    {
      "relative": "0–2 below",
      "fraction": "1/2"
    },
    {
      "relative": "3–4 below",
      "fraction": "2/3"
    },
    {
      "relative": "5–6 below",
      "fraction": "5/6"
    },
    {
      "relative": "7 or more below",
      "fraction": "all"
    }
  ],
  "specialRules": {
    "graviticDrive": true,
    "jammer": true
  },
  "source": {
    "publication": "Agents of Gaming, Ships of the Fleet",
    "revision": "Version 2: 2E/SF",
    "reference": "Minbari/Ships of the Fleet/minbari tishat medium fighter.pdf, page 1",
    "sha256": "46aae29b83d1ebffb1518de53cb2ccc49fbdbc109539578d434799e7d8acc034"
  },
  "scsImage": "/images/tishat-v2-schematic.svg",
  "selectable": true,
  "modelDeferred": false
},weapon:Object.freeze({...LIGHT_FUSION_CANNON,name:'Light Fusion Cannon',weaponClass:'molecular',guns:2,linked:true,fireControl:null,interceptable:true,firingArc:'standard-fighter-forward'})});
