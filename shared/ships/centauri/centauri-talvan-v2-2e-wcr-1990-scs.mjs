// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "compactSystems": [
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[4,6,6,6,6,6,4,4],"origin":[280.124,266.501]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[9,9,9,9,9,9],"origin":[137,570.25]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[9,9,9,9,9,9],"origin":[402.5,570.001]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[4,4,4,4,4,4,4,4,4],"origin":[286.875,495.125]},"properties":{"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[4,4,4,4,4,4,4,4,4,4],"origin":[287.5,610.25]},"properties":{"verified":true}},
    {"id":"forward_port_thrust","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[255.5,371.25]},"properties":{"verified":true,"iconValue":3,"thrustSection":"forward"}},
    {"id":"forward_starboard_thrust","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[311.5,371.5]},"properties":{"verified":true,"iconValue":3,"thrustSection":"forward"}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[156.249,498.75]},"properties":{"verified":true,"iconValue":5,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[424.75,498.5]},"properties":{"verified":true,"iconValue":5,"thrustSection":"starboard"}},
    {"id":"aft_port_thrust","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,5,5],"rects":[[230.75,620.25,237.5,627],[237.5,620.25,244.25,627],[244.25,620.25,251,627],[251,620.25,257.75,627],[227.25,627,234,633.75],[234,627,240.75,633.75],[240.75,627,247.5,633.75],[247.5,627,254.25,633.75],[254.25,627,261,633.75],[227.25,633.75,234,640.5],[234,633.75,240.75,640.5],[240.75,633.75,247.5,640.5],[247.5,633.75,254.25,640.5],[254.25,633.75,261,640.5]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"aft"}},
    {"id":"aft_starboard_thrust","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,5,5],"rects":[[342.5,621.25,349.25,628],[349.25,621.25,356,628],[356,621.25,362.75,628],[362.75,621.251,369.5,628.001],[339,628,345.75,634.75],[345.75,628,352.5,634.75],[352.5,628,359.25,634.75],[359.25,628,366,634.75],[366,628,372.75,634.75],[339,634.751,345.75,641.501],[345.75,634.751,352.5,641.501],[352.5,634.751,359.25,641.501],[359.25,634.751,366,641.501],[366,634.751,372.75,641.501]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"aft"}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[227,448.25]},"properties":{"verified":true,"iconValue":10}},
    {"id":"jump_aft","typeId":"jump-engine","section":"aft","armour":4,"grid":{"rows":[5,5,5,5],"origin":[283.25,716.999]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":6,"grid":{"rows":[4,4,4,4,4],"origin":[344.25,459.25]},"properties":{"verified":true,"iconValue":8,"powerRequired":4}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":6,"grid":{"rows":[2,5,5,5,5],"rects":[[229.125,517,235.875,523.75],[249.375,517,256.125,523.75],[225.75,523.75,232.5,530.5],[232.5,523.75,239.25,530.5],[239.25,523.75,246,530.5],[246,523.75,252.75,530.5],[252.75,523.75,259.5,530.5],[225.75,530.5,232.5,537.25],[232.5,530.5,239.25,537.25],[239.25,530.5,246,537.25],[246,530.5,252.75,537.25],[252.75,530.5,259.5,537.25],[225.75,537.25,232.5,544],[232.5,537.25,239.25,544],[239.25,537.25,246,544],[246,537.25,252.75,544],[252.75,537.25,259.5,544],[225.75,544,232.5,550.75],[232.5,544,239.25,550.75],[239.25,544,246,550.75],[246,544,252.75,550.75],[252.75,544,259.5,550.75]]},"properties":{"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[3,5,5,5],"origin":[341.5,525]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[2],"origin":[294.25,450.5]},"properties":{"verified":true,"iconValue":1}},
    {"id":"weapon_2","typeId":"weapon:heavy-plasma-cannon","section":"port","armour":3,"grid":{"rows":[4,4],"origin":[151.136,374]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"weapon_3","typeId":"weapon:heavy-plasma-cannon","section":"starboard","armour":3,"grid":{"rows":[4,4],"origin":[422.136,372.75]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"weapon_1","typeId":"weapon:imperial-laser","section":"forward","armour":3,"grid":{"rows":[1,1,3,3],"origin":[289.498,207.089]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"weapon_4","typeId":"weapon:tactical-laser","section":"port","armour":3,"grid":{"rows":[2,3],"rects":[[158.063,450.333,164.813,457.082],[164.813,450.333,171.563,457.082],[154.563,457.082,161.313,463.832],[161.313,457.082,168.063,463.832],[168.063,457.082,174.813,463.832]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"weapon_5","typeId":"weapon:tactical-laser","section":"starboard","armour":3,"grid":{"rows":[2,3],"rects":[[429.063,450.333,435.813,457.082],[435.813,450.333,442.563,457.082],[425.563,457.082,432.313,463.832],[432.313,457.082,439.063,463.832],[439.063,457.082,445.813,463.832]]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"weapon_6","typeId":"weapon:light-particle-beam","section":"forward","armour":3,"grid":{"rows":[1,1],"origin":[526.982,688.563]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"weapon_7","typeId":"weapon:light-particle-beam","section":"forward","armour":3,"grid":{"rows":[1,1],"origin":[558.607,688.563]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"weapon_9","typeId":"weapon:light-particle-beam","section":"forward","armour":3,"grid":{"rows":[1,1],"origin":[528.982,743.563]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"weapon_8","typeId":"weapon:light-particle-beam","section":"forward","armour":3,"grid":{"rows":[1,1],"origin":[506.982,743.563]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"weapon_10","typeId":"weapon:light-particle-beam","section":"forward","armour":3,"grid":{"rows":[1,1],"origin":[558.982,743.563]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"weapon_11","typeId":"weapon:light-particle-beam","section":"forward","armour":3,"grid":{"rows":[1,1],"origin":[580.982,743.563]},"properties":{"verified":true,"mountNumber":11}}
  ]
};
export default expandCompactHull({scs}).scs;
