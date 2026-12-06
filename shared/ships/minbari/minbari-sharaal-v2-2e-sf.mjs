// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-sharaal-v2-2e-sf-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-sharaal-v2-2e-sf",
 "name": "Sharaal War Cruiser",
 "faction": "Minbari",
 "class": "capital",
 "dataRevision": 1,
 "source": {"publication":"Sharaal War Cruiser SCS — Ships of the Fleet","revision":"Version 2: 2E/SF","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari sharaal war cruiser.pdf","sha256":"6f69898528476af98548e4eb80e716a9887adc2598303ae863329de78e392d33","classification":"official-aog"},
 "serviceYear": 1999,
 "combatPoints": 1600,
 "rammingFactor": 430,
 "jumpDelay": 12,
 "initiativeBonus": 1,
 "extraPower": -2,
 "sensorStrength": 11,
 "engineEfficiency": {"power":4,"thrust":1},
 "accelerationCost": 5,
 "pivotCost": [5,5],
 "rollCost": [4,4],
 "turnCost": [2,3,4,6,7,8,10,11,12,14,15,16],
 "turnDelay": [1,2,3,4,5,6,7,8,9,10,11,12],
 "turnCostRatio": {"numerator":4,"denominator":3},
 "turnDelayRatio": {"numerator":1,"denominator":1},
 "defence": {"forward":15,"aft":15,"port":19,"starboard":19},
 "agile": false,
 "graviticDrive": true,
 "shuttles": 0,
 "hangarRate": 12,
 "hangar": {"fighters":24,"shuttles":0,"flyers":4},
 "combatFlyers": {"capacity":4,"combatPointsEach":70,"thrust":10,"defence":[9,7],"armour":1,"offensiveBonus":4,"initiativeBonus":10,"damageBoxesEach":16,"weapon":"Two Light Fusion Cannons","damagePerGun":"1d6+4","rangePenaltyPerHex":-2,"rateOfFire":"1 per turn"},
 "fighterComplement": [],
 "weapons": [{"id":"molecular-disruptor","mounts":6},{"id":"antimatter-converter","mounts":4},{"id":"fusion-cannon","mounts":10}],
 "weaponMounts": [{"id":"md_1","mountNumber":1,"weaponId":"molecular-disruptor","section":"forward","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"md_2","mountNumber":2,"weaponId":"molecular-disruptor","section":"forward","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"md_3","mountNumber":3,"weaponId":"molecular-disruptor","section":"port","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"md_4","mountNumber":4,"weaponId":"molecular-disruptor","section":"starboard","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"md_5","mountNumber":5,"weaponId":"molecular-disruptor","section":"aft","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"md_6","mountNumber":6,"weaponId":"molecular-disruptor","section":"aft","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ac_7","mountNumber":7,"weaponId":"antimatter-converter","section":"forward","armour":4,"damageBoxes":7,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ac_8","mountNumber":8,"weaponId":"antimatter-converter","section":"forward","armour":4,"damageBoxes":7,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ac_9","mountNumber":9,"weaponId":"antimatter-converter","section":"aft","armour":4,"damageBoxes":7,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ac_10","mountNumber":10,"weaponId":"antimatter-converter","section":"aft","armour":4,"damageBoxes":7,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_11","mountNumber":11,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_12","mountNumber":12,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_13","mountNumber":13,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_14","mountNumber":14,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_15","mountNumber":15,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_16","mountNumber":16,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_17","mountNumber":17,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_18","mountNumber":18,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_19","mountNumber":19,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_20","mountNumber":20,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Sharaal War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,5,"retro_thrust"],[6,8,"molecular_disruptor"],[9,11,"antimatter_converter"],[12,18,"forward_structure"],[19,20,"primary"]],"port":[[1,3,"side_thrust"],[4,8,"fusion_cannon"],[9,11,"molecular_disruptor"],[12,18,"side_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,9,"molecular_disruptor"],[10,12,"antimatter_converter"],[13,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,6,"primary_structure"],[7,8,"engine"],[9,10,"jump_drive"],[11,11,"tractor"],[12,13,"jammer"],[14,15,"sensors"],[16,17,"hangar"],[18,19,"reactor"],[20,20,"command"]],"starboard":[[1,3,"side_thrust"],[4,8,"fusion_cannon"],[9,11,"molecular_disruptor"],[12,18,"side_structure"],[19,20,"primary"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_port_thrust","retro_starboard_thrust"],"molecular_disruptor":["md_1","md_2"],"antimatter_converter":["ac_7","ac_8"],"forward_structure":["forward_structure"]},"port":{"side_thrust":["port_thrust"],"fusion_cannon":["fu_11","fu_12","fu_13","fu_14","fu_15"],"molecular_disruptor":["md_3"],"side_structure":["port_structure"]},"aft":{"main_thrust":["main_thrust"],"molecular_disruptor":["md_5","md_6"],"antimatter_converter":["ac_9","ac_10"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"engine":["engine"],"jump_drive":["jump_aft_centre"],"tractor":["tractor"],"jammer":["jammer"],"sensors":["sensors"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]},"starboard":{"side_thrust":["starboard_thrust"],"fusion_cannon":["fu_16","fu_17","fu_18","fu_19","fu_20"],"molecular_disruptor":["md_4"],"side_structure":["starboard_structure"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":820,"sourceSha256":"6f69898528476af98548e4eb80e716a9887adc2598303ae863329de78e392d33","combatFlyerBoxes":64},
 "scsImage": "/images/sharaal-v2-schematic.svg",
 "modelDeferred": false,
 "modelUrl": "/models/ships/minbari-sharlin-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":26,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Gravitic Drive System","Printed Molecular Disruptor lists R,P; Kitchen Sink reviewed card uses Raking only, same correction as Tigara. Printed artwork retained; corrected display requires source review."],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":38,"damageBoxCount":820,"mountCount":20,"sourceReviewed":true,"readyForCombat":true},
 "powerShortage": 2,
 "variantOf": "minbari-sharlin-v3-2e-sf",
 "deployment": "Uncommon",
 "activationEvidence": {
  "hullId": "minbari-sharaal-v2-2e-sf",
  "dataRevision": 1,
  "sourceSha256": "6f69898528476af98548e4eb80e716a9887adc2598303ae863329de78e392d33",
  "sourceReview": "Original Ships of the Fleet V2 2E/SF p1; inspected ratings, movement, hit charts, armour labels, mounts, hangar and Sharlin Uncommon designation. Printed R,P Molecular Disruptor corrected to Raking by Rules Compendium PDF p83 and Kitchen Sink PDF p98 section 8.5.2; same established decision as Tigara. Documented in docs/minbari-batch-activation-review.md. Automated acceptance for manual gameplay testing; tactical artistic appearance not independently accepted.",
  "recordSha256": "e58584176af8b33abd9905f7d3e0a1ddb9ad09dba52750f6bef20ed5b92668a3",
  "assets": {
    "schematic": "7014fd900463cba1e735bd2c921922856959ab04cac7935680eb60237783c2c1",
    "editable": "7014fd900463cba1e735bd2c921922856959ab04cac7935680eb60237783c2c1",
    "model": "7ca1ad3d27fa90ec9f993e648429025f4777b9099f4825de434b8f88f55e9a50"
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
    "reference": "Run 47589239870, job 145891450825: editable SCS, damage coordinates, responsive layout, real textured model preview. Tactical orientation/scale subject to manual testing."
  }
},
 "importContractVersion": 2
};
