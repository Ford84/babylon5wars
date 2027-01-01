// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[240.75,286.7499]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,3],"origin":[346.5,286.7499]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[4,6,6,6,6,6,6,6,6],"origin":[290.25,241.7499]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":6,"grid":{"rows":[3,5,5,5],"origin":[225,354.7499]},"properties":{"verified":true,"iconValue":7}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[3,5,5,5,5],"origin":[362.25,353.2499]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[4,4],"rects":[[293.5446,419.5,300.2946,426.25],[300.2946,419.5,307.0446,426.25],[311.5446,419.5,318.2946,426.25],[318.2946,419.5,325.0446,426.25],[293.5446,426.25,300.2946,433],[300.2946,426.25,307.0446,433],[311.5446,426.25,318.2946,433],[318.2946,426.25,325.0446,433]]},"properties":{"verified":true,"iconValue":8}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[172.1138,426.2499]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[411.75,426.2499]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[122.6136,447.5,129.3636,454.25],[129.3636,447.5,136.1136,454.25],[122.6136,454.25,129.3636,461],[129.3636,454.25,136.1136,461],[136.1136,454.25,142.8636,461],[122.6136,461,129.3636,467.75],[129.3636,461,136.1136,467.75],[136.1136,461,142.8636,467.75],[122.6136,467.75,129.3636,474.5],[129.3636,467.75,136.1136,474.5],[136.1136,467.75,142.8636,474.5],[122.6136,474.5,129.3636,481.25],[129.3636,474.5,136.1136,481.25]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[481.5001,447.5,488.2501,454.25],[488.2501,447.5,495.0001,454.25],[474.7501,454.25,481.5001,461],[481.5001,454.25,488.2501,461],[488.2501,454.25,495.0001,461],[474.7501,461,481.5001,467.75],[481.5001,461,488.2501,467.75],[488.2501,461,495.0001,467.75],[474.7501,467.75,481.5001,474.5],[481.5001,467.75,488.2501,474.5],[488.2501,467.75,495.0001,474.5],[481.5001,474.5,488.2501,481.25],[488.2501,474.5,495.0001,481.25]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"starboard"}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,2],"origin":[323.5,475.2499]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,4],"origin":[270,477.9999]},"properties":{"verified":true,"iconValue":6,"powerRequired":3,"sensorStrength":6}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[6,6,6,6,6,6,6,6,6],"origin":[290.25,524.7499]},"properties":{"verified":true}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"aft","armour":4,"grid":{"rows":[3,5,5,3],"origin":[294.25,630.9999]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[14,14,14],"origin":[263.25,691.7499]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[235.25,734.5002]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[365.75,734.5002]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[297,736.7502]},"properties":{"verified":true,"iconValue":3}},
    {"id":"w_01","typeId":"weapon:railgun","section":"forward","armour":3,"grid":{"rows":[3,3,3],"origin":[301.5001,194.5002]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:railgun","section":"port","armour":4,"grid":{"rows":[3,3,3],"origin":[180.302,387.4999]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:railgun","section":"starboard","armour":4,"grid":{"rows":[3,3,3],"origin":[418.5001,387.9999]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:railgun","section":"port","armour":4,"grid":{"rows":[3,3,3],"origin":[180.0001,524.1783]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:railgun","section":"starboard","armour":4,"grid":{"rows":[3,3,3],"origin":[418.1981,523.6783]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:medium-pulse-cannon","section":"port","armour":3,"grid":{"rows":[1,1,2,1,1],"rects":[[140.6401,527.5015,147.3901,534.2515],[133.8901,530.7515,140.6401,537.5015],[127.1401,534.2515,133.8901,541.0015],[140.6401,534.2515,147.3901,541.0015],[133.8901,537.5015,140.6401,544.2515],[140.6401,541.0015,147.3901,547.7515]]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:medium-pulse-cannon","section":"starboard","armour":3,"grid":{"rows":[1,1,2,1,1],"rects":[[471.3059,526.7809,478.0559,533.5309],[478.0559,530.2809,484.8059,537.0309],[471.3059,533.5309,478.0559,540.2809],[484.8059,533.5309,491.5559,540.2809],[478.0559,537.0309,484.8059,543.7809],[471.3059,540.2809,478.0559,547.0309]]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[276.1869,374.5002]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[305.4369,374.5002]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1,1,1],"origin":[334.6869,374.5002]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[256.5,230.4999]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[352.8554,230.4999]},"properties":{"verified":true,"mountNumber":12}},
    {"id":"w_13","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[239.5,646.7502]},"properties":{"verified":true,"mountNumber":13}},
    {"id":"w_14","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[366.75,646.7502]},"properties":{"verified":true,"mountNumber":14}}
  ]
};
export default expandCompactHull({scs}).scs;
