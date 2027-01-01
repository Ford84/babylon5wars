// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"slicer","typeId":"weapon:heavy-molecular-slicer-beam","section":"primary","armour":5,"grid":{"rows":[3,3,3,3,3],"origin":[299.25,308.75]},"properties":{"verified":true,"powerRequired":16,"arc":{"start":300,"end":60,"coverageDegrees":120,"verified":true,"source":"Original p1 shaded seven-hex sector; radial endpoint bearings 306.87/53.13°, quantised to 30° lanes"}}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":6,"grid":{"rows":[10,10,10,10],"origin":[274.5,379]},"properties":{"verified":true}},
    {"id":"hangar","typeId":"hangar","section":"primary","armour":5,"grid":{"rows":[4,2],"origin":[264.875,451.25]},"properties":{"verified":true,"arc":{"start":300,"end":60,"coverageDegrees":120,"verified":true,"source":"Original p1 shaded seven-hex sector; radial endpoint bearings 306.87/53.13°, quantised to 30° lanes"}}},
    {"id":"vortex","typeId":"weapon:vortex-disruptor","section":"primary","armour":5,"grid":{"rows":[2,2],"rects":[[339.75,458,346.5,464.75],[346.5,458,353.25,464.75],[339.791,464.75,346.541,471.5],[346.541,464.75,353.291,471.5]]},"properties":{"verified":true,"powerRequired":8,"arc":{"start":300,"end":60,"coverageDegrees":120,"verified":true,"source":"Original p1 shaded seven-hex sector; radial endpoint bearings 306.87/53.13°, quantised to 30° lanes"}}},
    {"id":"pilot","typeId":"pilot","section":"primary","armour":6,"grid":{"rows":[2,4,4,2],"origin":[263.25,492]},"properties":{"verified":true}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":6,"grid":{"rows":[5,5,5,5],"origin":[326.25,495.25]},"properties":{"verified":true}},
    {"id":"self_repair_port","typeId":"self-repair","section":"primary","armour":3,"grid":{"rows":[3],"origin":[270,541]},"properties":{"verified":true,"repairRate":2,"scenarioRepairLimitPerIntactBox":10}},
    {"id":"self_repair_stb","typeId":"self-repair","section":"primary","armour":3,"grid":{"rows":[3],"origin":[333,541]},"properties":{"verified":true,"repairRate":2,"scenarioRepairLimitPerIntactBox":10}},
    {"id":"diffuser_starboard","typeId":"energy-diffuser","section":"primary","armour":5,"grid":{"rows":[3,5,5,5,3],"origin":[378,559]},"properties":{"verified":true,"dischargeRate":15}},
    {"id":"diffuser_port","typeId":"energy-diffuser","section":"primary","armour":5,"grid":{"rows":[3,5,5,5,3],"origin":[209.25,561.25]},"properties":{"verified":true,"dischargeRate":15}},
    {"id":"sensors","typeId":"sensor","section":"primary","armour":6,"grid":{"rows":[4,4,4,4,4],"rects":[[297,590.562,303.75,597.312],[303.75,590.562,310.5,597.312],[310.5,590.562,317.25,597.312],[317.25,590.562,324,597.312],[297,597.312,303.75,604.062],[303.75,597.312,310.5,604.062],[310.5,597.312,317.25,604.062],[317.25,597.312,324,604.062],[297,604.062,303.75,610.812],[303.75,604.062,310.5,610.812],[310.5,604.062,317.25,610.812],[317.25,604.062,324,610.812],[297,610.812,303.75,617.562],[303.75,610.812,310.5,617.562],[310.5,610.812,317.25,617.562],[317.25,610.812,324,617.562],[297.042,617.562,303.792,624.312],[303.792,617.562,310.542,624.312],[310.542,617.562,317.292,624.312],[317.292,617.562,324.042,624.312]]},"properties":{"verified":true,"iconValue":14,"powerRequired":4}},
    {"id":"bio_thruster_1","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[165.25,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_thruster_2","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[217,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_thruster_3","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[268.75,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_thruster_4","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[321.75,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_thruster_5","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[373.5,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"bio_thruster_6","typeId":"thruster","section":"primary","armour":5,"grid":{"rows":[4,4],"origin":[427.5,655.75]},"properties":{"verified":true,"iconValue":3}},
    {"id":"phasing_drive","typeId":"phasing-drive","section":"primary","armour":6,"grid":{"rows":[5,5,5,5],"origin":[290.25,709.75]},"properties":{"verified":true,"powerRequired":4}}
  ]
};
export default expandCompactHull({scs}).scs;
