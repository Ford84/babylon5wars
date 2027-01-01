// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:medium-pulse-cannon","section":"primary","armour":3,"grid":{"rows":[1,2,3],"rects":[[206.7691,531.7786,213.5191,538.5286],[203.5191,538.5286,210.2691,545.2786],[210.2691,538.5286,217.0191,545.2786],[200.0191,545.2786,206.7691,552.0286],[206.7691,545.2786,213.5191,552.0286],[213.5191,545.2786,220.2691,552.0286]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:light-pulse-cannon","section":"primary","armour":2,"grid":{"rows":[2,2],"origin":[125.5444,638.2293]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:light-pulse-cannon","section":"primary","armour":2,"grid":{"rows":[2,2],"origin":[276.2944,638.2293]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":3,"grid":{"rows":[12,12,12],"origin":[168.2947,568.4791]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":3,"grid":{"rows":[5,5],"origin":[190.8157,619.7707]},"properties":{"verified":true}},
    {"id":"control","typeId":"control","section":"primary","armour":3,"grid":{"rows":[4,4,4],"origin":[193.0447,669.7291]},"properties":{"verified":true,"iconValue":5,"powerRequired":3}},
    {"id":"drive","typeId":"drive","section":"primary","armour":3,"grid":{"rows":[3,3,3],"origin":[197.5447,712.4791]},"properties":{"verified":true,"iconValue":8}}
  ]
};
export default expandCompactHull({scs}).scs;
