// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[245.25,205.7499]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[342,205.7499]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[10,10,10,10],"origin":[276.75,243.9999]},"properties":{"verified":true}},
    {"id":"cargo","typeId":"cargo","section":"primary","armour":4,"grid":{"rows":[10,10,10],"origin":[276.75,340.7499]},"properties":{"verified":true,"iconValue":3,"transferRate":3}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[4,4,2],"origin":[339.75,385.7499]},"properties":{"verified":true,"iconValue":2}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[4,4,4],"origin":[256.5,392.4999]},"properties":{"verified":true,"iconValue":5,"powerRequired":4,"sensorStrength":5}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[4,4,4,4],"origin":[299.25,425.2499]},"properties":{"verified":true}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[452.2501,463.75,459.0001,470.5],[459.0001,463.75,465.7501,470.5],[445.5001,470.5,452.2501,477.25],[452.2501,470.5,459.0001,477.25],[459.0001,470.5,465.7501,477.25],[445.5001,477.25,452.2501,484],[452.2501,477.25,459.0001,484],[459.0001,477.25,465.7501,484],[445.5001,484,452.2501,490.75],[452.2501,484,459.0001,490.75],[459.0001,484,465.7501,490.75],[452.2501,490.75,459.0001,497.5],[459.0001,490.75,465.7501,497.5]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[155.2498,465.5,161.9998,472.25],[161.9998,465.5,168.7498,472.25],[155.2498,472.25,161.9998,479],[161.9998,472.25,168.7498,479],[168.7498,472.25,175.4998,479],[155.2498,479,161.9998,485.75],[161.9998,479,168.7498,485.75],[168.7498,479,175.4998,485.75],[155.2498,485.75,161.9998,492.5],[161.9998,485.75,168.7498,492.5],[168.7498,485.75,175.4998,492.5],[155.2498,492.5,161.9998,499.25],[161.9998,492.5,168.7498,499.25]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5],"origin":[294.75,484.7499]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,3,3,3],"origin":[254.25,539.9999]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[5,5,5],"origin":[339.75,546.4999]},"properties":{"verified":true,"iconValue":10}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":6,"grid":{"rows":[12,14,12],"origin":[263.25,617.4999]},"properties":{"verified":true}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"aft","armour":4,"grid":{"rows":[5,5,5],"origin":[293.5,664.7495]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[3,3,3,3],"origin":[248.75,727.7502]},"properties":{"verified":true,"iconValue":5}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[3,3,3,3],"origin":[354.5,727.7502]},"properties":{"verified":true,"iconValue":5}},
    {"id":"w_01","typeId":"weapon:standard-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1,1,1],"origin":[238.5001,282.25]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:standard-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1,1,1],"origin":[375.7501,282.25]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[4],"origin":[202.5,660.2502]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[4],"origin":[393.75,660.2502]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:class-s-missile-rack","section":"primary","armour":3,"grid":{"rows":[3,3],"origin":[254.2501,496.0002]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:class-s-missile-rack","section":"primary","armour":3,"grid":{"rows":[3,3],"origin":[348.7501,496.0002]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[304.25,200.7499]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[303.75,721.0002]},"properties":{"verified":true,"mountNumber":8}}
  ]
};
export default expandCompactHull({scs}).scs;
