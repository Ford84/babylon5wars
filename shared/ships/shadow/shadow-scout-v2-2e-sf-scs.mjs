// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"weapon_1","typeId":"weapon:medium-phasing-pulse-cannon","section":"primary","armour":4,"grid":{"rows":[1,3,3],"origin":[250.875,296.459]},"properties":{"verified":true,"powerRequired":4}},
    {"id":"weapon_2","typeId":"weapon:medium-phasing-pulse-cannon","section":"primary","armour":4,"grid":{"rows":[1,3,3],"origin":[343.125,296.459]},"properties":{"verified":true,"powerRequired":4}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":5,"grid":{"rows":[10,10,10],"origin":[274.5,354.75]},"properties":{"verified":true}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":5,"grid":{"rows":[4,4,4,4,4],"rects":[[294.75,412.75,301.5,419.5],[301.5,412.75,308.25,419.5],[308.25,412.75,315,419.5],[315,412.75,321.75,419.5],[294.75,419.5,301.5,426.25],[301.5,419.5,308.25,426.25],[308.25,419.5,315,426.25],[315,419.5,321.75,426.25],[294.75,426.25,301.5,433],[301.5,426.25,308.25,433],[308.25,426.25,315,433],[315,426.25,321.75,433],[294.75,433,301.5,439.75],[301.5,433,308.25,439.75],[308.25,433,315,439.75],[315,433,321.75,439.75],[294.792,439.75,301.542,446.5],[301.542,439.75,308.292,446.5],[308.292,439.75,315.042,446.5],[315.042,439.75,321.792,446.5]]},"properties":{"verified":true,"iconValue":15,"powerRequired":4}},
    {"id":"pilot","typeId":"pilot","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[265.5,471.25]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":5,"grid":{"rows":[5,5,5],"origin":[326.25,468]},"properties":{"verified":true}},
    {"id":"phasing_drive","typeId":"phasing-drive","section":"primary","armour":5,"grid":{"rows":[5,5,5],"origin":[290.25,523]},"properties":{"verified":true,"powerRequired":4}},
    {"id":"diffuser_port","typeId":"energy-diffuser","section":"primary","armour":4,"grid":{"rows":[1,3,5,3],"origin":[220.5,554.5]},"properties":{"verified":true,"dischargeRate":10}},
    {"id":"diffuser_starboard","typeId":"energy-diffuser","section":"primary","armour":4,"grid":{"rows":[1,3,5,3],"origin":[355.5,556.75]},"properties":{"verified":true,"dischargeRate":10}},
    {"id":"self_repair","typeId":"self-repair","section":"primary","armour":2,"grid":{"rows":[3],"origin":[298.125,589.375]},"properties":{"verified":true,"repairRate":2,"scenarioRepairLimitPerIntactBox":10}},
    {"id":"bio_1","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,4],"origin":[217,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_2","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,4],"origin":[268.75,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_3","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,4],"origin":[321.75,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_4","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[2,4],"origin":[373.5,655.75]},"properties":{"verified":true,"iconValue":3}}
  ]
};
export default expandCompactHull({scs}).scs;
