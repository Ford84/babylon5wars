// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:heavy-plasma-cannon","section":"primary","armour":3,"grid":{"rows":[2,2,2,2],"origin":[109.423,575.226]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:heavy-plasma-cannon","section":"primary","armour":3,"grid":{"rows":[2,2,2,2],"origin":[257.075,575.226]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[4],"rects":[[103.058,637.625,109.808,644.375],[109.808,637.625,116.56,644.375],[116.56,637.625,123.31,644.375],[123.31,637.625,130.06,644.375]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[4],"rects":[[249.772,637.625,256.522,644.375],[256.522,637.625,263.272,644.375],[263.272,637.625,270.024,644.375],[270.024,637.625,276.774,644.375]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[3,3],"origin":[154.352,556.75]},"properties":{"verified":true,"sensorStrength":5}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,3],"origin":[204.477,557]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[7,7,7,7],"origin":[166.375,602.75]},"properties":{"verified":true}},
    {"id":"pivot_thruster","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[1,3],"origin":[180.353,670.25]},"properties":{"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
