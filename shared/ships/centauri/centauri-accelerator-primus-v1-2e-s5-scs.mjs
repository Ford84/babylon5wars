// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "source": {"publication":"Centauri Accelerator Primus Battlecruiser — Showdowns 5","revision":"Version 1: 2E/S5","page":1,"archiveMember":"Showdowns-5/centauri accelerator primus.pdf","sha256":"15079c67e48b6a5d1bc9521f5a3cf81061f2b203de81dd1d2d0ba45a7c6d434f","publicationStatus":"official-published","classification":"official-aog"},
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
    {"id":"reactor","typeId":"reactor","section":"primary","armour":8,"grid":{"rows":[2,5,5,5,5],"rects":[[351,391.5,357.75,398.25],[364.5,391.5,371.25,398.25],[344.25,398.25,351,405],[351,398.25,357.75,405],[357.75,398.25,364.5,405],[364.5,398.25,371.25,405],[371.25,398.25,378,405],[344.25,405,351,411.75],[351,405,357.75,411.75],[357.75,405,364.5,411.75],[364.5,405,371.25,411.75],[371.25,405,378,411.75],[344.25,411.75,351,418.5],[351,411.75,357.75,418.5],[357.75,411.75,364.5,418.5],[364.5,411.75,371.25,418.5],[371.25,411.75,378,418.5],[344.25,418.5,351,425.25],[351,418.5,357.75,425.25],[357.75,418.5,364.5,425.25],[364.5,418.5,371.25,425.25],[371.25,418.5,378,425.25]]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":7,"grid":{"rows":[4,4,4,2],"rects":[[243,392.5,249.75,399.25],[249.75,392.5,256.5,399.25],[256.5,392.5,263.25,399.25],[263.25,392.5,270,399.25],[243,399.25,249.75,406],[249.75,399.25,256.5,406],[256.5,399.25,263.25,406],[263.25,399.25,270,406],[243,406,249.75,412.75],[249.75,406,256.5,412.75],[256.5,406,263.25,412.75],[263.25,406,270,412.75],[247.5,412.75,254.25,419.5],[258.75,412.75,265.5,419.5]]},"properties":{"verified":true,"iconValue":6}},
    {"id":"engine","typeId":"engine","section":"primary","armour":7,"grid":{"rows":[3,5,5,5],"origin":[292.5,422.25]},"properties":{"verified":true,"iconValue":10}},
    {"id":"command","typeId":"command","section":"primary","armour":7,"grid":{"rows":[4,4,4,4,4],"origin":[332.5,473.5]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":7,"grid":{"rows":[2,4,4,4,4],"origin":[254.25,478]},"properties":{"verified":true,"iconValue":8,"powerRequired":5,"sensorStrength":8}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"aft","armour":6,"grid":{"rows":[5,5,5,5,5],"origin":[293.75,624.25]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"plasma_1","typeId":"weapon:plasma-accelerator","section":"port","armour":5,"grid":{"rows":[5,5],"origin":[76.5,462.25]},"properties":{"verified":true,"mountNumber":1,"displayName":"Plasma Accelerator · Mount 1"}},
    {"id":"plasma_2","typeId":"weapon:plasma-accelerator","section":"port","armour":5,"grid":{"rows":[5,5],"origin":[47.25,534.25]},"properties":{"verified":true,"mountNumber":2,"displayName":"Plasma Accelerator · Mount 2"}},
    {"id":"plasma_3","typeId":"weapon:plasma-accelerator","section":"starboard","armour":5,"grid":{"rows":[5,5],"origin":[509.625,463.375]},"properties":{"verified":true,"mountNumber":3,"displayName":"Plasma Accelerator · Mount 3"}},
    {"id":"plasma_4","typeId":"weapon:plasma-accelerator","section":"starboard","armour":5,"grid":{"rows":[5,5],"origin":[540,536.5]},"properties":{"verified":true,"mountNumber":4,"displayName":"Plasma Accelerator · Mount 4"}},
    {"id":"twin_5","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[243,259.75]},"properties":{"verified":true,"mountNumber":5,"displayName":"Twin Array · Mount 5"}},
    {"id":"twin_6","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[229.5,311.5]},"properties":{"verified":true,"mountNumber":6,"displayName":"Twin Array · Mount 6"}},
    {"id":"twin_7","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[357.75,259.75]},"properties":{"verified":true,"mountNumber":7,"displayName":"Twin Array · Mount 7"}},
    {"id":"twin_8","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[371.25,311.5]},"properties":{"verified":true,"mountNumber":8,"displayName":"Twin Array · Mount 8"}},
    {"id":"twin_9","typeId":"weapon:twin-array","section":"port","armour":3,"grid":{"rows":[3,3],"origin":[126,525.75]},"properties":{"verified":true,"mountNumber":9,"displayName":"Twin Array · Mount 9"}},
    {"id":"twin_10","typeId":"weapon:twin-array","section":"port","armour":3,"grid":{"rows":[3,3],"origin":[126,579.25]},"properties":{"verified":true,"mountNumber":10,"displayName":"Twin Array · Mount 10"}},
    {"id":"twin_11","typeId":"weapon:twin-array","section":"starboard","armour":3,"grid":{"rows":[3,3],"origin":[474.75,524.626]},"properties":{"verified":true,"mountNumber":11,"displayName":"Twin Array · Mount 11"}},
    {"id":"twin_12","typeId":"weapon:twin-array","section":"starboard","armour":3,"grid":{"rows":[3,3],"origin":[474.75,578.126]},"properties":{"verified":true,"mountNumber":12,"displayName":"Twin Array · Mount 12"}}
  ]
};
export default expandCompactHull({scs}).scs;
