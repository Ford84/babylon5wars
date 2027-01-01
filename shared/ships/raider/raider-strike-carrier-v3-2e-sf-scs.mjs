// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:medium-pulse-cannon","section":"forward","armour":4,"grid":{"rows":[1,2,3],"rects":[[200.391,336.25,207.141,343],[197.141,343,203.891,349.75],[203.891,343,210.641,349.75],[193.641,349.75,200.391,356.5],[200.391,349.75,207.141,356.5],[207.141,349.75,213.891,356.5]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:medium-pulse-cannon","section":"forward","armour":4,"grid":{"rows":[1,2,3],"rects":[[412.875,336.25,419.625,343],[409.625,343,416.375,349.75],[416.375,343,423.125,349.75],[406.125,349.75,412.875,356.5],[412.875,349.75,419.625,356.5],[419.625,349.75,426.375,356.5]]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:medium-pulse-cannon","section":"port","armour":4,"grid":{"rows":[1,1,2,1,1],"rects":[[99.024,520.017,105.774,526.767],[92.274,523.267,99.024,530.017],[85.524,526.767,92.274,533.517],[99.024,526.767,105.774,533.517],[92.274,530.017,99.024,536.767],[99.024,533.517,105.774,540.267]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:medium-pulse-cannon","section":"starboard","armour":4,"grid":{"rows":[1,1,2,1,1],"rects":[[510.75,514,517.5,520.75],[517.5,517.25,524.25,524],[510.75,520.75,517.5,527.5],[524.25,520.75,531,527.5],[517.5,524,524.25,530.75],[510.75,527.5,517.5,534.25]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:standard-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1,1,1],"origin":[307.25,281.75]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:standard-particle-beam","section":"port","armour":2,"grid":{"rows":[4],"origin":[141.75,580.75]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:standard-particle-beam","section":"starboard","armour":2,"grid":{"rows":[4],"origin":[450,579.75]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:standard-particle-beam","section":"aft","armour":2,"grid":{"rows":[1,1,1,1],"origin":[272.25,661.125]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"retro_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5,3],"origin":[247.5,289]},"properties":{"verified":true,"iconValue":5}},
    {"id":"retro_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5,3],"origin":[339.75,289]},"properties":{"verified":true,"iconValue":5}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[76.5,399.25]},"properties":{"verified":true,"iconValue":5}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[524.25,397]},"properties":{"verified":true,"iconValue":5}},
    {"id":"main_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[5,5,5],"origin":[144,676]},"properties":{"verified":true,"iconValue":6}},
    {"id":"main_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[5,5,5],"origin":[441,676]},"properties":{"verified":true,"iconValue":6}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[18,18,18],"origin":[249.75,365.5]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[3,3,3,3,3,3,3,3,3,3,3,3],"origin":[141.75,455.5]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3,3,3,3,3,3,3,3,3],"origin":[461.25,455.5]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[8,8,8,8,8],"origin":[283.5,484.75]},"properties":{"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":5,"grid":{"rows":[48],"origin":[150.75,619.75]},"properties":{"verified":true}},
    {"id":"cargo","typeId":"cargo","section":"primary","armour":4,"grid":{"rows":[5,5,5,5,5,5],"origin":[216,514]},"properties":{"verified":true,"iconValue":3,"transferRate":3}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[382.5,523]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[5,5,5],"origin":[294.75,552.25]},"properties":{"verified":true,"iconValue":12}},
    {"id":"jump","typeId":"jump-engine","section":"aft","armour":4,"grid":{"rows":[3,5,3],"origin":[321.75,669.25]},"properties":{"verified":true,"powerRequired":4}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4,4,4],"origin":[211.5,435.25]},"properties":{"verified":true,"iconValue":6,"sensorStrength":6,"powerRequired":5}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[3,3,3,3],"origin":[380.25,437.5]},"properties":{"verified":true}},
    {"id":"shuttle_bay","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[2],"origin":[303.75,431.25]},"properties":{"verified":true,"iconValue":2}},
    {"id":"rail_1","typeId":"hangar","section":"forward","armour":5,"grid":{"rows":[3,3],"rects":[[274.5,349.5,281.25,356.25],[285.75,349.5,292.5,356.25],[297,349.5,303.75,356.25],[317.25,349.75,324,356.5],[328.5,349.75,335.25,356.5],[339.75,349.75,346.5,356.5]]},"properties":{"verified":true,"iconValue":6}},
    {"id":"rail_2","typeId":"hangar","section":"forward","armour":5,"grid":{"rows":[6],"origin":[157.5,379],"gap":[4.5,0]},"properties":{"verified":true,"iconValue":6}},
    {"id":"rail_3","typeId":"hangar","section":"forward","armour":5,"grid":{"rows":[6],"origin":[400.5,379],"gap":[4.5,0]},"properties":{"verified":true,"iconValue":6}},
    {"id":"rail_4","typeId":"hangar","section":"forward","armour":5,"grid":{"rows":[3],"origin":[227.25,390.25],"gap":[4.5,0]},"properties":{"verified":true,"iconValue":3}},
    {"id":"rail_5","typeId":"hangar","section":"forward","armour":5,"grid":{"rows":[3],"origin":[364.5,390.25],"gap":[4.5,0]},"properties":{"verified":true,"iconValue":3}}
  ]
};
export default expandCompactHull({scs}).scs;
