// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:medium-laser-cannon","section":"forward","armour":3,"grid":{"rows":[2,2,2],"origin":[175.9584,361.8994]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:medium-laser-cannon","section":"forward","armour":3,"grid":{"rows":[2,2,2],"origin":[435.2084,362.0416]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:medium-pulse-cannon","section":"primary","armour":4,"grid":{"rows":[1,1,2,1,1],"rects":[[105.75,525.2593,112.5,532.0093],[99,528.5093,105.75,535.2593],[92.25,532.0093,99,538.7593],[105.75,532.0093,112.5,538.7593],[99,535.2593,105.75,542.0093],[105.75,538.7593,112.5,545.5093]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:medium-pulse-cannon","section":"primary","armour":4,"grid":{"rows":[1,1,2,1,1],"rects":[[508.7505,526.375,515.5005,533.125],[515.5005,529.875,522.2505,536.625],[508.7505,533.125,515.5005,539.875],[522.2505,533.125,529.0005,539.875],[515.5005,536.625,522.2505,543.375],[508.7505,539.875,515.5005,546.625]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[162,453.25]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[445.5,453.25]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[130.5,721]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[474.75,721]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"retro_thrust_centre","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5,3],"origin":[294.75,390.2495]},"properties":{"verified":true,"iconValue":6}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,5,5],"origin":[166.5,579.25]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,3,3,3,2],"rects":[[92.25,582.5,99,589.25],[99,582.5,105.75,589.25],[92.25,589.25,99,596],[99,589.25,105.75,596],[105.75,589.25,112.5,596],[92.25,596,99,602.75],[99,596,105.75,602.75],[105.75,596,112.5,602.75],[92.25,602.75,99,609.5],[99,602.75,105.75,609.5],[105.75,602.75,112.5,609.5],[92.25,609.5,99,616.25],[99,609.5,105.75,616.25]]},"properties":{"verified":true,"iconValue":5}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,3,3,3,2],"rects":[[517.5,582.75,524.25,589.5],[524.25,582.75,531,589.5],[510.75,589.5,517.5,596.25],[517.5,589.5,524.25,596.25],[524.25,589.5,531,596.25],[510.75,596.25,517.5,603],[517.5,596.25,524.25,603],[524.25,596.25,531,603],[510.75,603,517.5,609.75],[517.5,603,524.25,609.75],[524.25,603,531,609.75],[517.5,609.75,524.25,616.5],[524.25,609.75,531,616.5]]},"properties":{"verified":true,"iconValue":5}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[1,3,3,3],"origin":[425.25,583.75]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[306,601.75]},"properties":{"verified":true,"iconValue":2}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[12,12,12,12,12],"origin":[272.25,642.25]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[1,3,3,3,3,3],"origin":[172.25,644.5]},"properties":{"verified":true,"iconValue":7,"powerRequired":3,"sensorStrength":7}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[3,3,5,3],"origin":[418.5,646.75]},"properties":{"verified":true,"iconValue":12}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4,4,4],"origin":[299.25,727.75]},"properties":{"verified":true,"iconValue":12}}
  ]
};
export default expandCompactHull({scs}).scs;
