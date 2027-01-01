// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[258.75,208]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[326.25,208]},"properties":{"verified":true,"iconValue":3}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[12,12,12,12],"origin":[270,280]},"properties":{"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[2,4,4,2],"origin":[297,382.5]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,4],"origin":[231.75,415]},"properties":{"verified":true,"iconValue":8,"powerRequired":5,"sensorStrength":8}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[2],"origin":[362.25,428.5]},"properties":{"verified":true,"iconValue":1}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5],"origin":[294.75,433]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[3,5,5,5],"origin":[348.75,506.25]},"properties":{"verified":true,"iconValue":9}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[238.5,509.5]},"properties":{"verified":true}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[3,3,3,3,3],"origin":[470.25,547.5]},"properties":{"verified":true,"iconValue":5,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[3,3,3,3,3],"rects":[[155.2084,548.7085,161.9584,555.4585],[141.75,548.75,148.5,555.5],[148.5,548.75,155.25,555.5],[141.75,555.5,148.5,562.25],[148.5,555.5,155.25,562.25],[155.25,555.5,162,562.25],[141.75,562.25,148.5,569],[148.5,562.25,155.25,569],[155.25,562.25,162,569],[141.75,569,148.5,575.75],[148.5,569,155.25,575.75],[155.25,569,162,575.75],[155.2084,575.7085,161.9584,582.4585],[141.75,575.75,148.5,582.5],[148.5,575.75,155.25,582.5]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"port"}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":5,"grid":{"rows":[12,12,12,12],"origin":[270,599.5]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":5,"grid":{"rows":[3,3,3],"origin":[219.5,736.2197]},"properties":{"verified":true,"iconValue":3}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":5,"grid":{"rows":[3,3,3],"origin":[381.5,734.5]},"properties":{"verified":true,"iconValue":3}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":5,"grid":{"rows":[3,3,3],"origin":[298.4165,737.25]},"properties":{"verified":true,"iconValue":3}},
    {"id":"w_01","typeId":"weapon:heavy-pulse-cannon","section":"forward","armour":5,"grid":{"rows":[1,2,3],"rects":[[225.5625,284.521,232.3125,291.271],[222.3125,291.271,229.0625,298.021],[229.0625,291.271,235.8125,298.021],[218.8125,298.021,225.5625,304.771],[225.5625,298.021,232.3125,304.771],[232.3125,298.021,239.0625,304.771]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:heavy-pulse-cannon","section":"forward","armour":5,"grid":{"rows":[1,2,3],"rects":[[390.375,284.5,397.125,291.25],[387.125,291.25,393.875,298],[393.875,291.25,400.625,298],[383.625,298,390.375,304.75],[390.375,298,397.125,304.75],[397.125,298,403.875,304.75]]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:heavy-pulse-cannon","section":"aft","armour":5,"grid":{"rows":[3,2,1],"rects":[[298.4687,640,305.2187,646.75],[305.2187,640,311.9687,646.75],[311.9687,640,318.7187,646.75],[301.9687,646.75,308.7187,653.5],[308.7187,646.75,315.4687,653.5],[305.2187,653.5,311.9687,660.25]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:railgun","section":"forward","armour":4,"grid":{"rows":[3,3,3],"origin":[141.75,382.6655]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:railgun","section":"forward","armour":4,"grid":{"rows":[3,3,3],"origin":[459,383.5]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:railgun","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[198,650.7197]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:railgun","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[402.75,650.7197]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:standard-particle-beam","section":"primary","armour":3,"grid":{"rows":[4],"origin":[148.5,467.75]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:standard-particle-beam","section":"primary","armour":3,"grid":{"rows":[4],"origin":[148.5,497]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:standard-particle-beam","section":"primary","armour":3,"grid":{"rows":[4],"origin":[442.6361,467.75]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:standard-particle-beam","section":"primary","armour":3,"grid":{"rows":[4],"origin":[442.6361,497]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:interceptor-mk-ii","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[166.5,294.25]},"properties":{"verified":true,"mountNumber":12}},
    {"id":"w_13","typeId":"weapon:interceptor-mk-ii","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[439.25,293.5]},"properties":{"verified":true,"mountNumber":13}},
    {"id":"w_14","typeId":"weapon:interceptor-mk-ii","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[149,705.25]},"properties":{"verified":true,"mountNumber":14}},
    {"id":"w_15","typeId":"weapon:interceptor-mk-ii","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[459,704.5416]},"properties":{"verified":true,"mountNumber":15}}
  ]
};
export default expandCompactHull({scs}).scs;
