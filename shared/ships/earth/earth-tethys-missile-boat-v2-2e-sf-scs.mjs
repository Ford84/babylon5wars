// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[3,3,1],"origin":[234,271]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[3,3,1],"origin":[369,271]},"properties":{"verified":true,"iconValue":3}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[3,3,3],"origin":[263.25,388.021]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[335.25,390.25]},"properties":{"verified":true,"iconValue":2}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[195.75,391.5,202.5,398.25],[202.5,391.5,209.25,398.25],[195.75,398.25,202.5,405],[202.5,398.25,209.25,405],[209.25,398.25,216,405],[195.75,405,202.5,411.75],[202.5,405,209.25,411.75],[209.25,405,216,411.75],[195.75,411.75,202.5,418.5],[202.5,411.75,209.25,418.5],[209.25,411.75,216,418.5],[195.75,418.5,202.5,425.25],[202.5,418.5,209.25,425.25]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[414,393.75,420.75,400.5],[420.75,393.75,427.5,400.5],[407.25,400.5,414,407.25],[414,400.5,420.75,407.25],[420.75,400.5,427.5,407.25],[407.25,407.25,414,414],[414,407.25,420.75,414],[420.75,407.25,427.5,414],[407.25,414,414,420.75],[414,414,420.75,420.75],[420.75,414,427.5,420.75],[414,420.75,420.75,427.5],[420.75,420.75,427.5,427.5]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[3,5,3],"origin":[297,430.75]},"properties":{"verified":true,"iconValue":8}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,5,5],"origin":[297,484.75]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[2,4,4],"origin":[301.5,541]},"properties":{"verified":true,"iconValue":5,"sensorStrength":5,"powerRequired":3}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[12,14,12],"origin":[265.5,586]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4],"origin":[247.5,700.75]},"properties":{"verified":true,"iconValue":4}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4],"origin":[351,700.75]},"properties":{"verified":true,"iconValue":4}},
    {"id":"w_01","typeId":"weapon:class-s-missile-rack","section":"forward","armour":3,"grid":{"rows":[2,2,2],"origin":[199.291,339.654]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:class-s-missile-rack","section":"forward","armour":3,"grid":{"rows":[2,2,2],"origin":[411.418,339.654]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:class-s-missile-rack","section":"aft","armour":2,"grid":{"rows":[3,3],"origin":[300.438,716.5]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:standard-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1,1,1],"origin":[308.25,199]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[4],"origin":[186.75,644.406]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[4],"origin":[411.75,644.344]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[303.75,284.5]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[304.25,651.25]},"properties":{"verified":true,"mountNumber":8}}
  ]
};
export default expandCompactHull({scs}).scs;
