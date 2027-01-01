// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "cargoFlyerTracks": [{"id":"cargo_shuttle_1","boxes":8,"damageBoxes":[{"id":"shuttle_1:1","rect":[405,202.75,411.75,209.5]},{"id":"shuttle_1:2","rect":[411.75,202.75,418.5,209.5]},{"id":"shuttle_1:3","rect":[418.5,202.75,425.25,209.5]},{"id":"shuttle_1:4","rect":[425.25,202.75,432,209.5]},{"id":"shuttle_1:5","rect":[432,202.75,438.75,209.5]},{"id":"shuttle_1:6","rect":[438.75,202.75,445.5,209.5]},{"id":"shuttle_1:7","rect":[445.5,202.75,452.25,209.5]},{"id":"shuttle_1:8","rect":[452.25,202.75,459,209.5]}]}],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":4,"grid":{"rows":[2,3],"rects":[[289.4995,322.6152,296.25,329.3652],[296.25,322.6152,303,329.3652],[285.9995,329.3652,292.7495,336.1162],[292.7495,329.3652,299.5,336.1162],[299.5,329.3652,306.25,336.1162]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":4,"grid":{"rows":[2,3],"rects":[[324,322.6348,330.75,329.3848],[330.75,322.6348,337.5,329.3848],[320.5,329.3848,327.25,336.1353],[327.25,329.3848,334,336.1353],[334,329.3848,340.75,336.1353]]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:light-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1],"origin":[242.875,371.3442]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:light-particle-beam","section":"forward","armour":2,"grid":{"rows":[1,1],"origin":[377.875,371.8018]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"hangar","typeId":"hangar","section":"forward","armour":3,"grid":{"rows":[1],"origin":[341.0576,350.125]},"properties":{"verified":true,"iconValue":1}},
    {"id":"command","typeId":"command","section":"forward","armour":3,"grid":{"rows":[2,2],"origin":[277.4326,355.75]},"properties":{"verified":true}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":2,"grid":{"rows":[3,3,3],"origin":[189.4326,388.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":2,"grid":{"rows":[3,3,3],"origin":[419.4326,388.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":3,"grid":{"rows":[4,4],"rects":[[309.5889,421.5,316.3384,428.25],[316.3384,421.5,323.0884,428.25],[323.0884,421.5,329.8384,428.25],[329.8384,421.5,336.5884,428.25],[309.5889,428.25,316.3384,435],[316.3384,428.25,323.0884,435],[323.0884,428.25,329.8384,435],[329.8384,428.25,336.5884,435]]},"properties":{"verified":true,"iconValue":4,"powerRequired":2,"sensorStrength":4}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":2,"grid":{"rows":[3,3,3],"origin":[444.1826,427.75]},"properties":{"verified":true,"iconValue":2,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":2,"grid":{"rows":[3,3,3],"origin":[164.4326,429.125]},"properties":{"verified":true,"iconValue":2,"thrustSection":"port"}},
    {"id":"engine","typeId":"engine","section":"primary","armour":3,"grid":{"rows":[3,3],"origin":[235.1826,430.75]},"properties":{"verified":true,"iconValue":4}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":3,"grid":{"rows":[3,5],"rects":[[369.1826,433.5835,375.9326,440.3335],[375.9326,433.5835,382.6826,440.3335],[382.6826,433.5835,389.4326,440.3335],[362.4326,440.125,369.1826,446.875],[369.1826,440.125,375.9326,446.875],[375.9326,440.125,382.6826,446.875],[382.6826,440.125,389.4326,446.875],[389.4326,440.125,396.1826,446.875]]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[10,10,10,10],"origin":[281.1304,453.9165]},"properties":{"verified":true}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[3,3,3],"origin":[189.3076,470.25]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[3,3,3],"origin":[419.1826,470.25]},"properties":{"verified":true,"iconValue":2}},
    {"id":"hangar_pod","typeId":"hangar","section":"aft","armour":1,"grid":{"rows":[2,2,2,2,2,2],"origin":[308.1304,526.7539]},"properties":{"verified":true,"iconValue":6}}
  ]
};
export default expandCompactHull({scs}).scs;
