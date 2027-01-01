// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:class-b-missile-rack","section":"primary","armour":3,"grid":{"rows":[3,3,3],"origin":[138.478,307]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:class-b-missile-rack","section":"primary","armour":3,"grid":{"rows":[3,3,3],"origin":[259.977,307]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:light-pulse-cannon","section":"primary","armour":2,"grid":{"rows":[2,2],"origin":[145.978,416.75]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:light-pulse-cannon","section":"primary","armour":2,"grid":{"rows":[2,2],"origin":[260.864,416.75]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:interceptor-mk-i","section":"primary","armour":2,"grid":{"rows":[2,2],"origin":[203.727,304.75]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[5,5,5,5,5,5],"origin":[193.5,334]},"properties":{"verified":true}},
    {"id":"pivot_thruster","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[3,3],"origin":[201.477,408.25]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[1,3,3],"rects":[[155.25,361.021,162,367.771],[148.727,367.75,155.477,374.5],[155.477,367.75,162.227,374.5],[162.227,367.75,168.977,374.5],[148.727,374.5,155.477,381.25],[155.477,374.5,162.227,381.25],[162.227,374.5,168.977,381.25]]},"properties":{"verified":true,"iconValue":6,"sensorStrength":6,"powerRequired":2}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[1,3,3],"rects":[[253.125,355.375,259.875,362.125],[246.477,362.25,253.227,369],[253.227,362.25,259.977,369],[259.977,362.25,266.727,369],[246.477,369,253.227,375.75],[253.227,369,259.977,375.75],[259.977,369,266.727,375.75]]},"properties":{"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
