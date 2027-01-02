// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:heavy-particle-cannon","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2,2],"origin":[196.75,293.5]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[4],"origin":[135,418.174]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:standard-particle-beam","section":"primary","armour":2,"grid":{"rows":[4],"origin":[243,418.174]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[1,3,3],"rects":[[155.25,336.25,162,343],[148.728,342.979,155.478,349.729],[155.478,342.979,162.228,349.729],[162.228,342.979,168.978,349.729],[148.728,349.729,155.478,356.479],[155.478,349.729,162.228,356.479],[162.228,349.729,168.978,356.479]]},"properties":{"verified":true,"sensorStrength":6}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,3,3],"origin":[238.5,334]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5],"origin":[186.75,349.75]},"properties":{"verified":true}},
    {"id":"pivot_thruster","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[3,3],"origin":[193.5,426.25]},"properties":{"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
