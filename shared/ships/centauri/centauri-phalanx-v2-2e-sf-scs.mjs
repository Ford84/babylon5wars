// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:battle-laser","section":"primary","armour":4,"grid":{"rows":[1,2,3],"rects":[[172.0222,298,178.7722,304.75],[168.7722,304.75,175.5222,311.5],[175.5222,304.75,182.2722,311.5],[165.2722,311.5,172.0222,318.25],[172.0222,311.5,178.7722,318.25],[178.7722,311.5,185.5222,318.25]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:battle-laser","section":"primary","armour":4,"grid":{"rows":[1,2,3],"rects":[[225.8435,298,232.5935,304.75],[222.5935,304.75,229.3435,311.5],[229.3435,304.75,236.0935,311.5],[219.0935,311.5,225.8435,318.25],[225.8435,311.5,232.5935,318.25],[232.5935,311.5,239.3435,318.25]]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:twin-array","section":"primary","armour":3,"grid":{"rows":[2,2,2],"origin":[137.1988,412.7502]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:twin-array","section":"primary","armour":3,"grid":{"rows":[2,2,2],"origin":[251.9486,412.7502]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[3,5,5,5,5,3],"origin":[184.4486,333.9999]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[1,3,3],"origin":[139.5,360.9999]},"properties":{"verified":true,"iconValue":8,"powerRequired":2,"sensorStrength":8}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[1,3,3],"rects":[[244.0736,355.3749,250.8236,362.1249],[237.4261,362.2499,244.1761,368.9999],[244.1761,362.2499,250.9261,368.9999],[250.9261,362.2499,257.6761,368.9999],[237.4261,368.9999,244.1761,375.7499],[244.1761,368.9999,250.9261,375.7499],[250.9261,368.9999,257.6761,375.7499]]},"properties":{"verified":true}},
    {"id":"pivot_thruster","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[3,3],"origin":[192.4261,408.2502]},"properties":{"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
