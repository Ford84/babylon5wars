// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[240.75,255.25]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[346.5,255.25]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[6,6,6,6,6,6,6],"origin":[290.25,248.5]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[3,5,5,3],"origin":[245.25,353.75]},"properties":{"verified":true,"iconValue":8}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[346.5,358.25]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[2],"origin":[306,417.25]},"properties":{"verified":true,"iconValue":1}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5],"origin":[154.75,395.75]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5],"origin":[438.75,395.75]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[87.75,410.25,94.5,417],[94.5,410.25,101.25,417],[87.75,417,94.5,423.75],[94.5,417,101.25,423.75],[101.25,417,108,423.75],[87.75,423.75,94.5,430.5],[94.5,423.75,101.25,430.5],[101.25,423.75,108,430.5],[87.75,430.5,94.5,437.25],[94.5,430.5,101.25,437.25],[101.25,430.5,108,437.25],[87.75,437.25,94.5,444],[94.5,437.25,101.25,444]]},"properties":{"verified":true,"iconValue":4}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[528.75,410.75,535.5,417.5],[535.5,410.75,542.25,417.5],[522,417.5,528.75,424.25],[528.75,417.5,535.5,424.25],[535.5,417.5,542.25,424.25],[522,424.25,528.75,431],[528.75,424.25,535.5,431],[535.5,424.25,542.25,431],[522,431,528.75,437.75],[528.75,431,535.5,437.75],[535.5,431,542.25,437.75],[528.75,437.75,535.5,444.5],[535.5,437.75,542.25,444.5]]},"properties":{"verified":true,"iconValue":4}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,2],"origin":[297,509.5]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4,4],"origin":[297,462.25]},"properties":{"verified":true,"iconValue":6,"powerRequired":3,"sensorStrength":6}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[6,6,6,6,6,6,6,6],"origin":[290.25,572.5]},"properties":{"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[12,12,12],"origin":[270,673.75]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[252,730]},"properties":{"verified":true,"iconValue":4}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[346.5,730]},"properties":{"verified":true,"iconValue":4}},
    {"id":"reload_rack","typeId":"reload-rack","section":"primary","armour":5,"grid":{"rows":[3,3,3],"origin":[303.75,361]},"properties":{"verified":true}},
    {"id":"w_01","typeId":"weapon:class-l-missile-rack","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[218.25,196.75]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:class-l-missile-rack","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[384.75,196.75]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:class-l-missile-rack","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[191.25,307]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:class-l-missile-rack","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[411.75,307]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:class-l-missile-rack","section":"port","armour":3,"grid":{"rows":[3,3],"origin":[200.25,523]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:class-l-missile-rack","section":"starboard","armour":3,"grid":{"rows":[3,3],"origin":[400.5,522.583]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:class-l-missile-rack","section":"port","armour":3,"grid":{"rows":[3,3],"origin":[218.25,586.468]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:class-l-missile-rack","section":"starboard","armour":3,"grid":{"rows":[3,3],"origin":[384.75,586.468]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[256.5,509.5]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[357.75,509.5]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[303.75,195.75]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[304.75,730]},"properties":{"verified":true,"mountNumber":12}}
  ]
};
export default expandCompactHull({scs}).scs;
