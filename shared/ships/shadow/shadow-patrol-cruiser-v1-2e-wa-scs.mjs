// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"slicer","typeId":"weapon:light-molecular-slicer-beam","section":"primary","armour":5,"grid":{"rows":[2,2,2,2,2],"origin":[303.698,295.012]},"properties":{"verified":true,"powerRequired":10}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[8,8,8,8],"origin":[282.5,379.062]},"properties":{"verified":true}},
    {"id":"self_repair","typeId":"self-repair","section":"primary","armour":3,"grid":{"rows":[2,2],"origin":[303.594,450.062],"gap":[0,0.25]},"properties":{"verified":true,"repairRate":3,"scenarioRepairLimitPerIntactBox":10}},
    {"id":"pilot","typeId":"pilot","section":"primary","armour":6,"grid":{"rows":[2,4,4,2],"origin":[263.25,493]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":6,"grid":{"rows":[3,5,5,3],"origin":[326.25,496.25]},"properties":{"verified":true}},
    {"id":"diffuser_port","typeId":"energy-diffuser","section":"primary","armour":5,"grid":{"rows":[1,5,5,5,1],"origin":[209.249,562.25]},"properties":{"verified":true,"dischargeRate":10}},
    {"id":"diffuser_starboard","typeId":"energy-diffuser","section":"primary","armour":5,"grid":{"rows":[1,5,5,5,1],"origin":[378,560]},"properties":{"verified":true,"dischargeRate":10}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":6,"grid":{"rows":[2,4,4,4,2],"rects":[[299.75,591.562,306.5,598.312],[306.5,591.562,313.25,598.312],[293,598.312,299.75,605.062],[299.75,598.312,306.5,605.062],[306.5,598.312,313.25,605.062],[313.25,598.312,320,605.062],[293,605.062,299.75,611.812],[299.75,605.062,306.5,611.812],[306.5,605.062,313.25,611.812],[313.25,605.062,320,611.812],[293,611.812,299.75,618.562],[299.75,611.812,306.5,618.562],[306.5,611.812,313.25,618.562],[313.25,611.812,320,618.562],[299.791,618.562,306.541,625.312],[306.541,618.562,313.291,625.312]]},"properties":{"verified":true,"iconValue":12,"powerRequired":4}},
    {"id":"bio_1","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[188.999,656.751]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_2","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[240.749,656.751]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_3","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[293.749,656.751]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_4","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[345.499,656.751]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_5","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[399.499,656.751]},"properties":{"verified":true,"iconValue":3}},
    {"id":"phasing_drive","typeId":"phasing-drive","section":"primary","armour":6,"grid":{"rows":[3,5,5,3],"origin":[290.25,714.75]},"properties":{"verified":true,"powerRequired":4}}
  ]
};
export default expandCompactHull({scs}).scs;
