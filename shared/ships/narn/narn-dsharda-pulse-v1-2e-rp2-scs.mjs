// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:light-pulse-cannon","section":"primary","armour":1,"grid":{"rows":[2,2],"origin":[92.4712,346.8491]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:light-pulse-cannon","section":"primary","armour":1,"grid":{"rows":[2,2],"origin":[231.9702,345.9604]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":2,"grid":{"rows":[8,10,10],"rects":[[141.3599,324.0737,148.1099,330.8237],[148.1099,324.0737,154.8599,330.8237],[154.8599,324.0737,161.6099,330.8237],[161.6099,324.0737,168.3599,330.8237],[168.3599,324.0737,175.1099,330.8237],[175.1099,324.0737,181.8599,330.8237],[181.8599,324.0737,188.6099,330.8237],[188.6099,324.0737,195.3599,330.8237],[134.6099,330.8237,141.3599,337.5737],[141.3599,330.8237,148.1099,337.5737],[148.1099,330.8237,154.8599,337.5737],[154.8599,330.8237,161.6099,337.5737],[161.6099,330.8237,168.3599,337.5737],[168.3599,330.8237,175.1099,337.5737],[175.1099,330.8237,181.8599,337.5737],[181.8599,330.8237,188.6099,337.5737],[188.6099,330.8237,195.3599,337.5737],[195.3599,330.8237,202.1099,337.5737],[134.4966,337.6362,141.2466,344.3862],[141.2466,337.6362,147.9966,344.3862],[147.9966,337.6362,154.7466,344.3862],[154.7466,337.6362,161.4966,344.3862],[161.4966,337.6362,168.2466,344.3862],[168.2466,337.6362,174.9966,344.3862],[174.9966,337.6362,181.7466,344.3862],[181.7466,337.6362,188.4966,344.3862],[188.4966,337.6362,195.2466,344.3862],[195.2466,337.6362,201.9966,344.3862]]},"properties":{"verified":true}},
    {"id":"cargo_a","typeId":"cargo","section":"primary","armour":1,"grid":{"rows":[4,4,4,4],"origin":[155.8604,359.6782]},"properties":{"verified":true,"iconValue":3,"transferRate":3}},
    {"id":"control","typeId":"control","section":"primary","armour":2,"grid":{"rows":[2,4],"origin":[201.9966,403.8999]},"properties":{"verified":true,"iconValue":2,"powerRequired":1}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":2,"grid":{"rows":[3],"origin":[117.0688,407.7817]},"properties":{"verified":true}},
    {"id":"drive","typeId":"drive","section":"primary","armour":2,"grid":{"rows":[3,3],"origin":[159.4438,421.4907]},"properties":{"verified":true,"iconValue":4}}
  ]
};
export default expandCompactHull({scs}).scs;
