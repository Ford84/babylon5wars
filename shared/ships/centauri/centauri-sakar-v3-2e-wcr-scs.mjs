// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "compactSystems": [
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[3,3,5,5,5,5,5,5,5,5,5,5],"origin":[288.25,287]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[4,4,4,4,4,4,4,4,4,4,4,4,4,4],"origin":[150.5,479]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[4,4,4,4,4,4,4,4,4,4,4,4,4,4],"origin":[432.999,478.5]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[8,10,10,10,10],"origin":[271.624,469.75]},"properties":{"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":3,"grid":{"rows":[24,24],"origin":[223.625,558]},"properties":{"verified":true}},
    {"id":"forward_port_thrust","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[248.5,270.501]},"properties":{"verified":true,"iconValue":4,"thrustSection":"forward"}},
    {"id":"forward_starboard_thrust","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[327.25,271]},"properties":{"verified":true,"iconValue":4,"thrustSection":"forward"}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[100.521,477.875]},"properties":{"verified":true,"iconValue":5,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[488.666,477.75]},"properties":{"verified":true,"iconValue":5,"thrustSection":"starboard"}},
    {"id":"aft_thrust_23","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[4,4],"origin":[211.625,597.25]},"properties":{"verified":true,"iconValue":2,"thrustSection":"aft"}},
    {"id":"aft_thrust_24","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[4,4],"origin":[371.625,597.25]},"properties":{"verified":true,"iconValue":2,"thrustSection":"aft"}},
    {"id":"aft_thrust_25","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[4,4],"origin":[251.625,607.25]},"properties":{"verified":true,"iconValue":2,"thrustSection":"aft"}},
    {"id":"aft_thrust_26","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[4,4],"origin":[291.625,607.25]},"properties":{"verified":true,"iconValue":2,"thrustSection":"aft"}},
    {"id":"aft_thrust_27","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[4,4],"origin":[331.625,607.25]},"properties":{"verified":true,"iconValue":2,"thrustSection":"aft"}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[216.5,485.5]},"properties":{"verified":true,"iconValue":10}},
    {"id":"jump_aft","typeId":"jump-engine","section":"aft","armour":4,"grid":{"rows":[6,6,6,6],"origin":[283.875,666.999]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4,4],"origin":[219.5,428.5]},"properties":{"verified":true,"iconValue":7,"powerRequired":4}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[3,5,5,5],"origin":[355.75,423]},"properties":{"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[5,5,5,5,5],"origin":[357.375,481.75]},"properties":{"verified":true}},
    {"id":"hangar_forward_port","typeId":"hangar","section":"forward","armour":4,"grid":{"rows":[3,3,3,3],"origin":[255.375,205.5]},"properties":{"verified":true,"iconValue":6}},
    {"id":"hangar_forward_starboard","typeId":"hangar","section":"forward","armour":4,"grid":{"rows":[3,3,3,3],"origin":[333.375,205.5]},"properties":{"verified":true,"iconValue":6}},
    {"id":"hangar_port","typeId":"hangar","section":"port","armour":4,"grid":{"rows":[3,3,3,3],"origin":[153.375,421.5]},"properties":{"verified":true,"iconValue":6}},
    {"id":"hangar_starboard","typeId":"hangar","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3],"origin":[436.375,421.5]},"properties":{"verified":true,"iconValue":6}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[2,2],"origin":[298.25,419.75]},"properties":{"verified":true,"iconValue":2}},
    {"id":"weapon_1","typeId":"weapon:particle-projector","section":"forward","armour":2,"grid":{"rows":[2,2,2],"rects":[[249.758,349.569,256.213,356.023],[256.213,349.569,262.668,356.023],[249.758,356.023,256.213,362.477],[256.213,356.023,262.668,362.477],[249.758,362.479,256.213,368.933],[256.213,362.479,262.668,368.933]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"weapon_2","typeId":"weapon:particle-projector","section":"forward","armour":2,"grid":{"rows":[2,2,2],"rects":[[349.758,349.569,356.213,356.023],[356.213,349.569,362.668,356.023],[349.758,356.023,356.213,362.477],[356.213,356.023,362.668,362.477],[349.758,362.479,356.213,368.933],[356.213,362.479,362.668,368.933]]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"weapon_3","typeId":"weapon:particle-projector","section":"port","armour":2,"grid":{"rows":[2,2,2],"rects":[[102.758,387.569,109.213,394.023],[109.213,387.569,115.668,394.023],[102.758,394.023,109.213,400.477],[109.213,394.023,115.668,400.477],[102.758,400.479,109.213,406.933],[109.213,400.479,115.668,406.933]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"weapon_4","typeId":"weapon:particle-projector","section":"starboard","armour":2,"grid":{"rows":[2,2,2],"rects":[[494.758,387.569,501.213,394.023],[501.213,387.569,507.668,394.023],[494.758,394.023,501.213,400.477],[501.213,394.023,507.668,400.477],[494.758,400.479,501.213,406.933],[501.213,400.479,507.668,406.933]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"weapon_5","typeId":"weapon:particle-projector","section":"aft","armour":2,"grid":{"rows":[2,2,2],"rects":[[216.758,659.446,223.213,665.9],[223.213,659.446,229.668,665.9],[216.758,665.901,223.213,672.355],[223.213,665.901,229.668,672.355],[216.758,672.355,223.213,678.81],[223.213,672.355,229.668,678.81]]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"weapon_6","typeId":"weapon:particle-projector","section":"aft","armour":2,"grid":{"rows":[2,2,2],"rects":[[379.758,659.446,386.213,665.9],[386.213,659.446,392.668,665.9],[379.758,665.901,386.213,672.355],[386.213,665.901,392.668,672.355],[379.758,672.355,386.213,678.81],[386.213,672.355,392.668,678.81]]},"properties":{"verified":true,"mountNumber":6}}
  ]
};
export default expandCompactHull({scs}).scs;
