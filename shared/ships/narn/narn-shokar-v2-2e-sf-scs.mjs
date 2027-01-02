// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["port","starboard","forward","aft","primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:burst-beam","section":"port","armour":4,"grid":{"rows":[3,3],"origin":[121.4998,457.7497]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:burst-beam","section":"starboard","armour":4,"grid":{"rows":[3,3],"origin":[474.7498,457.2497]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:twin-array","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[297.2498,259.7497]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[227.2498,667.0004]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:twin-array","section":"aft","armour":3,"grid":{"rows":[3,3],"origin":[366.7498,667.0004]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:light-pulse-cannon","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[223.3126,291.2499]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:light-pulse-cannon","section":"forward","armour":2,"grid":{"rows":[2,2],"origin":[376.8126,291.9999]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[172.5001,661.2499]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:light-pulse-cannon","section":"aft","armour":2,"grid":{"rows":[2,2],"origin":[430.2501,662.4999]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[2,2,2,4,4,4,4,4,4,4,4,4],"origin":[294.75,336.2499]},"properties":{"verified":true}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[180,340.7499]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[405,345.2499]},"properties":{"verified":true,"iconValue":3}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[3,3,5,5],"origin":[225,441.9999]},"properties":{"verified":true,"iconValue":10}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[2,2,2,2],"origin":[303.75,455.4999]},"properties":{"verified":true,"iconValue":6}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,2],"origin":[364,457.7499]},"properties":{"verified":true}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3,3,3,3,3,3,3,3,3,3,3],"origin":[429.75,500.3754]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[3,3,3,3,3,3,3,3,3,3,3,3,3,3],"origin":[168.75,500.4999]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[3,3,3,3,3,3,3],"origin":[232.75,520.7499]},"properties":{"verified":true,"iconValue":10,"powerRequired":6,"sensorStrength":10}},
    {"id":"jump_aft_centre","typeId":"jump-engine","section":"primary","armour":5,"grid":{"rows":[8,8,8],"origin":[282.5,520.7499]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[98.9998,521.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[497.2501,522.25]},"properties":{"verified":true,"iconValue":3}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[2,5,5,5],"rects":[[366.75,540.9999,373.5,547.7499],[380.25,540.9999,387,547.7499],[360,547.7499,366.75,554.4999],[366.75,547.7499,373.5,554.4999],[373.5,547.7499,380.25,554.4999],[380.25,547.7499,387,554.4999],[387,547.7499,393.75,554.4999],[360,554.4999,366.75,561.2499],[366.75,554.4999,373.5,561.2499],[373.5,554.4999,380.25,561.2499],[380.25,554.4999,387,561.2499],[387,554.4999,393.75,561.2499],[360,561.2499,366.75,567.9999],[366.75,561.2499,373.5,567.9999],[373.5,561.2499,380.25,567.9999],[380.25,561.2499,387,567.9999],[387,561.2499,393.75,567.9999]]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[18,18],"origin":[247.4998,599.5]},"properties":{"verified":true}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":3,"grid":{"rows":[19,19],"origin":[245.25,637.7499]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[4,4,4],"origin":[252,723.2499]},"properties":{"verified":true,"iconValue":6}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[4,4,4],"origin":[337.5,723.2499]},"properties":{"verified":true,"iconValue":6}}
  ]
};
export default expandCompactHull({scs}).scs;
