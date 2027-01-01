// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:particle-cannon","section":"primary","armour":3,"grid":{"rows":[4,4],"origin":[102.673,348.618]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:particle-cannon","section":"primary","armour":3,"grid":{"rows":[4,4],"origin":[250.325,348.618]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[4],"rects":[[103.058,397.625,109.808,404.375],[109.808,397.625,116.56,404.375],[116.56,397.625,123.31,404.375],[123.31,397.625,130.06,404.375]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[4],"rects":[[249.772,397.625,256.522,404.375],[256.522,397.625,263.272,404.375],[263.272,397.625,270.024,404.375],[270.024,397.625,276.774,404.375]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[3,3],"origin":[154.352,316.75]},"properties":{"verified":true,"sensorStrength":5}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,3],"origin":[204.477,317]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[7,7,7,7],"origin":[166.375,362.75]},"properties":{"verified":true}},
    {"id":"pivot_thruster","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[1,3],"origin":[180.353,430.25]},"properties":{"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
