// Official Tarza FCS — source reviewed, disabled until ammunition/navigator integration.
import {fighterWeapon} from './weapon-catalog.mjs';
import {LIGHT_ION_TORPEDO} from './fighter-ammunition.mjs';
export const TARZA_SOURCE=Object.freeze({...{
  "id": "narn-tarza-v2-2e-sf",
  "name": "Tarza Torpedo Fighter",
  "faction": "Narn Regime",
  "class": "medium fighter",
  "serviceYear": 2255,
  "fighterCount": 6,
  "flightsPerPrintedSheet": 8,
  "combatPoints": 45,
  "fullFlightCombatPoints": 270,
  "rammingFactor": 18,
  "structureBoxes": 10,
  "jinkingLimit": 8,
  "freeThrust": 9,
  "initiativeBonus": 18,
  "offensiveBonus": 5,
  "defence": {
    "forward": 7,
    "aft": 7,
    "port": 9,
    "starboard": 9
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
  "optionalNavigator": {
    "combatPointsEach": 10,
    "initiativeBonus": 1,
    "allFightersRequired": true,
    "requiresLineOfSight": true,
    "removesGuidanceArcRestriction": true,
    "removesOtherFireRestriction": true
  },
  "variantOf": "narn-gorith-v2-2e-sf",
  "deployment": "Rare",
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
  "source": {
    "publication": "Agents of Gaming — Ships of the Fleet",
    "revision": "2: 2E/SF",
    "page": 1,
    "archiveMember": "Narn (official)/Ships of the Fleet/narn tarza torpedo fighters.pdf",
    "sha256": "e14e3fe3809de74f9db35e1e84aabefed4cb09ad3b721f3dec7eb41191dda3cc",
    "classification": "official-aog"
  },
  "scsImage": "/images/narn-tarza-v2-schematic.svg",
  "selectable": false,
  "modelDeferred": true,
  "verification": {
    "sourceReviewed": true,
    "readyForCombat": false,
    "blockedBy": [
      "Narn-specific purchased ammunition and carrier reserve/reload routing (currently Razarik-only fleet purchase)",
      "Optional navigator purchase, flight initiative, guidance and critical handling",
      "Verify end-to-end Light Ion Torpedo launch/impact, range interpretation and defensive fire; no inherent +3"
    ]
  },
  "sourceMechanics": [
    {
      "id": "tarza-ammunition",
      "kind": "mechanic",
      "description": "Four separately purchased light ion torpedoes per fighter, one launch and one reload per fighter per turn; finite stock and individual resolution without built-in +3.",
      "sourceReference": "Tarza v2 2E/SF p.1; Compendium Light Ion Torpedo; Kitchen Sink 6.4, 8.11.6.2"
    },
    {
      "id": "tarza-navigator",
      "kind": "mechanic",
      "description": "Optional navigator 10 CP per fighter; every fighter in flight must buy one for benefit; +1 initiative, removes guidance arc and normal-fire restrictions but retains LOS. Announce presence; navigator criticals require support.",
      "sourceReference": "Tarza v2 2E/SF p.1; Kitchen Sink 6.4.1, 7.5"
    }
  ]
},weapon:fighterWeapon('fighter-light-particle-beam',2,true,{firingArc:'standard-fighter-forward'}),ammunitionWeapon:LIGHT_ION_TORPEDO});
