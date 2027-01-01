// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "cargoFlyerTracks": [{"id":"cargo_shuttle_1","boxes":8,"damageBoxes":[{"id":"cargo_shuttle_1:1","rect":[404,213.25,410.75,220]},{"id":"cargo_shuttle_1:2","rect":[410.75,213.25,417.5,220]},{"id":"cargo_shuttle_1:3","rect":[417.5,213.25,424.25,220]},{"id":"cargo_shuttle_1:4","rect":[424.25,213.25,431,220]},{"id":"cargo_shuttle_1:5","rect":[431,213.25,437.75,220]},{"id":"cargo_shuttle_1:6","rect":[437.75,213.25,444.5,220]},{"id":"cargo_shuttle_1:7","rect":[444.5,213.25,451.25,220]},{"id":"cargo_shuttle_1:8","rect":[451.25,213.25,458,220]}]}],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:light-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1],"origin":[246.3477,297.8306]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:light-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1],"origin":[372.8477,298.7461]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"hangar","typeId":"hangar","section":"forward","armour":3,"grid":{"rows":[1],"origin":[339.3477,296.8711]},"properties":{"verified":true,"iconValue":1}},
    {"id":"command","typeId":"command","section":"forward","armour":3,"grid":{"rows":[2,2],"origin":[275.7227,302.4961]},"properties":{"verified":true}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":2,"grid":{"rows":[3,3,3],"origin":[187.7227,335.2461]},"properties":{"verified":true,"iconValue":2}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":2,"grid":{"rows":[3,3,3],"origin":[417.7227,335.2461]},"properties":{"verified":true,"iconValue":2}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":3,"grid":{"rows":[4,4],"rects":[[304.2485,368.2461,310.998,374.9961],[310.998,368.2461,317.748,374.9961],[317.748,368.2461,324.498,374.9961],[324.498,368.2461,331.248,374.9961],[304.2485,374.9961,310.998,381.7461],[310.998,374.9961,317.748,381.7461],[317.748,374.9961,324.498,381.7461],[324.498,374.9961,331.248,381.7461]]},"properties":{"verified":true,"iconValue":2,"powerRequired":2,"sensorStrength":2}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":2,"grid":{"rows":[3,3,3],"origin":[442.4727,374.4961]},"properties":{"verified":true,"iconValue":2,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":2,"grid":{"rows":[3,3,3],"origin":[162.7227,375.8711]},"properties":{"verified":true,"iconValue":2,"thrustSection":"port"}},
    {"id":"engine","typeId":"engine","section":"primary","armour":3,"grid":{"rows":[3,3],"origin":[233.4727,377.4961]},"properties":{"verified":true,"iconValue":4}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":3,"grid":{"rows":[5],"origin":[365.2227,382.4961]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[10,10,10,10],"origin":[276.79,399.9961]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[3,3,3],"origin":[187.5977,416.9961]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[3,3,3],"origin":[417.4727,416.9961]},"properties":{"verified":true,"iconValue":2}},
    {"id":"cargo_a","typeId":"cargo","section":"aft","armour":0,"grid":{"rows":[10,10,10,10,10,10,10,10,10,10,10,10,10,10,10],"origin":[275.457,467.2461]},"properties":{"verified":true,"iconValue":5,"transferRate":5}}
  ]
};
export default expandCompactHull({scs}).scs;
