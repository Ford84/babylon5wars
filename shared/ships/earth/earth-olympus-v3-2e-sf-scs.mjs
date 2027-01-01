// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[236.25,234.9999]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[351,234.9999]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[12,12,12,12],"origin":[270,340.7499]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5],"origin":[293.75,417.2499]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4,4],"origin":[236.25,439.7499]},"properties":{"verified":true,"iconValue":7,"powerRequired":4,"sensorStrength":7}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[2],"origin":[357.75,446.4999]},"properties":{"verified":true,"iconValue":1}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[452.2501,463.75,459.0001,470.5],[459.0001,463.75,465.7501,470.5],[445.5001,470.5,452.2501,477.25],[452.2501,470.5,459.0001,477.25],[459.0001,470.5,465.7501,477.25],[445.5001,477.25,452.2501,484],[452.2501,477.25,459.0001,484],[459.0001,477.25,465.7501,484],[445.5001,484,452.2501,490.75],[452.2501,484,459.0001,490.75],[459.0001,484,465.7501,490.75],[452.2501,490.75,459.0001,497.5],[459.0001,490.75,465.7501,497.5]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[76.4998,465.5,83.2498,472.25],[83.2498,465.5,89.9998,472.25],[76.4998,472.25,83.2498,479],[83.2498,472.25,89.9998,479],[89.9998,472.25,96.7498,479],[76.4998,479,83.2498,485.75],[83.2498,479,89.9998,485.75],[89.9998,479,96.7498,485.75],[76.4998,485.75,83.2498,492.5],[83.2498,485.75,89.9998,492.5],[89.9998,485.75,96.7498,492.5],[76.4998,492.5,83.2498,499.25],[83.2498,492.5,89.9998,499.25]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"port"}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[4,4,4,4],"origin":[135,468.9999]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[249.75,515.2499]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[5,5,5],"origin":[333,517.2499]},"properties":{"verified":true,"iconValue":8}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":5,"grid":{"rows":[14,14,14],"origin":[263.25,678.2499]},"properties":{"verified":true}},
    {"id":"main_thrust_port_outer","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[1,3,3],"origin":[194.75,712.0002]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard_outer","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[1,3,3],"origin":[408.5,714.2502]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_port_inner","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[1,3,3],"origin":[244.25,734.5002]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard_inner","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[1,3,3],"origin":[356.75,734.5002]},"properties":{"verified":true,"iconValue":2}},
    {"id":"w_01","typeId":"weapon:medium-pulse-cannon","section":"forward","armour":3,"grid":{"rows":[1,2,3],"rects":[[207,269.2502,213.75,276.0002],[203.75,276.0002,210.5,282.7502],[210.5,276.0002,217.25,282.7502],[200.25,282.7502,207,289.5002],[207,282.7502,213.75,289.5002],[213.75,282.7502,220.5,289.5002]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:medium-pulse-cannon","section":"forward","armour":3,"grid":{"rows":[1,2,3],"rects":[[200.25,366.0002,207,372.7502],[197,372.7502,203.75,379.5002],[203.75,372.7502,210.5,379.5002],[193.5,379.5002,200.25,386.2502],[200.25,379.5002,207,386.2502],[207,379.5002,213.75,386.2502]]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:medium-pulse-cannon","section":"forward","armour":3,"grid":{"rows":[1,2,3],"rects":[[407.25,268.7502,414,275.5002],[404,275.5002,410.75,282.2502],[410.75,275.5002,417.5,282.2502],[400.5,282.2502,407.25,289.0002],[407.25,282.2502,414,289.0002],[414,282.2502,420.75,289.0002]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:medium-pulse-cannon","section":"forward","armour":3,"grid":{"rows":[1,2,3],"rects":[[414,365.5002,420.75,372.2502],[410.75,372.2502,417.5,379.0002],[417.5,372.2502,424.25,379.0002],[407.25,379.0002,414,385.7502],[414,379.0002,420.75,385.7502],[420.75,379.0002,427.5,385.7502]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:railgun","section":"forward","armour":4,"grid":{"rows":[3,3,3],"origin":[301.5,307.0002]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:railgun","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[301.5,633.2502]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:class-s-missile-rack","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[166.5,622.0002]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:class-s-missile-rack","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[434.25,622.0002]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[304.25,238.9999]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[303.75,727.7502]},"properties":{"verified":true,"mountNumber":10}}
  ]
};
export default expandCompactHull({scs}).scs;
