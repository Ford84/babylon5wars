// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[240.75,286.7499]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[346.5,286.7499]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[4,6,6,6,6,6,6,6,6],"origin":[290.25,241.7499]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":6,"grid":{"rows":[3,5,5,5],"origin":[229.5,353.7499]},"properties":{"verified":true,"iconValue":7}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5,5,5],"origin":[360,351.4999]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[4,4],"rects":[[296.3574,423.9999,303.1074,430.7499],[303.1074,423.9999,309.8574,430.7499],[314.3574,423.9999,321.1074,430.7499],[321.1074,423.9999,327.8574,430.7499],[296.3574,430.7499,303.1074,437.4999],[303.1074,430.7499,309.8574,437.4999],[314.3574,430.7499,321.1074,437.4999],[321.1074,430.7499,327.8574,437.4999]]},"properties":{"verified":true,"iconValue":8}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[172.1138,426.2499]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[411.75,426.2499]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[122.6136,447.5,129.3636,454.25],[129.3636,447.5,136.1136,454.25],[122.6136,454.25,129.3636,461],[129.3636,454.25,136.1136,461],[136.1136,454.25,142.8636,461],[122.6136,461,129.3636,467.75],[129.3636,461,136.1136,467.75],[136.1136,461,142.8636,467.75],[122.6136,467.75,129.3636,474.5],[129.3636,467.75,136.1136,474.5],[136.1136,467.75,142.8636,474.5],[122.6136,474.5,129.3636,481.25],[129.3636,474.5,136.1136,481.25]]},"properties":{"verified":true,"iconValue":5}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[481.5001,447.5,488.2501,454.25],[488.2501,447.5,495.0001,454.25],[474.7501,454.25,481.5001,461],[481.5001,454.25,488.2501,461],[488.2501,454.25,495.0001,461],[474.7501,461,481.5001,467.75],[481.5001,461,488.2501,467.75],[488.2501,461,495.0001,467.75],[474.7501,467.75,481.5001,474.5],[481.5001,467.75,488.2501,474.5],[488.2501,467.75,495.0001,474.5],[481.5001,474.5,488.2501,481.25],[488.2501,474.5,495.0001,481.25]]},"properties":{"verified":true,"iconValue":5}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,2],"origin":[323.5,475.2499]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,4],"origin":[270,477.9999]},"properties":{"verified":true,"iconValue":6,"powerRequired":3,"sensorStrength":6}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[6,6,6,6,6,6,6,6,6],"origin":[290.25,524.7499]},"properties":{"verified":true}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"aft","armour":4,"grid":{"rows":[3,5,5,3],"origin":[294.25,630.9999]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[14,14,14],"origin":[263.25,691.7499]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[235.25,734.5002]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[365.75,734.5002]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[297,736.7502]},"properties":{"verified":true,"iconValue":3}},
    {"id":"w_01","typeId":"weapon:heavy-laser-cannon","section":"port","armour":4,"grid":{"rows":[2,2,2,2],"origin":[176.6138,387.9999]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:heavy-laser-cannon","section":"port","armour":4,"grid":{"rows":[2,2,2,2],"origin":[178.3638,518.5002]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:heavy-laser-cannon","section":"starboard","armour":4,"grid":{"rows":[2,2,2,2],"origin":[427.5,387.9999]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:heavy-laser-cannon","section":"starboard","armour":4,"grid":{"rows":[2,2,2,2],"origin":[427.5,518.5002]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:medium-pulse-cannon","section":"forward","armour":3,"grid":{"rows":[1,2,3],"rects":[[308.25,197.2502,315,204.0002],[305,204.0002,311.75,210.7502],[311.75,204.0002,318.5,210.7502],[301.5,210.7502,308.25,217.5002],[308.25,210.7502,315,217.5002],[315,210.7502,321.75,217.5002]]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:medium-pulse-cannon","section":"port","armour":3,"grid":{"rows":[1,1,2,1,1],"rects":[[140.6139,520.75,147.3639,527.5],[133.8639,524,140.6139,530.75],[127.1139,527.5,133.8639,534.25],[140.6139,527.5,147.3639,534.25],[133.8639,530.75,140.6139,537.5],[140.6139,534.25,147.3639,541]]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:medium-pulse-cannon","section":"starboard","armour":3,"grid":{"rows":[1,1,2,1,1],"rects":[[471.2796,520.0293,478.0296,526.7793],[478.0296,523.5293,484.7796,530.2793],[471.2796,526.7793,478.0296,533.5293],[484.7796,526.7793,491.5296,533.5293],[478.0296,530.2793,484.7796,537.0293],[471.2796,533.5293,478.0296,540.2793]]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":3,"grid":{"rows":[2,3],"rects":[[257.75,241.7499,264.5,248.4999],[264.5,241.7499,271.25,248.4999],[254.25,248.4999,261,255.2499],[261,248.4999,267.75,255.2499],[267.75,248.4999,274.5,255.2499]]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":3,"grid":{"rows":[2,3],"rects":[[347.75,239.4999,354.5,246.2499],[354.5,239.4999,361.25,246.2499],[344.25,246.2499,351,252.9999],[351,246.2499,357.75,252.9999],[357.75,246.2499,364.5,252.9999]]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[278.9996,379]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[308.2496,379]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[337.4996,379]},"properties":{"verified":true,"mountNumber":12}},
    {"id":"w_13","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[211.5,239.4999]},"properties":{"verified":true,"mountNumber":13}},
    {"id":"w_14","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[396,239.4999]},"properties":{"verified":true,"mountNumber":14}},
    {"id":"w_15","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[239.5,646.7502]},"properties":{"verified":true,"mountNumber":15}},
    {"id":"w_16","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[366.75,646.7502]},"properties":{"verified":true,"mountNumber":16}}
  ]
};
export default expandCompactHull({scs}).scs;
