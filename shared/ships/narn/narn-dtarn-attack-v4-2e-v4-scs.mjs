// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:medium-laser-cannon","section":"primary","armour":3,"grid":{"rows":[2,2,2],"origin":[415.25,239.5]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:twin-array","section":"primary","armour":2,"grid":{"rows":[3,3],"origin":[349.75,340]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:twin-array","section":"primary","armour":2,"grid":{"rows":[3,3],"origin":[471.9586,339.9522]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":3,"grid":{"rows":[12,12,12],"origin":[381.2617,273.775]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":3,"grid":{"rows":[5,5],"origin":[403.7828,325.0665]},"properties":{"verified":true}},
    {"id":"control","typeId":"control","section":"primary","armour":3,"grid":{"rows":[4,4,4],"origin":[406.0119,375.025]},"properties":{"verified":true,"iconValue":5,"powerRequired":3}},
    {"id":"drive","typeId":"drive","section":"primary","armour":3,"grid":{"rows":[3,3,3],"origin":[410.5117,417.775]},"properties":{"verified":true,"iconValue":8}}
  ]
};
export default expandCompactHull({scs}).scs;
