// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","aft","primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:heavy-pulse-cannon","section":"forward","armour":4,"grid":{"rows":[1,2,3],"rects":[[257.625,244,264.375,250.75],[254.375,250.75,261.125,257.5],[261.125,250.75,267.875,257.5],[250.875,257.5,257.625,264.25],[257.625,257.5,264.375,264.25],[264.375,257.5,271.125,264.25]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:heavy-pulse-cannon","section":"forward","armour":4,"grid":{"rows":[1,2,3],"rects":[[352.125,244,358.875,250.75],[348.875,250.75,355.625,257.5],[355.625,250.75,362.375,257.5],[345.375,257.5,352.125,264.25],[352.125,257.5,358.875,264.25],[358.875,257.5,365.625,264.25]]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:light-pulse-cannon","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[303.75,270]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[303.25,690.1666]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"retro_thrust_centre","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[292.5,306.9995]},"properties":{"verified":true,"iconValue":4}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[9,9,9,9],"origin":[281.25,363.25]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[9,9,9,9],"origin":[280.375,453.25]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[171,502.75]},"properties":{"verified":true,"iconValue":4}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":3,"grid":{"rows":[1],"origin":[308.25,502.75]},"properties":{"verified":true,"iconValue":1}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[443.25,503.75]},"properties":{"verified":true,"iconValue":4}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[1,3,3],"origin":[238.5209,526.5]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[2,5,5],"rects":[[358.875,529.75,365.625,536.5],[372.375,529.75,379.125,536.5],[352.125,536.5,358.875,543.25],[358.875,536.5,365.625,543.25],[365.625,536.5,372.375,543.25],[372.375,536.5,379.125,543.25],[379.125,536.5,385.875,543.25],[352.125,543.25,358.875,550],[358.875,543.25,365.625,550],[365.625,543.25,372.375,550],[372.375,543.25,379.125,550],[379.125,543.25,385.875,550]]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[1,3,3,1],"origin":[361.2084,574.771]},"properties":{"verified":true,"iconValue":6}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[4,4,4],"origin":[240.75,581.5]},"properties":{"verified":true,"iconValue":6,"powerRequired":3,"sensorStrength":6}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[10,10,10,10],"origin":[276.75,637.75]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[249.25,699.0835]},"properties":{"verified":true,"iconValue":3}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[352.25,699.0835]},"properties":{"verified":true,"iconValue":3}}
  ]
};
export default expandCompactHull({scs}).scs;
