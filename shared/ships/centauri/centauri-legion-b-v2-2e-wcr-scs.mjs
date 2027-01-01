// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[4,4,4,4,4,4],"origin":[291.875,481]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[3,3],"origin":[248.3525,498.75]},"properties":{"verified":true,"iconValue":6,"sensorStrength":6,"powerRequired":3}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,3],"origin":[338.4775,496.25]},"properties":{"verified":true}},
    {"id":"pivot_thruster","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[1,3],"origin":[295.353,563.25]},"properties":{"verified":true}},
    {"id":"weapon_1","typeId":"weapon:imperial-laser","section":"primary","armour":3,"grid":{"rows":[1,1,3,3],"origin":[295.3906,427.0889]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"weapon_2","typeId":"weapon:light-particle-beam","section":"primary","armour":2,"grid":{"rows":[2],"origin":[255.6074,559.9375]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"weapon_3","typeId":"weapon:light-particle-beam","section":"primary","armour":2,"grid":{"rows":[2],"origin":[342.2324,559.9375]},"properties":{"verified":true,"mountNumber":3}}
  ]
};
export default expandCompactHull({scs}).scs;
