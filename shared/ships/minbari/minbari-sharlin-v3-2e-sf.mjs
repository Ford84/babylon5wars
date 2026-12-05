// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-sharlin-v3-2e-sf-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-sharlin-v3-2e-sf",
 "name": "Sharlin War Cruiser",
 "faction": "Minbari",
 "class": "capital",
 "dataRevision": 1,
 "source": {"publication":"Sharlin War Cruiser SCS — Ships of the Fleet","revision":"Version 3: 2E/SF","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari sharlin war cruiser.pdf","sha256":"706b3262da09bef3c4af114ccb7aaf8279db8c7388af50cfb39999d33572b452"},
 "serviceYear": 2058,
 "combatPoints": 1825,
 "rammingFactor": 440,
 "jumpDelay": 10,
 "initiativeBonus": 1,
 "extraPower": 0,
 "sensorStrength": 12,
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
 "weapons": [{"id":"neutron-laser","mounts":6},{"id":"fusion-cannon","mounts":18},{"id":"electro-pulse-gun","mounts":1}],
 "weaponMounts": [{"id":"laser_1","mountNumber":1,"weaponId":"neutron-laser","armour":4,"damageBoxes":10,"section":"forward","arc":{"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 1"}},{"id":"laser_2","mountNumber":2,"weaponId":"neutron-laser","armour":4,"damageBoxes":10,"section":"forward","arc":{"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 2"}},{"id":"laser_3","mountNumber":3,"weaponId":"neutron-laser","armour":4,"damageBoxes":10,"section":"port","arc":{"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 3"}},{"id":"laser_4","mountNumber":4,"weaponId":"neutron-laser","armour":4,"damageBoxes":10,"section":"starboard","arc":{"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 4"}},{"id":"laser_5","mountNumber":5,"weaponId":"neutron-laser","armour":4,"damageBoxes":10,"section":"aft","arc":{"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 5"}},{"id":"laser_6","mountNumber":6,"weaponId":"neutron-laser","armour":4,"damageBoxes":10,"section":"aft","arc":{"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 6"}},{"id":"fusion_7","mountNumber":7,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"forward","arc":{"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 7"}},{"id":"fusion_8","mountNumber":8,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"forward","arc":{"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 8"}},{"id":"fusion_9","mountNumber":9,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"forward","arc":{"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 9"}},{"id":"fusion_10","mountNumber":10,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"forward","arc":{"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 10"}},{"id":"fusion_11","mountNumber":11,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"port","arc":{"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 11"}},{"id":"fusion_12","mountNumber":12,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"port","arc":{"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 12"}},{"id":"fusion_13","mountNumber":13,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"port","arc":{"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 13"}},{"id":"fusion_14","mountNumber":14,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"port","arc":{"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 14"}},{"id":"fusion_15","mountNumber":15,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"port","arc":{"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 15"}},{"id":"fusion_16","mountNumber":16,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"starboard","arc":{"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 16"}},{"id":"fusion_17","mountNumber":17,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"starboard","arc":{"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 17"}},{"id":"fusion_18","mountNumber":18,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"starboard","arc":{"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 18"}},{"id":"fusion_19","mountNumber":19,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"starboard","arc":{"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 19"}},{"id":"fusion_20","mountNumber":20,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"starboard","arc":{"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 20"}},{"id":"fusion_21","mountNumber":21,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"aft","arc":{"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 21"}},{"id":"fusion_22","mountNumber":22,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"aft","arc":{"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 22"}},{"id":"fusion_23","mountNumber":23,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"aft","arc":{"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 23"}},{"id":"fusion_24","mountNumber":24,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"aft","arc":{"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 24"}},{"id":"ep_25","mountNumber":25,"weaponId":"electro-pulse-gun","armour":2,"damageBoxes":6,"section":"forward","arc":{"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","verified":true,"source":"Original Sharlin War Cruiser Version 3: 2E/SF SCS shaded hex-sector diagram, mount 25"}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,3,"retro_thrust"],[4,7,"neutron_laser"],[8,11,"fusion_cannon"],[12,12,"electro_pulse_gun"],[13,18,"forward_structure"],[19,20,"primary"]],"port":[[1,3,"side_thrust"],[4,8,"fusion_cannon"],[9,11,"neutron_laser"],[12,18,"side_structure"],[19,20,"primary"]],"starboard":[[1,3,"side_thrust"],[4,8,"fusion_cannon"],[9,11,"neutron_laser"],[12,18,"side_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,9,"fusion_cannon"],[10,12,"neutron_laser"],[13,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,6,"primary_structure"],[7,8,"engine"],[9,10,"jump_drive"],[11,11,"tractor"],[12,13,"jammer"],[14,15,"sensors"],[16,17,"hangar"],[18,19,"reactor"],[20,20,"command"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_port_thrust","retro_starboard_thrust"],"neutron_laser":["laser_1","laser_2"],"fusion_cannon":["fusion_7","fusion_8","fusion_9","fusion_10"],"electro_pulse_gun":["ep_25"],"forward_structure":["forward_structure"]},"port":{"side_thrust":["port_thrust"],"fusion_cannon":["fusion_11","fusion_12","fusion_13","fusion_14","fusion_15"],"neutron_laser":["laser_3"],"side_structure":["port_structure"]},"starboard":{"side_thrust":["starboard_thrust"],"fusion_cannon":["fusion_16","fusion_17","fusion_18","fusion_19","fusion_20"],"neutron_laser":["laser_4"],"side_structure":["starboard_structure"]},"aft":{"main_thrust":["main_thrust"],"fusion_cannon":["fusion_21","fusion_22","fusion_23","fusion_24"],"neutron_laser":["laser_5","laser_6"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"engine":["engine"],"jump_drive":["jump_aft_centre"],"tractor":["tractor"],"jammer":["jammer"],"sensors":["sensors"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]}},
 "damageDiagram": {"status":"source-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":927,"sourceSha256":"706b3262da09bef3c4af114ccb7aaf8279db8c7388af50cfb39999d33572b452","combatFlyerBoxes":64},
 "scsImage": "/images/sharlin-v3-schematic.svg",
 "modelUrl": "/models/ships/minbari-sharlin-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelDeferred": false,
 "modelConfig": {"mapSize":26,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "verification": {"sourceReviewed":true,"numericArcsVerified":true,"readyForCombat":true,"browserVerified":true,"sourceReviewScope":"Original Version 3: 2E/SF SCS p.1; damage tracks, power marks, mount arcs, hit charts, movement and craft complement. Automated mechanics and preview accepted for manual gameplay testing; tactical model orientation and scale remain subject to manual review.","liveScsPending":false,"liveScsSource":"Original 612 × 792 PDF page; PyMuPDF 1.26.7 editable font conversion, original outline reference, exact JSON cells. Live SCS browser acceptance passed."},
 "activationEvidence": {
  "hullId": "minbari-sharlin-v3-2e-sf",
  "dataRevision": 1,
  "sourceSha256": "706b3262da09bef3c4af114ccb7aaf8279db8c7388af50cfb39999d33572b452",
  "sourceReview": "Original Version 3: 2E/SF Ships of the Fleet SCS p.1, source geometry and rule review documented in docs/rules-index.md and PR #86.",
  "recordSha256": "a57c2e47c78fbf2a7c977ce9a3fd0b3416ddafc7b34f7f6097596fd61cd9b644",
  "assets": {
    "schematic": "f59c9bc2aada3b91928463bd72499226c836f0f662f336f22351dfbbb6bd8c16",
    "editable": "8c16d3ab0e43d7887eac64a3cf5e2d5dd20f33c9b10d753ffdb18f52ea9d33be",
    "model": "7ca1ad3d27fa90ec9f993e648429025f4777b9099f4825de434b8f88f55e9a50"
  },
  "rulesRegression": {
    "result": "passed",
    "reference": "GitHub Actions run 47563418233 at 6f32595: 1332/1332 tests, build and audits; run 47563418239 verified exact record and asset fingerprints with zero blockers."
  },
  "battleAcceptance": {
    "result": "passed",
    "reference": "Run 47563418233: complete guided battles, five-turn Minbari engagements, three-turn Centauri jammer power cycle, Fusion Cannon, EP, sustained fire and Flyer recovery."
  },
  "browserAcceptance": {
    "result": "passed",
    "reference": "Run 47563418184: original live SCS and source damage markers, owner-only controls, actual textured WebGL preview at three viewport sizes. Tactical orientation and artistic appearance remain subject to manual testing."
  }
},
 "importContractVersion": 2
};
