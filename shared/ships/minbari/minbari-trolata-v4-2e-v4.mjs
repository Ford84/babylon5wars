// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-trolata-v4-2e-v4-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-trolata-v4-2e-v4",
 "name": "Trolata Armoured Cruiser",
 "faction": "Minbari",
 "class": "capital",
 "dataRevision": 1,
 "source": {"publication":"Trolata Armoured Cruiser SCS — Variants-4","revision":"Version 4: 2E/V4","page":1,"archiveMember":"Minbari/Variants-4/minbari trolata armored cruiser.pdf","sha256":"dad265ea29300a10a74c0e51ed13ebaef330ecb0b987369b862a4f58cae76029","classification":"official-aog"},
 "serviceYear": 2201,
 "combatPoints": 1100,
 "rammingFactor": 260,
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
 "defence": {"forward":16,"aft":16,"port":16,"starboard":16},
 "agile": false,
 "graviticDrive": true,
 "shuttles": 0,
 "hangarRate": 1,
 "hangar": {"fighters":0,"shuttles":0,"flyers":2},
 "combatFlyers": {"capacity":2,"combatPointsEach":70,"thrust":10,"defence":[9,7],"armour":1,"offensiveBonus":4,"initiativeBonus":10,"damageBoxesEach":16,"weapon":"Two Light Fusion Cannons","damagePerGun":"1d6+4","rangePenaltyPerHex":-2,"rateOfFire":"1 per turn"},
 "fighterComplement": [],
 "weapons": [{"id":"neutron-laser","mounts":2},{"id":"antimatter-converter","mounts":2},{"id":"fusion-cannon","mounts":12}],
 "weaponMounts": [{"id":"nl_1","mountNumber":1,"weaponId":"neutron-laser","section":"forward","armour":5,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_2","mountNumber":2,"weaponId":"neutron-laser","section":"forward","armour":5,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ac_3","mountNumber":3,"weaponId":"antimatter-converter","section":"port","armour":5,"damageBoxes":7,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ac_4","mountNumber":4,"weaponId":"antimatter-converter","section":"starboard","armour":5,"damageBoxes":7,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_5","mountNumber":5,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_6","mountNumber":6,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_7","mountNumber":7,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_8","mountNumber":8,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_9","mountNumber":9,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_10","mountNumber":10,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_11","mountNumber":11,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_12","mountNumber":12,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_13","mountNumber":13,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_14","mountNumber":14,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_15","mountNumber":15,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_16","mountNumber":16,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Trolata Armoured Cruiser SCS — Variants-4, Version 4: 2E/V4, p.1, printed shaded hex-sector beside physical installation; see source notes."}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,4,"retro_thrust"],[5,6,"neutron_laser"],[7,8,"fusion_cannon"],[9,18,"forward_structure"],[19,20,"primary"]],"port":[[1,4,"side_thrust"],[5,6,"antimatter_converter"],[7,9,"fusion_cannon"],[10,18,"side_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,12,"fusion_cannon"],[13,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,10,"primary_structure"],[11,12,"engine"],[13,14,"jammer"],[15,16,"sensors"],[17,17,"hangar"],[18,19,"reactor"],[20,20,"command"]],"starboard":[[1,4,"side_thrust"],[5,6,"antimatter_converter"],[7,9,"fusion_cannon"],[10,18,"side_structure"],[19,20,"primary"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_thrust"],"neutron_laser":["nl_1","nl_2"],"fusion_cannon":["fu_5","fu_6"],"forward_structure":["forward_structure"]},"port":{"side_thrust":["port_thrust"],"antimatter_converter":["ac_3"],"fusion_cannon":["fu_7","fu_8"],"side_structure":["port_structure"]},"aft":{"main_thrust":["main_thrust"],"fusion_cannon":["fu_11","fu_12","fu_13","fu_14","fu_15","fu_16"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"engine":["engine"],"jammer":["jammer"],"sensors":["sensors"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]},"starboard":{"side_thrust":["starboard_thrust"],"antimatter_converter":["ac_4"],"fusion_cannon":["fu_9","fu_10"],"side_structure":["starboard_structure"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":560,"sourceSha256":"dad265ea29300a10a74c0e51ed13ebaef330ecb0b987369b862a4f58cae76029","combatFlyerBoxes":32},
 "scsImage": "/images/trolata-v4-schematic.svg",
 "modelDeferred": false,
 "modelUrl": "/models/ships/minbari-neshatan-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":22,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Gravitic Drive System","Original has duplicate printed mount numbers 7 and 8 for the two forward and two port Fusion Cannons, with no 5 or 6. Working IDs 5 and 6 distinguish the two forward physical mounts; original SVG labels retained. Requires source correction review. Troligan parent not registered."],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":31,"damageBoxCount":560,"mountCount":16,"sourceReviewed":true,"readyForCombat":true},
 "variantOf": "minbari-troligan-v2-2e-sf",
 "deployment": "Uncommon",
 "activationEvidence": {
  "hullId": "minbari-trolata-v4-2e-v4",
  "dataRevision": 1,
  "sourceSha256": "dad265ea29300a10a74c0e51ed13ebaef330ecb0b987369b862a4f58cae76029",
  "sourceReview": "Original Variants 4 V4 2E/V4 p1; Troligan Uncommon. Printed duplicate 7/8 and absent 5/6 are retained in artwork; runtime physical IDs disambiguated. Historical parent registered in deployment-only family registry. Original printed hangar icon 1 (two flyer capacity), corrected both source geometry metadata and runtime rate. Corrected fingerprint verified in job 145895751273. Documented in docs/minbari-batch-activation-review.md; automated acceptance for manual gameplay testing, tactical artistic appearance not independently accepted.",
  "recordSha256": "cf10bfe43fa69cd32e90da3df5b3ba5fec8c39ae4127dd5a272b5f96e0b3fbe4",
  "assets": {
    "schematic": "1e44bf5408597da02410772499c22ad94fd1466ed20457cdd44b06ae909b9fe6",
    "editable": "af25705bed77f39f62ef0e5614700b33e2fe9e6abb4d3bd45d15a3a06a4c8228",
    "model": "75606451bf3ff1ccb38d2701b3fe112d018157dd1c8af11044b7445a5af4f536"
  },
  "rulesRegression": {
    "result": "passed",
    "reference": "PR #96 commit 160c066, run 47590576765 job 145895751618: 1434/1434; all 12 workflows passed."
  },
  "battleAcceptance": {
    "result": "passed",
    "reference": "Stage 2 run 47590576701 job 145895751259: 149/149 guided gameplay tests, including individual hull battles."
  },
  "browserAcceptance": {
    "result": "passed",
    "reference": "Run 47590576728 job 145895751549: editable SCS, damage coordinates, responsive layout and actual textured model preview."
  }
},
 "importContractVersion": 2
};
