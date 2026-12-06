// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-neshatan-v2-2e-sf-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-neshatan-v2-2e-sf",
 "name": "Neshatan Gunship",
 "faction": "Minbari",
 "class": "capital",
 "dataRevision": 1,
 "source": {"publication":"Neshatan Gunship SCS — Ships of the Fleet","revision":"Version 2: 2E/SF","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari neshatan gunship.pdf","sha256":"49627c8e548c0f133bddb620b613c77b6acb1b9f810f27c7f917138080597a19","classification":"official-aog"},
 "serviceYear": 2251,
 "combatPoints": 2300,
 "rammingFactor": 350,
 "jumpDelay": 10,
 "initiativeBonus": 1,
 "extraPower": -6,
 "sensorStrength": 12,
 "engineEfficiency": {"power":4,"thrust":1},
 "accelerationCost": 5,
 "pivotCost": [5,5],
 "rollCost": [5,5],
 "turnCost": [2,3,4,6,7,8,10,11,12,14,15,16],
 "turnDelay": [2,3,4,6,7,8,10,11,12,14,15,16],
 "turnCostRatio": {"numerator":4,"denominator":3},
 "turnDelayRatio": {"numerator":4,"denominator":3},
 "defence": {"forward":16,"aft":16,"port":19,"starboard":19},
 "agile": false,
 "graviticDrive": true,
 "shuttles": 0,
 "hangarRate": 2,
 "hangar": {"fighters":0,"shuttles":0,"flyers":2},
 "combatFlyers": {"capacity":2,"combatPointsEach":70,"thrust":10,"defence":[9,7],"armour":1,"offensiveBonus":4,"initiativeBonus":10,"damageBoxesEach":16,"weapon":"Two Light Fusion Cannons","damagePerGun":"1d6+4","rangePenaltyPerHex":-2,"rateOfFire":"1 per turn"},
 "fighterComplement": [],
 "weapons": [{"id":"neutron-laser","mounts":10},{"id":"fusion-cannon","mounts":5}],
 "weaponMounts": [{"id":"nl_1","mountNumber":1,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_2","mountNumber":2,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_3","mountNumber":3,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_4","mountNumber":4,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_5","mountNumber":5,"weaponId":"neutron-laser","section":"port","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_6","mountNumber":6,"weaponId":"neutron-laser","section":"starboard","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_7","mountNumber":7,"weaponId":"neutron-laser","section":"aft","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_8","mountNumber":8,"weaponId":"neutron-laser","section":"aft","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_9","mountNumber":9,"weaponId":"neutron-laser","section":"aft","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_10","mountNumber":10,"weaponId":"neutron-laser","section":"aft","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_11","mountNumber":11,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_12","mountNumber":12,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_13","mountNumber":13,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_14","mountNumber":14,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_15","mountNumber":15,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Neshatan Gunship SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,4,"retro_thrust"],[5,9,"neutron_laser"],[10,10,"fusion_cannon"],[11,18,"forward_structure"],[19,20,"primary"]],"port":[[1,4,"side_thrust"],[5,7,"neutron_laser"],[8,8,"fusion_cannon"],[9,18,"side_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,10,"neutron_laser"],[11,12,"fusion_cannon"],[13,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,7,"primary_structure"],[8,9,"engine"],[10,12,"jump_drive"],[13,14,"jammer"],[15,16,"sensors"],[17,17,"hangar"],[18,19,"reactor"],[20,20,"command"]],"starboard":[[1,4,"side_thrust"],[5,7,"neutron_laser"],[8,8,"fusion_cannon"],[9,18,"side_structure"],[19,20,"primary"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_thrust"],"neutron_laser":["nl_1","nl_2","nl_3","nl_4"],"fusion_cannon":["fu_11"],"forward_structure":["forward_structure"]},"port":{"side_thrust":["port_thrust"],"neutron_laser":["nl_5"],"fusion_cannon":["fu_12"],"side_structure":["port_structure"]},"aft":{"main_thrust":["main_thrust"],"neutron_laser":["nl_7","nl_8","nl_9","nl_10"],"fusion_cannon":["fu_14","fu_15"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"engine":["engine"],"jump_drive":["jump_aft_centre"],"jammer":["jammer"],"sensors":["sensors"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]},"starboard":{"side_thrust":["starboard_thrust"],"neutron_laser":["nl_6"],"fusion_cannon":["fu_13"],"side_structure":["starboard_structure"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":743,"sourceSha256":"49627c8e548c0f133bddb620b613c77b6acb1b9f810f27c7f917138080597a19","combatFlyerBoxes":32},
 "scsImage": "/images/neshatan-v2-schematic.svg",
 "modelUrl": "/models/ships/minbari-neshatan-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":22,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Gravitic Drive System"],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":31,"damageBoxCount":743,"mountCount":15,"sourceReviewed":true,"readyForCombat":true},
 "powerShortage": 6,
 "limitedDeploymentPercent": 33,
 "activationEvidence": {
  "hullId": "minbari-neshatan-v2-2e-sf",
  "dataRevision": 1,
  "sourceSha256": "49627c8e548c0f133bddb620b613c77b6acb1b9f810f27c7f917138080597a19",
  "sourceReview": "Original Ships of the Fleet V2 2E/SF p1; inspected ratings, movement, hit charts, armour labels, mounts, power shortage -6 and Limited Deployment 33%. Existing count-based round-up convention retained. Documented in docs/minbari-batch-activation-review.md. Automated acceptance for manual gameplay testing; tactical artistic appearance not independently accepted.",
  "recordSha256": "15082f3df0d0bca50bef743ac1e2c9d06eeac8cc63892321adcaf52eb58cb92f",
  "assets": {
    "schematic": "0f361789b99dbcef03c29110496da5e4d23e8edece8c10d196393b734496373c",
    "editable": "1a0358bd92044029dd3600d69e566d98c98a248b7f8a9e429de9d6b7376ef244",
    "model": "75606451bf3ff1ccb38d2701b3fe112d018157dd1c8af11044b7445a5af4f536"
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
    "reference": "Run 47589239870, job 145891450887: editable SCS, damage coordinates, responsive layout, real textured model preview. Tactical orientation/scale subject to manual testing."
  }
},
 "importContractVersion": 2
};
