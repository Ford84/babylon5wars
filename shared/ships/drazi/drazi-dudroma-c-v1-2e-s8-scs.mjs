// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:particle-hammer","section":"primary","armour":3,"grid":{"rows":[2,2,4,4],"rects":[[166.608,272.003,173.063,278.456],[173.063,272.003,179.517,278.456],[166.608,278.456,173.063,284.911],[173.063,278.456,179.517,284.911],[160.153,284.911,166.608,291.366],[166.608,284.911,173.063,291.366],[173.063,284.911,179.517,291.366],[179.517,284.911,185.972,291.366],[160.153,291.366,166.608,297.819],[166.608,291.366,173.063,297.819],[173.063,291.366,179.517,297.819],[179.517,291.366,185.972,297.819]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[4],"origin":[88,362.586]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[4],"origin":[233.242,362.586]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[1,2,3],"rects":[[111.455,299.728,118.205,306.478],[104.705,299.769,111.455,306.519],[118.205,299.769,124.955,306.519],[104.705,306.456,111.455,313.206],[111.455,306.456,118.205,313.206],[118.205,306.456,124.955,313.206]]},"properties":{"verified":true,"sensorStrength":5}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,3],"origin":[221.352,300.242]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[8,8,8,8],"origin":[146.883,331.906]},"properties":{"verified":true}},
    {"id":"pivot_thruster","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[1,3],"origin":[162.992,397.542]},"properties":{"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
