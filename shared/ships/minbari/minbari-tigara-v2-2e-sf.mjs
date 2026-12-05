// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-tigara-v2-2e-sf-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-tigara-v2-2e-sf",
 "name": "Tigara Attack Cruiser",
 "faction": "Minbari",
 "class": "capital",
 "dataRevision": 1,
 "source": {"publication":"Tigara Attack Cruiser SCS — Ships of the Fleet","revision":"Version 2: 2E/SF","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari tigara attack cruiser.pdf","sha256":"c46a399eb6486a9e789168c204b239cd00d1f730048b0f21b92a56956ce81115"},
 "serviceYear": 1990,
 "combatPoints": 1100,
 "rammingFactor": 300,
 "jumpDelay": null,
 "initiativeBonus": 1,
 "extraPower": 0,
 "sensorStrength": 10,
 "engineEfficiency": {"power":3,"thrust":1},
 "accelerationCost": 4,
 "pivotCost": [4,4],
 "rollCost": [3,3],
 "turnCost": [1,2,3,4,5,6,7,8,9,10,11,12],
 "turnDelay": [1,2,3,4,5,6,7,8,9,10,11,12],
 "turnCostRatio": {"numerator":1,"denominator":1},
 "turnDelayRatio": {"numerator":1,"denominator":1},
 "defence": {"forward":15,"aft":15,"port":17,"starboard":17},
 "agile": false,
 "graviticDrive": true,
 "shuttles": 0,
 "hangarRate": 3,
 "hangar": {"fighters":6,"shuttles":0,"flyers":2},
 "combatFlyers": {"capacity":2,"combatPointsEach":70,"thrust":10,"defence":[9,7],"armour":1,"offensiveBonus":4,"initiativeBonus":10,"damageBoxesEach":16,"weapon":"Two Light Fusion Cannons","damagePerGun":"1d6+4","rangePenaltyPerHex":-2,"rateOfFire":"1 per turn"},
 "fighterComplement": [],
 "weapons": [{"id":"antimatter-converter","mounts":2},{"id":"molecular-disruptor","mounts":6},{"id":"fusion-cannon","mounts":10}],
 "weaponMounts": [{"id":"ac_1","mountNumber":1,"weaponId":"antimatter-converter","section":"forward","armour":4,"damageBoxes":7,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 1"}},{"id":"ac_2","mountNumber":2,"weaponId":"antimatter-converter","section":"forward","armour":4,"damageBoxes":7,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 2"}},{"id":"md_3","mountNumber":3,"weaponId":"molecular-disruptor","section":"port","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 3"}},{"id":"md_4","mountNumber":4,"weaponId":"molecular-disruptor","section":"forward","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 4"}},{"id":"md_5","mountNumber":5,"weaponId":"molecular-disruptor","section":"forward","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 5"}},{"id":"md_6","mountNumber":6,"weaponId":"molecular-disruptor","section":"starboard","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 6"}},{"id":"md_7","mountNumber":7,"weaponId":"molecular-disruptor","section":"aft","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 7"}},{"id":"md_8","mountNumber":8,"weaponId":"molecular-disruptor","section":"aft","armour":4,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 8"}},{"id":"fu_9","mountNumber":9,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 9"}},{"id":"fu_10","mountNumber":10,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 10"}},{"id":"fu_11","mountNumber":11,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 11"}},{"id":"fu_12","mountNumber":12,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 12"}},{"id":"fu_13","mountNumber":13,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 13"}},{"id":"fu_14","mountNumber":14,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 14"}},{"id":"fu_15","mountNumber":15,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 15"}},{"id":"fu_16","mountNumber":16,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 16"}},{"id":"fu_17","mountNumber":17,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 17"}},{"id":"fu_18","mountNumber":18,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Tigara Attack Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 18"}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,3,"retro_thrust"],[4,5,"antimatter_converter"],[6,7,"molecular_disruptor"],[8,9,"fusion_cannon"],[10,18,"forward_structure"],[19,20,"primary"]],"port":[[1,3,"side_thrust"],[4,8,"fusion_cannon"],[9,10,"molecular_disruptor"],[11,18,"side_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,8,"fusion_cannon"],[9,10,"molecular_disruptor"],[11,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,9,"primary_structure"],[10,11,"engine"],[12,13,"jammer"],[14,15,"sensors"],[16,17,"hangar"],[18,19,"reactor"],[20,20,"command"]],"starboard":[[1,3,"side_thrust"],[4,8,"fusion_cannon"],[9,10,"molecular_disruptor"],[11,18,"side_structure"],[19,20,"primary"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_thrust"],"antimatter_converter":["ac_1","ac_2"],"molecular_disruptor":["md_4","md_5"],"fusion_cannon":["fu_9","fu_10"],"forward_structure":["forward_structure"]},"port":{"side_thrust":["port_thrust"],"fusion_cannon":["fu_11","fu_12","fu_13"],"molecular_disruptor":["md_3"],"side_structure":["port_structure"]},"aft":{"main_thrust":["main_thrust"],"fusion_cannon":["fu_17","fu_18"],"molecular_disruptor":["md_7","md_8"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"engine":["engine"],"jammer":["jammer"],"sensors":["sensors"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]},"starboard":{"side_thrust":["starboard_thrust"],"fusion_cannon":["fu_14","fu_15","fu_16"],"molecular_disruptor":["md_6"],"side_structure":["starboard_structure"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":645,"sourceSha256":"c46a399eb6486a9e789168c204b239cd00d1f730048b0f21b92a56956ce81115","combatFlyerBoxes":32},
 "scsImage": "/images/tigara-v2-schematic.svg",
 "modelUrl": "/models/ships/minbari-tigara-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":22,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Gravitic Drive System","Molecular Disruptor destroys 1 point of structure armour on facing side.","Antimatter Converter: Flash damage (4 x X) + 2; X is the successful attack margin.","Molecular Disruptor mode corrected to Raking only (rulebook precedence over printed SCS R, P)."],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":33,"damageBoxCount":645,"mountCount":18,"sourceReviewed":true,"readyForCombat":true,"browserVerified":true,"liveScsPending":false,"tacticalModelVerified":true},
 "activationEvidence": {
   "hullId": "minbari-tigara-v2-2e-sf",
   "dataRevision": 1,
   "sourceSha256": "c46a399eb6486a9e789168c204b239cd00d1f730048b0f21b92a56956ce81115",
   "sourceReview": "Original Ships of the Fleet SCS p.1; second source review of printed ratings, physical damage tracks and all 60 numbered firing arcs in PR #91, docs/minbari-four-import.md.",
   "recordSha256": "d85ef9373f9cb8242291837352b7004dbcd8e04fce2ca3e245d6a6cc6252e75d",
   "assets": {
     "schematic": "ba86d3125804faafa264f67a0c7c1f2afc2688db9a911158223447013232140d",
     "editable": "523e52eb7ee51a99fd61e7d75e347907fbbf6966f4cb874c14bfc4c27accd579",
     "model": "50dd6d52aa40e79b2e99a97fedb37f34483fbb48cc2c8db0090425df5ab5f91d"
   },
   "rulesRegression": {
     "result": "passed",
     "reference": "PR #91 run 47575861230, 1390/1390 tests; 47575861182 and 47575861152 passed."
   },
   "battleAcceptance": {
     "result": "passed",
     "reference": "PR #91 run 47575861230 complete guided battles and actual converter/disruptor, fighter launch/recovery, ELINT and firing arc tests; pending hull final acceptance 47575861155."
   },
   "browserAcceptance": {
     "result": "passed",
     "reference": "PR #91 run 47575861189 all five actual WebGL previews and live SCS, plus tactical map run 47578944246 (actual assets, anchors and six facings)."
   }
 },
 "importContractVersion": 2
};
