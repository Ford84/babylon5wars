// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "compactSystems": [
    {"id":"retro_thrust_centre","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,5,5,5],"origin":[292.5,232.7499]},"properties":{"verified":true,"iconValue":5}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[14,14,14],"origin":[263.25,311.4999]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[3,5,3],"origin":[234,391.9999]},"properties":{"verified":true,"iconValue":5}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[4,4,4,2],"origin":[297,392.4999]},"properties":{"verified":true,"iconValue":6}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[351,395.3749]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":5,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[155.25,400.4999]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":5,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[434.25,400.4999]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":3,"grid":{"rows":[3,3,3,3,3],"origin":[87.7498,425.25]},"properties":{"verified":true,"iconValue":3}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[2,4,4,4,2],"origin":[324,448.7499]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4,4],"origin":[272.25,455.4999]},"properties":{"verified":true,"iconValue":6,"powerRequired":3,"sensorStrength":6}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":3,"grid":{"rows":[3,3,3,3,3],"origin":[519.7501,459]},"properties":{"verified":true,"iconValue":3}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[6,8,8,8,8,8,8,6],"origin":[283.5,498.2499]},"properties":{"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":5,"grid":{"rows":[10,10,10,10],"origin":[278,592.7499]},"properties":{"verified":true}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4,4,4],"origin":[299.25,644.5002]},"properties":{"verified":true,"iconValue":5}},
    {"id":"w_01","typeId":"weapon:heavy-laser-cannon","section":"forward","armour":4,"grid":{"rows":[2,2,2,2],"origin":[254.2498,243.9999]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:heavy-laser-cannon","section":"forward","armour":4,"grid":{"rows":[2,2,2,2],"origin":[350.9998,243.9999]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:railgun","section":"forward","armour":4,"grid":{"rows":[3,3,3],"origin":[206.9998,289.0002]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:railgun","section":"forward","armour":4,"grid":{"rows":[3,3,3],"origin":[395.9998,289.0002]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:medium-pulse-cannon","section":"port","armour":4,"grid":{"rows":[1,1,2,1,1],"rects":[[191.9165,507.2502,198.6665,514.0002],[185.1665,510.5002,191.9165,517.2502],[178.4165,514.0002,185.1665,520.7502],[191.9165,514.0002,198.6665,520.7502],[185.1665,517.2502,191.9165,524.0002],[191.9165,520.7502,198.6665,527.5002]]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:medium-pulse-cannon","section":"port","armour":4,"grid":{"rows":[1,1,2,1,1],"rects":[[192.3639,552.2502,199.1139,559.0002],[185.6139,555.5002,192.3639,562.2502],[178.8639,559.0002,185.6139,565.7502],[192.3639,559.0002,199.1139,565.7502],[185.6139,562.2502,192.3639,569.0002],[192.3639,565.7502,199.1139,572.5002]]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:medium-pulse-cannon","section":"starboard","armour":4,"grid":{"rows":[1,1,2,1,1],"rects":[[425.2498,507.2502,431.9998,514.0002],[431.9998,510.5002,438.7498,517.2502],[425.2498,514.0002,431.9998,520.7502],[438.7498,514.0002,445.4998,520.7502],[431.9998,517.2502,438.7498,524.0002],[425.2498,520.7502,431.9998,527.5002]]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:medium-pulse-cannon","section":"starboard","armour":4,"grid":{"rows":[1,1,2,1,1],"rects":[[424.7498,552.2502,431.4998,559.0002],[431.4998,555.5002,438.2498,562.2502],[424.7498,559.0002,431.4998,565.7502],[438.2498,559.0002,444.9998,565.7502],[431.4998,562.2502,438.2498,569.0002],[424.7498,565.7502,431.4998,572.5002]]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:medium-laser-cannon","section":"aft","armour":3,"grid":{"rows":[2,2,2],"origin":[237.4998,637.7502]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:medium-laser-cannon","section":"aft","armour":3,"grid":{"rows":[2,2,2],"origin":[367.9998,637.7502]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:standard-particle-beam","section":"primary","armour":3,"grid":{"rows":[1,1,1,1],"origin":[247.4998,529.75]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:standard-particle-beam","section":"primary","armour":3,"grid":{"rows":[1,1,1,1],"origin":[375.7498,532]},"properties":{"verified":true,"mountNumber":12}},
    {"id":"w_13","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[302.5,195.7499]},"properties":{"verified":true,"mountNumber":13}},
    {"id":"w_14","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[304.75,722.0002]},"properties":{"verified":true,"mountNumber":14}}
  ]
};
export default expandCompactHull({scs}).scs;
