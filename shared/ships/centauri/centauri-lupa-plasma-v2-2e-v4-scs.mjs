// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "source": {"sha256":"db6440e5f757570da6d506cb73a72ac0e0aa2d864bbb0c6700c5d42a25249782"},
  "compactSystems": [
    {"id":"forward_weapon_1","typeId":"weapon:medium-plasma-cannon","section":"primary","armour":3,"grid":{"rows":[2,3],"rects":[[299.5186,392.75,306.2686,399.5],[306.2686,392.75,313.0186,399.5],[296.0186,399.5,302.7686,406.25],[302.7686,399.5,309.5186,406.25],[309.5186,399.5,316.2686,406.25]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[5,5],"origin":[289.125,433.5]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[10,10,10],"origin":[272.25,465]},"properties":{"verified":true}},
    {"id":"twin_2","typeId":"weapon:twin-array","section":"primary","armour":3,"grid":{"rows":[3,3],"origin":[233.1841,528]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"twin_3","typeId":"weapon:twin-array","section":"primary","armour":3,"grid":{"rows":[3,3],"rects":[[356.9341,528.7373,363.68411,535.4873],[363.68411,528.7373,370.43411,535.4873],[370.43411,528.7373,377.18411,535.4873],[356.9341,535.4873,363.68411,542.2373],[363.68411,535.4873,370.43411,542.2373],[370.43411,535.4873,377.18411,542.2373]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"drive","typeId":"drive","section":"primary","armour":4,"grid":{"rows":[2,3,3],"origin":[295.875,513.375]},"properties":{"verified":true,"iconValue":6}},
    {"id":"control","typeId":"control","section":"primary","armour":4,"grid":{"rows":[4,4,4],"origin":[292.5293,570.75]},"properties":{"verified":true,"iconValue":5,"sensorStrength":5,"powerRequired":4}}
  ]
};
export default expandCompactHull({scs}).scs;
