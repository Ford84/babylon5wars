// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[3,3,1],"origin":[234,270.9999]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[3,3,1],"origin":[369,270.9999]},"properties":{"verified":true,"iconValue":3}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[3,3,3,3],"rects":[[260.9998,388,267.7498,394.75],[267.7498,388,274.4998,394.75],[274.4998,388,281.2498,394.75],[260.9998,394.771,267.7498,401.521],[267.7498,394.771,274.4998,401.521],[274.4998,394.771,281.2498,401.521],[260.9998,401.521,267.7498,408.271],[267.7498,401.521,274.4998,408.271],[274.4998,401.521,281.2498,408.271],[260.9998,408.271,267.7498,415.021],[267.7498,408.271,274.4998,415.021],[274.4998,408.271,281.2498,415.021]]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[330.75,390.2497]},"properties":{"verified":true,"iconValue":2}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[195.7498,391.5,202.4998,398.25],[202.4998,391.5,209.2498,398.25],[195.7498,398.25,202.4998,405],[202.4998,398.25,209.2498,405],[209.2498,398.25,215.9998,405],[195.7498,405,202.4998,411.75],[202.4998,405,209.2498,411.75],[209.2498,405,215.9998,411.75],[195.7498,411.75,202.4998,418.5],[202.4998,411.75,209.2498,418.5],[209.2498,411.75,215.9998,418.5],[195.7498,418.5,202.4998,425.25],[202.4998,418.5,209.2498,425.25]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,3,3,3,2],"rects":[[414.0001,393.75,420.7501,400.5],[420.7501,393.75,427.5001,400.5],[407.2501,400.5,414.0001,407.25],[414.0001,400.5,420.7501,407.25],[420.7501,400.5,427.5001,407.25],[407.2501,407.25,414.0001,414],[414.0001,407.25,420.7501,414],[420.7501,407.25,427.5001,414],[407.2501,414,414.0001,420.75],[414.0001,414,420.7501,420.75],[420.7501,414,427.5001,420.75],[414.0001,420.75,420.7501,427.5],[420.7501,420.75,427.5001,427.5]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[3,5,3],"origin":[297,430.7499]},"properties":{"verified":true,"iconValue":8}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[5,5,5],"rects":[[303.75,484.7499,310.5,491.4999],[310.5,484.7499,317.25,491.4999],[317.25,484.7499,324,491.4999],[297,484.8124,303.75,491.5624],[324,484.8124,330.75,491.5624],[297,491.4999,303.75,498.2499],[303.75,491.4999,310.5,498.2499],[310.5,491.4999,317.25,498.2499],[317.25,491.4999,324,498.2499],[324,491.4999,330.75,498.2499],[297,498.2499,303.75,504.9999],[303.75,498.2499,310.5,504.9999],[310.5,498.2499,317.25,504.9999],[317.25,498.2499,324,504.9999],[324,498.2499,330.75,504.9999]]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[4,4,4],"origin":[301.5,540.9999]},"properties":{"verified":true,"iconValue":6,"powerRequired":3,"sensorStrength":6}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[12,14,12],"origin":[265.5,585.9999]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4],"origin":[247.5,700.7502]},"properties":{"verified":true,"iconValue":4}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4],"origin":[351,700.7502]},"properties":{"verified":true,"iconValue":4}},
    {"id":"w_01","typeId":"weapon:medium-laser-cannon","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[182.2651,341.7168]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:medium-laser-cannon","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[422.8446,341.7168]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:light-pulse-cannon","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[236.75,226.7502]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:light-pulse-cannon","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[371.75,226.0002]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[203.2501,639.5]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[409.4998,639.5]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:interceptor-mk-i","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[303.75,257.4999]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:interceptor-mk-i","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[306,658.3127]},"properties":{"verified":true,"mountNumber":8}}
  ]
};
export default expandCompactHull({scs}).scs;
