// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "source": {"sha256":"3968469514fedb36b6a5e0e801ce7e3a16a43ca0ada19473d6aa0ac84c047a32"},
  "compactSystems": [
    {"id":"retro_thrust","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4,4],"origin":[297,203.5]},"properties":{"verified":true,"iconValue":5}},
    {"id":"pulsar_1","typeId":"weapon:molecular-pulsar","section":"forward","armour":3,"grid":{"rows":[4,4],"rects":[[242.5,282.7495,249.25,289.5],[249.25,282.7495,256,289.5],[256,282.7495,262.75,289.5],[262.75,282.7495,269.5,289.5],[242.5,289.5,249.25,296.25],[249.25,289.5,256,296.25],[256,289.5,262.75,296.25],[262.75,289.5,269.5,296.25]]},"properties":{"verified":true,"mountNumber":1,"displayName":"Molecular Pulsar · Mount 1"}},
    {"id":"pulsar_3","typeId":"weapon:molecular-pulsar","section":"forward","armour":3,"grid":{"rows":[4,4],"rects":[[352.5,282.7495,359.25,289.5],[359.25,282.7495,366,289.5],[366,282.7495,372.75,289.5],[372.75,282.7495,379.5,289.5],[352.5,289.5,359.25,296.25],[359.25,289.5,366,296.25],[366,289.5,372.75,296.25],[372.75,289.5,379.5,296.25]]},"properties":{"verified":true,"mountNumber":3,"displayName":"Molecular Pulsar · Mount 3"}},
    {"id":"pulsar_2","typeId":"weapon:molecular-pulsar","section":"forward","armour":3,"grid":{"rows":[4,4],"rects":[[297.5,332.7495,304.25,339.5],[304.25,332.7495,311,339.5],[311,332.7495,317.75,339.5],[317.75,332.7495,324.5,339.5],[297.5,339.5,304.25,346.25],[304.25,339.5,311,346.25],[311,339.5,317.75,346.25],[317.75,339.5,324.5,346.25]]},"properties":{"verified":true,"mountNumber":2,"displayName":"Molecular Pulsar · Mount 2"}},
    {"id":"fusion_4","typeId":"weapon:fusion-cannon","section":"forward","armour":3,"grid":{"rows":[1,1,3,3],"origin":[207,338.5]},"properties":{"verified":true,"mountNumber":4,"displayName":"Fusion Cannon · Mount 4"}},
    {"id":"fusion_5","typeId":"weapon:fusion-cannon","section":"forward","armour":3,"grid":{"rows":[1,1,3,3],"origin":[393.25,338.4995]},"properties":{"verified":true,"mountNumber":5,"displayName":"Fusion Cannon · Mount 5"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[211.5,411.5]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[396,412.25]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4,4],"origin":[297,419.5]},"properties":{"verified":true,"iconValue":9,"powerRequired":4,"sensorStrength":9}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[293.5,484.75]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5],"origin":[346.5,499.125]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[2],"origin":[247.5,500.5]},"properties":{"verified":true,"iconValue":1}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[3,5,5,3],"origin":[229.5,554.5]},"properties":{"verified":true,"iconValue":10}},
    {"id":"jammer","typeId":"jammer","section":"primary","armour":4,"grid":{"rows":[4,4],"origin":[347.625,564.625]},"properties":{"verified":true,"powerRequired":5}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[4,4,4,4],"origin":[297,617.5]},"properties":{"verified":true}},
    {"id":"fusion_6","typeId":"weapon:fusion-cannon","section":"aft","armour":3,"grid":{"rows":[3,3,1,1],"origin":[227.25,698.5]},"properties":{"verified":true,"mountNumber":6,"displayName":"Fusion Cannon · Mount 6"}},
    {"id":"fusion_7","typeId":"weapon:fusion-cannon","section":"aft","armour":3,"grid":{"rows":[3,3,1,1],"origin":[375.75,698.5]},"properties":{"verified":true,"mountNumber":7,"displayName":"Fusion Cannon · Mount 7"}},
    {"id":"main_thrust","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[7,7,7],"origin":[286.5,720.5]},"properties":{"verified":true,"iconValue":8}}
  ]
};
export default expandCompactHull({scs}).scs;
