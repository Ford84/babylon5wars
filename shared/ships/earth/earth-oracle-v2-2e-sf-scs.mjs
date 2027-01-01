// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[231.75,192.2499]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[362.25,192.2499]},"properties":{"verified":true,"iconValue":3}},
    {"id":"sensors_forward","typeId":"sensor","section":"forward","armour":4,"grid":{"rows":[2,4,4],"origin":[297,194.4999]},"properties":{"verified":true,"iconValue":4,"powerRequired":2,"sensorStrength":4}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[6,6,6,6,6,6,6,6],"origin":[291,230.4999]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[3,5,5,3],"origin":[294.75,311.9999]},"properties":{"verified":true,"iconValue":8}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[292.5,362.2499]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2,2],"origin":[303.75,408.2499]},"properties":{"verified":true,"iconValue":2}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5],"origin":[172.1138,432.9999]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5],"origin":[411.75,432.9999]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":3,"grid":{"rows":[3,3,3,3,3],"origin":[122.7498,447.5]},"properties":{"verified":true,"iconValue":5}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":3,"grid":{"rows":[3,3,3,3,3],"origin":[474.7501,447.75]},"properties":{"verified":true,"iconValue":5}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4,4],"origin":[297,462.2499]},"properties":{"verified":true,"iconValue":6,"powerRequired":3,"sensorStrength":6}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[293.75,518.4999]},"properties":{"verified":true,"powerRequired":4}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[326.2498,579.25]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[12,12,12,12],"origin":[269,619.7499]},"properties":{"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[14,14,14],"origin":[258.75,682.7499]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[252,730.0002]},"properties":{"verified":true,"iconValue":4}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[342,730.0002]},"properties":{"verified":true,"iconValue":4}},
    {"id":"w_01","typeId":"weapon:medium-laser-cannon","section":"port","armour":4,"grid":{"rows":[2,2,2],"origin":[182.25,396.9999]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:medium-laser-cannon","section":"starboard","armour":4,"grid":{"rows":[2,2,2],"origin":[420.75,396.9999]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:standard-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1,1,1],"origin":[211.4996,232.75]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:standard-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1,1,1],"origin":[416.2496,232.75]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:standard-particle-beam","section":"port","armour":2,"grid":{"rows":[4],"origin":[175.5,525.2497]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:standard-particle-beam","section":"starboard","armour":2,"grid":{"rows":[4],"origin":[416.25,525.2497]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[1,1,1,1],"origin":[179.9996,671.5]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[1,1,1,1],"origin":[436.4996,671.5]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[240.75,291.2499]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[371.25,291.2499]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[223.75,673.7502]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[383.8554,673.7502]},"properties":{"verified":true,"mountNumber":12}},
    {"id":"w_13","typeId":"weapon:class-s-missile-rack","section":"primary","armour":3,"grid":{"rows":[3,3],"origin":[274.5,595.0002]},"properties":{"verified":true,"mountNumber":13}}
  ]
};
export default expandCompactHull({scs}).scs;
