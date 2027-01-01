// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"weapon_1","typeId":"weapon:heavy-phasing-pulse-cannon","section":"primary","armour":4,"grid":{"rows":[3,3,3],"origin":[250.875,291.25]},"properties":{"verified":true,"powerRequired":5}},
    {"id":"weapon_2","typeId":"weapon:heavy-phasing-pulse-cannon","section":"primary","armour":4,"grid":{"rows":[3,3,3],"origin":[343.125,291.25]},"properties":{"verified":true,"powerRequired":5}},
    {"id":"weapon_3","typeId":"weapon:multiphased-cutter","section":"primary","armour":4,"grid":{"rows":[2,3,3,2],"rects":[[233.886,358.863,240.636,365.613],[240.636,358.863,247.386,365.613],[227.136,365.613,233.886,372.363],[233.886,365.613,240.636,372.363],[240.636,365.613,247.386,372.363],[227.136,372.363,233.886,379.113],[233.886,372.363,240.636,379.113],[240.636,372.363,247.386,379.113],[233.886,379.113,240.636,385.863],[240.636,379.113,247.386,385.863]]},"properties":{"verified":true,"powerRequired":4}},
    {"id":"weapon_4","typeId":"weapon:multiphased-cutter","section":"primary","armour":4,"grid":{"rows":[2,3,3,2],"rects":[[369.113,358.864,375.863,365.614],[375.863,358.864,382.613,365.614],[369.113,365.614,375.863,372.364],[375.863,365.614,382.613,372.364],[382.613,365.614,389.363,372.364],[369.113,372.364,375.863,379.114],[375.863,372.364,382.613,379.114],[382.613,372.364,389.363,379.114],[369.113,379.114,375.863,385.864],[375.863,379.114,382.613,385.864]]},"properties":{"verified":true,"powerRequired":4}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[10,10,10],"origin":[274.5,354.75]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[2,4,4,4],"rects":[[301.5,419.5,308.25,426.25],[308.25,419.5,315,426.25],[294.75,426.25,301.5,433],[301.5,426.25,308.25,433],[308.25,426.25,315,433],[315,426.25,321.75,433],[294.75,433,301.5,439.75],[301.5,433,308.25,439.75],[308.25,433,315,439.75],[315,433,321.75,439.75],[294.792,439.75,301.542,446.5],[301.542,439.75,308.292,446.5],[308.292,439.75,315.042,446.5],[315.042,439.75,321.792,446.5]]},"properties":{"verified":true,"iconValue":12,"powerRequired":3}},
    {"id":"pilot","typeId":"pilot","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[265.5,471.25]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[3,5,5,5],"origin":[326.25,469]},"properties":{"verified":true}},
    {"id":"phasing_drive","typeId":"phasing-drive","section":"primary","armour":5,"grid":{"rows":[5,5,5],"origin":[290.25,523]},"properties":{"verified":true,"powerRequired":4}},
    {"id":"diffuser_port","typeId":"energy-diffuser","section":"primary","armour":4,"grid":{"rows":[1,3,5,3],"origin":[220.5,554.5]},"properties":{"verified":true,"dischargeRate":10}},
    {"id":"diffuser_starboard","typeId":"energy-diffuser","section":"primary","armour":4,"grid":{"rows":[1,3,5,3],"origin":[355.5,556.75]},"properties":{"verified":true,"dischargeRate":10}},
    {"id":"self_repair","typeId":"self-repair","section":"primary","armour":2,"grid":{"rows":[3],"origin":[297,588.25]},"properties":{"verified":true,"repairRate":2,"scenarioRepairLimitPerIntactBox":10}},
    {"id":"bio_1","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,4],"origin":[217,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_2","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,4],"origin":[268.75,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_3","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,4],"origin":[321.75,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_4","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,4],"origin":[373.5,655.75]},"properties":{"verified":true,"iconValue":3}}
  ]
};
export default expandCompactHull({scs}).scs;
