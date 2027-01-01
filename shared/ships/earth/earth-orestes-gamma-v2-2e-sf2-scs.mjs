// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "compactSystems": [
    {"id":"retro_thrust_centre","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,5,5,5],"origin":[292.5,232.75]},"properties":{"verified":true,"iconValue":5}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[14,14,14],"origin":[263.25,311.5]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[3,5,3],"origin":[234,392]},"properties":{"verified":true,"iconValue":5}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[4,4,4,2],"origin":[297,392.5]},"properties":{"verified":true,"iconValue":6}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[351,395.375]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":5,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[155.25,400.5]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":5,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[434.25,400.5]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":3,"grid":{"rows":[3,3,3,3,3],"origin":[87.75,425.25]},"properties":{"verified":true,"iconValue":3}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,2],"origin":[324,448.75]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[2,4,4,4],"origin":[272.25,455.5]},"properties":{"verified":true,"iconValue":5,"powerRequired":3,"sensorStrength":5}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":3,"grid":{"rows":[3,3,3,3,3],"origin":[519.75,451.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[6,8,8,8,8,8,8,6],"origin":[283.5,498.25]},"properties":{"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":5,"grid":{"rows":[10,10,10,10],"origin":[278,592.75]},"properties":{"verified":true}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4,4,4],"origin":[299.25,644.5]},"properties":{"verified":true,"iconValue":5}},
    {"id":"w_01","typeId":"weapon:railgun","section":"forward","armour":3,"grid":{"rows":[3,3,3],"origin":[207,286.75]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:railgun","section":"forward","armour":3,"grid":{"rows":[3,3,3],"origin":[393.75,284.5]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:particle-cannon","section":"aft","armour":3,"grid":{"rows":[2,2,2,2],"origin":[236.375,635.5]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:particle-cannon","section":"aft","armour":3,"grid":{"rows":[2,2,2,2],"origin":[366.875,637.75]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:heavy-plasma-cannon","section":"forward","armour":3,"grid":{"rows":[4,4],"origin":[247.5,241.75]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:heavy-plasma-cannon","section":"forward","armour":3,"grid":{"rows":[4,4],"origin":[344.25,241.75]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:medium-plasma-cannon","section":"port","armour":3,"grid":{"rows":[1,1,1,1,1],"rects":[[191.25,507.25,198,514],[184.5,510.5,191.25,517.25],[191.25,514,198,520.75],[184.5,517.25,191.25,524],[191.25,520.75,198,527.5]]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:medium-plasma-cannon","section":"port","armour":3,"grid":{"rows":[1,1,1,1,1],"rects":[[191.25,552.25,198,559],[184.5,555.5,191.25,562.25],[191.25,559,198,565.75],[184.5,562.25,191.25,569],[191.25,565.75,198,572.5]]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:medium-plasma-cannon","section":"starboard","armour":3,"grid":{"rows":[1,1,1,1,1],"rects":[[425.25,507.25,432,514],[432,510.75,438.75,517.5],[425.25,514,432,520.75],[432,517.5,438.75,524.25],[425.25,520.75,432,527.5]]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:medium-plasma-cannon","section":"starboard","armour":3,"grid":{"rows":[1,1,1,1,1],"rects":[[425.271,553.792,432.021,560.542],[432.021,557.292,438.771,564.042],[425.271,560.542,432.021,567.292],[432.021,564.042,438.771,570.792],[425.271,567.292,432.021,574.042]]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:standard-particle-beam","section":"primary","armour":3,"grid":{"rows":[1,1,1,1],"origin":[247.5,529.75]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:standard-particle-beam","section":"primary","armour":3,"grid":{"rows":[1,1,1,1],"origin":[375.75,532]},"properties":{"verified":true,"mountNumber":12}},
    {"id":"w_13","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[302.5,195.75]},"properties":{"verified":true,"mountNumber":13}},
    {"id":"w_14","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[304.75,722]},"properties":{"verified":true,"mountNumber":14}}
  ]
};
export default expandCompactHull({scs}).scs;
