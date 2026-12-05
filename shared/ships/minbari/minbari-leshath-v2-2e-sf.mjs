// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-leshath-v2-2e-sf-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-leshath-v2-2e-sf",
 "name": "Leshath Heavy Scout",
 "faction": "Minbari",
 "class": "capital",
 "dataRevision": 1,
 "source": {"publication":"Leshath Heavy Scout SCS — Ships of the Fleet","revision":"Version 2: 2E/SF","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari leshath heavy scout.pdf","sha256":"b9e254d6e01587e12c2bc8183e63ed0f6eb9375169ef04faf2dda28fead216ed"},
 "serviceYear": 1995,
 "combatPoints": 1500,
 "rammingFactor": 300,
 "jumpDelay": 16,
 "initiativeBonus": 1,
 "extraPower": 0,
 "sensorStrength": 15,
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
 "weapons": [{"id":"fusion-cannon","mounts":14},{"id":"electro-pulse-gun","mounts":2}],
 "weaponMounts": [{"id":"fu_1","mountNumber":1,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 1"}},{"id":"fu_2","mountNumber":2,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 2"}},{"id":"fu_3","mountNumber":3,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 3"}},{"id":"fu_4","mountNumber":4,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 4"}},{"id":"fu_5","mountNumber":5,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 5"}},{"id":"fu_6","mountNumber":6,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 6"}},{"id":"fu_7","mountNumber":7,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 7"}},{"id":"fu_8","mountNumber":8,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 8"}},{"id":"fu_9","mountNumber":9,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 9"}},{"id":"fu_10","mountNumber":10,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 10"}},{"id":"fu_11","mountNumber":11,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 11"}},{"id":"fu_12","mountNumber":12,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 12"}},{"id":"fu_13","mountNumber":13,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 13"}},{"id":"fu_14","mountNumber":14,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 14"}},{"id":"ep_15","mountNumber":15,"weaponId":"electro-pulse-gun","section":"port","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 15"}},{"id":"ep_16","mountNumber":16,"weaponId":"electro-pulse-gun","section":"starboard","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Leshath Heavy Scout SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 16"}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,4,"retro_thrust"],[5,8,"fusion_cannon"],[9,18,"forward_structure"],[19,20,"primary"]],"port":[[1,4,"side_thrust"],[5,8,"fusion_cannon"],[9,10,"electro_pulse_gun"],[11,18,"side_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,9,"fusion_cannon"],[10,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,8,"primary_structure"],[9,10,"engine"],[11,12,"jump_drive"],[13,14,"jammer"],[15,16,"sensors"],[17,17,"hangar"],[18,19,"reactor"],[20,20,"command"]],"starboard":[[1,4,"side_thrust"],[5,8,"fusion_cannon"],[9,10,"electro_pulse_gun"],[11,18,"side_structure"],[19,20,"primary"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_thrust"],"fusion_cannon":["fu_1","fu_2","fu_3","fu_4"],"forward_structure":["forward_structure"]},"port":{"side_thrust":["port_thrust"],"fusion_cannon":["fu_5","fu_6","fu_7"],"electro_pulse_gun":["ep_15"],"side_structure":["port_structure"]},"aft":{"main_thrust":["main_thrust"],"fusion_cannon":["fu_11","fu_12","fu_13","fu_14"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"engine":["engine"],"jump_drive":["jump_aft_centre"],"jammer":["jammer"],"sensors":["sensors"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]},"starboard":{"side_thrust":["starboard_thrust"],"fusion_cannon":["fu_8","fu_9","fu_10"],"electro_pulse_gun":["ep_16"],"side_structure":["starboard_structure"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":662,"sourceSha256":"b9e254d6e01587e12c2bc8183e63ed0f6eb9375169ef04faf2dda28fead216ed","combatFlyerBoxes":32},
 "scsImage": "/images/leshath-v2-schematic.svg",
 "modelUrl": "/models/ships/minbari-leshath-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":22,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Restricted Deployment (10%)","Gravitic Drive System","ELINT Ship"],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":32,"damageBoxCount":662,"mountCount":16,"sourceReviewed":true,"readyForCombat":true,"browserVerified":true,"liveScsPending":false,"tacticalModelVerified":true},
 "activationEvidence": {
   "hullId": "minbari-leshath-v2-2e-sf",
   "dataRevision": 1,
   "sourceSha256": "b9e254d6e01587e12c2bc8183e63ed0f6eb9375169ef04faf2dda28fead216ed",
   "sourceReview": "Original Ships of the Fleet SCS p.1; second source review of printed ratings, physical damage tracks and all 60 numbered firing arcs in PR #91, docs/minbari-four-import.md.",
   "recordSha256": "3825e6a61d539909cc46d4165934986014e4cf4f31f9c8c654a24c418df35d7f",
   "assets": {
     "schematic": "4f71b5d3a905f96e4e8345ea8e036571a55b3a45533ec67b0cf5bfc414ab5c8f",
     "editable": "5b8b91c408e3a2fef947f112cfe4043d5278524e3c92ce37f42ea6beaf834bcc",
     "model": "40dea5cf52a4745a1008d8937c747d7c73d75a986faa381841a6fc8f0595e761"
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
 "limitedDeploymentPercent": 10,
 "importContractVersion": 2
};
