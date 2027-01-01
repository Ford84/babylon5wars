// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","aft","primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:heavy-plasma-cannon","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[258.7498,228.25]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:heavy-plasma-cannon","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[335.2498,228.25]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:standard-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1,1,1],"origin":[307.0587,257.5002]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[1,1,1,1],"origin":[305.9998,687.8335]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"retro_thrust_centre","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[292.5001,306.9997]},"properties":{"verified":true,"iconValue":4}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[9,9,9,9],"origin":[281.2501,363.2502]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[9,9,9,9],"origin":[280.3751,453.2502]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[170.9998,502.75]},"properties":{"verified":true,"iconValue":4}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":3,"grid":{"rows":[1],"origin":[308.25,502.7499]},"properties":{"verified":true,"iconValue":1}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[443.2501,503.75]},"properties":{"verified":true,"iconValue":4}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[1,3,3],"origin":[238.5209,526.4999]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[2,5,5],"rects":[[358.875,529.7499,365.625,536.4999],[372.375,529.7499,379.125,536.4999],[352.125,536.4999,358.875,543.2499],[358.875,536.4999,365.625,543.2499],[365.625,536.4999,372.375,543.2499],[372.375,536.4999,379.125,543.2499],[379.125,536.4999,385.875,543.2499],[352.125,543.2499,358.875,549.9999],[358.875,543.2499,365.625,549.9999],[365.625,543.2499,372.375,549.9999],[372.375,543.2499,379.125,549.9999],[379.125,543.2499,385.875,549.9999]]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[1,3,3,1],"origin":[361.2084,574.771]},"properties":{"verified":true,"iconValue":6}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[4,4,4],"origin":[240.7501,581.4999]},"properties":{"verified":true,"iconValue":6,"powerRequired":3,"sensorStrength":6}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[10,10,10,10],"origin":[276.7501,637.7502]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[249.2501,699.0837]},"properties":{"verified":true,"iconValue":3}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[3,3,3],"origin":[352.2501,699.0837]},"properties":{"verified":true,"iconValue":3}}
  ]
};
export default expandCompactHull({scs}).scs;
