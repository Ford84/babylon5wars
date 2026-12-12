// Official SCS source profile; staged pending rendered artwork acceptance.
import {SHADOW_FIGHTER_TRACKS} from './shadow-fighter-sheet.mjs';
export const SHADOW_MEDIUM_FIGHTER_SOURCE=Object.freeze({
  "id": "shadow-medium-fighter-v2-2e-sf",
  "name": "Shadow Medium Fighter",
  "faction": "Shadows",
  "class": "medium fighter",
  "serviceEra": "Ancient",
  "fighterCount": 6,
  "flightsPerPrintedSheet": 8,
  "combatPoints": 150,
  "fullFlightCombatPoints": 900,
  "rammingFactor": 25,
  "structureBoxes": 12,
  "jinkingLimit": 8,
  "freeThrust": 15,
  "initiativeBonus": 20,
  "offensiveBonus": 8,
  "defence": {
    "forward": 7,
    "aft": 7,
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
    "forward": 4,
    "aft": 3,
    "port": 3,
    "starboard": 3
  },
  "weapon": {
    "name": "Polarity Cannon",
    "class": "Molecular",
    "weaponClass": "molecular",
    "damage": "2d6+2",
    "rangePenaltyPerHex": -2,
    "rangeHexesPerStep": 1,
    "rechargeTurns": 1,
    "rateOfFire": "2 per turn; 3 after idle turn",
    "fireControl": null,
    "guns": 1,
    "linked": false,
    "interceptable": true,
    "interceptRating": -1,
    "damageMode": "standard",
    "technologyOrigin": "first-one",
    "firingArc": "standard-fighter-forward"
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
  "firstOneTechnology": true,
  "advancedArmour": true,
  "specialRules": {
    "advancedArmour": true,
    "bioDrive": true,
    "immuneAutomaticDropout": true,
    "cannotDropOut": true,
    "shadowFighterBomb": true,
    "energyDiffuser": {
      "tendrilCount": 2,
      "capacityPerTendril": 3,
      "dischargePerTurn": 1
    }
  },
  "source": {
    "publication": "Agents of Gaming, Ships of the Fleet",
    "revision": "Version 2: 2E/SF",
    "reference": "Shadows/Ships of the Fleet/shadow medium fighters.pdf, page 1; Compendium PDF pp57,86,243",
    "sha256": "86a3f84e59fa31c45d512bffe73a0f6d839365a04529fa6bb878e9fa7b0b7664"
  },
  "scsImage": "/images/shadow-medium-fighter-v2-2e-sf-v1-schematic.svg",
  "flightTracks": SHADOW_FIGHTER_TRACKS,
  "presentation": "catalogue",
  "modelDeferred": false,
  "selectable": false,
  "verification": {
    "sourceReviewed": true,
    "blockedBy": [
      "Source-reviewed carrier registration",
      "Final integrated battle acceptance",
      "Source SCS/live track verification"
    ]
  }
});
