// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:neutron-laser","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[186.7498,273.25]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:fusion-cannon","section":"primary","armour":3,"grid":{"rows":[1,1,3,3],"origin":[132.7498,286.7502]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:fusion-cannon","section":"primary","armour":3,"grid":{"rows":[1,1,3,3],"origin":[231.7498,286.7502]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:fusion-cannon","section":"primary","armour":2,"grid":{"rows":[2,4,2],"rects":[[137.2498,385.7502,143.9998,392.5002],[143.9998,385.7502,150.7498,392.5002],[123.7498,392.5002,130.4998,399.2502],[130.4998,392.5002,137.2498,399.2502],[137.2498,392.5002,143.9998,399.2502],[143.9998,392.5002,150.7498,399.2502],[137.2498,399.2502,143.9998,406.0002],[143.9998,399.2502,150.7498,406.0002]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:fusion-cannon","section":"primary","armour":2,"grid":{"rows":[2,4,2],"rects":[[234.0001,385.7502,240.7501,392.5002],[240.7501,385.7502,247.5001,392.5002],[234.0001,392.5002,240.7501,399.2502],[240.7501,392.5002,247.5001,399.2502],[247.5001,392.5002,254.2501,399.2502],[254.2501,392.5002,261.0001,399.2502],[234.0001,399.2502,240.7501,406.0002],[240.7501,399.2502,247.5001,406.0002]]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[5,5,5,5,5,5,5],"origin":[175.5,315.9999]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,3,3],"origin":[231.75,340.7499]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[1,3,3],"origin":[125,342.9999]},"properties":{"verified":true,"iconValue":8,"powerRequired":2,"sensorStrength":8}},
    {"id":"jammer","typeId":"jammer","section":"primary","armour":3,"grid":{"rows":[3,3],"origin":[183.5,383.5002]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"pivot_thruster","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[1,3,3],"origin":[184.2723,424.0002]},"properties":{"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
