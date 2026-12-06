// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-grey-sharlin-v2-2e-sf-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-grey-sharlin-v2-2e-sf",
 "name": "Grey Sharlin War Cruiser",
 "faction": "Minbari",
 "class": "capital",
 "dataRevision": 1,
 "source": {"publication":"Grey Sharlin War Cruiser SCS — Ships of the Fleet","revision":"Version 2: 2E/SF","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari grey sharlin.pdf","sha256":"63bf07d0775d32e9da83278fec66f3bb989e413b2529bb5858188a03838bf038","classification":"official-aog"},
 "serviceYear": 2058,
 "combatPoints": 2100,
 "rammingFactor": 440,
 "jumpDelay": 10,
 "initiativeBonus": 1,
 "extraPower": 0,
 "sensorStrength": 14,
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
 "weaponMounts": [{"id":"nl_1","mountNumber":1,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_2","mountNumber":2,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_3","mountNumber":3,"weaponId":"neutron-laser","section":"port","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_4","mountNumber":4,"weaponId":"neutron-laser","section":"starboard","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_5","mountNumber":5,"weaponId":"neutron-laser","section":"aft","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_6","mountNumber":6,"weaponId":"neutron-laser","section":"aft","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_7","mountNumber":7,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_8","mountNumber":8,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_9","mountNumber":9,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_10","mountNumber":10,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_11","mountNumber":11,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_12","mountNumber":12,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_13","mountNumber":13,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_14","mountNumber":14,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_15","mountNumber":15,"weaponId":"fusion-cannon","section":"port","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":300,"coverageDegrees":120,"orientation":"portAft","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_16","mountNumber":16,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_17","mountNumber":17,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_18","mountNumber":18,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_19","mountNumber":19,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_20","mountNumber":20,"weaponId":"fusion-cannon","section":"starboard","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":60,"end":180,"coverageDegrees":120,"orientation":"starboardAft","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_21","mountNumber":21,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_22","mountNumber":22,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_23","mountNumber":23,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_24","mountNumber":24,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ep_25","mountNumber":25,"weaponId":"electro-pulse-gun","section":"forward","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Grey Sharlin War Cruiser SCS — Ships of the Fleet, Version 2: 2E/SF, p.1, printed shaded hex-sector beside physical installation; see source notes."}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,3,"retro_thrust"],[4,7,"neutron_laser"],[8,11,"fusion_cannon"],[12,12,"electro_pulse_gun"],[13,18,"forward_structure"],[19,20,"primary"]],"port":[[1,3,"side_thrust"],[4,8,"fusion_cannon"],[9,11,"neutron_laser"],[12,18,"side_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,9,"fusion_cannon"],[10,12,"neutron_laser"],[13,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,6,"primary_structure"],[7,8,"engine"],[9,10,"jump_drive"],[11,11,"tractor"],[12,13,"jammer"],[14,15,"sensors"],[16,17,"hangar"],[18,19,"reactor"],[20,20,"command"]],"starboard":[[1,3,"side_thrust"],[4,8,"fusion_cannon"],[9,11,"neutron_laser"],[12,18,"side_structure"],[19,20,"primary"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_port_thrust","retro_starboard_thrust"],"neutron_laser":["nl_1","nl_2"],"fusion_cannon":["fu_7","fu_8","fu_9","fu_10"],"electro_pulse_gun":["ep_25"],"forward_structure":["forward_structure"]},"port":{"side_thrust":["port_thrust"],"fusion_cannon":["fu_11","fu_12","fu_13","fu_14","fu_15"],"neutron_laser":["nl_3"],"side_structure":["port_structure"]},"aft":{"main_thrust":["main_thrust"],"fusion_cannon":["fu_21","fu_22","fu_23","fu_24"],"neutron_laser":["nl_5","nl_6"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"engine":["engine"],"jump_drive":["jump_aft_centre"],"tractor":["tractor"],"jammer":["jammer"],"sensors":["sensors"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]},"starboard":{"side_thrust":["starboard_thrust"],"fusion_cannon":["fu_16","fu_17","fu_18","fu_19","fu_20"],"neutron_laser":["nl_4"],"side_structure":["starboard_structure"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":943,"sourceSha256":"63bf07d0775d32e9da83278fec66f3bb989e413b2529bb5858188a03838bf038","combatFlyerBoxes":64},
 "scsImage": "/images/grey-sharlin-v2-schematic.svg",
 "modelDeferred": false,
 "modelUrl": "/models/ships/minbari-sharlin-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":26,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Gravitic Drive System"],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":43,"damageBoxCount":943,"mountCount":25,"sourceReviewed":true,"readyForCombat":true},
 "variantOf": "minbari-sharlin-v3-2e-sf",
 "deployment": "Unique",
 "uniqueVessel": true,
 "activationEvidence": {
  "hullId": "minbari-grey-sharlin-v2-2e-sf",
  "dataRevision": 1,
  "sourceSha256": "63bf07d0775d32e9da83278fec66f3bb989e413b2529bb5858188a03838bf038",
  "sourceReview": "Original Ships of the Fleet V2 2E/SF p1; inspected ratings, movement, hit charts, armour labels, mounts, hangar and Sharlin Unique designation. Tractor power printed as question mark; retain reviewed generic tractor policy. Documented in docs/minbari-batch-activation-review.md. Automated acceptance for manual gameplay testing; tactical artistic appearance not independently accepted.",
  "recordSha256": "52105f6537524cb9f46e23408c2a3fbb20a713cb316b518e65b1627851b8c359",
  "assets": {
    "schematic": "596a047f1505428b5fddebd46b02eca5f3820b36b9a635c47bd95d1b146be357",
    "editable": "596a047f1505428b5fddebd46b02eca5f3820b36b9a635c47bd95d1b146be357",
    "model": "7ca1ad3d27fa90ec9f993e648429025f4777b9099f4825de434b8f88f55e9a50"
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
    "reference": "Run 47589239870, job 145891450859: editable SCS, damage coordinates, responsive layout, real textured model preview. Tactical orientation/scale subject to manual testing."
  }
},
 "importContractVersion": 2
};
