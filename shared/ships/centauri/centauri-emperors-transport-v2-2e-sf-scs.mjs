// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "source": {"publication":"Centauri Emperor's Transport — Ships of the Fleet","revision":"Version 2: 2E/SF","page":1,"archiveMember":"Ships of the Fleet/centauri emperors transport.pdf","sha256":"6fff24f696937111eae377deec3625b0e7ca5aad5b2e2f0a00717b5f4c07ed73","publicationStatus":"official-published","classification":"official-aog"},
  "compactSystems": [
    {"id":"forward_port_thrust","typeId":"thruster","section":"forward","armour":6,"grid":{"rows":[5,5],"origin":[238.5,181]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_starboard_thrust","typeId":"thruster","section":"forward","armour":6,"grid":{"rows":[5,5],"origin":[348.75,181]},"properties":{"verified":true,"iconValue":3}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[3,3,3,3,3],"origin":[177.75,528.5]},"properties":{"verified":true,"iconValue":5}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[3,3,3,3,3],"origin":[416.25,528.5]},"properties":{"verified":true,"iconValue":5}},
    {"id":"aft_port_outer_thrust","typeId":"thruster","section":"aft","armour":5,"grid":{"rows":[4,4],"origin":[166.5,635.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"aft_starboard_outer_thrust","typeId":"thruster","section":"aft","armour":5,"grid":{"rows":[4,4],"origin":[425.25,635.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"aft_port_thrust","typeId":"thruster","section":"aft","armour":5,"grid":{"rows":[4,4],"origin":[222.75,682.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"aft_starboard_thrust","typeId":"thruster","section":"aft","armour":5,"grid":{"rows":[4,4],"origin":[369,682.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[6,12,12,12],"origin":[270,318.25]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":5,"grid":{"rows":[4,4,4,4,4,4,4,4,4,4,4,4,4,4],"origin":[175.5,419.5]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":5,"grid":{"rows":[4,4,4,4,4,4,4,4,4,4,4,4,4,4],"origin":[411.75,419.5]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":7,"grid":{"rows":[5,5,5,5,5,5,5,5],"origin":[294.75,525.25]},"properties":{"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":5,"grid":{"rows":[4,4,4,4,4,4,4,4,4,4],"origin":[297,691.75]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":7,"grid":{"rows":[3,5,5,5],"origin":[292.5,386.25]},"properties":{"verified":true,"iconValue":10}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":8,"grid":{"rows":[2,5,5,5,5],"rects":[[351,425.25,357.75,432],[364.5,425.25,371.25,432],[344.25,432,351,438.75],[351,432,357.75,438.75],[357.75,432,364.5,438.75],[364.5,432,371.25,438.75],[371.25,432,378,438.75],[344.25,438.75,351,445.5],[351,438.75,357.75,445.5],[357.75,438.75,364.5,445.5],[364.5,438.75,371.25,445.5],[371.25,438.75,378,445.5],[344.25,445.5,351,452.25],[351,445.5,357.75,452.25],[357.75,445.5,364.5,452.25],[364.5,445.5,371.25,452.25],[371.25,445.5,378,452.25],[344.25,452.25,351,459],[351,452.25,357.75,459],[357.75,452.25,364.5,459],[364.5,452.25,371.25,459],[371.25,452.25,378,459]]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":7,"grid":{"rows":[4,4,4,2],"rects":[[243,426.25,249.75,433],[249.75,426.25,256.5,433],[256.5,426.25,263.25,433],[263.25,426.25,270,433],[243,433,249.75,439.75],[249.75,433,256.5,439.75],[256.5,433,263.25,439.75],[263.25,433,270,439.75],[243,439.75,249.75,446.5],[249.75,439.75,256.5,446.5],[256.5,439.75,263.25,446.5],[263.25,439.75,270,446.5],[247.5,446.5,254.25,453.25],[258.75,446.5,265.5,453.25]]},"properties":{"verified":true,"iconValue":6}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":7,"grid":{"rows":[4,4,4,4,4],"origin":[297,464.5]},"properties":{"verified":true,"iconValue":10,"powerRequired":5,"sensorStrength":10}},
    {"id":"command","typeId":"command","section":"primary","armour":7,"grid":{"rows":[4,4,4,4,4],"origin":[352.75,516.25]},"properties":{"verified":true}},
    {"id":"command_secondary","typeId":"command","section":"primary","armour":9,"grid":{"rows":[4,4,4,4],"origin":[247,523]},"properties":{"verified":true}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"aft","armour":6,"grid":{"rows":[5,5,5,5,5],"origin":[293.75,624.25]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"twin_1","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[243,259.75]},"properties":{"verified":true,"mountNumber":1,"displayName":"Twin Array · Mount 1"}},
    {"id":"twin_2","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[357.75,259.75]},"properties":{"verified":true,"mountNumber":2,"displayName":"Twin Array · Mount 2"}},
    {"id":"twin_3","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[229.5,311.5]},"properties":{"verified":true,"mountNumber":3,"displayName":"Twin Array · Mount 3"}},
    {"id":"twin_4","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[371.25,311.5]},"properties":{"verified":true,"mountNumber":4,"displayName":"Twin Array · Mount 4"}},
    {"id":"twin_5","typeId":"weapon:twin-array","section":"port","armour":3,"grid":{"rows":[3,3],"origin":[126,525.75]},"properties":{"verified":true,"mountNumber":5,"displayName":"Twin Array · Mount 5"}},
    {"id":"twin_6","typeId":"weapon:twin-array","section":"port","armour":3,"grid":{"rows":[3,3],"origin":[126,579.25]},"properties":{"verified":true,"mountNumber":6,"displayName":"Twin Array · Mount 6"}},
    {"id":"twin_7","typeId":"weapon:twin-array","section":"starboard","armour":3,"grid":{"rows":[3,3],"origin":[474.75,524.626]},"properties":{"verified":true,"mountNumber":7,"displayName":"Twin Array · Mount 7"}},
    {"id":"twin_8","typeId":"weapon:twin-array","section":"starboard","armour":3,"grid":{"rows":[3,3],"origin":[474.75,578.126]},"properties":{"verified":true,"mountNumber":8,"displayName":"Twin Array · Mount 8"}}
  ]
};
export default expandCompactHull({scs}).scs;
