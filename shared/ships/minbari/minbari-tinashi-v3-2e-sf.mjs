// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-tinashi-v3-2e-sf-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-tinashi-v3-2e-sf",
 "name": "Tinashi War Frigate",
 "faction": "Minbari",
 "class": "heavy_combat",
 "dataRevision": 1,
 "source": {"publication":"Tinashi War Frigate SCS — Ships of the Fleet","revision":"Version 3: 2E/SF","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari tinashi war frigate.pdf","sha256":"072900b062d93662d9f08e6dc9a4200f55dc664907160333c3c6d10c0f756d2b"},
 "serviceYear": 2052,
 "combatPoints": 850,
 "rammingFactor": 190,
 "jumpDelay": 12,
 "initiativeBonus": 7,
 "extraPower": 4,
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
 "weapons": [{"id":"neutron-laser","mounts":3},{"id":"fusion-cannon","mounts":6},{"id":"electro-pulse-gun","mounts":2}],
 "weaponMounts": [{"id":"laser_1","mountNumber":1,"weaponId":"neutron-laser","armour":4,"damageBoxes":10,"section":"forward","arc":{"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","verified":true,"source":"Original Tinashi War Frigate Version 3: 2E/SF SCS shaded hex-sector diagram, mount 1"}},{"id":"laser_2","mountNumber":2,"weaponId":"neutron-laser","armour":4,"damageBoxes":10,"section":"aft","arc":{"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","verified":true,"source":"Original Tinashi War Frigate Version 3: 2E/SF SCS shaded hex-sector diagram, mount 2"}},{"id":"laser_3","mountNumber":3,"weaponId":"neutron-laser","armour":4,"damageBoxes":10,"section":"aft","arc":{"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","verified":true,"source":"Original Tinashi War Frigate Version 3: 2E/SF SCS shaded hex-sector diagram, mount 3"}},{"id":"fusion_4","mountNumber":4,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"forward","arc":{"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","verified":true,"source":"Original Tinashi War Frigate Version 3: 2E/SF SCS shaded hex-sector diagram, mount 4"}},{"id":"fusion_5","mountNumber":5,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"forward","arc":{"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","verified":true,"source":"Original Tinashi War Frigate Version 3: 2E/SF SCS shaded hex-sector diagram, mount 5"}},{"id":"fusion_6","mountNumber":6,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"aft","arc":{"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","verified":true,"source":"Original Tinashi War Frigate Version 3: 2E/SF SCS shaded hex-sector diagram, mount 6"}},{"id":"fusion_7","mountNumber":7,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"aft","arc":{"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","verified":true,"source":"Original Tinashi War Frigate Version 3: 2E/SF SCS shaded hex-sector diagram, mount 7"}},{"id":"fusion_8","mountNumber":8,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"aft","arc":{"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","verified":true,"source":"Original Tinashi War Frigate Version 3: 2E/SF SCS shaded hex-sector diagram, mount 8"}},{"id":"fusion_9","mountNumber":9,"weaponId":"fusion-cannon","armour":3,"damageBoxes":8,"section":"aft","arc":{"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","verified":true,"source":"Original Tinashi War Frigate Version 3: 2E/SF SCS shaded hex-sector diagram, mount 9"}},{"id":"ep_10","mountNumber":10,"weaponId":"electro-pulse-gun","armour":2,"damageBoxes":6,"section":"forward","arc":{"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","verified":true,"source":"Original Tinashi War Frigate Version 3: 2E/SF SCS shaded hex-sector diagram, mount 10"}},{"id":"ep_11","mountNumber":11,"weaponId":"electro-pulse-gun","armour":2,"damageBoxes":6,"section":"forward","arc":{"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","verified":true,"source":"Original Tinashi War Frigate Version 3: 2E/SF SCS shaded hex-sector diagram, mount 11"}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,3,"retro_thrust"],[4,5,"neutron_laser"],[6,8,"fusion_cannon"],[9,10,"electro_pulse_gun"],[11,18,"forward_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,9,"neutron_laser"],[10,12,"fusion_cannon"],[13,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,7,"primary_structure"],[8,9,"side_thrust"],[10,10,"jump_drive"],[11,12,"jammer"],[13,14,"sensors"],[15,16,"engine"],[17,17,"hangar"],[18,19,"reactor"],[20,20,"command"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_port_thrust","retro_starboard_thrust"],"neutron_laser":["laser_1"],"fusion_cannon":["fusion_4","fusion_5"],"electro_pulse_gun":["ep_10","ep_11"],"forward_structure":["forward_structure"]},"aft":{"main_thrust":["main_thrust"],"neutron_laser":["laser_2","laser_3"],"fusion_cannon":["fusion_6","fusion_7","fusion_8","fusion_9"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"side_thrust":["port_thrust","starboard_thrust"],"jump_drive":["jump_aft_centre"],"jammer":["jammer"],"sensors":["sensors"],"engine":["engine"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]}},
 "damageDiagram": {"status":"source-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":464,"sourceSha256":"072900b062d93662d9f08e6dc9a4200f55dc664907160333c3c6d10c0f756d2b","combatFlyerBoxes":32},
 "scsImage": "/images/tinashi-v3-schematic.svg",
 "modelUrl": "/models/ships/minbari-tinashi-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelDeferred": false,
 "modelConfig": {"mapSize":20,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "verification": {"sourceReviewed":true,"numericArcsVerified":true,"readyForCombat":true,"browserVerified":true,"sourceReviewScope":"Original Version 3: 2E/SF SCS p.1; damage tracks, power marks, mount arcs, hit charts, movement and craft complement. Automated mechanics and preview accepted for manual gameplay testing; tactical model orientation and scale remain subject to manual review.","liveScsPending":false,"liveScsSource":"Original 612 × 792 PDF page; PyMuPDF 1.26.7 editable font conversion, original outline reference, exact JSON cells. Live SCS browser acceptance passed."},
 "activationEvidence": {
  "hullId": "minbari-tinashi-v3-2e-sf",
  "dataRevision": 1,
  "sourceSha256": "072900b062d93662d9f08e6dc9a4200f55dc664907160333c3c6d10c0f756d2b",
  "sourceReview": "Original Version 3: 2E/SF Ships of the Fleet SCS p.1, source geometry and rule review documented in docs/rules-index.md and PR #86.",
  "recordSha256": "e6e35c0644ab282cea43ff418fa2aefc2afac6b3e3fecfa89b5ea4481f83adf3",
  "assets": {
    "schematic": "d6e02e2b39e56bd9fd5f273087d4f3187043b9a1edb0c37b1acd82897cb16821",
    "editable": "10df2819a4a71dab9edd07456b9f7dc5ddb11ef63c5c55364ade4ab10bc6a50f",
    "model": "e742c4122deaaf312c53a2cebb8c7c4a49dc942cd83b70a8ef9f554da6824103"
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
