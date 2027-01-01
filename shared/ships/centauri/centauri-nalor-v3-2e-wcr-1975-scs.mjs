// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "compactSystems": [
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[3,5,5,5,5,5,5,5],"origin":[283.499,327.501]},"properties":{"verified":true}},
    {"id":"forward_port_thrust","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[233.5,353.25]},"properties":{"verified":true,"iconValue":4,"thrustSection":"forward"}},
    {"id":"forward_starboard_thrust","typeId":"thruster","section":"forward","armour":5,"grid":{"rows":[5,5],"origin":[334.5,353.5]},"properties":{"verified":true,"iconValue":4,"thrustSection":"forward"}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":5,"grid":{"rows":[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],"origin":[394.5,407.501]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":5,"grid":{"rows":[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],"origin":[192.25,407.75]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[233,429.25]},"properties":{"verified":true,"iconValue":9}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[294.25,431.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,4],"origin":[339.25,440.25]},"properties":{"verified":true,"iconValue":8,"powerRequired":4}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[4,4,4,4,4,4,4,4,4,4],"origin":[286.875,469.375]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":6,"grid":{"rows":[4,4,4,4],"origin":[235.125,504.75]},"properties":{"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[2,4,4,4],"origin":[339.875,506]},"properties":{"verified":true}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":4,"grid":{"rows":[2,1,2,1,2,1,2,1,2],"rects":[[430.5,563.5,437.25,570.25],[437.25,563.5,444,570.25],[423.75,566.875,430.5,573.625],[430.5,570.25,437.25,577],[437.25,570.25,444,577],[423.75,573.625,430.5,580.375],[430.5,577,437.25,583.75],[437.25,577,444,583.75],[423.75,580.375,430.5,587.125],[430.5,583.75,437.25,590.5],[437.25,583.75,444,590.5],[423.75,587.125,430.5,593.875],[430.5,590.5,437.25,597.25],[437.25,590.5,444,597.25]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":4,"grid":{"rows":[2,1,2,1,2,1,2,1,2],"rects":[[157.249,563.75,163.999,570.5],[163.999,563.75,170.749,570.5],[170.749,567.125,177.499,573.875],[157.249,570.5,163.999,577.25],[163.999,570.5,170.749,577.25],[170.749,573.875,177.499,580.625],[157.249,577.25,163.999,584],[163.999,577.25,170.749,584],[170.749,580.625,177.499,587.375],[157.249,584,163.999,590.75],[163.999,584,170.749,590.75],[170.749,587.375,177.499,594.125],[157.249,590.75,163.999,597.5],[163.999,590.75,170.749,597.5]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"port"}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":5,"grid":{"rows":[18,18],"origin":[240.25,584.25]},"properties":{"verified":true}},
    {"id":"aft_port_thrust","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[5,5],"origin":[223.25,632.25]},"properties":{"verified":true,"iconValue":3,"thrustSection":"aft"}},
    {"id":"aft_centre_thrust","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[6,6],"origin":[280.875,632.25]},"properties":{"verified":true,"iconValue":3,"thrustSection":"aft"}},
    {"id":"aft_starboard_thrust","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[5,5],"origin":[345,632.25],"gap":[0,0.001]},"properties":{"verified":true,"iconValue":3,"thrustSection":"aft"}},
    {"id":"weapon_1","typeId":"weapon:heavy-plasma-cannon","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[240.136,303.75]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"weapon_2","typeId":"weapon:heavy-plasma-cannon","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[334.136,303.75]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"weapon_3","typeId":"weapon:medium-plasma-cannon","section":"forward","armour":3,"grid":{"rows":[2,3],"rects":[[293.602,280.916,300.352,287.666],[300.352,280.916,307.102,287.666],[290.102,287.666,296.852,294.416],[296.852,287.666,303.602,294.416],[303.602,287.666,310.352,294.416]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"weapon_4","typeId":"weapon:medium-plasma-cannon","section":"port","armour":3,"grid":{"rows":[2,3],"rects":[[160.602,405.916,167.352,412.666],[167.352,405.916,174.102,412.666],[157.102,412.666,163.852,419.416],[163.852,412.666,170.602,419.416],[170.602,412.666,177.352,419.416]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"weapon_5","typeId":"weapon:medium-plasma-cannon","section":"starboard","armour":3,"grid":{"rows":[2,3],"rects":[[428.602,405.916,435.352,412.666],[435.352,405.916,442.102,412.666],[425.102,412.666,431.852,419.416],[431.852,412.666,438.602,419.416],[438.602,412.666,445.352,419.416]]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"weapon_6","typeId":"weapon:particle-projector","section":"port","armour":2,"grid":{"rows":[3,3],"rects":[[158.086,457.241,164.54,463.696],[164.54,457.241,170.994,463.696],[170.995,457.241,177.449,463.696],[158.086,463.696,164.54,470.151],[164.54,463.696,170.994,470.151],[170.995,463.696,177.449,470.151]]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"weapon_7","typeId":"weapon:particle-projector","section":"starboard","armour":2,"grid":{"rows":[3,3],"rects":[[424.418,457.241,430.872,463.696],[430.873,457.241,437.327,463.696],[437.327,457.241,443.781,463.696],[424.418,463.696,430.872,470.151],[430.873,463.696,437.327,470.151],[437.327,463.696,443.781,470.151]]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"weapon_8","typeId":"weapon:light-particle-beam","section":"port","armour":2,"grid":{"rows":[2],"origin":[529.607,691.938]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"weapon_10","typeId":"weapon:light-particle-beam","section":"starboard","armour":2,"grid":{"rows":[2],"origin":[565.232,691.938]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"weapon_9","typeId":"weapon:light-particle-beam","section":"port","armour":2,"grid":{"rows":[2],"origin":[529.607,729.938]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"weapon_11","typeId":"weapon:light-particle-beam","section":"starboard","armour":2,"grid":{"rows":[2],"origin":[565.232,729.938]},"properties":{"verified":true,"mountNumber":11}}
  ]
};
export default expandCompactHull({scs}).scs;
