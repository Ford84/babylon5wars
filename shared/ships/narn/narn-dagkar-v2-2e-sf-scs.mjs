// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","primary","aft"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:energy-mine","section":"forward","armour":4,"grid":{"rows":[5],"origin":[269.9998,361]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:energy-mine","section":"forward","armour":4,"grid":{"rows":[5],"origin":[317.2498,361]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"w_03","typeId":"weapon:energy-mine","section":"forward","armour":4,"grid":{"rows":[5],"origin":[272.2498,408.25]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"w_04","typeId":"weapon:energy-mine","section":"forward","armour":4,"grid":{"rows":[5],"origin":[319.4998,408.25]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"w_05","typeId":"weapon:energy-mine","section":"forward","armour":4,"grid":{"rows":[5],"origin":[272.2498,453.75]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"w_06","typeId":"weapon:energy-mine","section":"forward","armour":4,"grid":{"rows":[5],"origin":[318.9998,453.75]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"w_07","typeId":"weapon:ion-torpedo","section":"forward","armour":4,"grid":{"rows":[1,3,1],"origin":[186.7498,406]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"w_08","typeId":"weapon:ion-torpedo","section":"forward","armour":4,"grid":{"rows":[1,3,1],"origin":[152.9998,428.5]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"w_09","typeId":"weapon:ion-torpedo","section":"forward","armour":4,"grid":{"rows":[1,3,1],"origin":[186.7498,460]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"w_10","typeId":"weapon:ion-torpedo","section":"forward","armour":4,"grid":{"rows":[1,3,1],"origin":[420.7498,406]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"w_11","typeId":"weapon:ion-torpedo","section":"forward","armour":4,"grid":{"rows":[1,3,1],"origin":[453.9998,428.5]},"properties":{"verified":true,"mountNumber":11}},
    {"id":"w_12","typeId":"weapon:ion-torpedo","section":"forward","armour":4,"grid":{"rows":[1,3,1],"origin":[420.7498,460]},"properties":{"verified":true,"mountNumber":12}},
    {"id":"retro_thrust_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[179.9998,273.2497]},"properties":{"verified":true,"iconValue":3}},
    {"id":"retro_thrust_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[5,5],"origin":[411.7498,275.4997]},"properties":{"verified":true,"iconValue":3}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[3,3,3,3],"origin":[301.4998,507.25]},"properties":{"verified":true}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,3,3,3,2],"rects":[[497.2501,526,504.0001,532.75],[504.0001,526,510.7501,532.75],[490.5001,532.75,497.2501,539.5],[497.2501,532.75,504.0001,539.5],[504.0001,532.75,510.7501,539.5],[490.5001,539.5,497.2501,546.25],[497.2501,539.5,504.0001,546.25],[504.0001,539.5,510.7501,546.25],[490.5001,546.25,497.2501,553],[497.2501,546.25,504.0001,553],[504.0001,546.25,510.7501,553],[497.2501,553,504.0001,559.75],[504.0001,553,510.7501,559.75]]},"properties":{"verified":true,"iconValue":4}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[2,3,3,3,2],"rects":[[114.7498,526.25,121.4998,533],[121.4998,526.25,128.2498,533],[114.7498,533,121.4998,539.75],[121.4998,533,128.2498,539.75],[128.2498,533,134.9998,539.75],[114.7498,539.75,121.4998,546.5],[121.4998,539.75,128.2498,546.5],[128.2498,539.75,134.9998,546.5],[114.7498,546.5,121.4998,553.25],[121.4998,546.5,128.2498,553.25],[128.2498,546.5,134.9998,553.25],[114.7498,553.25,121.4998,560],[121.4998,553.25,128.2498,560]]},"properties":{"verified":true,"iconValue":4}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[11,11,11,11,11],"origin":[274.5,554.4999]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":4,"grid":{"rows":[3,5,5,3],"origin":[409.5,563.4999]},"properties":{"verified":true,"iconValue":10}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,5,5,5],"origin":[175.5,565.7499]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[3,3,3,3,3],"origin":[302.75,615.2499]},"properties":{"verified":true,"iconValue":6,"powerRequired":2,"sensorStrength":6}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[307,675.9999]},"properties":{"verified":true,"iconValue":2}},
    {"id":"main_thrust_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4,4],"origin":[420.75,735.0002]},"properties":{"verified":true,"iconValue":5}},
    {"id":"main_thrust_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4,4],"origin":[177.75,737.2502]},"properties":{"verified":true,"iconValue":5}}
  ]
};
export default expandCompactHull({scs}).scs;
