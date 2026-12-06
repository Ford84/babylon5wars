// Source-backed hull record; weapon installations are IDs and counts.
import scs from "./minbari-rolentha-v2-2e-sf2-scs.mjs";
export default {
 "schemaVersion": 2,
 "id": "minbari-rolentha-v2-2e-sf2",
 "name": "Rolentha Combat Tug (Minbari Service)",
 "faction": "Minbari",
 "class": "heavy_combat",
 "dataRevision": 1,
 "source": {"publication":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet","revision":"Version 2: 2E/SF2","page":1,"archiveMember":"Minbari/Ships of the Fleet/minbari rolentha combat tug.pdf","sha256":"616560e4deba805d0a60e18a6a152cc5888f27837c07b344ee36bf1cc35b588f","classification":"official-aog"},
 "serviceYear": 2267,
 "combatPoints": 800,
 "rammingFactor": 120,
 "jumpDelay": null,
 "initiativeBonus": 5,
 "extraPower": 0,
 "sensorStrength": 8,
 "engineEfficiency": {"power":3,"thrust":1},
 "accelerationCost": 3,
 "pivotCost": [4,4],
 "rollCost": [3,3],
 "turnCost": [2,3,4,6,7,8,10,11,12,14,15,16],
 "turnDelay": [2,3,4,6,7,8,10,11,12,14,15,16],
 "turnCostRatio": {"numerator":4,"denominator":3},
 "turnDelayRatio": {"numerator":4,"denominator":3},
 "defence": {"forward":17,"aft":17,"port":17,"starboard":17},
 "agile": false,
 "graviticDrive": true,
 "shuttles": 0,
 "hangarRate": 2,
 "hangar": {"fighters":0,"shuttles":0,"flyers":2},
 "combatFlyers": {"capacity":2,"combatPointsEach":70,"thrust":10,"defence":[9,7],"armour":1,"offensiveBonus":4,"initiativeBonus":10,"damageBoxesEach":16,"weapon":"Two Light Fusion Cannons","damagePerGun":"1d6+4","rangePenaltyPerHex":-2,"rateOfFire":"1 per turn"},
 "fighterComplement": [],
 "weapons": [{"id":"neutron-laser","mounts":4},{"id":"fusion-cannon","mounts":8},{"id":"electro-pulse-gun","mounts":1}],
 "weaponMounts": [{"id":"nl_1","mountNumber":1,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_2","mountNumber":2,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_3","mountNumber":3,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":240,"end":0,"coverageDegrees":120,"orientation":"portForward","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"nl_4","mountNumber":4,"weaponId":"neutron-laser","section":"forward","armour":4,"damageBoxes":10,"arc":{"verified":true,"start":0,"end":120,"coverageDegrees":120,"orientation":"starboardForward","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_5","mountNumber":5,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_6","mountNumber":6,"weaponId":"fusion-cannon","section":"forward","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_7","mountNumber":7,"weaponId":"fusion-cannon","section":"primary","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":180,"end":0,"coverageDegrees":180,"orientation":"port","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_8","mountNumber":8,"weaponId":"fusion-cannon","section":"primary","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":0,"end":180,"coverageDegrees":180,"orientation":"starboard","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_9","mountNumber":9,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_10","mountNumber":10,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_11","mountNumber":11,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"fu_12","mountNumber":12,"weaponId":"fusion-cannon","section":"aft","armour":3,"damageBoxes":8,"arc":{"verified":true,"start":120,"end":240,"coverageDegrees":120,"orientation":"aft","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}},{"id":"ep_13","mountNumber":13,"weaponId":"electro-pulse-gun","section":"forward","armour":2,"damageBoxes":6,"arc":{"verified":true,"start":300,"end":60,"coverageDegrees":120,"orientation":"forward","source":"Rolentha Combat Tug (Minbari Service) SCS — Ships of the Fleet, Version 2: 2E/SF2, p.1, printed shaded hex-sector beside physical installation; see source notes."}}],
 "scs": scs,
 "hitCharts": {"forward":[[1,4,"retro_thrust"],[5,6,"fusion_cannon"],[7,10,"neutron_laser"],[11,12,"electro_pulse_gun"],[13,18,"forward_structure"],[19,20,"primary"]],"aft":[[1,6,"main_thrust"],[7,8,"fusion_cannon"],[9,10,"tractor"],[11,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,7,"primary_structure"],[8,9,"jammer"],[10,11,"fusion_cannon"],[12,13,"side_thrust"],[14,15,"sensors"],[16,16,"engine"],[17,17,"hangar"],[18,19,"reactor"],[20,20,"command"]]},
 "hitLocationOverrides": {"forward":{"retro_thrust":["retro_thrust"],"fusion_cannon":["fu_5","fu_6"],"neutron_laser":["nl_1","nl_2","nl_3","nl_4"],"electro_pulse_gun":["ep_13"],"forward_structure":["forward_structure"]},"aft":{"main_thrust":["main_thrust"],"fusion_cannon":["fu_9","fu_10","fu_11","fu_12"],"tractor":["tractor_14","tractor_15"],"aft_structure":["aft_structure"]},"primary":{"primary_structure":["primary_structure"],"jammer":["jammer"],"fusion_cannon":["fu_7","fu_8"],"side_thrust":["port_thrust","starboard_thrust"],"sensors":["sensors"],"engine":["engine"],"hangar":["hangar"],"reactor":["reactor"],"command":["command"]}},
 "damageDiagram": {"status":"source-vector-geometry-reviewed","verifiedIndividualBoxes":true,"verifiedArmour":true,"totalBoxes":440,"sourceSha256":"616560e4deba805d0a60e18a6a152cc5888f27837c07b344ee36bf1cc35b588f","combatFlyerBoxes":32},
 "scsImage": "/images/rolentha-v2-schematic.svg",
 "modelDeferred": false,
 "modelUrl": "/models/ships/minbari-rolatha-textured.glb.gz",
 "modelFormat": "glb-gzip",
 "modelConfig": {"mapSize":20,"mapRotation":[0,0,0],"previewSize":28,"previewRotation":[0,0,0]},
 "selectable": true,
 "automaticCombatReady": true,
 "specialNotes": ["Gravitic Drive System","Protectorate base 725 points; Minbari service adds 75 points, jammer primary hit on 8-9 and Rare deployment. Rogata parent not registered."],
 "verification": {"valid":true,"issues":[],"warnings":[],"systemCount":28,"damageBoxCount":440,"mountCount":13,"sourceReviewed":true,"readyForCombat":true},
 "variantOf": "minbari-rogata-v2-2e-sf",
 "deployment": "Rare",
 "activationEvidence": {
  "hullId": "minbari-rolentha-v2-2e-sf2",
  "dataRevision": 1,
  "sourceSha256": "616560e4deba805d0a60e18a6a152cc5888f27837c07b344ee36bf1cc35b588f",
  "sourceReview": "Original Ships of the Fleet V2 2E/SF2 p1; printed Rogata Common (Rare in Minbari service), 725 base +75 and jammer primary hit on 8–9. Historical parent registered in deployment-only family registry. Documented in docs/minbari-batch-activation-review.md; automated acceptance for manual gameplay testing, tactical artistic appearance not independently accepted.",
  "recordSha256": "f7c9d3685a8336c9c280a8e95e60dbd90652b984b9ebb4ceef01402c95fb48bb",
  "assets": {
    "schematic": "630d0b470f145d405c9166ed313a745fea1c931e9221f5cec207e3c0bb1a662d",
    "editable": "88a49d45b10bd548b4775c7835eef5fbc1cc53a1c4bcfdd72e8fc3861b07eebf",
    "model": "96317208d941ed64e1e8e3040c2b05af46a8de0a92171485cc64f44818b2e40c"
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
    "reference": "Run 47590576728 job 145895751585: editable SCS, damage coordinates, responsive layout and actual textured model preview."
  }
},
 "importContractVersion": 2
};
