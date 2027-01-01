// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","aft","primary"],
  "source": {"sha256":"28ac7ef608c87590b7e05d21d5ab9323611dd0023d9d303a4d0e7343317be757"},
  "combatFlyerTracks": [{"id":"flyer-1","boxes":16,"rows":[4,4,4,4],"damageBoxes":[{"id":"flyer-1:1","rect":[546.75,730,553.5,736.75]},{"id":"flyer-1:2","rect":[553.5,730,560.25,736.75]},{"id":"flyer-1:3","rect":[560.25,730,567,736.75]},{"id":"flyer-1:4","rect":[567,730,573.75,736.75]},{"id":"flyer-1:5","rect":[546.75,736.75,553.5,743.5]},{"id":"flyer-1:6","rect":[553.5,736.75,560.25,743.5]},{"id":"flyer-1:7","rect":[560.25,736.75,567,743.5]},{"id":"flyer-1:8","rect":[567,736.75,573.75,743.5]},{"id":"flyer-1:9","rect":[546.75,743.5,553.5,750.25]},{"id":"flyer-1:10","rect":[553.5,743.5,560.25,750.25]},{"id":"flyer-1:11","rect":[560.25,743.5,567,750.25]},{"id":"flyer-1:12","rect":[567,743.5,573.75,750.25]},{"id":"flyer-1:13","rect":[546.75,750.25,553.5,757]},{"id":"flyer-1:14","rect":[553.5,750.25,560.25,757]},{"id":"flyer-1:15","rect":[560.25,750.25,567,757]},{"id":"flyer-1:16","rect":[567,750.25,573.75,757]}]}],
  "compactSystems": [
    {"id":"retro_thrust","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4,4],"rects":[[299.25,430.75,306,437.5],[306,430.75,312.75,437.5],[312.75,430.75,319.5,437.5],[319.5,430.75,326.25,437.5],[299.25,437.5,306,444.25],[306,437.5,312.75,444.25],[312.75,437.5,319.5,444.25],[319.5,437.5,326.25,444.25],[299.2915,443.7085,306.0415,450.4585],[306.0415,443.7085,312.7915,450.4585],[312.7915,443.7085,319.5415,450.4585],[319.5415,443.7085,326.2915,450.4585]]},"properties":{"verified":true,"iconValue":6,"thrustSection":"forward"}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":4,"grid":{"rows":[8,8,8,8,8,8],"origin":[288,509.5]},"properties":{"verified":true}},
    {"id":"jammer","typeId":"jammer","section":"primary","armour":4,"grid":{"rows":[4,4],"origin":[236.25,527.5]},"properties":{"verified":true,"powerRequired":5}},
    {"id":"tractor","typeId":"tractor","section":"primary","armour":4,"grid":{"rows":[4],"origin":[364.5,536.5]},"properties":{"verified":true,"powerRequirement":"variable","sourcePowerMark":"?"}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[3,3,3,3],"origin":[492.75,563.5]},"properties":{"verified":true,"iconValue":4,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[3,3,3,3],"origin":[124.875,564.625]},"properties":{"verified":true,"iconValue":4,"thrustSection":"port"}},
    {"id":"command","typeId":"command","section":"primary","armour":4,"grid":{"rows":[2,4,4,2],"origin":[193.5,577]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":3,"grid":{"rows":[3,5,5],"origin":[247.5,577.75]},"properties":{"verified":true,"iconValue":8}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":4,"grid":{"rows":[3,5,5],"origin":[344.25,581]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":3,"grid":{"rows":[1],"origin":[311.75,582]},"properties":{"verified":true,"iconValue":1}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":4,"grid":{"rows":[3,5,5],"origin":[402.75,583.75]},"properties":{"verified":true,"iconValue":9,"sensorStrength":9,"powerRequired":3}},
    {"id":"main_port_thrust","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4,4],"origin":[243,689.5]},"properties":{"verified":true,"iconValue":4,"thrustSection":"aft"}},
    {"id":"main_starboard_thrust","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4,4],"origin":[357.75,689.5]},"properties":{"verified":true,"iconValue":4,"thrustSection":"aft"}},
    {"id":"ep_1","typeId":"weapon:electro-pulse-gun","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[303.3852,231.75]},"properties":{"verified":true,"mountNumber":1,"displayName":"Electro-Pulse Gun · Mount 1"}},
    {"id":"shock_2","typeId":"weapon:shock-cannon","section":"forward","armour":3,"grid":{"rows":[3,3],"origin":[303.6094,310.5]},"properties":{"verified":true,"mountNumber":2,"displayName":"Shock Cannon · Mount 2"}},
    {"id":"fu_3","typeId":"weapon:fusion-cannon","section":"forward","armour":3,"grid":{"rows":[1,1,3,3],"origin":[168.75,475.75]},"properties":{"verified":true,"mountNumber":3,"displayName":"Fusion Cannon · Mount 3"}},
    {"id":"fu_4","typeId":"weapon:fusion-cannon","section":"forward","armour":3,"grid":{"rows":[1,1,3,3],"origin":[434.25,473.5]},"properties":{"verified":true,"mountNumber":4,"displayName":"Fusion Cannon · Mount 4"}},
    {"id":"fu_5","typeId":"weapon:fusion-cannon","section":"aft","armour":3,"grid":{"rows":[3,3,1,1],"origin":[184.5,649]},"properties":{"verified":true,"mountNumber":5,"displayName":"Fusion Cannon · Mount 5"}},
    {"id":"fu_6","typeId":"weapon:fusion-cannon","section":"aft","armour":3,"grid":{"rows":[3,3,1,1],"origin":[423,649]},"properties":{"verified":true,"mountNumber":6,"displayName":"Fusion Cannon · Mount 6"}}
  ]
};
export default expandCompactHull({scs}).scs;
