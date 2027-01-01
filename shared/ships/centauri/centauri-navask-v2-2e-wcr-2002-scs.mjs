// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "source": {"sha256":"1887f70fb6dd433c25c431f800f0f1724a475687473798c29293c3e2e622e0bf"},
  "compactSystems": [
    {"id":"retro_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[234.125,379.25]},"properties":{"verified":true,"iconValue":3,"thrustSection":"forward"}},
    {"id":"retro_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[357.625,379.25]},"properties":{"verified":true,"iconValue":3,"thrustSection":"forward"}},
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":4,"grid":{"rows":[5,5,5,5,5,5,5,5,5,5],"origin":[293.625,324.25]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[11,11,11,11],"origin":[273.375,562.5]},"properties":{"verified":true}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[129.4998,558.25]},"properties":{"verified":true,"iconValue":5,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,2,2,2,2],"origin":[477.25012,558.25]},"properties":{"verified":true,"iconValue":5,"thrustSection":"starboard"}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[304.25,527.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[2,4,4,4],"origin":[365.75,551.99988]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[3,5,5,3],"origin":[223.625,552.021]},"properties":{"verified":true,"iconValue":9}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[3,4,4,4],"origin":[173.5,566]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[3,4,4,4],"origin":[415.5,570.50006]},"properties":{"verified":true,"iconValue":7,"sensorStrength":7,"powerRequired":3}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[25,25],"origin":[226.125,639]},"properties":{"verified":true}},
    {"id":"main_port","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[3,3,3],"origin":[257.25,694.00006]},"properties":{"verified":true,"iconValue":3,"thrustSection":"aft"}},
    {"id":"main_centre","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[3,3,3],"origin":[299.25,694]},"properties":{"verified":true,"iconValue":3,"thrustSection":"aft"}},
    {"id":"main_starboard","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[3,3,3],"origin":[341.25,694.00006]},"properties":{"verified":true,"iconValue":3,"thrustSection":"aft"}},
    {"id":"w_01","typeId":"weapon:light-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1],"origin":[306.53748,280.5625],"size":[6.75006,6.75]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:light-particle-beam","section":"aft","armour":2,"grid":{"rows":[1,1],"origin":[207.98242,644.56256]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:light-particle-beam","section":"aft","armour":2,"grid":{"rows":[1,1],"origin":[407.98242,644.56256]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:sentinel-point-defence","section":"forward","armour":1,"grid":{"rows":[2,2],"origin":[273.6904,456.94919]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:sentinel-point-defence","section":"forward","armour":1,"grid":{"rows":[2,2],"origin":[303.6904,456.94919]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:sentinel-point-defence","section":"forward","armour":1,"grid":{"rows":[2,2],"origin":[333.69037,456.94919]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:light-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1],"origin":[245.57242,298.66256]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:light-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1],"origin":[269.57242,298.66256]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:light-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1],"origin":[344.10742,298.66256]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:light-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1],"origin":[368.10742,298.66256]},"properties":{"verified":true,"mountNumber":10}}
  ]
};
export default expandCompactHull({scs}).scs;
