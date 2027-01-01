// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[236.25,235]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[351,235]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[12,12,12,12],"origin":[270,340.75]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5],"origin":[293.75,417.25]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[2,4,4],"origin":[236.25,446.5]},"properties":{"verified":true,"iconValue":5,"powerRequired":4,"sensorStrength":5}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[357.75,446.5]},"properties":{"verified":true,"iconValue":1}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[452.25,463.75,459,470.5],[459,463.75,465.75,470.5],[445.5,470.5,452.25,477.25],[452.25,470.5,459,477.25],[459,470.5,465.75,477.25],[445.5,477.25,452.25,484],[452.25,477.25,459,484],[459,477.25,465.75,484],[445.5,484,452.25,490.75],[452.25,484,459,490.75],[459,484,465.75,490.75],[452.25,490.75,459,497.5],[459,490.75,465.75,497.5]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[76.5,465.5,83.25,472.25],[83.25,465.5,90,472.25],[76.5,472.25,83.25,479],[83.25,472.25,90,479],[90,472.25,96.75,479],[76.5,479,83.25,485.75],[83.25,479,90,485.75],[90,479,96.75,485.75],[76.5,485.75,83.25,492.5],[83.25,485.75,90,492.5],[90,485.75,96.75,492.5],[76.5,492.5,83.25,499.25],[83.25,492.5,90,499.25]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[4,4,4,4],"origin":[135,469]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,5,5,5],"origin":[249.75,515.25]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[3,5,3],"origin":[333,517.25]},"properties":{"verified":true,"iconValue":6}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[14,14,14],"origin":[263.25,678.25]},"properties":{"verified":true}},
    {"id":"main_thrust_port_outer","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[3,3],"origin":[194.75,718.75]},"properties":{"verified":true,"iconValue":1}},
    {"id":"main_thrust_starboard_outer","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[3,3],"origin":[408.5,721]},"properties":{"verified":true,"iconValue":1}},
    {"id":"main_thrust_port_inner","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[1,3,3],"origin":[244.25,734.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard_inner","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[1,3,3],"origin":[356.75,734.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"w_01","typeId":"weapon:railgun","section":"forward","armour":3,"grid":{"rows":[3,3,3],"origin":[301.5,307]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":3,"grid":{"rows":[2,3],"rects":[[202.618,275.5,209.368,282.25],[209.368,275.5,216.118,282.25],[199.118,282.25,205.868,289],[205.868,282.25,212.618,289],[212.618,282.25,219.368,289]]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":3,"grid":{"rows":[2,3],"rects":[[402.844,275.5,409.594,282.25],[409.594,275.5,416.344,282.25],[399.344,282.25,406.094,289],[406.094,282.25,412.844,289],[412.844,282.25,419.594,289]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":3,"grid":{"rows":[2,3],"rects":[[194.935,374.5,201.685,381.25],[201.685,374.5,208.435,381.25],[191.435,381.25,198.185,388],[198.185,381.25,204.935,388],[204.935,381.25,211.685,388]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":3,"grid":{"rows":[2,3],"rects":[[409.594,374.5,416.344,381.25],[416.344,374.5,423.094,381.25],[406.094,381.25,412.844,388],[412.844,381.25,419.594,388],[419.594,381.25,426.344,388]]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:class-so-missile-rack","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[166.462,622]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:class-so-missile-rack","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[435.417,622]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[304.25,239]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[302.625,636.625]},"properties":{"verified":true,"mountNumber":9}}
  ]
};
export default expandCompactHull({scs}).scs;
