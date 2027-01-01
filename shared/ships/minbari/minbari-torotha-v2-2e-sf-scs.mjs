// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","aft","primary"],
  "source": {"sha256":"d4a97d0db5f0613a6d46f106487cf6f4f9346c11c8fc31f70fcd66dcadc90e44"},
  "compactSystems": [
    {"id":"retro_thrust","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4,4],"origin":[297,203.4999]},"properties":{"verified":true,"iconValue":5}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[211.4998,411.5]},"properties":{"verified":true,"iconValue":4}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[396.0001,412.25]},"properties":{"verified":true,"iconValue":4}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4,4],"origin":[297,419.4999]},"properties":{"verified":true,"iconValue":9,"sensorStrength":9,"powerRequired":4}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[293.5,484.7499]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5],"origin":[346.5,499.1249]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[2],"origin":[247.5,500.4999]},"properties":{"verified":true,"iconValue":1}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[3,3,5,3],"origin":[229.5,554.5]},"properties":{"verified":true,"iconValue":8}},
    {"id":"jammer","typeId":"jammer","section":"primary","armour":4,"grid":{"rows":[4,4],"origin":[347.625,564.6252]},"properties":{"verified":true,"powerRequired":5}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[4,4,4,4],"origin":[297,617.4999]},"properties":{"verified":true}},
    {"id":"main_thrust","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[7,7,7],"origin":[286.5,720.5002]},"properties":{"verified":true,"iconValue":8}},
    {"id":"md_1","typeId":"weapon:molecular-disruptor","section":"forward","armour":3,"grid":{"rows":[2,2,2,2],"origin":[253.75,273.9155]},"properties":{"verified":true,"mountNumber":1,"displayName":"Molecular Disruptor · Mount 1"}},
    {"id":"md_2","typeId":"weapon:molecular-disruptor","section":"forward","armour":3,"grid":{"rows":[2,2,2,2],"origin":[353.25,273.4155]},"properties":{"verified":true,"mountNumber":2,"displayName":"Molecular Disruptor · Mount 2"}},
    {"id":"fu_3","typeId":"weapon:fusion-cannon","section":"forward","armour":3,"grid":{"rows":[1,1,3,3],"origin":[207,338.4999]},"properties":{"verified":true,"mountNumber":3,"displayName":"Fusion Cannon · Mount 3"}},
    {"id":"fu_4","typeId":"weapon:fusion-cannon","section":"forward","armour":3,"grid":{"rows":[1,1,3,3],"origin":[393.25,338.4997]},"properties":{"verified":true,"mountNumber":4,"displayName":"Fusion Cannon · Mount 4"}},
    {"id":"fu_5","typeId":"weapon:fusion-cannon","section":"aft","armour":3,"grid":{"rows":[3,3,1,1],"origin":[227.25,698.5002]},"properties":{"verified":true,"mountNumber":5,"displayName":"Fusion Cannon · Mount 5"}},
    {"id":"fu_6","typeId":"weapon:fusion-cannon","section":"aft","armour":3,"grid":{"rows":[3,3,1,1],"origin":[375.75,698.5002]},"properties":{"verified":true,"mountNumber":6,"displayName":"Fusion Cannon · Mount 6"}},
    {"id":"ep_7","typeId":"weapon:electro-pulse-gun","section":"forward","armour":2,"grid":{"rows":[3,3],"origin":[301,333.9999]},"properties":{"verified":true,"mountNumber":7,"displayName":"Electro Pulse Gun · Mount 7"}}
  ]
};
export default expandCompactHull({scs}).scs;
