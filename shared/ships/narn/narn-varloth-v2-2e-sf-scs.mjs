// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","starboard","port","aft","primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:heavy-plasma-cannon","section":"forward","armour":5,"grid":{"rows":[4,4],"origin":[299.2498,325]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:ion-torpedo","section":"starboard","armour":4,"grid":{"rows":[1,3,1],"origin":[454.281,532]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:medium-plasma-cannon","section":"port","armour":3,"grid":{"rows":[2,3],"rects":[[213.7312,401.5,220.4812,408.25],[220.4812,401.5,227.2312,408.25],[210.2312,408.25,216.9812,415],[216.9812,408.25,223.7312,415],[223.7312,408.25,230.4812,415]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:medium-plasma-cannon","section":"port","armour":3,"grid":{"rows":[2,3],"rects":[[168.9559,496,175.7059,502.75],[175.7059,496,182.4559,502.75],[165.4559,502.75,172.2059,509.5],[172.2059,502.75,178.9559,509.5],[178.9559,502.75,185.7059,509.5]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:light-pulse-cannon","section":"port","armour":3,"grid":{"rows":[2,2],"origin":[220.4998,309.2499]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:light-pulse-cannon","section":"starboard","armour":3,"grid":{"rows":[2,2],"origin":[382.4998,403.7499]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:light-pulse-cannon","section":"aft","armour":3,"grid":{"rows":[2,2],"origin":[188.6949,717.2087]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:light-pulse-cannon","section":"aft","armour":3,"grid":{"rows":[2,2],"origin":[422.4918,716.5002]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[265.5,232.7499]},"properties":{"verified":true,"iconValue":4}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[330.75,232.7499]},"properties":{"verified":true,"iconValue":4}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[8,8,8,8,8],"origin":[285.75,369.9999]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3,3,3,3,3,3,3,3,3,3],"origin":[380.25,450.9999]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":5,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5,5,5],"origin":[204.75,455.4999]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[3,3,1],"origin":[302.5001,463.7499]},"properties":{"verified":true,"iconValue":6}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[6,8,8,8,6],"origin":[285.75,529.7499]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[98.9998,531]},"properties":{"verified":true,"iconValue":5}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":4,"grid":{"rows":[2,3,3,3,2],"rects":[[519.7501,532.75,526.5001,539.5],[526.5001,532.75,533.2501,539.5],[513.0001,539.5,519.7501,546.25],[519.7501,539.5,526.5001,546.25],[526.5001,539.5,533.2501,546.25],[513.0001,546.25,519.7501,553],[519.7501,546.25,526.5001,553],[526.5001,546.25,533.2501,553],[513.0001,553,519.7501,559.75],[519.7501,553,526.5001,559.75],[526.5001,553,533.2501,559.75],[519.7501,559.75,526.5001,566.5],[526.5001,559.75,533.2501,566.5]]},"properties":{"verified":true,"iconValue":4}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[3,3,3,3,3,3],"origin":[172.25,561.2499]},"properties":{"verified":true,"iconValue":9,"powerRequired":5,"sensorStrength":9}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,2],"origin":[366.7498,568]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[3,5,5,5],"origin":[222.75,572.4999]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[3,3,5,3],"origin":[296,579.2499]},"properties":{"verified":true,"iconValue":12}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"primary","armour":5,"grid":{"rows":[6,6,6],"rects":[[292,641.7499,298.75,648.4999],[298.875,641.7499,305.625,648.4999],[305.625,641.7499,312.375,648.4999],[312.375,641.7499,319.125,648.4999],[319.125,641.7499,325.875,648.4999],[325.75,641.7499,332.5,648.4999],[292,648.4999,298.75,655.2499],[298.875,648.4999,305.625,655.2499],[305.625,648.4999,312.375,655.2499],[312.375,648.4999,319.125,655.2499],[319.125,648.4999,325.875,655.2499],[325.75,648.4999,332.5,655.2499],[292,655.2499,298.75,661.9999],[298.875,655.2499,305.625,661.9999],[305.625,655.2499,312.375,661.9999],[312.375,655.2499,319.125,661.9999],[319.125,655.2499,325.875,661.9999],[325.75,655.2499,332.5,661.9999]]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[19,19],"origin":[247.5,705.2499]},"properties":{"verified":true}},
    {"id":"main_thrust_centre","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[6,6,6,6],"origin":[292.5,739.0002]},"properties":{"verified":true,"iconValue":12}}
  ]
};
export default expandCompactHull({scs}).scs;
