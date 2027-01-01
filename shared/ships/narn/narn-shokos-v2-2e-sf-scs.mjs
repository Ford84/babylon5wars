// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","aft","primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:medium-pulse-cannon","section":"forward","armour":3,"grid":{"rows":[1,2,3],"rects":[[306,316.0004,312.75,322.7504],[302.75,322.7504,309.5,329.5004],[309.5,322.7504,316.25,329.5004],[299.25,329.5004,306,336.2504],[306,329.5004,312.75,336.2504],[312.75,329.5004,319.5,336.2504]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:burst-beam","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[173.25,345.25]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:burst-beam","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[423,345.25]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[195.75,681.807]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[411.75,682.432]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[238.5,347.4999]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[348.75,347.4999]},"properties":{"verified":true,"iconValue":3}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":3,"grid":{"rows":[16,16,16],"origin":[254.25,444.2499]},"properties":{"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":3,"grid":{"rows":[1,3,3,1],"origin":[216,499.4999]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":3,"grid":{"rows":[2,5,5],"rects":[[380.25,502.7499,387,509.4999],[393.75,502.7499,400.5,509.4999],[373.5,509.4999,380.25,516.2499],[380.25,509.4999,387,516.2499],[387,509.4999,393.75,516.2499],[393.75,509.4999,400.5,516.2499],[400.5,509.4999,407.25,516.2499],[373.5,516.2499,380.25,522.9999],[380.25,516.2499,387,522.9999],[387,516.2499,393.75,522.9999],[393.75,516.2499,400.5,522.9999],[400.5,516.2499,407.25,522.9999]]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,2,2,2,2],"origin":[121.4998,503.25]},"properties":{"verified":true,"iconValue":5}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,2,2,2,2],"origin":[490.5001,503.75]},"properties":{"verified":true,"iconValue":5}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":3,"grid":{"rows":[1],"origin":[302.75,511.7499]},"properties":{"verified":true,"iconValue":1}},
    {"id":"engine","typeId":"engine","section":"primary","armour":3,"grid":{"rows":[1,3,3,3],"origin":[333,570.2499]},"properties":{"verified":true,"iconValue":12}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":3,"grid":{"rows":[2,4,4,4],"origin":[265.5001,572.4999]},"properties":{"verified":true,"iconValue":6,"powerRequired":3,"sensorStrength":6}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[5,5],"origin":[264.5,705.2502]},"properties":{"verified":true,"iconValue":6}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[5,5],"origin":[320.75,705.2502]},"properties":{"verified":true,"iconValue":6}}
  ]
};
export default expandCompactHull({scs}).scs;
