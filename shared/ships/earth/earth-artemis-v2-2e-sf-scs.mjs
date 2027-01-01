// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,3],"origin":[245.25,234.9999]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,3],"origin":[342,234.9999]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":6,"grid":{"rows":[10,10,10,10],"origin":[276.75,279.9999]},"properties":{"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[2,4,4,2],"origin":[297,382.4999]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[5,5,5,5,5,5,5,5,5],"origin":[293.75,432.9999]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":6,"grid":{"rows":[2,4,4,4],"origin":[236.25,455.4999]},"properties":{"verified":true,"iconValue":6,"powerRequired":4,"sensorStrength":6}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":6,"grid":{"rows":[2],"origin":[357.75,459.9999]},"properties":{"verified":true,"iconValue":1}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,3,3,3,2],"rects":[[452.2501,463.75,459.0001,470.5],[459.0001,463.75,465.7501,470.5],[445.5001,470.5,452.2501,477.25],[452.2501,470.5,459.0001,477.25],[459.0001,470.5,465.7501,477.25],[445.5001,477.25,452.2501,484],[452.2501,477.25,459.0001,484],[459.0001,477.25,465.7501,484],[445.5001,484,452.2501,490.75],[452.2501,484,459.0001,490.75],[459.0001,484,465.7501,490.75],[452.2501,490.75,459.0001,497.5],[459.0001,490.75,465.7501,497.5]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,3,3,3,2],"rects":[[155.2498,465.5,161.9998,472.25],[161.9998,465.5,168.7498,472.25],[155.2498,472.25,161.9998,479],[161.9998,472.25,168.7498,479],[168.7498,472.25,175.4998,479],[155.2498,479,161.9998,485.75],[161.9998,479,168.7498,485.75],[168.7498,479,175.4998,485.75],[155.2498,485.75,161.9998,492.5],[161.9998,485.75,168.7498,492.5],[168.7498,485.75,175.4998,492.5],[155.2498,492.5,161.9998,499.25],[161.9998,492.5,168.7498,499.25]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":6,"grid":{"rows":[5,5,5,5],"origin":[249.75,521.9999]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":6,"grid":{"rows":[3,5,5],"origin":[333,523.9999]},"properties":{"verified":true,"iconValue":8}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":6,"grid":{"rows":[12,14,14],"origin":[263.25,606.2499]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":5,"grid":{"rows":[3,3,3,3],"origin":[242,727.7502]},"properties":{"verified":true,"iconValue":4}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":5,"grid":{"rows":[3,3,3,3],"origin":[359,727.7502]},"properties":{"verified":true,"iconValue":4}},
    {"id":"w_01","typeId":"weapon:railgun","section":"forward","armour":5,"grid":{"rows":[3,3,3],"origin":[204.75,307.0002]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:railgun","section":"primary","armour":5,"grid":{"rows":[3,3,3],"origin":[222.75,391.6657]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:railgun","section":"forward","armour":5,"grid":{"rows":[3,3,3],"origin":[396,307.0002]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:railgun","section":"primary","armour":5,"grid":{"rows":[3,3,3],"origin":[378,391.6657]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:railgun","section":"aft","armour":5,"grid":{"rows":[3,3,3],"origin":[198,650.7197]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:railgun","section":"aft","armour":5,"grid":{"rows":[3,3,3],"origin":[402.75,650.7197]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:standard-particle-beam","section":"aft","armour":3,"grid":{"rows":[4],"origin":[189,572.5002]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:standard-particle-beam","section":"aft","armour":3,"grid":{"rows":[4],"origin":[189,601.7502]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:standard-particle-beam","section":"aft","armour":3,"grid":{"rows":[4],"origin":[407.25,572.5002]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:standard-particle-beam","section":"aft","armour":3,"grid":{"rows":[4],"origin":[407.25,601.7502]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[304.25,229.9999]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[303.75,674.5627]},"properties":{"verified":true,"mountNumber":12}}
  ]
};
export default expandCompactHull({scs}).scs;
