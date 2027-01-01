// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[240.75,286.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[346.5,286.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[4,6,6,6,6,6,6,6,6],"origin":[290.25,241.75]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":6,"grid":{"rows":[2,5,5,5],"rects":[[236.25,353.75,243,360.5],[249.75,353.75,256.5,360.5],[229.5,360.5,236.25,367.25],[236.25,360.5,243,367.25],[243,360.5,249.75,367.25],[249.75,360.5,256.5,367.25],[256.5,360.5,263.25,367.25],[229.5,367.25,236.25,374],[236.25,367.25,243,374],[243,367.25,249.75,374],[249.75,367.25,256.5,374],[256.5,367.25,263.25,374],[229.5,374,236.25,380.75],[236.25,374,243,380.75],[243,374,249.75,380.75],[249.75,374,256.5,380.75],[256.5,374,263.25,380.75]]},"properties":{"verified":true,"iconValue":6}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[362.25,357.125]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[2],"origin":[303.75,433]},"properties":{"verified":true,"iconValue":2}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[172.114,426.25]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[411.75,426.25]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[122.614,447.5,129.364,454.25],[129.364,447.5,136.114,454.25],[122.614,454.25,129.364,461],[129.364,454.25,136.114,461],[136.114,454.25,142.864,461],[122.614,461,129.364,467.75],[129.364,461,136.114,467.75],[136.114,461,142.864,467.75],[122.614,467.75,129.364,474.5],[129.364,467.75,136.114,474.5],[136.114,467.75,142.864,474.5],[122.614,474.5,129.364,481.25],[129.364,474.5,136.114,481.25]]},"properties":{"verified":true,"iconValue":4}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[481.5,447.5,488.25,454.25],[488.25,447.5,495,454.25],[474.75,454.25,481.5,461],[481.5,454.25,488.25,461],[488.25,454.25,495,461],[474.75,461,481.5,467.75],[481.5,461,488.25,467.75],[488.25,461,495,467.75],[474.75,467.75,481.5,474.5],[481.5,467.75,488.25,474.5],[488.25,467.75,495,474.5],[481.5,474.5,488.25,481.25],[488.25,474.5,495,481.25]]},"properties":{"verified":true,"iconValue":4}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,2],"origin":[323.5,478]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4,4],"origin":[270,484.75]},"properties":{"verified":true,"iconValue":6,"powerRequired":3,"sensorStrength":6}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[6,6,6,6,6,6,6,6,6],"origin":[290.25,524.75]},"properties":{"verified":true}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"aft","armour":4,"grid":{"rows":[3,5,5,3],"origin":[294.25,631]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[14,14,14],"origin":[263.25,691.75]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[235.25,734.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[365.75,734.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[301,734.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"w_01","typeId":"weapon:heavy-bolter","section":"port","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[182.25,381.25]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:heavy-bolter","section":"starboard","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[423,381.25]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:heavy-bolter","section":"port","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[182.25,518.5]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:heavy-bolter","section":"starboard","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[423,520.75]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:medium-bolter","section":"forward","armour":3,"grid":{"rows":[2,2,2,2],"origin":[303.75,190]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:medium-bolter","section":"forward","armour":3,"grid":{"rows":[2,2,2,2],"origin":[256.562,228.25]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:medium-bolter","section":"forward","armour":3,"grid":{"rows":[2,2,2,2],"origin":[348.75,226]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:light-bolter","section":"port","armour":2,"grid":{"rows":[3,3],"origin":[123.797,527.036]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:light-bolter","section":"starboard","armour":2,"grid":{"rows":[3,3],"origin":[482.286,527.557]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[278.999,381.25]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[308.249,381.25]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[337.499,381.25]},"properties":{"verified":true,"mountNumber":12}},
    {"id":"w_13","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[211.5,239.5]},"properties":{"verified":true,"mountNumber":13}},
    {"id":"w_14","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[396,239.5]},"properties":{"verified":true,"mountNumber":14}},
    {"id":"w_15","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[239.5,646.75]},"properties":{"verified":true,"mountNumber":15}},
    {"id":"w_16","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[366.75,646.75]},"properties":{"verified":true,"mountNumber":16}}
  ]
};
export default expandCompactHull({scs}).scs;
