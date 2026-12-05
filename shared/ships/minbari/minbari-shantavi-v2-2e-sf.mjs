// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-shantavi-v2-2e-sf-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-shantavi-v2-2e-sf",
 "name": "Shantavi Heavy Battle Frigate",
 "faction": "Minbari",
 "class": "heavy_combat",
 "dataRevision": 1,
 "source": {"publication":"Shantavi Heavy Battle Frigate SCS — Ships of the Fleet","revision":"Version 2: 2E/SF","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari shantavi heavy battle frigate.pdf","sha256":"1c0157b87bacd92b5fc06e85148d57bf05bf4504f2134155492b0b55d05050bd"},
 "serviceYear": 2259,
 "combatPoints": 950,
 "rammingFactor": 190,
 "jumpDelay": 12,
 "initiativeBonus": 7,
 "extraPower": 6,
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
 "weapons": [{"id":"improved-neutron-laser","mounts":3},{"id":"molecular-pulsar","mounts":2},{"id":"fusion-cannon","mounts":2}],
 "weaponMounts": [{"id":"il_1","mountNumber":1,"weaponId":"improved-neutron-laser","section":"forward","armour":4,"damageBoxes":11,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Shantavi Heavy Battle Frigate SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 1"}},{"id":"il_2","mountNumber":2,"weaponId":"improved-neutron-laser","section":"aft","armour":4,"damageBoxes":11,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Shantavi Heavy Battle Frigate SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 2"}},{"id":"il_3","mountNumber":3,"weaponId":"improved-neutron-laser","section":"aft","armour":4,"damageBoxes":11,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Shantavi Heavy Battle Frigate SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 3"}},{"id":"mp_4","mountNumber":4,"weaponId":"molecular-pulsar","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Shantavi Heavy Battle Frigate SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 4"}},{"id":"mp_5","mountNumber":5,"weaponId":"molecular-pulsar","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Shantavi Heavy Battle Frigate SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 5"}},{"id":"fu_6","mountNumber":6,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Shantavi Heavy Battle Frigate SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 6"}},{"id":"fu_7","mountNumber":7,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Shantavi Heavy Battle Frigate SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector mount 7"}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,4,"retro_thrust"],[5,6,"neutron_laser"],[7,9,"molecular_pulsar"],[10,18,"forward_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,9,"neutron_laser"],[10,12,"fusion_cannon"],[13,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,7,"primary_structure"],[8,9,"side_thrust"],[10,10,"jump_drive"],[11,12,"jammer"],[13,14,"sensors"],[15,16,"engine"],[17,17,"hangar"],[18,19,"reactor"],[20,20,"command"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_port_thrust","retro_starboard_thrust"],"neutron_laser":["il_1"],"molecular_pulsar":["mp_4","mp_5"],"forward_structure":["forward_structure"]},"aft":{"main_thrust":["main_thrust"],"neutron_laser":["il_2","il_3"],"fusion_cannon":["fu_6","fu_7"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"side_thrust":["port_thrust","starboard_thrust"],"jump_drive":["jump_aft_centre"],"jammer":["jammer"],"sensors":["sensors"],"engine":["engine"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":439,"sourceSha256":"1c0157b87bacd92b5fc06e85148d57bf05bf4504f2134155492b0b55d05050bd","combatFlyerBoxes":32},
 "scsImage": "/images/shantavi-v2-schematic.svg",
 "modelUrl": "/models/ships/minbari-shantavi-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":20,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Tinashi Variant (Rare)","Gravitic Drive System","Printed hit chart says Neutron Laser; physical installations are Improved Neutron Lasers."],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":22,"damageBoxCount":439,"mountCount":7,"sourceReviewed":true,"readyForCombat":true,"browserVerified":true,"liveScsPending":false,"tacticalModelVerified":true},
 "activationEvidence": {
   "hullId": "minbari-shantavi-v2-2e-sf",
   "dataRevision": 1,
   "sourceSha256": "1c0157b87bacd92b5fc06e85148d57bf05bf4504f2134155492b0b55d05050bd",
   "sourceReview": "Original Ships of the Fleet SCS p.1; second source review of printed ratings, physical damage tracks and all 60 numbered firing arcs in PR #91, docs/minbari-four-import.md.",
   "recordSha256": "3e611aedd317e7ba70dc1074518c4c28972c64a5e5b1892a0bc470c6cb2c54b1",
   "assets": {
     "schematic": "2189c528a11c1158bbb084f051ccf93460a6e3a4f84f50c9a537a76a8e5f772f",
     "editable": "9538d964bfe3f68c6fed0865a6c47e1182fa5c5ac9f80f5da97f151836e54551",
     "model": "4d9c50a8485e07fce7f0a695f3adaeaee5695b2fd8911f87fc7a59be168d9440"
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
 "variantOf": "minbari-tinashi-v3-2e-sf",
 "deployment": "Rare",
 "importContractVersion": 2
};
