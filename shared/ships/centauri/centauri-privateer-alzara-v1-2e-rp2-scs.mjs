// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "source": {"sha256":"1912b4d88e46b7db84d4f2542ce6358686c9210d84abbed728371c717ab2128f"},
  "compactSystems": [
    {"id":"retro_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[261,248.5]},"properties":{"verified":true,"iconValue":3,"thrustSection":"forward"}},
    {"id":"retro_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[330.75,248.5]},"properties":{"verified":true,"iconValue":3,"thrustSection":"forward"}},
    {"id":"cargo_a","typeId":"cargo","section":"forward","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[304.5835,313]},"properties":{"verified":true,"transferRate":2}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[6,6,6,6,6,6,6,6,6,6],"origin":[290.25,385.75]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[8,10,10,10,8],"origin":[276.75,518.5]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,2,2,2,2],"origin":[81,559.5]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,2,2,2,2],"origin":[524.25,562.75]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[3,3,3,3],"origin":[300.5,578.25]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[5,5,5],"origin":[429.75,578.25]},"properties":{"verified":true,"iconValue":10}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[2,5,5,5],"rects":[[231.75,580.5,238.5,587.25],[245.25,580.5,252,587.25],[225,587.25,231.75,594],[231.75,587.25,238.5,594],[238.5,587.25,245.25,594],[245.25,587.25,252,594],[252,587.25,258.75,594],[225,594,231.75,600.75],[231.75,594,238.5,600.75],[238.5,594,245.25,600.75],[245.25,594,252,600.75],[252,594,258.75,600.75],[225,600.75,231.75,607.5],[231.75,600.75,238.5,607.5],[238.5,600.75,245.25,607.5],[245.25,600.75,252,607.5],[252,600.75,258.75,607.5]]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[1,4,4,4],"origin":[158.14549,581.25]},"properties":{"verified":true,"iconValue":6,"sensorStrength":6,"powerRequired":5}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[3,3,1],"origin":[368,581.5]},"properties":{"verified":true,"iconValue":6}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[20,20,20],"origin":[244.25,640]},"properties":{"verified":true}},
    {"id":"main_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,5,5],"rects":[[232,721,238.75,727.75],[238.75,721,245.5,727.75],[245.5,721,252.25,727.75],[252.25,721,259,727.75],[228.5,727.75,235.25,734.5],[235.25,727.75,242,734.5],[242,727.75,248.75,734.5],[248.75,727.75,255.5,734.5],[255.5,727.75,262.25,734.5],[228.5,734.5,235.25,741.25],[235.25,734.5,242,741.25],[242,734.5,248.75,741.25],[248.75,734.5,255.5,741.25],[255.5,734.5,262.25,741.25]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"aft"}},
    {"id":"main_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,5,5],"rects":[[364.75,721,371.5,727.75],[371.5,721,378.25,727.75],[378.25,721,385,727.75],[385,721,391.75,727.75],[361.25,727.75,368,734.5],[368,727.75,374.75,734.5],[374.75,727.75,381.5,734.5],[381.5,727.75,388.25,734.5],[388.25,727.75,395,734.5],[361.25,734.5,368,741.25],[368,734.5,374.75,741.25],[374.75,734.5,381.5,741.25],[381.5,734.5,388.25,741.25],[388.25,734.5,395,741.25]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"aft"}},
    {"id":"w_01","typeId":"weapon:matter-cannon","section":"forward","armour":4,"grid":{"rows":[1,3,3],"origin":[301.83981,217.84772]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[243,446.5]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[360,446.5]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[162,642.25]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[445.5,642.25]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[302.5,688.1875]},"properties":{"verified":true,"mountNumber":6}}
  ]
};
export default expandCompactHull({scs}).scs;
