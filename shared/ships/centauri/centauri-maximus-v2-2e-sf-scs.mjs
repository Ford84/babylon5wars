// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "source": {"publication":"Centauri Maximus Defense Frigate SCS — Ships of the Fleet","revision":"Version 2: 2E/SF","page":1,"archiveMember":"Ships of the Fleet/centauri maximus defense frigate.pdf","sha256":"d9a3166864a71a280c8d0f21e1c3996869f440da960bd05e1ce21e343c59169a"},
  "compactSystems": [
    {"id":"forward_port_thrust","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,5],"origin":[189,397]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_starboard_thrust","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,5],"origin":[398.25,397]},"properties":{"verified":true,"iconValue":3}},
    {"id":"twin_1","typeId":"weapon:twin-array","section":"forward","armour":2,"grid":{"rows":[3,3],"origin":[261,394.75]},"properties":{"verified":true,"mountNumber":1,"displayName":"Twin Array · Mount 1"}},
    {"id":"twin_2","typeId":"weapon:twin-array","section":"forward","armour":2,"grid":{"rows":[3,3],"origin":[342,394.75]},"properties":{"verified":true,"mountNumber":2,"displayName":"Twin Array · Mount 2"}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":3,"grid":{"rows":[2,2,2,2,2],"origin":[60.75,483.5]},"properties":{"verified":true,"iconValue":4}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":3,"grid":{"rows":[2,2,2,2,2],"origin":[544.5,484]},"properties":{"verified":true,"iconValue":4}},
    {"id":"guardian_5","typeId":"weapon:guardian-array","section":"primary","armour":0,"grid":{"rows":[2,2],"origin":[128.75,507.25]},"properties":{"verified":true,"mountNumber":5,"displayName":"Guardian Array · Mount 5"}},
    {"id":"guardian_6","typeId":"weapon:guardian-array","section":"primary","armour":0,"grid":{"rows":[2,2],"origin":[481,507.25]},"properties":{"verified":true,"mountNumber":6,"displayName":"Guardian Array · Mount 6"}},
    {"id":"guardian_7","typeId":"weapon:guardian-array","section":"primary","armour":0,"grid":{"rows":[2,2],"origin":[344.75,549.5]},"properties":{"verified":true,"mountNumber":7,"displayName":"Guardian Array · Mount 7"}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[9,9,9,9,9],"origin":[281.25,473.5]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[1],"origin":[185.75,484.75]},"properties":{"verified":true,"iconValue":1}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[1,3,3,1],"origin":[420.75,479.25]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4],"origin":[189,536.5]},"properties":{"verified":true,"iconValue":8,"sensorStrength":8,"powerRequired":4}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[2,5,5],"rects":[[263.25,537.75,270,544.5],[276.75,537.75,283.5,544.5],[256.5,544.5,263.25,551.25],[263.25,544.5,270,551.25],[270,544.5,276.75,551.25],[276.75,544.5,283.5,551.25],[283.5,544.5,290.25,551.25],[256.5,551.25,263.25,558],[263.25,551.25,270,558],[270,551.25,276.75,558],[276.75,551.25,283.5,558],[283.5,551.25,290.25,558]]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[3,5,3],"origin":[409.5,533.25]},"properties":{"verified":true,"iconValue":10}},
    {"id":"twin_3","typeId":"weapon:twin-array","section":"aft","armour":2,"grid":{"rows":[3,3],"origin":[191.25,597.25]},"properties":{"verified":true,"mountNumber":3,"displayName":"Twin Array · Mount 3"}},
    {"id":"twin_4","typeId":"weapon:twin-array","section":"aft","armour":2,"grid":{"rows":[3,3],"origin":[407.25,597.25]},"properties":{"verified":true,"mountNumber":4,"displayName":"Twin Array · Mount 4"}},
    {"id":"aft_port_thrust","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[2,5,5],"rects":[[247.75,642.25,254.5,649],[254.5,642.25,261.25,649],[237.5,649,244.25,655.75],[244.25,649,251,655.75],[251,649,257.75,655.75],[257.75,649,264.5,655.75],[264.5,649,271.25,655.75],[237.5,655.75,244.25,662.5],[244.25,655.75,251,662.5],[251,655.75,257.75,662.5],[257.75,655.75,264.5,662.5],[264.5,655.75,271.25,662.5]]},"properties":{"verified":true,"iconValue":5}},
    {"id":"aft_starboard_thrust","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[2,5,5],"rects":[[360.25,642.25,367,649],[367,642.25,373.75,649],[350,649,356.75,655.75],[356.75,649,363.5,655.75],[363.5,649,370.25,655.75],[370.25,649,377,655.75],[377,649,383.75,655.75],[350,655.75,356.75,662.5],[356.75,655.75,363.5,662.5],[363.5,655.75,370.25,662.5],[370.25,655.75,377,662.5],[377,655.75,383.75,662.5]]},"properties":{"verified":true,"iconValue":5}}
  ]
};
export default expandCompactHull({scs}).scs;
