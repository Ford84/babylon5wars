// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","aft","primary","port","starboard"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:heavy-laser-cannon","section":"forward","armour":4,"grid":{"rows":[2,2,2,2],"origin":[256.5,198.9999]},"properties":{"mountNumber":1,"verified":true}},
    {"id":"w_02","typeId":"weapon:heavy-laser-cannon","section":"forward","armour":4,"grid":{"rows":[2,2,2,2],"origin":[301.5625,205.7499]},"properties":{"mountNumber":2,"verified":true}},
    {"id":"w_03","typeId":"weapon:heavy-laser-cannon","section":"forward","armour":4,"grid":{"rows":[2,2,2,2],"origin":[346.5,198.9999]},"properties":{"mountNumber":3,"verified":true}},
    {"id":"w_04","typeId":"weapon:heavy-laser-cannon","section":"aft","armour":4,"grid":{"rows":[2,2,2,2],"origin":[304.75,707.5002]},"properties":{"mountNumber":4,"verified":true}},
    {"id":"w_05","typeId":"weapon:energy-mine","section":"forward","armour":4,"grid":{"rows":[5],"origin":[252,275.4999]},"properties":{"mountNumber":5,"verified":true}},
    {"id":"w_06","typeId":"weapon:energy-mine","section":"forward","armour":4,"grid":{"rows":[5],"origin":[330.75,275.4999]},"properties":{"mountNumber":6,"verified":true}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[202.5,304.7499]},"properties":{"iconValue":4,"verified":true}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[380.25,302.4999]},"properties":{"iconValue":4,"verified":true}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[10,12,14,16,18],"origin":[247.5,320.4999]},"properties":{"verified":true}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"primary","armour":6,"grid":{"rows":[10,10,10],"origin":[275.25,403.2499]},"properties":{"powerRequired":3,"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":6,"grid":{"rows":[5,5,5,5],"origin":[210.375,409.3749]},"properties":{"iconValue":12,"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":7,"grid":{"rows":[4,4,4,4,4,4],"rects":[[388.125,411.1664,394.875,417.9164],[394.875,411.1664,401.625,417.9164],[401.625,411.1664,408.375,417.9164],[408.375,411.1664,415.125,417.9164],[388.125,417.8749,394.875,424.6249],[394.875,417.8749,401.625,424.6249],[401.625,417.8749,408.375,424.6249],[408.375,417.8749,415.125,424.6249],[388.125,424.6249,394.875,431.3749],[394.875,424.6249,401.625,431.3749],[401.625,424.6249,408.375,431.3749],[408.375,424.6249,415.125,431.3749],[388.125,431.3749,394.875,438.1249],[394.875,431.3749,401.625,438.1249],[401.625,431.3749,408.375,438.1249],[408.375,431.3749,415.125,438.1249],[388.125,438.1249,394.875,444.8749],[394.875,438.1249,401.625,444.8749],[401.625,438.1249,408.375,444.8749],[408.375,438.1249,415.125,444.8749],[388.125,444.8749,394.875,451.6249],[394.875,444.8749,401.625,451.6249],[401.625,444.8749,408.375,451.6249],[408.375,444.8749,415.125,451.6249]]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":6,"grid":{"rows":[4,4,4,4],"rects":[[297,477.9999,303.75,484.7499],[303.75,477.9999,310.5,484.7499],[310.5,477.9999,317.25,484.7499],[317.25,477.9999,324,484.7499],[297,484.7499,303.75,491.4999],[303.75,484.7499,310.5,491.4999],[310.5,484.7499,317.25,491.4999],[317.25,484.7499,324,491.4999],[297,491.4999,303.75,498.2499],[303.75,491.4999,310.5,498.2499],[310.5,491.4999,317.25,498.2499],[317.25,491.4999,324,498.2499],[297.0415,498.2499,303.7915,504.9999],[303.75,498.2499,310.5,504.9999],[310.5,498.2499,317.25,504.9999],[317.3125,498.2499,324.0625,504.9999]]},"properties":{"iconValue":6,"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":6,"grid":{"rows":[3,3,3,3,3,3,3,3,3],"origin":[226,498.2499]},"properties":{"iconValue":10,"powerRequired":5,"sensorStrength":10,"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":6,"grid":{"rows":[5,5,5,5,5],"origin":[365.625,508.3749]},"properties":{"verified":true}},
    {"id":"w_07","typeId":"weapon:light-pulse-cannon","section":"port","armour":2,"grid":{"rows":[2,2],"origin":[119.7501,499.0954]},"properties":{"mountNumber":7,"verified":true}},
    {"id":"w_08","typeId":"weapon:light-pulse-cannon","section":"starboard","armour":2,"grid":{"rows":[2,2],"origin":[482.0001,498.0954]},"properties":{"mountNumber":8,"verified":true}},
    {"id":"w_11","typeId":"weapon:twin-array","section":"port","armour":3,"grid":{"rows":[3,3],"origin":[41.75,507.2499]},"properties":{"mountNumber":11,"verified":true}},
    {"id":"w_12","typeId":"weapon:twin-array","section":"starboard","armour":3,"grid":{"rows":[3,3],"origin":[553.5,511.7499]},"properties":{"mountNumber":12,"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[10,10,10,10,10],"origin":[274.4998,541]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[7,7,7,7,7,7,7,7,7,7],"origin":[119.25,556.7499]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[7,7,7,7,7,7,7,7,7,7],"origin":[450,558.9999]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[42.7498,560]},"properties":{"iconValue":5,"verified":true}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[551.2501,560.5]},"properties":{"iconValue":5,"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[25,25],"origin":[225,619.7499]},"properties":{"verified":true}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[297,666.9999]},"properties":{"iconValue":4,"verified":true}},
    {"id":"w_13","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[155.25,685.0002]},"properties":{"mountNumber":13,"verified":true}},
    {"id":"w_09","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[207.5001,684.9999]},"properties":{"mountNumber":9,"verified":true}},
    {"id":"w_14","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[443.25,685.3752]},"properties":{"mountNumber":14,"verified":true}},
    {"id":"w_10","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[398.7501,685.9999]},"properties":{"mountNumber":10,"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[247.5,720.9999]},"properties":{"iconValue":4,"verified":true}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[346.5,720.9999]},"properties":{"iconValue":4,"verified":true}}
  ]
};
export default expandCompactHull({scs}).scs;
