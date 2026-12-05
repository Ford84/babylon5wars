// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-letann-v2-2e-sf2-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-letann-v2-2e-sf2",
 "name": "Letann Scout",
 "faction": "Minbari",
 "class": "heavy_combat",
 "dataRevision": 1,
 "source": {"publication":"Letann Scout SCS — Ships of the Fleet","revision":"Version 2: 2E/SF2","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari letann scout.pdf","sha256":"126d9fc139eb72283549c6f910a54fd4345f8f2e5138db19db5b672344fd7579"},
 "serviceYear": 2020,
 "combatPoints": 900,
 "rammingFactor": 190,
 "jumpDelay": 12,
 "initiativeBonus": 7,
 "extraPower": 6,
 "sensorStrength": 13,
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
 "weapons": [{"id":"fusion-cannon","mounts":8}],
 "weaponMounts": [{"id":"fu_1","mountNumber":1,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Letann Scout SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector mount 1"}},{"id":"fu_2","mountNumber":2,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Letann Scout SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector mount 2"}},{"id":"fu_3","mountNumber":3,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":0,"coverageDegrees":180,"orientation":"port","source":"Letann Scout SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector mount 3"}},{"id":"fu_4","mountNumber":4,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":180,"coverageDegrees":180,"orientation":"starboard","source":"Letann Scout SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector mount 4"}},{"id":"fu_5","mountNumber":5,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Letann Scout SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector mount 5"}},{"id":"fu_6","mountNumber":6,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Letann Scout SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector mount 6"}},{"id":"fu_7","mountNumber":7,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Letann Scout SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector mount 7"}},{"id":"fu_8","mountNumber":8,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Letann Scout SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector mount 8"}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,4,"retro_thrust"],[5,8,"fusion_cannon"],[9,18,"forward_structure"],[19,20,"primary"]],"aft":[[1,7,"main_thrust"],[8,10,"fusion_cannon"],[11,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,7,"primary_structure"],[8,9,"side_thrust"],[10,10,"jump_drive"],[11,12,"jammer"],[13,14,"sensors"],[15,16,"engine"],[17,17,"hangar"],[18,19,"reactor"],[20,20,"command"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_port_thrust","retro_starboard_thrust"],"fusion_cannon":["fu_1","fu_2","fu_3","fu_4"],"forward_structure":["forward_structure"]},"aft":{"main_thrust":["main_thrust"],"fusion_cannon":["fu_5","fu_6","fu_7","fu_8"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"side_thrust":["port_thrust","starboard_thrust"],"jump_drive":["jump_aft_centre"],"jammer":["jammer"],"sensors":["sensors"],"engine":["engine"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":440,"sourceSha256":"126d9fc139eb72283549c6f910a54fd4345f8f2e5138db19db5b672344fd7579","combatFlyerBoxes":32},
 "scsImage": "/images/letann-v2-schematic.svg",
 "modelUrl": "/models/ships/minbari-letann-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":20,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Tinashi Variant (Rare)","Limited Deployment (33%)","ELINT Ship","Gravitic Drive System"],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":23,"damageBoxCount":440,"mountCount":8,"sourceReviewed":true,"readyForCombat":true,"browserVerified":true,"liveScsPending":false,"tacticalModelVerified":true},
 "activationEvidence": {
   "hullId": "minbari-letann-v2-2e-sf2",
   "dataRevision": 1,
   "sourceSha256": "126d9fc139eb72283549c6f910a54fd4345f8f2e5138db19db5b672344fd7579",
   "sourceReview": "Original Ships of the Fleet SCS p.1; second source review of printed ratings, physical damage tracks and all 60 numbered firing arcs in PR #91, docs/minbari-four-import.md.",
   "recordSha256": "05a752626e31f5d1b4c5d9e61f90579ac116537ba824af2703afe15505ea4f8c",
   "assets": {
     "schematic": "733c3161e08df2ab81f4a0da0678083123a8eb7b0325f757cc7dab289f6179ec",
     "editable": "d71b1358c4ed239f8bc5dd41ae9498c005fcef5aa72ed88d080c0eb35ab58c72",
     "model": "f3be8ef2b5ab3de6073571508402141e41263564cff618a6f7e3f10830890244"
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
 "elint": true,
 "limitedDeploymentPercent": 33,
 "variantOf": "minbari-tinashi-v3-2e-sf",
 "deployment": "Rare",
 "importContractVersion": 2
};
