// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[4,4,4,4,4,4],"origin":[291.875,481]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[3,3],"origin":[248.3525,498.75]},"properties":{"verified":true,"iconValue":6,"sensorStrength":6,"powerRequired":3}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,3],"origin":[338.4775,496.25]},"properties":{"verified":true}},
    {"id":"pivot_thruster","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[1,3],"origin":[295.353,563.25]},"properties":{"verified":true}},
    {"id":"weapon_1","typeId":"weapon:tactical-laser","section":"primary","armour":3,"grid":{"rows":[2,3],"rects":[[251.0629,439.333,257.8129,446.082],[257.8129,439.333,264.5629,446.082],[247.5629,446.082,254.3129,452.832],[254.3129,446.082,261.0629,452.832],[261.0629,446.082,267.8129,452.832]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"weapon_2","typeId":"weapon:tactical-laser","section":"primary","armour":3,"grid":{"rows":[2,3],"rects":[[347.0629,439.333,353.8129,446.082],[353.8129,439.333,360.5629,446.082],[343.5629,446.082,350.3129,452.832],[350.3129,446.082,357.0629,452.832],[357.0629,446.082,363.8129,452.832]]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"weapon_3","typeId":"weapon:light-particle-beam","section":"primary","armour":2,"grid":{"rows":[2],"origin":[255.6074,559.9375]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"weapon_4","typeId":"weapon:light-particle-beam","section":"primary","armour":2,"grid":{"rows":[2],"origin":[342.2324,559.9375]},"properties":{"verified":true,"mountNumber":4}}
  ]
};
export default expandCompactHull({scs}).scs;
