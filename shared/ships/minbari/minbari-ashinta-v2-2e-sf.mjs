// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-ashinta-v2-2e-sf-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-ashinta-v2-2e-sf",
 "name": "Ashinta Close Escort",
 "faction": "Minbari",
 "class": "heavy_combat",
 "dataRevision": 1,
 "source": {"publication":"Ashinta Close Escort SCS — Ships of the Fleet","revision":"Version 2: 2E/SF","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari ashinta close escort.pdf","sha256":"a4f3139f97b17f9e0f04815cd1875c9f438f850d51d3f3525df7e7956e29bec9","classification":"official-aog"},
 "serviceYear": 2066,
 "combatPoints": 850,
 "rammingFactor": 190,
 "jumpDelay": 12,
 "initiativeBonus": 7,
 "extraPower": 8,
 "sensorStrength": 12,
 "engineEfficiency": {"power":3,"thrust":1},
 "accelerationCost": 3,
 "pivotCost": [3,3],
 "rollCost": [3,3],
 "turnCost": [1,2,3,4,5,6,7,8,9,10,11,12],
 "turnDelay": [1,2,2,3,4,4,5,6,6,7,8,8],
 "turnCostRatio": {"numerator":1,"denominator":1},
 "turnDelayRatio": {"numerator":2,"denominator":3},
 "defence": {"forward":14,"aft":14,"port":17,"starboard":17},
 "agile": false,
 "graviticDrive": true,
 "shuttles": 0,
 "hangarRate": 2,
 "hangar": {"fighters":0,"shuttles":0,"flyers":2},
 "combatFlyers": {"capacity":2,"combatPointsEach":70,"thrust":10,"defence":[9,7],"armour":1,"offensiveBonus":4,"initiativeBonus":10,"damageBoxesEach":16,"weapon":"Two Light Fusion Cannons","damagePerGun":"1d6+4","rangePenaltyPerHex":-2,"rateOfFire":"1 per turn"},
 "fighterComplement": [],
 "weapons": [{"id":"fusion-cannon","mounts":11},{"id":"electro-pulse-gun","mounts":2}],
 "weaponMounts": [{"id":"fu_1","mountNumber":1,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_2","mountNumber":2,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_3","mountNumber":3,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_4","mountNumber":4,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_5","mountNumber":5,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_6","mountNumber":6,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_7","mountNumber":7,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_8","mountNumber":8,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_9","mountNumber":9,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_10","mountNumber":10,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_11","mountNumber":11,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ep_12","mountNumber":12,"weaponId":"electro-pulse-gun","section":"forward","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ep_13","mountNumber":13,"weaponId":"electro-pulse-gun","section":"forward","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Ashinta Close Escort SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,3,"retro_thrust"],[4,8,"fusion_cannon"],[9,10,"electro_pulse_gun"],[11,18,"forward_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,12,"fusion_cannon"],[13,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,7,"primary_structure"],[8,9,"side_thrust"],[10,10,"jump_drive"],[11,12,"jammer"],[13,14,"sensors"],[15,16,"engine"],[17,17,"hangar"],[18,19,"reactor"],[20,20,"command"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_port_thrust","retro_starboard_thrust"],"fusion_cannon":["fu_1","fu_2","fu_3"],"electro_pulse_gun":["ep_12","ep_13"],"forward_structure":["forward_structure"]},"aft":{"main_thrust":["main_thrust"],"fusion_cannon":["fu_4","fu_5","fu_6","fu_7","fu_8","fu_9","fu_10","fu_11"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"side_thrust":["port_thrust","starboard_thrust"],"jump_drive":["jump_aft_centre"],"jammer":["jammer"],"sensors":["sensors"],"engine":["engine"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":474,"sourceSha256":"a4f3139f97b17f9e0f04815cd1875c9f438f850d51d3f3525df7e7956e29bec9","combatFlyerBoxes":32},
 "scsImage": "/images/ashinta-v2-schematic.svg",
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Gravitic Drive System","Prepared parent-family model reuse; exact model appearance and tactical acceptance require review."],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":28,"damageBoxCount":474,"mountCount":13,"sourceReviewed":true,"readyForCombat":true},
 "variantOf": "minbari-tinashi-v3-2e-sf",
 "deployment": "Uncommon",
 "modelUrl": "/models/ships/minbari-tinashi-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":20,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "activationEvidence": {
  "hullId": "minbari-ashinta-v2-2e-sf",
  "dataRevision": 1,
  "sourceSha256": "a4f3139f97b17f9e0f04815cd1875c9f438f850d51d3f3525df7e7956e29bec9",
  "sourceReview": "Original Ships of the Fleet V2 2E/SF p1; inspected original ratings, manoeuvre table, section hit charts, armour labels, mounts and printed Tinashi Uncommon relationship. Documented in docs/minbari-batch-activation-review.md. Automated acceptance for manual gameplay testing; tactical artistic appearance not independently accepted.",
  "recordSha256": "97b43acad2730a426fd0ceaad6efdfc83d4969e60017a500e5e6913e32e4a46d",
  "assets": {
    "schematic": "bda24ecbf57cde71e8b7a86ae12359c02ffc171b5da022dcd8a9657687ce9954",
    "editable": "bda24ecbf57cde71e8b7a86ae12359c02ffc171b5da022dcd8a9657687ce9954",
    "model": "e742c4122deaaf312c53a2cebb8c7c4a49dc942cd83b70a8ef9f554da6824103"
  },
  "rulesRegression": {
    "result": "passed",
    "reference": "PR #96 commit f4a1e2a, run 47589567514: 1430/1430 tests; trait run 47589567537 passed."
  },
  "battleAcceptance": {
    "result": "passed",
    "reference": "Stage 2 job 145891450662 at eed9a5a: 149/149, individually guided battles and legal attacks; repeat on public fleet path required."
  },
  "browserAcceptance": {
    "result": "passed",
    "reference": "Run 47589239870, job 145891450927: editable SCS, damage coordinates, responsive layout, real textured model preview. Tactical orientation/scale subject to manual testing."
  }
},
 "importContractVersion": 2
};
