// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"weapon_1","typeId":"weapon:twin-array","section":"primary","armour":2,"grid":{"rows":[3,3],"origin":[294.72,328.08]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":2,"grid":{"rows":[2,10],"origin":[270.13,350.12]},"properties":{"verified":true}},
    {"id":"cargo_a","typeId":"cargo","section":"primary","armour":2,"grid":{"rows":[8,10],"origin":[269.6,379.77]},"properties":{"verified":true,"transferRate":3}},
    {"id":"control","typeId":"control","section":"primary","armour":2,"grid":{"rows":[4],"origin":[352.06,383.52]},"properties":{"verified":true,"iconValue":2,"sensorStrength":2,"powerRequired":1}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":2,"grid":{"rows":[3],"rects":[[231.78,389.43,238.53,396.17999999999995],[238.53,389.43,245.28,396.17999999999995],[245.28,389.43,252.03,396.17999999999995]]},"properties":{"verified":true}},
    {"id":"drive","typeId":"drive","section":"primary","armour":2,"grid":{"rows":[3,3],"rects":[[293.55,427.78999999999996,300.3,434.53999999999996],[300.3,427.78999999999996,307.05,434.53999999999996],[307.05,427.78999999999996,313.8,434.53999999999996],[293.55,434.53999999999996,300.3,441.28999999999996],[300.3,434.53999999999996,307.05,441.28999999999996],[307.05,434.53999999999996,313.8,441.28999999999996]]},"properties":{"verified":true,"iconValue":4}}
  ]
};
export default expandCompactHull({scs}).scs;
