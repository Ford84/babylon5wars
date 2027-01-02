// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "source": {"sha256":"db6440e5f757570da6d506cb73a72ac0e0aa2d864bbb0c6700c5d42a25249782"},
  "compactSystems": [
    {"id":"forward_weapon_1","typeId":"weapon:matter-cannon","section":"primary","armour":3,"grid":{"rows":[1,3,3],"origin":[295.875,393]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[5,5],"origin":[289.125,433.5]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[10,10,10],"origin":[272.25,465]},"properties":{"verified":true}},
    {"id":"twin_2","typeId":"weapon:twin-array","section":"primary","armour":3,"grid":{"rows":[3,3],"origin":[233.1841,528]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"twin_3","typeId":"weapon:twin-array","section":"primary","armour":3,"grid":{"rows":[3,3],"rects":[[356.9341,528.73679,363.68411,535.48679],[363.68411,528.73679,370.43411,535.48679],[370.43411,528.73679,377.18411,535.48679],[356.9341,535.48679,363.68411,542.23679],[363.68411,535.48679,370.43411,542.23679],[370.43411,535.48679,377.18411,542.23679]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"drive","typeId":"drive","section":"primary","armour":4,"grid":{"rows":[2,3,3],"origin":[295.875,513.375]},"properties":{"verified":true,"iconValue":6}},
    {"id":"control","typeId":"control","section":"primary","armour":4,"grid":{"rows":[4,4,4],"origin":[292.5293,570.75]},"properties":{"verified":true,"iconValue":5,"sensorStrength":5,"powerRequired":4}}
  ]
};
export default expandCompactHull({scs}).scs;
