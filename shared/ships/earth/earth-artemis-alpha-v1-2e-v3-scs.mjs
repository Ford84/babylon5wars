// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,2],"rects":[[245.25,235,252,241.75],[252,235,258.75,241.75],[258.75,235,265.5,241.75],[265.5,235,272.25,241.75],[272.25,235,279,241.75],[252,241.75,258.75,248.5],[265.5,241.75,272.25,248.5]]},"properties":{"verified":true,"iconValue":2}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,2],"rects":[[342,235,348.75,241.75],[348.75,235,355.5,241.75],[355.5,235,362.25,241.75],[362.25,235,369,241.75],[369,235,375.75,241.75],[348.75,241.75,355.5,248.5],[362.25,241.75,369,248.5]]},"properties":{"verified":true,"iconValue":2}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[10,10,10,10],"origin":[276.75,280]},"properties":{"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[2,4,4,2],"origin":[297,382.5]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[5,5,5,5,5,5,5,5,5],"origin":[293.75,433]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[357.75,460]},"properties":{"verified":true,"iconValue":1}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[2,4,4],"origin":[236.25,462.25]},"properties":{"verified":true,"iconValue":5,"sensorStrength":5,"powerRequired":2}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[1,3,3,3,1],"rects":[[459,463.75,465.75,470.5],[445.5,470.5,452.25,477.25],[452.25,470.5,459,477.25],[459,470.5,465.75,477.25],[445.5,477.25,452.25,484],[452.25,477.25,459,484],[459,477.25,465.75,484],[445.5,484,452.25,490.75],[452.25,484,459,490.75],[459,484,465.75,490.75],[459,490.75,465.75,497.5]]},"properties":{"verified":true,"iconValue":3,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[1,3,3,3,1],"rects":[[155.25,465.5,162,472.25],[155.25,472.25,162,479],[162,472.25,168.75,479],[168.75,472.25,175.5,479],[155.25,479,162,485.75],[162,479,168.75,485.75],[168.75,479,175.5,485.75],[155.25,485.75,162,492.5],[162,485.75,168.75,492.5],[168.75,485.75,175.5,492.5],[155.25,492.5,162,499.25]]},"properties":{"verified":true,"iconValue":3,"thrustSection":"port"}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[1,5,5],"origin":[333,524]},"properties":{"verified":true,"iconValue":6}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[5,5],"origin":[249.75,533.25]},"properties":{"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[12,14,14],"origin":[263.25,606.25]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[1,3,3,3],"origin":[242,727.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[1,3,3,3],"origin":[359,727.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"w_01","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":4,"grid":{"rows":[2,3],"rects":[[208.25,307,215,313.75],[215,307,221.75,313.75],[204.75,313.75,211.5,320.5],[211.5,313.75,218.25,320.5],[218.25,313.75,225,320.5]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:medium-plasma-cannon","section":"primary","armour":4,"grid":{"rows":[2,3],"rects":[[226.25,392.5,233,399.25],[233,392.5,239.75,399.25],[222.75,399.25,229.5,406],[229.5,399.25,236.25,406],[236.25,399.25,243,406]]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":4,"grid":{"rows":[2,3],"rects":[[399.5,307,406.25,313.75],[406.25,307,413,313.75],[396,313.75,402.75,320.5],[402.75,313.75,409.5,320.5],[409.5,313.75,416.25,320.5]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:medium-plasma-cannon","section":"primary","armour":4,"grid":{"rows":[2,3],"rects":[[382.5,392.5,389.25,399.25],[389.25,392.5,396,399.25],[379,399.25,385.75,406],[385.75,399.25,392.5,406],[392.5,399.25,399.25,406]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:medium-plasma-cannon","section":"aft","armour":4,"grid":{"rows":[3,2],"rects":[[198,652.499,204.75,659.249],[204.75,652.499,211.5,659.249],[211.5,652.499,218.25,659.249],[201.5,659.249,208.25,665.999],[208.25,659.249,215,665.999]]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:medium-plasma-cannon","section":"aft","armour":4,"grid":{"rows":[3,2],"rects":[[402.75,653.5,409.5,660.25],[409.5,653.5,416.25,660.25],[416.25,653.5,423,660.25],[406.25,660.25,413,667],[413,660.25,419.75,667]]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:light-particle-beam","section":"aft","armour":2,"grid":{"rows":[2],"origin":[189,572.5]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:light-particle-beam","section":"aft","armour":2,"grid":{"rows":[2],"origin":[189,601.75]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:light-particle-beam","section":"aft","armour":2,"grid":{"rows":[2],"origin":[418.5,572.5]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:light-particle-beam","section":"aft","armour":2,"grid":{"rows":[2],"origin":[418.5,601.75]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:interceptor-prototype","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[304.25,230]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:interceptor-prototype","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[303.75,674.562]},"properties":{"verified":true,"mountNumber":12}}
  ]
};
export default expandCompactHull({scs}).scs;
