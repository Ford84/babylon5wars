// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:class-s-missile-rack","section":"forward","armour":4,"grid":{"rows":[3,3],"origin":[253.8936,391.3799]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:class-s-missile-rack","section":"forward","armour":4,"grid":{"rows":[3,3],"origin":[286.8936,391.3799]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:class-s-missile-rack","section":"forward","armour":4,"grid":{"rows":[3,3],"origin":[253.8936,445.3799]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:class-s-missile-rack","section":"forward","armour":4,"grid":{"rows":[3,3],"origin":[286.8936,445.3799]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:class-s-missile-rack","section":"forward","armour":4,"grid":{"rows":[3,3],"origin":[319.8936,391.3799]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:class-s-missile-rack","section":"forward","armour":4,"grid":{"rows":[3,3],"origin":[352.8936,391.3799]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:class-s-missile-rack","section":"forward","armour":4,"grid":{"rows":[3,3],"origin":[319.8936,445.3799]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:class-s-missile-rack","section":"forward","armour":4,"grid":{"rows":[3,3],"origin":[352.8936,445.3799]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[180,273.2495]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[411.75,275.4995]},"properties":{"verified":true,"iconValue":3}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[3,3,3,3],"origin":[301.5,507.25]},"properties":{"verified":true}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,3,3,3,2],"rects":[[497.25,526,504,532.75],[504,526,510.75,532.75],[490.5,532.75,497.25,539.5],[497.25,532.75,504,539.5],[504,532.75,510.75,539.5],[490.5,539.5,497.25,546.25],[497.25,539.5,504,546.25],[504,539.5,510.75,546.25],[490.5,546.25,497.25,553],[497.25,546.25,504,553],[504,546.25,510.75,553],[497.25,553,504,559.75],[504,553,510.75,559.75]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,3,3,3,2],"rects":[[114.75,526.25,121.5,533],[121.5,526.25,128.25,533],[114.75,533,121.5,539.75],[121.5,533,128.25,539.75],[128.25,533,135,539.75],[114.75,539.75,121.5,546.5],[121.5,539.75,128.25,546.5],[128.25,539.75,135,546.5],[114.75,546.5,121.5,553.25],[121.5,546.5,128.25,553.25],[128.25,546.5,135,553.25],[114.75,553.25,121.5,560],[121.5,553.25,128.25,560]]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[11,11,11,11,11],"origin":[274.5,554.5]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[3,5,5,3],"origin":[409.5,563.5]},"properties":{"verified":true,"iconValue":10}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,5],"origin":[178.5044,571.2559]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[302.75,615.25]},"properties":{"verified":true,"iconValue":6,"powerRequired":2,"sensorStrength":6}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[307,676]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4,4],"origin":[420.75,735]},"properties":{"verified":true,"iconValue":5}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4,4],"origin":[177.75,737.25]},"properties":{"verified":true,"iconValue":5}}
  ]
};
export default expandCompactHull({scs}).scs;
