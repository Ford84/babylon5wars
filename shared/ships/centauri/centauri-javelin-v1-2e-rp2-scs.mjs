// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "source": {"sha256":"abcd6b3727d6d7564cd21a38705f771b9bcb4a36988d9cd2cf08a76bab06b9b7"},
  "compactSystems": [
    {"id":"retro_port","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,5],"origin":[189,397]},"properties":{"verified":true,"iconValue":3,"thrustSection":"forward"}},
    {"id":"retro_starboard","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,5],"origin":[398.25,397]},"properties":{"verified":true,"iconValue":3,"thrustSection":"forward"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,2,2,2,2],"origin":[148.75,479.5]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":3,"grid":{"rows":[2,2,2,2,2],"origin":[459.83301,477.75]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[1,3,3,1],"origin":[410.08301,481.25]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[3,5,3],"origin":[409.5,533.25]},"properties":{"verified":true,"iconValue":10}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[9,9,9,9,9],"origin":[281.25,473.5]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[211.2881,486.5293]},"properties":{"verified":true,"iconValue":1}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[2,4,4],"origin":[193.75,533.16699]},"properties":{"verified":true,"iconValue":7,"sensorStrength":7,"powerRequired":3}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5],"rects":[[241.937,521.71289,248.687,528.46289],[248.687,521.71289,255.437,528.46289],[255.437,521.71289,262.18701,528.46289],[262.18701,521.71289,268.93701,528.46289],[268.93701,521.71289,275.68701,528.46289],[241.937,528.46289,248.687,535.21289],[248.687,528.46289,255.437,535.21289],[255.437,528.46289,262.18701,535.21289],[262.18701,528.46289,268.93701,535.21289],[268.93701,528.46289,275.68701,535.21289]]},"properties":{"verified":true}},
    {"id":"main_port","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[2,5,5],"rects":[[247.75,642.25,254.5,649],[254.5,642.25,261.25,649],[237.5,649,244.25,655.75],[244.25,649,251,655.75],[251,649,257.75,655.75],[257.75,649,264.5,655.75],[264.5,649,271.25,655.75],[237.5,655.75,244.25,662.5],[244.25,655.75,251,662.5],[251,655.75,257.75,662.5],[257.75,655.75,264.5,662.5],[264.5,655.75,271.25,662.5]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"aft"}},
    {"id":"main_starboard","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[2,5,5],"rects":[[360.25,642.25,367,649],[367,642.25,373.75,649],[350,649,356.75,655.75],[356.75,649,363.5,655.75],[363.5,649,370.25,655.75],[370.25,649,377,655.75],[377,649,383.75,655.75],[350,655.75,356.75,662.5],[356.75,655.75,363.5,662.5],[363.5,655.75,370.25,662.5],[370.25,655.75,377,662.5],[377,655.75,383.75,662.5]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"aft"}},
    {"id":"cargo_a","typeId":"cargo","section":"primary","armour":4,"grid":{"rows":[4,4],"origin":[298.0332,548.19238]},"properties":{"verified":true,"transferRate":1}},
    {"id":"quarters","typeId":"quarters","section":"primary","armour":2,"grid":{"rows":[3,3],"origin":[361.2803,518.02734]},"properties":{"verified":true}},
    {"id":"twin_1","typeId":"weapon:twin-array","section":"forward","armour":2,"grid":{"rows":[3,3],"origin":[261,394.75]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"twin_2","typeId":"weapon:twin-array","section":"forward","armour":2,"grid":{"rows":[3,3],"origin":[342,394.75]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"twin_3","typeId":"weapon:twin-array","section":"aft","armour":2,"grid":{"rows":[3,3],"origin":[301.25,618.58301]},"properties":{"verified":true,"mountNumber":3}}
  ]
};
export default expandCompactHull({scs}).scs;
