// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:medium-laser-cannon","section":"forward","armour":3,"grid":{"rows":[2,2,2],"origin":[175.9582,361.8996]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:medium-laser-cannon","section":"forward","armour":3,"grid":{"rows":[2,2,2],"origin":[435.2082,362.0416]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:burst-beam","section":"primary","armour":4,"grid":{"rows":[2,2,2],"origin":[96.75,534.2499]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:burst-beam","section":"primary","armour":4,"grid":{"rows":[2,2,2],"origin":[511.875,534.2499]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[161.9998,453.25]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[445.4998,453.25]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[130.4998,721]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[474.7501,721]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"retro_thrust_centre","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5,3],"origin":[294.7498,390.2497]},"properties":{"verified":true,"iconValue":6}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,5,5],"origin":[166.5,579.2499]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,3,3,3,2],"rects":[[92.2498,582.5,98.9998,589.25],[98.9998,582.5,105.7498,589.25],[92.2498,589.25,98.9998,596],[98.9998,589.25,105.7498,596],[105.7498,589.25,112.4998,596],[92.2498,596,98.9998,602.75],[98.9998,596,105.7498,602.75],[105.7498,596,112.4998,602.75],[92.2498,602.75,98.9998,609.5],[98.9998,602.75,105.7498,609.5],[105.7498,602.75,112.4998,609.5],[92.2498,609.5,98.9998,616.25],[98.9998,609.5,105.7498,616.25]]},"properties":{"verified":true,"iconValue":5}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,3,3,3,2],"rects":[[517.5001,582.75,524.2501,589.5],[524.2501,582.75,531.0001,589.5],[510.7501,589.5,517.5001,596.25],[517.5001,589.5,524.2501,596.25],[524.2501,589.5,531.0001,596.25],[510.7501,596.25,517.5001,603],[517.5001,596.25,524.2501,603],[524.2501,596.25,531.0001,603],[510.7501,603,517.5001,609.75],[517.5001,603,524.2501,609.75],[524.2501,603,531.0001,609.75],[517.5001,609.75,524.2501,616.5],[524.2501,609.75,531.0001,616.5]]},"properties":{"verified":true,"iconValue":5}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[1,3,3,3],"origin":[425.2498,583.75]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[306,601.7499]},"properties":{"verified":true,"iconValue":2}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[12,12,12,12,12],"origin":[272.25,642.2499]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[1,3,3,3,3,3],"origin":[172.25,644.4999]},"properties":{"verified":true,"iconValue":7,"powerRequired":3,"sensorStrength":7}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[3,3,5,3],"origin":[418.5,646.7499]},"properties":{"verified":true,"iconValue":12}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4,4,4],"origin":[299.25,727.7502]},"properties":{"verified":true,"iconValue":12}}
  ]
};
export default expandCompactHull({scs}).scs;
