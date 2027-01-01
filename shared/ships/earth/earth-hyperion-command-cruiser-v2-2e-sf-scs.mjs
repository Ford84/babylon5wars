// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[240.75,286.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[346.5,286.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[4,6,6,6,6,6,6,6,6],"origin":[290.25,241.75]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":6,"grid":{"rows":[3,5,5,5],"origin":[229.5,353.75]},"properties":{"verified":true,"iconValue":6}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[3,5,5,5,5],"origin":[360,351.5]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[4,4],"rects":[[296.357,424,303.107,430.75],[303.107,424,309.857,430.75],[314.357,424,321.107,430.75],[321.107,424,327.857,430.75],[296.357,430.75,303.107,437.5],[303.107,430.75,309.857,437.5],[314.357,430.75,321.107,437.5],[321.107,430.75,327.857,437.5]]},"properties":{"verified":true,"iconValue":8}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[172.114,426.25]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[411.75,426.25]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[122.614,447.5,129.364,454.25],[129.364,447.5,136.114,454.25],[122.614,454.25,129.364,461],[129.364,454.25,136.114,461],[136.114,454.25,142.864,461],[122.614,461,129.364,467.75],[129.364,461,136.114,467.75],[136.114,461,142.864,467.75],[122.614,467.75,129.364,474.5],[129.364,467.75,136.114,474.5],[136.114,467.75,142.864,474.5],[122.614,474.5,129.364,481.25],[129.364,474.5,136.114,481.25]]},"properties":{"verified":true,"iconValue":5}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[481.5,447.5,488.25,454.25],[488.25,447.5,495,454.25],[474.75,454.25,481.5,461],[481.5,454.25,488.25,461],[488.25,454.25,495,461],[474.75,461,481.5,467.75],[481.5,461,488.25,467.75],[488.25,461,495,467.75],[474.75,467.75,481.5,474.5],[481.5,467.75,488.25,474.5],[488.25,467.75,495,474.5],[481.5,474.5,488.25,481.25],[488.25,474.5,495,481.25]]},"properties":{"verified":true,"iconValue":5}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[4,4,4,4,4,4],"origin":[322.938,471.25]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,4],"origin":[270,478]},"properties":{"verified":true,"iconValue":6,"powerRequired":3,"sensorStrength":6}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[6,6,6,6,6,6,6,6,6],"origin":[290.25,524.75]},"properties":{"verified":true}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"aft","armour":4,"grid":{"rows":[3,5,5,3],"origin":[294.25,631]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":5,"grid":{"rows":[14,14,14],"origin":[263.25,691.75]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[235.25,734.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[365.75,734.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[297,736.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"w_01","typeId":"weapon:heavy-laser-cannon","section":"port","armour":4,"grid":{"rows":[2,2,2,2],"origin":[182.25,381.25]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:heavy-laser-cannon","section":"starboard","armour":4,"grid":{"rows":[2,2,2,2],"origin":[420.75,381.25]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:heavy-pulse-cannon","section":"forward","armour":3,"grid":{"rows":[1,2,3],"rects":[[259.945,232.75,266.695,239.5],[256.695,239.5,263.445,246.25],[263.445,239.5,270.195,246.25],[253.195,246.25,259.945,253],[259.945,246.25,266.695,253],[266.695,246.25,273.445,253]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:heavy-pulse-cannon","section":"forward","armour":3,"grid":{"rows":[1,2,3],"rects":[[352.25,232.792,359,239.542],[349,239.542,355.75,246.292],[355.75,239.542,362.5,246.292],[345.5,246.292,352.25,253.042],[352.25,246.292,359,253.042],[359,246.292,365.75,253.042]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:medium-pulse-cannon","section":"forward","armour":3,"grid":{"rows":[1,2,3],"rects":[[308.25,197.25,315,204],[305,204,311.75,210.75],[311.75,204,318.5,210.75],[301.5,210.75,308.25,217.5],[308.25,210.75,315,217.5],[315,210.75,321.75,217.5]]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:medium-pulse-cannon","section":"aft","armour":4,"grid":{"rows":[3,2,1],"rects":[[184.5,694,191.25,700.75],[191.25,694,198,700.75],[198,694,204.75,700.75],[188,700.75,194.75,707.5],[194.75,700.75,201.5,707.5],[191.25,707.5,198,714.25]]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:medium-pulse-cannon","section":"aft","armour":4,"grid":{"rows":[3,2,1],"rects":[[418.5,694,425.25,700.75],[425.25,694,432,700.75],[432,694,438.75,700.75],[422,700.75,428.75,707.5],[428.75,700.75,435.5,707.5],[425.25,707.5,432,714.25]]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[279,379]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[308.25,379]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[337.5,379]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[211.5,239.5]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[396,239.5]},"properties":{"verified":true,"mountNumber":12}},
    {"id":"w_13","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[239.5,646.75]},"properties":{"verified":true,"mountNumber":13}},
    {"id":"w_14","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[366.75,646.75]},"properties":{"verified":true,"mountNumber":14}}
  ]
};
export default expandCompactHull({scs}).scs;
