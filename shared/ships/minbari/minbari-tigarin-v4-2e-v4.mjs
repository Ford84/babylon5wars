// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-tigarin-v4-2e-v4-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-tigarin-v4-2e-v4",
 "name": "Tigarin Patrol Cruiser",
 "faction": "Minbari",
 "class": "capital",
 "dataRevision": 1,
 "source": {"publication":"Tigarin Patrol Cruiser SCS — Variants-4","revision":"Version 4: 2E/V4","page":1,"archiveMember":"Minbari/Variants-4/minbari tigarin patrol cruiser.pdf","sha256":"b8203dc349a87b8fec65f6d5de13b43aedb8518f429867a3f06f02ea49f2bea8","classification":"official-aog"},
 "serviceYear": 2059,
 "combatPoints": 1500,
 "rammingFactor": 310,
 "jumpDelay": null,
 "initiativeBonus": 1,
 "extraPower": 0,
 "sensorStrength": 11,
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
 "hangarRate": 6,
 "hangar": {"fighters":6,"shuttles":0,"flyers":2},
 "combatFlyers": {"capacity":2,"combatPointsEach":70,"thrust":10,"defence":[9,7],"armour":1,"offensiveBonus":4,"initiativeBonus":10,"damageBoxesEach":16,"weapon":"Two Light Fusion Cannons","damagePerGun":"1d6+4","rangePenaltyPerHex":-2,"rateOfFire":"1 per turn"},
 "fighterComplement": [],
 "weapons": [{"id":"neutron-laser","mounts":6},{"id":"fusion-cannon","mounts":14}],
 "weaponMounts": [{"id":"nl_1","mountNumber":1,"weaponId":"neutron-laser","section":"port","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_2","mountNumber":2,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_3","mountNumber":3,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_4","mountNumber":4,"weaponId":"neutron-laser","section":"starboard","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_5","mountNumber":5,"weaponId":"neutron-laser","section":"aft","armour":3,"damageBoxes":10,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_6","mountNumber":6,"weaponId":"neutron-laser","section":"aft","armour":3,"damageBoxes":10,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_7","mountNumber":7,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_8","mountNumber":8,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_9","mountNumber":9,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_10","mountNumber":10,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_11","mountNumber":11,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_12","mountNumber":12,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_13","mountNumber":13,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_14","mountNumber":14,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_15","mountNumber":15,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_16","mountNumber":16,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_17","mountNumber":17,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_18","mountNumber":18,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_19","mountNumber":19,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_20","mountNumber":20,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Tigarin Patrol Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,3,"retro_thrust"],[4,5,"neutron_laser"],[6,9,"fusion_cannon"],[10,18,"forward_structure"],[19,20,"primary"]],"port":[[1,3,"side_thrust"],[4,8,"fusion_cannon"],[9,10,"neutron_laser"],[11,18,"side_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,8,"fusion_cannon"],[9,10,"neutron_laser"],[11,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,9,"primary_structure"],[10,11,"engine"],[12,13,"jammer"],[14,15,"sensors"],[16,17,"hangar"],[18,19,"reactor"],[20,20,"command"]],"starboard":[[1,3,"side_thrust"],[4,8,"fusion_cannon"],[9,10,"neutron_laser"],[11,18,"side_structure"],[19,20,"primary"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_thrust"],"neutron_laser":["nl_2","nl_3"],"fusion_cannon":["fu_7","fu_8","fu_9","fu_10"],"forward_structure":["forward_structure"]},"port":{"side_thrust":["port_thrust"],"fusion_cannon":["fu_11","fu_13","fu_14","fu_15"],"neutron_laser":["nl_1"],"side_structure":["port_structure"]},"aft":{"main_thrust":["main_thrust"],"fusion_cannon":["fu_19","fu_20"],"neutron_laser":["nl_5","nl_6"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"engine":["engine"],"jammer":["jammer"],"sensors":["sensors"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]},"starboard":{"side_thrust":["starboard_thrust"],"fusion_cannon":["fu_12","fu_16","fu_17","fu_18"],"neutron_laser":["nl_4"],"side_structure":["starboard_structure"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":683,"sourceSha256":"b8203dc349a87b8fec65f6d5de13b43aedb8518f429867a3f06f02ea49f2bea8","combatFlyerBoxes":32},
 "scsImage": "/images/tigarin-v4-schematic.svg",
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Gravitic Drive System","Prepared parent-family model reuse; exact model appearance and tactical acceptance require review."],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":35,"damageBoxCount":683,"mountCount":20,"sourceReviewed":true,"readyForCombat":true},
 "variantOf": "minbari-tigara-v2-2e-sf",
 "deployment": "Common",
 "modelUrl": "/models/ships/minbari-tigara-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":22,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "activationEvidence": {
  "hullId": "minbari-tigarin-v4-2e-v4",
  "dataRevision": 1,
  "sourceSha256": "b8203dc349a87b8fec65f6d5de13b43aedb8518f429867a3f06f02ea49f2bea8",
  "sourceReview": "Original Variants 4 V4 2E/V4 p1; inspected ratings, movement, hit charts, armour labels, mounts, hangar and Tigara Common designation. Aft laser mounts 5 and 6 corrected to printed armour 3 in eed9a5a. Documented in docs/minbari-batch-activation-review.md. Automated acceptance for manual gameplay testing; tactical artistic appearance not independently accepted.",
  "recordSha256": "26af243f899a9724c26d78cad232ec6713ee67b93f835a28602c075f94209350",
  "assets": {
    "schematic": "a1d0b19da26ec1ec8c13003e0e907db7457271988d56639b170b2333d433978f",
    "editable": "1b38ed6f8b8505bd0d15e9bbdd4c1c07ff9bacbf0710674786ec7b98af562e3d",
    "model": "50dd6d52aa40e79b2e99a97fedb37f34483fbb48cc2c8db0090425df5ab5f91d"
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
    "reference": "Run 47589239870, job 145891450830: editable SCS, damage coordinates, responsive layout, real textured model preview. Tactical orientation/scale subject to manual testing."
  }
},
 "importContractVersion": 2
};
