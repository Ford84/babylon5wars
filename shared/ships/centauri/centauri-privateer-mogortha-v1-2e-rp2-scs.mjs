// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "source": {"sha256":"9dd46ee3d58f12e5d3313742847aeb939abc7c4d1e40dfe6da0828c0a2f2538c"},
  "compactSystems": [
    {"id":"retro_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,5],"origin":[266.75,332]},"properties":{"verified":true,"iconValue":3,"thrustSection":"forward"}},
    {"id":"retro_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,5],"origin":[325.125,332]},"properties":{"verified":true,"iconValue":3,"thrustSection":"forward"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,2,2,2,2],"origin":[67.5,528.5]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,2,2,2,2],"origin":[542.25,529]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[1,3,3,1],"origin":[420.75,524.25]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[3,5,3],"origin":[409.5,578.25]},"properties":{"verified":true,"iconValue":10}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[10,10,10,10,10],"origin":[276.75,518.5]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[1],"origin":[185.75,529.75]},"properties":{"verified":true,"iconValue":1}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[4,4,4],"origin":[189,583.75]},"properties":{"verified":true,"iconValue":6,"sensorStrength":6,"powerRequired":4}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5],"origin":[256.5,589.5]},"properties":{"verified":true}},
    {"id":"main_port","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[2,5,5],"rects":[[259.25,676,266,682.75],[266,676,272.75,682.75],[249,682.75,255.75,689.5],[255.75,682.75,262.5,689.5],[262.5,682.75,269.25,689.5],[269.25,682.75,276,689.5],[276,682.75,282.75,689.5],[249,689.5,255.75,696.25],[255.75,689.5,262.5,696.25],[262.5,689.5,269.25,696.25],[269.25,689.5,276,696.25],[276,689.5,282.75,696.25]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"aft"}},
    {"id":"main_starboard","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[2,5,5],"rects":[[351.25,676,358,682.75],[358,676,364.75,682.75],[341,682.75,347.75,689.5],[347.75,682.75,354.5,689.5],[354.5,682.75,361.25,689.5],[361.25,682.75,368,689.5],[368,682.75,374.75,689.5],[341,689.5,347.75,696.25],[347.75,689.5,354.5,696.25],[354.5,689.5,361.25,696.25],[361.25,689.5,368,696.25],[368,689.5,374.75,696.25]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"aft"}},
    {"id":"plasma_1","typeId":"weapon:plasma-accelerator","section":"forward","armour":3,"grid":{"rows":[5,5],"origin":[294.5,283.4111]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"twin_2","typeId":"weapon:twin-array","section":"forward","armour":2,"grid":{"rows":[3,3],"origin":[77.25,447]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"twin_3","typeId":"weapon:twin-array","section":"forward","armour":2,"grid":{"rows":[3,3],"origin":[520.5,450.75]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"twin_4","typeId":"weapon:twin-array","section":"primary","armour":2,"grid":{"rows":[3,3],"origin":[337.5,596.25]},"properties":{"verified":true,"mountNumber":4}}
  ]
};
export default expandCompactHull({scs}).scs;
