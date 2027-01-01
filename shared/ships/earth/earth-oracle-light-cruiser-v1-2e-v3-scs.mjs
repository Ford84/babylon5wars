// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[231.75,192.25]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[362.25,192.25]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[6,6,6,6,6,6,6,6],"origin":[291,230.5]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[3,5,5,3],"origin":[294.75,312]},"properties":{"verified":true,"iconValue":8}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[292.5,362.25]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2,2],"origin":[303.75,408.25]},"properties":{"verified":true,"iconValue":2}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5],"origin":[172.114,433]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5],"origin":[411.75,433]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":3,"grid":{"rows":[3,3,3,3,3],"origin":[122.75,447.5]},"properties":{"verified":true,"iconValue":5,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":3,"grid":{"rows":[3,3,3,3,3],"origin":[474.75,447.75]},"properties":{"verified":true,"iconValue":5,"thrustSection":"starboard"}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4,4],"origin":[297,462.25]},"properties":{"verified":true,"iconValue":6,"sensorStrength":6,"powerRequired":3}},
    {"id":"jump_engine","typeId":"jump-engine","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[293.75,518.5]},"properties":{"verified":true,"powerRequired":4}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[326.25,579.25]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[12,12,12,12],"origin":[269,619.75]},"properties":{"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[14,14,14],"origin":[258.75,682.75]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[252,730]},"properties":{"verified":true,"iconValue":4}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[342,730]},"properties":{"verified":true,"iconValue":4}},
    {"id":"w_01","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":4,"grid":{"rows":[2,3],"rects":[[306,201.25,312.75,208],[312.75,201.25,319.5,208],[302.5,208,309.25,214.75],[309.25,208,316,214.75],[316,208,322.75,214.75]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:medium-laser-cannon","section":"port","armour":4,"grid":{"rows":[2,2,2],"origin":[182.25,397]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:medium-laser-cannon","section":"starboard","armour":4,"grid":{"rows":[2,2,2],"origin":[420.75,397]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:standard-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1,1,1],"origin":[211.499,232.75]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:standard-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1,1,1],"origin":[411.749,232.75]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:standard-particle-beam","section":"port","armour":2,"grid":{"rows":[4],"origin":[175.5,525.25]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:standard-particle-beam","section":"starboard","armour":2,"grid":{"rows":[4],"origin":[416.25,525.25]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:standard-particle-beam","section":"primary","armour":3,"grid":{"rows":[1,1,1,1],"origin":[281.249,579.25]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[1,1,1,1],"origin":[179.999,671.5]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[1,1,1,1],"origin":[436.499,671.5]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[240.75,291.25]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[371.25,291.25]},"properties":{"verified":true,"mountNumber":12}},
    {"id":"w_13","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[223.75,673.75]},"properties":{"verified":true,"mountNumber":13}},
    {"id":"w_14","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[383.855,673.75]},"properties":{"verified":true,"mountNumber":14}}
  ]
};
export default expandCompactHull({scs}).scs;
