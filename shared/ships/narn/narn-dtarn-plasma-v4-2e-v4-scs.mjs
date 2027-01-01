// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:medium-plasma-cannon","section":"primary","armour":3,"grid":{"rows":[2,3],"rects":[[203.25,249,210,255.75],[210,249,216.75,255.75],[199.75,255.75,206.5,262.5],[206.5,255.75,213.25,262.5],[213.25,255.75,220,262.5]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:light-plasma-cannon","section":"primary","armour":2,"grid":{"rows":[2,2],"origin":[125.6582,340.75]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:light-plasma-cannon","section":"primary","armour":2,"grid":{"rows":[2,2],"origin":[276.4082,340.75]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":3,"grid":{"rows":[12,12,12],"origin":[168.2947,272.775]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":3,"grid":{"rows":[5,5],"origin":[190.8157,324.0665]},"properties":{"verified":true}},
    {"id":"control","typeId":"control","section":"primary","armour":3,"grid":{"rows":[4,4,4],"origin":[193.0447,374.025]},"properties":{"verified":true,"iconValue":5,"powerRequired":3}},
    {"id":"drive","typeId":"drive","section":"primary","armour":3,"grid":{"rows":[3,3,3],"origin":[197.5447,416.775]},"properties":{"verified":true,"iconValue":8}}
  ]
};
export default expandCompactHull({scs}).scs;
