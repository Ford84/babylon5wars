// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","primary","aft"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:heavy-laser-cannon","section":"forward","armour":4,"grid":{"rows":[2,2,2,2],"origin":[265.5,198.9999]},"properties":{"mountNumber":1,"verified":true}},
    {"id":"w_02","typeId":"weapon:heavy-laser-cannon","section":"forward","armour":4,"grid":{"rows":[2,2,2,2],"origin":[337.5,198.9999]},"properties":{"mountNumber":2,"verified":true}},
    {"id":"w_03","typeId":"weapon:heavy-laser-cannon","section":"port","armour":4,"grid":{"rows":[2,2,2,2],"origin":[164.25,453.2499]},"properties":{"mountNumber":3,"verified":true}},
    {"id":"w_04","typeId":"weapon:heavy-laser-cannon","section":"starboard","armour":4,"grid":{"rows":[2,2,2,2],"origin":[438.75,453.2499]},"properties":{"mountNumber":4,"verified":true}},
    {"id":"w_05","typeId":"weapon:ion-torpedo","section":"forward","armour":4,"grid":{"rows":[1,3,1],"origin":[249.7501,261.9997]},"properties":{"mountNumber":5,"verified":true}},
    {"id":"w_06","typeId":"weapon:ion-torpedo","section":"forward","armour":4,"grid":{"rows":[1,3,1],"origin":[344.2501,261.9997]},"properties":{"mountNumber":6,"verified":true}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[202.5,304.7499]},"properties":{"iconValue":4,"verified":true}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[380.25,302.4999]},"properties":{"iconValue":4,"verified":true}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[10,12,14,16,18],"origin":[247.5,300.2499]},"properties":{"verified":true}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"primary","armour":6,"grid":{"rows":[10,10,10],"origin":[275.25,403.2499]},"properties":{"powerRequired":3,"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":6,"grid":{"rows":[5,5,5,5],"origin":[213.75,405.9999]},"properties":{"iconValue":12,"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[4,4,4,4,4],"origin":[382,404.2499]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":6,"grid":{"rows":[2],"origin":[303.75,498.2499]},"properties":{"iconValue":2,"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":6,"grid":{"rows":[3,3,3,3,3,3,3,3],"origin":[223.75,489.2499]},"properties":{"iconValue":8,"powerRequired":4,"sensorStrength":8,"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":6,"grid":{"rows":[5,5,5,5,5],"origin":[369,498.2499]},"properties":{"verified":true}},
    {"id":"w_07","typeId":"weapon:light-pulse-cannon","section":"port","armour":2,"grid":{"rows":[2,2],"origin":[101.4044,499.0954]},"properties":{"mountNumber":7,"verified":true}},
    {"id":"w_08","typeId":"weapon:light-pulse-cannon","section":"starboard","armour":2,"grid":{"rows":[2,2],"origin":[503.6544,498.0954]},"properties":{"mountNumber":8,"verified":true}},
    {"id":"w_11","typeId":"weapon:twin-array","section":"port","armour":3,"grid":{"rows":[3,3],"origin":[41.75,507.2499]},"properties":{"mountNumber":11,"verified":true}},
    {"id":"w_12","typeId":"weapon:twin-array","section":"starboard","armour":3,"grid":{"rows":[3,3],"origin":[553.5,511.7499]},"properties":{"mountNumber":12,"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[10,10,10,10,10],"origin":[274.4998,541]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[7,7,7,7,7,7,7,7,7,7],"origin":[119.25,556.7499]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[7,7,7,7,7,7,7,7,7,7],"origin":[450,558.9999]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[42.7498,560]},"properties":{"iconValue":5,"verified":true}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[551.2501,560.5]},"properties":{"iconValue":5,"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[25,25],"origin":[225,642.2499]},"properties":{"verified":true}},
    {"id":"w_13","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[155.25,685.0002]},"properties":{"mountNumber":13,"verified":true}},
    {"id":"w_09","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[207.5001,684.9999]},"properties":{"mountNumber":9,"verified":true}},
    {"id":"w_14","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[443.25,685.3752]},"properties":{"mountNumber":14,"verified":true}},
    {"id":"w_10","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[398.7501,685.9999]},"properties":{"mountNumber":10,"verified":true}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[297,702.9999]},"properties":{"iconValue":4,"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[247.5,727.7499]},"properties":{"iconValue":4,"verified":true}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[346.5,727.7499]},"properties":{"iconValue":4,"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
