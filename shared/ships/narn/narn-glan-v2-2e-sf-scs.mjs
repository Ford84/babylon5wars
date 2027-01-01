// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","port","starboard","aft"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:medium-laser-cannon","section":"forward","armour":4,"grid":{"rows":[2,2,2],"origin":[265.5,194.5002]},"properties":{"mountNumber":1,"verified":true}},
    {"id":"w_02","typeId":"weapon:medium-laser-cannon","section":"forward","armour":4,"grid":{"rows":[2,2,2],"origin":[337.5,194.5002]},"properties":{"mountNumber":2,"verified":true}},
    {"id":"w_03","typeId":"weapon:mag-gun","section":"forward","armour":4,"grid":{"rows":[1,3,5],"origin":[256.5,266.4997]},"properties":{"mountNumber":3,"verified":true}},
    {"id":"w_04","typeId":"weapon:mag-gun","section":"forward","armour":4,"grid":{"rows":[1,3,5],"origin":[326.25,266.4997]},"properties":{"mountNumber":4,"verified":true}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[202.5,304.7499]},"properties":{"iconValue":4,"verified":true}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[380.25,302.4999]},"properties":{"iconValue":4,"verified":true}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[10,12,14,16,18],"origin":[247.5,300.2499]},"properties":{"verified":true}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"primary","armour":6,"grid":{"rows":[10,10,10],"origin":[275.25,403.2499]},"properties":{"powerRequired":3,"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":6,"grid":{"rows":[5,5,5,5],"origin":[213.75,405.9999]},"properties":{"iconValue":12,"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[4,4,4,4,4],"origin":[382,404.2499]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":6,"grid":{"rows":[4,4,4,2],"origin":[297,477.9999]},"properties":{"iconValue":6,"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":6,"grid":{"rows":[3,3,3,3,3,3,3,3],"origin":[223.75,489.2499]},"properties":{"iconValue":8,"powerRequired":4,"sensorStrength":8,"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":6,"grid":{"rows":[2,5,5,5,5],"rects":[[375.75,498.2499,382.5,504.9999],[389.25,498.2499,396,504.9999],[369,504.9999,375.75,511.7499],[375.75,504.9999,382.5,511.7499],[382.5,504.9999,389.25,511.7499],[389.25,504.9999,396,511.7499],[396,504.9999,402.75,511.7499],[369,511.7499,375.75,518.4999],[375.75,511.7499,382.5,518.4999],[382.5,511.7499,389.25,518.4999],[389.25,511.7499,396,518.4999],[396,511.7499,402.75,518.4999],[369,518.4999,375.75,525.2499],[375.75,518.4999,382.5,525.2499],[382.5,518.4999,389.25,525.2499],[389.25,518.4999,396,525.2499],[396,518.4999,402.75,525.2499],[369,525.2499,375.75,531.9999],[375.75,525.2499,382.5,531.9999],[382.5,525.2499,389.25,531.9999],[389.25,525.2499,396,531.9999],[396,525.2499,402.75,531.9999]]},"properties":{"verified":true}},
    {"id":"w_05","typeId":"weapon:medium-pulse-cannon","section":"port","armour":2,"grid":{"rows":[1,2,3],"rects":[[123.2592,489.2502,130.0092,496.0002],[120.0092,496.0002,126.7592,502.7502],[126.7592,496.0002,133.5092,502.7502],[116.5092,502.7502,123.2592,509.5002],[123.2592,502.7502,130.0092,509.5002],[130.0092,502.7502,136.7592,509.5002]]},"properties":{"mountNumber":5,"verified":true}},
    {"id":"w_06","typeId":"weapon:medium-pulse-cannon","section":"starboard","armour":2,"grid":{"rows":[1,2,3],"rects":[[484.7696,489.2712,491.5196,496.0212],[481.5196,496.0212,488.2696,502.7712],[488.2696,496.0212,495.0196,502.7712],[478.0196,502.7712,484.7696,509.5212],[484.7696,502.7712,491.5196,509.5212],[491.5196,502.7712,498.2696,509.5212]]},"properties":{"mountNumber":6,"verified":true}},
    {"id":"w_09","typeId":"weapon:twin-array","section":"port","armour":3,"grid":{"rows":[3,3],"origin":[41.75,507.2499]},"properties":{"mountNumber":9,"verified":true}},
    {"id":"w_10","typeId":"weapon:twin-array","section":"starboard","armour":3,"grid":{"rows":[3,3],"origin":[553.5,511.7499]},"properties":{"mountNumber":10,"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[10,10,10,10,10],"origin":[274.4998,541]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[7,7,7,7,7,7,7,7,7,7],"origin":[119.25,556.7499]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[7,7,7,7,7,7,7,7,7,7],"origin":[450,558.9999]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[42.7498,560]},"properties":{"iconValue":5,"verified":true}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[551.2501,560.5]},"properties":{"iconValue":5,"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[25,25],"origin":[225,642.2499]},"properties":{"verified":true}},
    {"id":"w_11","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[155.25,685.0002]},"properties":{"mountNumber":11,"verified":true}},
    {"id":"w_07","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[207.5001,684.9999]},"properties":{"mountNumber":7,"verified":true}},
    {"id":"w_12","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[443.25,685.3752]},"properties":{"mountNumber":12,"verified":true}},
    {"id":"w_08","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[398.7501,685.9999]},"properties":{"mountNumber":8,"verified":true}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[297,702.9999]},"properties":{"iconValue":4,"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[247.5,727.7499]},"properties":{"iconValue":4,"verified":true}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[346.5,727.7499]},"properties":{"iconValue":4,"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
