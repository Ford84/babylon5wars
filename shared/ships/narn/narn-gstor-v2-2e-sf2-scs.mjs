// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","port","starboard","aft"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:heavy-laser-cannon","section":"forward","armour":4,"grid":{"rows":[2,2,2,2],"origin":[265.5,199]},"properties":{"mountNumber":1,"verified":true}},
    {"id":"w_02","typeId":"weapon:heavy-laser-cannon","section":"forward","armour":4,"grid":{"rows":[2,2,2,2],"origin":[337.5,199]},"properties":{"mountNumber":2,"verified":true}},
    {"id":"w_03","typeId":"weapon:heavy-pulse-cannon","section":"forward","armour":4,"grid":{"rows":[1,2,3],"rects":[[223.875,265.375,230.625,272.125],[220.625,272.125,227.375,278.875],[227.375,272.125,234.125,278.875],[217.125,278.875,223.875,285.625],[223.875,278.875,230.625,285.625],[230.625,278.875,237.375,285.625]]},"properties":{"mountNumber":3,"verified":true}},
    {"id":"w_04","typeId":"weapon:heavy-pulse-cannon","section":"forward","armour":4,"grid":{"rows":[1,2,3],"rects":[[389.25,264.25,396,271],[386,271,392.75,277.75],[392.75,271,399.5,277.75],[382.5,277.75,389.25,284.5],[389.25,277.75,396,284.5],[396,277.75,402.75,284.5]]},"properties":{"mountNumber":4,"verified":true}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[195.75,311.5]},"properties":{"iconValue":4,"verified":true}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[387,309.25]},"properties":{"iconValue":4,"verified":true}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[10,12,14,16,18],"origin":[247.5,300.25]},"properties":{"verified":true}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"primary","armour":6,"grid":{"rows":[10,10,10],"origin":[275.25,403.25]},"properties":{"powerRequired":3,"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":6,"grid":{"rows":[5,5,5,5],"origin":[213.75,406]},"properties":{"iconValue":12,"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[4,4,4,4,4],"origin":[382,404.25]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":6,"grid":{"rows":[4,4,4,2],"origin":[297,478]},"properties":{"iconValue":6,"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":6,"grid":{"rows":[3,3,3,3,3,3,3,3],"origin":[223.75,489.25]},"properties":{"iconValue":8,"powerRequired":4,"sensorStrength":8,"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":6,"grid":{"rows":[2,5,5,5,5],"rects":[[375.75,498.25,382.5,505],[389.25,498.25,396,505],[369,505,375.75,511.75],[375.75,505,382.5,511.75],[382.5,505,389.25,511.75],[389.25,505,396,511.75],[396,505,402.75,511.75],[369,511.75,375.75,518.5],[375.75,511.75,382.5,518.5],[382.5,511.75,389.25,518.5],[389.25,511.75,396,518.5],[396,511.75,402.75,518.5],[369,518.5,375.75,525.25],[375.75,518.5,382.5,525.25],[382.5,518.5,389.25,525.25],[389.25,518.5,396,525.25],[396,518.5,402.75,525.25],[369,525.25,375.75,532],[375.75,525.25,382.5,532],[382.5,525.25,389.25,532],[389.25,525.25,396,532],[396,525.25,402.75,532]]},"properties":{"verified":true}},
    {"id":"w_05","typeId":"weapon:light-pulse-cannon","section":"port","armour":2,"grid":{"rows":[2,2],"origin":[119.75,499.0952]},"properties":{"mountNumber":5,"verified":true}},
    {"id":"w_06","typeId":"weapon:light-pulse-cannon","section":"starboard","armour":2,"grid":{"rows":[2,2],"origin":[482,498.0952]},"properties":{"mountNumber":6,"verified":true}},
    {"id":"w_09","typeId":"weapon:twin-array","section":"port","armour":3,"grid":{"rows":[3,3],"origin":[41.75,507.25]},"properties":{"mountNumber":9,"verified":true}},
    {"id":"w_10","typeId":"weapon:twin-array","section":"starboard","armour":3,"grid":{"rows":[3,3],"origin":[553.5,511.75]},"properties":{"mountNumber":10,"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[10,10,10,10,10],"origin":[274.5,541]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[7,7,7,7,7,7,7,7,7,7],"origin":[119.25,556.75]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[7,7,7,7,7,7,7,7,7,7],"origin":[450,559]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[42.75,560]},"properties":{"iconValue":5,"verified":true}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[551.25,560.5]},"properties":{"iconValue":5,"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[25,25],"origin":[225,642.25]},"properties":{"verified":true}},
    {"id":"w_11","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[155.25,685]},"properties":{"mountNumber":11,"verified":true}},
    {"id":"w_07","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[207.5,685]},"properties":{"mountNumber":7,"verified":true}},
    {"id":"w_12","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[443.25,685.375]},"properties":{"mountNumber":12,"verified":true}},
    {"id":"w_08","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[398.75,686]},"properties":{"mountNumber":8,"verified":true}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[297,703]},"properties":{"iconValue":4,"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[247.5,727.75]},"properties":{"iconValue":4,"verified":true}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[346.5,727.75]},"properties":{"iconValue":4,"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
