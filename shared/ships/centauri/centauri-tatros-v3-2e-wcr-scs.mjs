// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "source": {"sha256":"dfea2711b9a7d8d4750f117f119662f84253f0ca327c9f480edf1cacf43a6f0a"},
  "compactSystems": [
    {"id":"retro_thrust","typeId":"thruster","section":"forward","armour":2,"grid":{"rows":[4,4,4],"origin":[298.375,412.25]},"properties":{"verified":true,"iconValue":4,"thrustSection":"forward"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":2,"grid":{"rows":[2,2,2,2,2],"origin":[118.75,459.5]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":2,"grid":{"rows":[2,2,2,2,2],"origin":[487.83301,459.75]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[3,3,3],"origin":[161.08301,507.25]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":3,"grid":{"rows":[3,3,3],"origin":[214.25,491.25]},"properties":{"verified":true,"iconValue":8}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[8,8,8,8,8],"origin":[284.625,494.5]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":3,"grid":{"rows":[1],"origin":[355.66309,516.5293]},"properties":{"verified":true,"iconValue":1}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[4,4,4],"origin":[382.75,503.16699]},"properties":{"verified":true,"iconValue":5,"sensorStrength":5,"powerRequired":2}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[4,4],"origin":[427.93701,518.71289]},"properties":{"verified":true}},
    {"id":"main_port","typeId":"thruster","section":"aft","armour":1,"grid":{"rows":[5,5],"rects":[[246.1006,608.25,252.8506,615],[252.8506,608.25,259.60059,615],[259.60059,608.25,266.35059,615],[266.35059,608.25,273.10059,615],[273.10059,608.25,279.85059,615],[246.1006,615,252.8506,621.75],[252.8506,615,259.60059,621.75],[259.60059,615,266.35059,621.75],[266.35059,615,273.10059,621.75],[273.10059,615,279.85059,621.75]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"aft"}},
    {"id":"main_starboard","typeId":"thruster","section":"aft","armour":1,"grid":{"rows":[5,5],"origin":[342.80081,608.25]},"properties":{"verified":true,"iconValue":4,"thrustSection":"aft"}},
    {"id":"beam_1","typeId":"weapon:light-particle-beam","section":"forward","armour":1,"grid":{"rows":[1,1],"origin":[293.98242,360.5625]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"beam_2","typeId":"weapon:light-particle-beam","section":"forward","armour":1,"grid":{"rows":[1,1],"origin":[320.98242,360.5625]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"beam_3","typeId":"weapon:light-particle-beam","section":"primary","armour":2,"grid":{"rows":[1,1],"origin":[259.36621,524.5625]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"sentinel_4","typeId":"weapon:sentinel-point-defence","section":"forward","armour":1,"grid":{"rows":[2,2],"origin":[223.6904,434.94919]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"sentinel_5","typeId":"weapon:sentinel-point-defence","section":"forward","armour":1,"grid":{"rows":[2,2],"origin":[385.14261,434.94919]},"properties":{"verified":true,"mountNumber":5}}
  ]
};
export default expandCompactHull({scs}).scs;
