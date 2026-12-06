// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-tradana-v1-2e-s3-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-tradana-v1-2e-s3",
 "name": "Tradana Combat Frigate (Minbari Service)",
 "faction": "Minbari",
 "class": "medium",
 "dataRevision": 1,
 "source": {"publication":"Tradana Combat Frigate (Minbari Service) SCS — Showdowns-3","revision":"Version 1: 2E/S3","page":1,"archiveMember":"Minbari/Showdowns-3/minbari tradana.pdf","sha256":"032f906e7762f254b8db534660f85b221e553d7c61be34dc682fe5183eac171f","classification":"official-aog"},
 "serviceYear": 2266,
 "combatPoints": 575,
 "rammingFactor": 70,
 "jumpDelay": null,
 "initiativeBonus": 13,
 "extraPower": 0,
 "sensorStrength": 9,
 "engineEfficiency": {"power":2,"thrust":1},
 "accelerationCost": 3,
 "pivotCost": [2,2],
 "rollCost": [2,2],
 "turnCost": [1,2,2,3,4,4,5,6,6,7,8,8],
 "turnDelay": [1,2,2,3,4,4,5,6,6,7,8,8],
 "turnCostRatio": {"numerator":2,"denominator":3},
 "turnDelayRatio": {"numerator":2,"denominator":3},
 "defence": {"forward":15,"aft":15,"port":15,"starboard":15},
 "agile": false,
 "graviticDrive": true,
 "shuttles": 0,
 "hangarRate": 2,
 "hangar": {"fighters":0,"shuttles":0,"flyers":2},
 "combatFlyers": {"capacity":2,"combatPointsEach":70,"thrust":10,"defence":[9,7],"armour":1,"offensiveBonus":4,"initiativeBonus":10,"damageBoxesEach":16,"weapon":"Two Light Fusion Cannons","damagePerGun":"1d6+4","rangePenaltyPerHex":-2,"rateOfFire":"1 per turn"},
 "fighterComplement": [],
 "weapons": [{"id":"neutron-laser","mounts":2},{"id":"fusion-cannon","mounts":4},{"id":"electro-pulse-gun","mounts":3}],
 "weaponMounts": [{"id":"nl_1","mountNumber":1,"weaponId":"neutron-laser","section":"forward","armour":3,"damageBoxes":10,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Tradana Combat Frigate (Minbari Service) SCS — Showdowns-3, Version 1: 2E/S3, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_2","mountNumber":2,"weaponId":"neutron-laser","section":"forward","armour":3,"damageBoxes":10,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Tradana Combat Frigate (Minbari Service) SCS — Showdowns-3, Version 1: 2E/S3, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_3","mountNumber":3,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Tradana Combat Frigate (Minbari Service) SCS — Showdowns-3, Version 1: 2E/S3, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_4","mountNumber":4,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Tradana Combat Frigate (Minbari Service) SCS — Showdowns-3, Version 1: 2E/S3, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_5","mountNumber":5,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Tradana Combat Frigate (Minbari Service) SCS — Showdowns-3, Version 1: 2E/S3, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_6","mountNumber":6,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Tradana Combat Frigate (Minbari Service) SCS — Showdowns-3, Version 1: 2E/S3, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ep_7","mountNumber":7,"weaponId":"electro-pulse-gun","section":"forward","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Tradana Combat Frigate (Minbari Service) SCS — Showdowns-3, Version 1: 2E/S3, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ep_8","mountNumber":8,"weaponId":"electro-pulse-gun","section":"forward","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Tradana Combat Frigate (Minbari Service) SCS — Showdowns-3, Version 1: 2E/S3, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ep_9","mountNumber":9,"weaponId":"electro-pulse-gun","section":"aft","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Tradana Combat Frigate (Minbari Service) SCS — Showdowns-3, Version 1: 2E/S3, p.1, printed shaded hex-sector beside physical installation; see source notes."}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,6,"retro_thrust"],[7,9,"neutron_laser"],[10,11,"fusion_cannon"],[12,13,"electro_pulse_gun"],[14,17,"primary_structure"],[18,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,7,"electro_pulse_gun"],[8,10,"fusion_cannon"],[11,17,"primary_structure"],[18,20,"primary"]],"primary":[[1,8,"side_thrust"],[9,10,"jammer"],[11,12,"sensors"],[13,14,"engine"],[15,16,"hangar"],[17,19,"reactor"],[20,20,"command"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_thrust"],"neutron_laser":["nl_1","nl_2"],"fusion_cannon":["fu_3","fu_4"],"electro_pulse_gun":["ep_7","ep_8"],"primary_structure":["primary_structure"]},"aft":{"main_thrust":["main_thrust"],"electro_pulse_gun":["ep_9"],"fusion_cannon":["fu_5","fu_6"],"primary_structure":["primary_structure"]},"primary":{"side_thrust":["port_thrust","starboard_thrust"],"jammer":["jammer"],"sensors":["sensors"],"engine":["engine"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":257,"sourceSha256":"032f906e7762f254b8db534660f85b221e553d7c61be34dc682fe5183eac171f","combatFlyerBoxes":32},
 "scsImage": "/images/tradana-v1-schematic.svg",
 "modelUrl": "/models/ships/minbari-tradana-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":18,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Gravitic Drive System","Protectorate base 525 points; Minbari service adds 50 points, jammer primary hit on 9-10, Rare deployment. Medium ship has one shared Structure track. Torotha parent not registered.","Atmospheric Capable"],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":20,"damageBoxCount":257,"mountCount":9,"sourceReviewed":true,"readyForCombat":true},
 "variantOf": "minbari-torotha-v2-2e-sf",
 "deployment": "Rare",
 "atmosphericCapable": true,
 "activationEvidence": {
  "hullId": "minbari-tradana-v1-2e-s3",
  "dataRevision": 1,
  "sourceSha256": "032f906e7762f254b8db534660f85b221e553d7c61be34dc682fe5183eac171f",
  "sourceReview": "Original Showdowns 3 V1 2E/S3 p1; Torotha Uncommon (Rare in Minbari service), 525 base +50 and jammer primary hit on 9–10. Historical parent registered in deployment-only family registry. Documented in docs/minbari-batch-activation-review.md; automated acceptance for manual gameplay testing, tactical artistic appearance not independently accepted.",
  "recordSha256": "f5f514c81bfa2a41a121f05461de55fa6dd299bd023544e9e18ef8b63226a5f2",
  "assets": {
    "schematic": "1436df223d023e66482a663327af4307041bc99f093908dbed618122e8661c69",
    "editable": "1463d4c66f2f7296c5359c6e6102d5910098502df9efab63ed5cda323cfe3fa9",
    "model": "2683730007a9e8d5ae86f0bf2fc11d5971cfeedb5cd3d8fbaf35cb0fcd51a452"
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
    "reference": "Run 47590576728 job 145895751516: editable SCS, damage coordinates, responsive layout and actual textured model preview."
  }
},
 "importContractVersion": 2
};
