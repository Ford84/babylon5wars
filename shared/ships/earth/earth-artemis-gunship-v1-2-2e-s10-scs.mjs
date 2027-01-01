// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,3],"origin":[245.25,235]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,3],"origin":[342,235]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":6,"grid":{"rows":[10,10,10,10],"origin":[276.75,280]},"properties":{"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[2,4,4,2],"origin":[297,382.5]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[5,5,5,5,5,5,5,5,5],"origin":[293.75,433]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":6,"grid":{"rows":[2,4,4,4],"origin":[236.25,455.5]},"properties":{"verified":true,"iconValue":5,"sensorStrength":5,"powerRequired":3}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":6,"grid":{"rows":[2],"origin":[357.75,460]},"properties":{"verified":true,"iconValue":1}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,3,3,3,2],"rects":[[155.25,465.5,162,472.25],[162,465.5,168.75,472.25],[155.25,472.25,162,479],[162,472.25,168.75,479],[168.75,472.25,175.5,479],[155.25,479,162,485.75],[162,479,168.75,485.75],[168.75,479,175.5,485.75],[155.25,485.75,162,492.5],[162,485.75,168.75,492.5],[168.75,485.75,175.5,492.5],[155.25,492.5,162,499.25],[162,492.5,168.75,499.25]]},"properties":{"verified":true,"thrustSection":"port","iconValue":4}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,3,3,3,2],"rects":[[452.25,463.75,459,470.5],[459,463.75,465.75,470.5],[445.5,470.5,452.25,477.25],[452.25,470.5,459,477.25],[459,470.5,465.75,477.25],[445.5,477.25,452.25,484],[452.25,477.25,459,484],[459,477.25,465.75,484],[445.5,484,452.25,490.75],[452.25,484,459,490.75],[459,484,465.75,490.75],[452.25,490.75,459,497.5],[459,490.75,465.75,497.5]]},"properties":{"verified":true,"thrustSection":"starboard","iconValue":4}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":6,"grid":{"rows":[5,5,5,5],"origin":[249.75,522]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":6,"grid":{"rows":[3,5,5],"origin":[333,524]},"properties":{"verified":true,"iconValue":8}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":6,"grid":{"rows":[12,14,14],"origin":[263.25,606.25]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":5,"grid":{"rows":[3,3,3,3],"origin":[242,727.75]},"properties":{"verified":true,"iconValue":4}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":5,"grid":{"rows":[3,3,3,3],"origin":[359,727.75]},"properties":{"verified":true,"iconValue":4}},
    {"id":"w_01","typeId":"weapon:particle-cannon","section":"forward","armour":5,"grid":{"rows":[2,2,2,2],"origin":[208.13,299.375]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:particle-cannon","section":"primary","armour":5,"grid":{"rows":[2,2,2,2],"origin":[226.131,389.375]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:particle-cannon","section":"forward","armour":5,"grid":{"rows":[2,2,2,2],"origin":[399.131,299.375]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:particle-cannon","section":"primary","armour":5,"grid":{"rows":[2,2,2,2],"origin":[382.131,389.375]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:particle-cannon","section":"aft","armour":5,"grid":{"rows":[2,2,2,2],"origin":[201.131,647.875]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:particle-cannon","section":"aft","armour":5,"grid":{"rows":[2,2,2,2],"origin":[407.131,647.875]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:standard-particle-beam","section":"aft","armour":3,"grid":{"rows":[4],"origin":[189,572.5]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:standard-particle-beam","section":"aft","armour":3,"grid":{"rows":[4],"origin":[189,601.75]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:standard-particle-beam","section":"aft","armour":3,"grid":{"rows":[4],"origin":[407.25,572.5]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:standard-particle-beam","section":"aft","armour":3,"grid":{"rows":[4],"origin":[407.25,601.75]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[304.25,230]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[303.75,674.562]},"properties":{"verified":true,"mountNumber":12}}
  ]
};
export default expandCompactHull({scs}).scs;
