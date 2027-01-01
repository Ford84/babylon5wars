// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:heavy-pulse-cannon","section":"forward","armour":5,"grid":{"rows":[1,2,3],"rects":[[279,246.7502,285.75,253.5002],[275.75,253.5002,282.5,260.2502],[282.5,253.5002,289.25,260.2502],[272.25,260.2502,279,267.0002],[279,260.2502,285.75,267.0002],[285.75,260.2502,292.5,267.0002]]},"properties":{"mountNumber":1,"verified":true}},
    {"id":"w_02","typeId":"weapon:heavy-pulse-cannon","section":"forward","armour":5,"grid":{"rows":[1,2,3],"rects":[[333,246.2502,339.75,253.0002],[329.75,253.0002,336.5,259.7502],[336.5,253.0002,343.25,259.7502],[326.25,259.7502,333,266.5002],[333,259.7502,339.75,266.5002],[339.75,259.7502,346.5,266.5002]]},"properties":{"mountNumber":2,"verified":true}},
    {"id":"w_03","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[164.25,277.7497]},"properties":{"mountNumber":3,"verified":true}},
    {"id":"w_04","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[432,277.7497]},"properties":{"mountNumber":4,"verified":true}},
    {"id":"retro_thrust_centre","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[296,306.9997]},"properties":{"iconValue":3,"verified":true}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[160,340.7497]},"properties":{"iconValue":3,"verified":true}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[430,340.7497]},"properties":{"iconValue":3,"verified":true}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[2,6,6,6,6,6,6,6,6],"rects":[[303.75,363.7499,310.5,370.4999],[310.5,363.7499,317.25,370.4999],[290.25,370.4999,297,377.2499],[297,370.4999,303.75,377.2499],[303.75,370.4999,310.5,377.2499],[310.5,370.4999,317.25,377.2499],[317.25,370.4999,324,377.2499],[324,370.4999,330.75,377.2499],[290.25,377.2499,297,383.9999],[297,377.2499,303.75,383.9999],[303.75,377.2499,310.5,383.9999],[310.5,377.2499,317.25,383.9999],[317.25,377.2499,324,383.9999],[324,377.2499,330.75,383.9999],[290.25,383.9999,297,390.7499],[297,383.9999,303.75,390.7499],[303.75,383.9999,310.5,390.7499],[310.5,383.9999,317.25,390.7499],[317.25,383.9999,324,390.7499],[324,383.9999,330.75,390.7499],[290.25,390.7499,297,397.4999],[297,390.7499,303.75,397.4999],[303.75,390.7499,310.5,397.4999],[310.5,390.7499,317.25,397.4999],[317.25,390.7499,324,397.4999],[324,390.7499,330.75,397.4999],[290.25,396.9999,297,403.7499],[297,396.9999,303.75,403.7499],[303.75,396.9999,310.5,403.7499],[310.5,396.9999,317.25,403.7499],[317.25,396.9999,324,403.7499],[324,396.9999,330.75,403.7499],[290.25,403.7499,297,410.4999],[297,403.7499,303.75,410.4999],[303.75,403.7499,310.5,410.4999],[310.5,403.7499,317.25,410.4999],[317.25,403.7499,324,410.4999],[324,403.7499,330.75,410.4999],[290.25,410.4999,297,417.2499],[297,410.4999,303.75,417.2499],[303.75,410.4999,310.5,417.2499],[310.5,410.4999,317.25,417.2499],[317.25,410.4999,324,417.2499],[324,410.4999,330.75,417.2499],[290.25,417.2499,297,423.9999],[297,417.2499,303.75,423.9999],[303.75,417.2499,310.5,423.9999],[310.5,417.2499,317.25,423.9999],[317.25,417.2499,324,423.9999],[324,417.2499,330.75,423.9999]]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[3,5,7,7,7,5],"origin":[285.75,455.4999]},"properties":{"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[4,4,4],"origin":[294.75,513.9999]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[121.4998,519.5]},"properties":{"iconValue":4,"verified":true}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[477.0001,520]},"properties":{"iconValue":4,"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[1,3,3,3,3],"origin":[184.5,558.9999]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[3,5,5,3],"origin":[348.75,558.9999]},"properties":{"iconValue":12,"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[3,3,3,3,3,3],"origin":[417.25,558.9999]},"properties":{"iconValue":7,"powerRequired":3,"sensorStrength":7,"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[240.75,572.4999]},"properties":{"iconValue":2,"verified":true}},
    {"id":"w_05","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[160.25,630.5004]},"properties":{"mountNumber":5,"verified":true}},
    {"id":"w_06","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[436.5,633.2504]},"properties":{"mountNumber":6,"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[25,25],"origin":[222.75,637.7499]},"properties":{"verified":true}},
    {"id":"w_07","typeId":"weapon:light-pulse-cannon","section":"aft","armour":3,"grid":{"rows":[2,2],"origin":[271.5,667.0002]},"properties":{"mountNumber":7,"verified":true}},
    {"id":"w_08","typeId":"weapon:light-pulse-cannon","section":"aft","armour":3,"grid":{"rows":[2,2],"origin":[333.5,667.0002]},"properties":{"mountNumber":8,"verified":true}},
    {"id":"main_thrust_1","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4],"origin":[135,714.2499]},"properties":{"iconValue":3,"verified":true}},
    {"id":"main_thrust_2","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4],"origin":[191.25,714.2504]},"properties":{"iconValue":3,"verified":true}},
    {"id":"main_thrust_3","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4],"origin":[400.5,714.2499]},"properties":{"iconValue":3,"verified":true}},
    {"id":"main_thrust_4","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4],"origin":[456.75,714.2504]},"properties":{"iconValue":3,"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
