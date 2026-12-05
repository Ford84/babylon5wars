// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-morshin-v2-2e-sf-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-morshin-v2-2e-sf",
 "name": "Morshin Carrier",
 "faction": "Minbari",
 "class": "heavy_combat",
 "dataRevision": 1,
 "source": {"publication":"Morshin Carrier SCS — Ships of the Fleet","revision":"Version 2: 2E/SF","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari morshin carrier.pdf","sha256":"0659a7d4a766029a72c736203f4b6c8155df9587c83af8081efe62084caf39c4"},
 "serviceYear": 2022,
 "combatPoints": 650,
 "rammingFactor": 130,
 "jumpDelay": null,
 "initiativeBonus": 7,
 "extraPower": 2,
 "sensorStrength": 10,
 "engineEfficiency": {"power":3,"thrust":1},
 "accelerationCost": 3,
 "pivotCost": [2,2],
 "rollCost": [3,3],
 "turnCost": [1,2,3,3,4,5,6,6,7,8,9,9],
 "turnDelay": [1,2,2,3,4,4,5,6,6,7,8,8],
 "turnCostRatio": {"numerator":3,"denominator":4},
 "turnDelayRatio": {"numerator":2,"denominator":3},
 "defence": {"forward":14,"aft":14,"port":16,"starboard":16},
 "agile": false,
 "graviticDrive": true,
 "shuttles": 0,
 "hangarRate": 12,
 "hangar": {"fighters":48,"shuttles":0,"flyers":2},
 "combatFlyers": {"capacity":2,"combatPointsEach":70,"thrust":10,"defence":[9,7],"armour":1,"offensiveBonus":4,"initiativeBonus":10,"damageBoxesEach":16,"weapon":"Two Light Fusion Cannons","damagePerGun":"1d6+4","rangePenaltyPerHex":-2,"rateOfFire":"1 per turn"},
 "fighterComplement": [],
 "weapons": [{"id":"fusion-cannon","mounts":6},{"id":"electro-pulse-gun","mounts":5}],
 "weaponMounts": [{"id":"fu_1","mountNumber":1,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Morshin Carrier SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 1"}},{"id":"fu_2","mountNumber":2,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Morshin Carrier SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 2"}},{"id":"fu_3","mountNumber":3,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Morshin Carrier SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 3"}},{"id":"fu_4","mountNumber":4,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Morshin Carrier SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 4"}},{"id":"fu_5","mountNumber":5,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Morshin Carrier SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 5"}},{"id":"fu_6","mountNumber":6,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Morshin Carrier SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 6"}},{"id":"ep_7","mountNumber":7,"weaponId":"electro-pulse-gun","section":"forward","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Morshin Carrier SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 7"}},{"id":"ep_8","mountNumber":8,"weaponId":"electro-pulse-gun","section":"forward","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Morshin Carrier SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 8"}},{"id":"ep_9","mountNumber":9,"weaponId":"electro-pulse-gun","section":"forward","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Morshin Carrier SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 9"}},{"id":"ep_10","mountNumber":10,"weaponId":"electro-pulse-gun","section":"aft","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Morshin Carrier SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 10"}},{"id":"ep_11","mountNumber":11,"weaponId":"electro-pulse-gun","section":"aft","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Morshin Carrier SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 11"}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,4,"retro_thrust"],[5,7,"fusion_cannon"],[8,10,"electro_pulse_gun"],[11,18,"forward_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,8,"fusion_cannon"],[9,10,"electro_pulse_gun"],[11,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,7,"primary_structure"],[8,9,"side_thrust"],[10,11,"jammer"],[12,13,"sensors"],[14,14,"engine"],[15,17,"hangar"],[18,19,"reactor"],[20,20,"command"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_thrust"],"fusion_cannon":["fu_1","fu_2","fu_3","fu_4"],"electro_pulse_gun":["ep_7","ep_8","ep_9"],"forward_structure":["forward_structure"]},"aft":{"main_thrust":["main_thrust"],"fusion_cannon":["fu_5","fu_6"],"electro_pulse_gun":["ep_10","ep_11"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"side_thrust":["port_thrust","starboard_thrust"],"jammer":["jammer"],"sensors":["sensors"],"engine":["engine"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":406,"sourceSha256":"0659a7d4a766029a72c736203f4b6c8155df9587c83af8081efe62084caf39c4","combatFlyerBoxes":32},
 "scsImage": "/images/morshin-v2-schematic.svg",
 "modelUrl": "/models/ships/minbari-morshin-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":20,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Limited Deployment (33%)","Gravitic Drive System"],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":24,"damageBoxCount":406,"mountCount":11,"sourceReviewed":true,"readyForCombat":true,"browserVerified":true,"liveScsPending":false,"tacticalModelVerified":true},
 "activationEvidence": {
   "hullId": "minbari-morshin-v2-2e-sf",
   "dataRevision": 1,
   "sourceSha256": "0659a7d4a766029a72c736203f4b6c8155df9587c83af8081efe62084caf39c4",
   "sourceReview": "Original Ships of the Fleet SCS p.1; second source review of printed ratings, physical damage tracks and all 60 numbered firing arcs in PR #91, docs/minbari-four-import.md.",
   "recordSha256": "ee2fe1a0fe8756aef13d8aea7ff7ea7c86f6d671de1c6bef797b8dc5953b247d",
   "assets": {
     "schematic": "f41bfa9ced92f1871d3a5292d6a43f1721c58413f5a4664085cb1445a0b73834",
     "editable": "7e970ca9c7beb6701fdbef8d624d8ce3a053e50c45d47af45139e34ae7af6844",
     "model": "8f78fda6880a1ec5e7f126eca1118397b7f1d94628b24403c3d65f0dae90b9fb"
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
 "limitedDeploymentPercent": 33,
 "importContractVersion": 2
};
