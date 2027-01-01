// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","port","starboard","aft","primary"],
  "compactSystems": [
    {"id":"forward_structure","typeId":"structure","section":"forward","armour":5,"grid":{"rows":[3,5,5,5,5,5,5,5],"origin":[283.499,327.501]},"properties":{"verified":true}},
    {"id":"forward_port_thrust","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,5],"origin":[233.5,353.25]},"properties":{"verified":true,"iconValue":4,"thrustSection":"forward"}},
    {"id":"forward_starboard_thrust","typeId":"thruster","section":"forward","armour":3,"grid":{"rows":[5,5],"origin":[334.5,353.5]},"properties":{"verified":true,"iconValue":4,"thrustSection":"forward"}},
    {"id":"starboard_structure","typeId":"structure","section":"starboard","armour":4,"grid":{"rows":[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],"origin":[394.5,407.501]},"properties":{"verified":true}},
    {"id":"port_structure","typeId":"structure","section":"port","armour":4,"grid":{"rows":[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],"origin":[192.25,407.75]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[233,429.25]},"properties":{"verified":true,"iconValue":9}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[294.25,431.5]},"properties":{"verified":true,"iconValue":2}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[2,4,4,4,4],"origin":[339.25,440.25]},"properties":{"verified":true,"iconValue":8,"powerRequired":4}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[4,4,4,4,4,4,4,4,4,4],"origin":[286.875,469.375]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":6,"grid":{"rows":[4,4,4,4],"origin":[235.125,504.75]},"properties":{"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":6,"grid":{"rows":[2,4,4,4],"origin":[339.875,506]},"properties":{"verified":true}},
    {"id":"starboard_thrust","typeId":"thruster","section":"starboard","armour":4,"grid":{"rows":[2,1,2,1,2,1,2,1,2],"rects":[[430.5,563.5,437.25,570.25],[437.25,563.5,444,570.25],[423.75,566.875,430.5,573.625],[430.5,570.25,437.25,577],[437.25,570.25,444,577],[423.75,573.625,430.5,580.375],[430.5,577,437.25,583.75],[437.25,577,444,583.75],[423.75,580.375,430.5,587.125],[430.5,583.75,437.25,590.5],[437.25,583.75,444,590.5],[423.75,587.125,430.5,593.875],[430.5,590.5,437.25,597.25],[437.25,590.5,444,597.25]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"port","armour":4,"grid":{"rows":[2,1,2,1,2,1,2,1,2],"rects":[[157.249,563.75,163.999,570.5],[163.999,563.75,170.749,570.5],[170.749,567.125,177.499,573.875],[157.249,570.5,163.999,577.25],[163.999,570.5,170.749,577.25],[170.749,573.875,177.499,580.625],[157.249,577.25,163.999,584],[163.999,577.25,170.749,584],[170.749,580.625,177.499,587.375],[157.249,584,163.999,590.75],[163.999,584,170.749,590.75],[170.749,587.375,177.499,594.125],[157.249,590.75,163.999,597.5],[163.999,590.75,170.749,597.5]]},"properties":{"verified":true,"iconValue":5,"thrustSection":"port"}},
    {"id":"aft_structure","typeId":"structure","section":"aft","armour":4,"grid":{"rows":[18,18],"origin":[240.25,584.25]},"properties":{"verified":true}},
    {"id":"aft_port_thrust","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[5,5],"origin":[223.25,632.25]},"properties":{"verified":true,"iconValue":3,"thrustSection":"aft"}},
    {"id":"aft_centre_thrust","typeId":"thruster","section":"aft","armour":3,"grid":{"rows":[6,6],"origin":[280.875,632.25]},"properties":{"verified":true,"iconValue":3,"thrustSection":"aft"}},
    {"id":"aft_starboard_thrust","typeId":"thruster","section":"aft","armour":2,"grid":{"rows":[5,5],"origin":[345,632.25],"gap":[0,0.001]},"properties":{"verified":true,"iconValue":3,"thrustSection":"aft"}},
    {"id":"jump_aft","typeId":"jump-engine","section":"aft","armour":4,"grid":{"rows":[5,5,5,5],"origin":[283.25,692.999]},"properties":{"verified":true,"powerRequired":3}},
    {"id":"weapon_1","typeId":"weapon:imperial-laser","section":"forward","armour":3,"grid":{"rows":[1,1,3,3],"origin":[245.498,289.089]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"weapon_2","typeId":"weapon:imperial-laser","section":"forward","armour":3,"grid":{"rows":[1,1,3,3],"origin":[336.498,289.089]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"weapon_3","typeId":"weapon:tactical-laser","section":"forward","armour":3,"grid":{"rows":[2,3],"rects":[[294.063,281.333,300.813,288.082],[300.813,281.333,307.563,288.082],[290.563,288.082,297.313,294.832],[297.313,288.082,304.063,294.832],[304.063,288.082,310.813,294.832]]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"weapon_4","typeId":"weapon:tactical-laser","section":"port","armour":3,"grid":{"rows":[2,3],"rects":[[161.063,406.333,167.813,413.082],[167.813,406.333,174.563,413.082],[157.563,413.082,164.313,419.832],[164.313,413.082,171.063,419.832],[171.063,413.082,177.813,419.832]]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"weapon_5","typeId":"weapon:tactical-laser","section":"starboard","armour":3,"grid":{"rows":[2,3],"rects":[[428.063,406.333,434.813,413.082],[434.813,406.333,441.563,413.082],[424.563,413.082,431.313,419.832],[431.313,413.082,438.063,419.832],[438.063,413.082,444.813,419.832]]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"weapon_6","typeId":"weapon:particle-projector","section":"port","armour":2,"grid":{"rows":[3,3],"rects":[[158.086,457.241,164.54,463.696],[164.54,457.241,170.994,463.696],[170.995,457.241,177.449,463.696],[158.086,463.696,164.54,470.151],[164.54,463.696,170.994,470.151],[170.995,463.696,177.449,470.151]]},"properties":{"verified":true,"mountNumber":6}},
    {"id":"weapon_7","typeId":"weapon:particle-projector","section":"starboard","armour":2,"grid":{"rows":[3,3],"rects":[[424.418,457.241,430.872,463.696],[430.873,457.241,437.327,463.696],[437.327,457.241,443.781,463.696],[424.418,463.696,430.872,470.151],[430.873,463.696,437.327,470.151],[437.327,463.696,443.781,470.151]]},"properties":{"verified":true,"mountNumber":7}},
    {"id":"weapon_8","typeId":"weapon:light-particle-beam","section":"port","armour":2,"grid":{"rows":[2],"origin":[433.607,691.938]},"properties":{"verified":true,"mountNumber":8}},
    {"id":"weapon_10","typeId":"weapon:light-particle-beam","section":"starboard","armour":2,"grid":{"rows":[2],"origin":[469.232,691.938]},"properties":{"verified":true,"mountNumber":10}},
    {"id":"weapon_9","typeId":"weapon:light-particle-beam","section":"port","armour":2,"grid":{"rows":[2],"origin":[433.607,729.938]},"properties":{"verified":true,"mountNumber":9}},
    {"id":"weapon_11","typeId":"weapon:light-particle-beam","section":"starboard","armour":2,"grid":{"rows":[2],"origin":[469.232,729.938]},"properties":{"verified":true,"mountNumber":11}}
  ]
};
export default expandCompactHull({scs}).scs;
