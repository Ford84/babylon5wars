// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[4,2],"origin":[258.75,271]},"properties":{"verified":true,"iconValue":2}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[4,2],"origin":[335.25,271]},"properties":{"verified":true,"iconValue":2}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":3,"grid":{"rows":[2,2,4,4],"origin":[220.5,487.001]},"properties":{"verified":true,"iconValue":5,"sensorStrength":5,"powerRequired":4}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":3,"grid":{"rows":[5,5,5],"origin":[371.25,490.501]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5],"origin":[292.5,496]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[1,2,2,2,1],"rects":[[146.25,510.501,153,517.251],[146.25,517.251,153,524.001],[153,517.251,159.75,524.001],[146.25,524.001,153,530.751],[153,524.001,159.75,530.751],[146.25,530.751,153,537.501],[153,530.751,159.75,537.501],[146.25,537.501,153,544.251]]},"properties":{"verified":true,"iconValue":2,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[1,2,2,2,1],"rects":[[465.75,510.501,472.5,517.251],[459,517.251,465.75,524.001],[465.75,517.251,472.5,524.001],[459,524.001,465.75,530.751],[465.75,524.001,472.5,530.751],[459,530.751,465.75,537.501],[465.75,530.751,472.5,537.501],[465.75,537.501,472.5,544.251]]},"properties":{"verified":true,"iconValue":2,"thrustSection":"starboard"}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":3,"grid":{"rows":[2],"origin":[393.75,550.001]},"properties":{"verified":true,"iconValue":1}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[4,4],"origin":[211.5,551.251]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"aft","armour":3,"grid":{"rows":[3,5,3],"origin":[292.5,628.751]},"properties":{"verified":true,"iconValue":4}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[2,4],"origin":[238.5,694]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[2,4],"origin":[353.25,696.25]},"properties":{"verified":true,"iconValue":2}},
    {"id":"w_01","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":3,"grid":{"rows":[2,3],"rects":[[215.833,374.5,222.583,381.25],[222.583,374.5,229.333,381.25],[212.333,381.25,219.083,388],[219.083,381.25,225.833,388],[225.833,381.25,232.583,388]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":3,"grid":{"rows":[2,3],"rects":[[389.875,374.458,396.625,381.208],[396.625,374.458,403.375,381.208],[386.375,381.208,393.125,387.958],[393.125,381.208,399.875,387.958],[399.875,381.208,406.625,387.958]]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:standard-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1,1,1],"origin":[290.4,349.751]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:standard-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1,1,1],"origin":[319.934,349.751]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[4],"origin":[164.25,624.251]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[4],"origin":[427.875,624.251]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:interceptor-prototype","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[303.75,237.25]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:interceptor-prototype","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[301.5,724.417]},"properties":{"verified":true,"mountNumber":8}}
  ]
};
export default expandCompactHull({scs}).scs;
