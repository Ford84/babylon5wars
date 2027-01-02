// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["forward","aft","primary"],
  "source": {"sha256":"75f7aaf7951889c4a80fafa7c7b5b52cf93c5a9a8b375ae8e0f6ef7b93f444fa"},
  "combatFlyerTracks": [{"id":"flyer_1","boxes":16,"rows":[4,4,4,4],"damageBoxes":[{"id":"flyer_1:1","rect":[530.72,730,537.47,736.75]},{"id":"flyer_1:2","rect":[537.47,730,544.22,736.75]},{"id":"flyer_1:3","rect":[544.22,730,550.97,736.75]},{"id":"flyer_1:4","rect":[550.97,730,557.72,736.75]},{"id":"flyer_1:5","rect":[530.72,736.75,537.47,743.5]},{"id":"flyer_1:6","rect":[537.47,736.75,544.22,743.5]},{"id":"flyer_1:7","rect":[544.22,736.75,550.97,743.5]},{"id":"flyer_1:8","rect":[550.97,736.75,557.72,743.5]},{"id":"flyer_1:9","rect":[530.72,743.5,537.47,750.25]},{"id":"flyer_1:10","rect":[537.47,743.5,544.22,750.25]},{"id":"flyer_1:11","rect":[544.22,743.5,550.97,750.25]},{"id":"flyer_1:12","rect":[550.97,743.5,557.72,750.25]},{"id":"flyer_1:13","rect":[530.72,750.25,537.47,757]},{"id":"flyer_1:14","rect":[537.47,750.25,544.22,757]},{"id":"flyer_1:15","rect":[544.22,750.25,550.97,757]},{"id":"flyer_1:16","rect":[550.97,750.25,557.72,757]}]},{"id":"flyer_2","boxes":16,"rows":[4,4,4,4],"damageBoxes":[{"id":"flyer_2:1","rect":[562.22,730,568.97,736.75]},{"id":"flyer_2:2","rect":[568.97,730,575.72,736.75]},{"id":"flyer_2:3","rect":[575.72,730,582.47,736.75]},{"id":"flyer_2:4","rect":[582.47,730,589.22,736.75]},{"id":"flyer_2:5","rect":[562.22,736.75,568.97,743.5]},{"id":"flyer_2:6","rect":[568.97,736.75,575.72,743.5]},{"id":"flyer_2:7","rect":[575.72,736.75,582.47,743.5]},{"id":"flyer_2:8","rect":[582.47,736.75,589.22,743.5]},{"id":"flyer_2:9","rect":[562.22,743.5,568.97,750.25]},{"id":"flyer_2:10","rect":[568.97,743.5,575.72,750.25]},{"id":"flyer_2:11","rect":[575.72,743.5,582.47,750.25]},{"id":"flyer_2:12","rect":[582.47,743.5,589.22,750.25]},{"id":"flyer_2:13","rect":[562.22,750.25,568.97,757]},{"id":"flyer_2:14","rect":[568.97,750.25,575.72,757]},{"id":"flyer_2:15","rect":[575.72,750.25,582.47,757]},{"id":"flyer_2:16","rect":[582.47,750.25,589.22,757]}]}],
  "compactSystems": [
    {"id":"improved_neutron_1","typeId":"weapon:improved-neutron-laser","section":"forward","armour":4,"grid":{"rows":[1,2,2,2,2,2],"rects":[[309.5,230.5,316.25,237.25],[306,237.25,312.75,244],[312.75,237.25,319.5,244],[306,244,312.75,250.75],[312.75,244,319.5,250.75],[306,250.75,312.75,257.5],[312.75,250.75,319.5,257.5],[306,257.5,312.75,264.25],[312.75,257.5,319.5,264.25],[306,264.25,312.75,271],[312.75,264.25,319.5,271]]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"pulsar_2","typeId":"weapon:molecular-pulsar","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[254.25,241.75]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"pulsar_3","typeId":"weapon:molecular-pulsar","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[344.25,241.75]},"properties":{"verified":true,"mountNumber":3}},
    {"id":"retro_port","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[267.75,291.25]},"properties":{"verified":true,"iconValue":4}},
    {"id":"retro_starboard","typeId":"thruster","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[330.75,291.25]},"properties":{"verified":true,"iconValue":4}},
    {"id":"pulsar_5","typeId":"weapon:molecular-pulsar","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[434.25,359.3008]},"properties":{"verified":true,"mountNumber":5}},
    {"id":"pulsar_4","typeId":"weapon:molecular-pulsar","section":"forward","armour":4,"grid":{"rows":[4,4],"origin":[164.25,360.25]},"properties":{"verified":true,"mountNumber":4}},
    {"id":"jammer","typeId":"jammer","section":"primary","armour":4,"grid":{"rows":[4,4],"origin":[271.5,409.25]},"properties":{"verified":true,"powerRequired":7}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":4,"grid":{"rows":[2],"origin":[329.75,410.7497]},"properties":{"verified":true,"iconValue":1}},
    {"id":"starboard_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[3,3,3,3],"origin":[465.75,427.25]},"properties":{"verified":true,"iconValue":5,"thrustSection":"starboard"}},
    {"id":"port_thrust","typeId":"thruster","section":"primary","armour":4,"grid":{"rows":[3,3,3,3],"origin":[139.4993,430.75]},"properties":{"verified":true,"iconValue":5,"thrustSection":"port"}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[5,5,5],"origin":[213.75,433]},"properties":{"verified":true,"iconValue":10,"powerRequired":3}},
    {"id":"tractor","typeId":"tractor","section":"primary","armour":4,"grid":{"rows":[4],"origin":[387,439.75]},"properties":{"verified":true}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[10,10,10,10,10,10],"origin":[279,460]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5,5],"origin":[385.75,494.375]},"properties":{"verified":true}},
    {"id":"command","typeId":"command","section":"primary","armour":5,"grid":{"rows":[4,4,4,4],"origin":[214.25,496]},"properties":{"verified":true}},
    {"id":"engine","typeId":"engine","section":"primary","armour":5,"grid":{"rows":[5,5,5],"origin":[297,529.25]},"properties":{"verified":true,"iconValue":12}},
    {"id":"main_port","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4,4],"origin":[162,631.0007]},"properties":{"verified":true,"iconValue":4}},
    {"id":"main_starboard","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[2,4,4],"origin":[436.5,631.0007]},"properties":{"verified":true,"iconValue":4}},
    {"id":"main_centre","typeId":"thruster","section":"aft","armour":4,"grid":{"rows":[4,4,4],"origin":[300.5,631.25]},"properties":{"verified":true,"iconValue":4}}
  ]
};
export default expandCompactHull({scs}).scs;
