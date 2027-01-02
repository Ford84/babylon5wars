// Source-coordinate systems using shared component definitions.
import {expandCompactHull} from "../../compact-scs.mjs";
const scs={
  "sections": ["primary"],
  "compactSystems": [
    {"id":"w_01","typeId":"weapon:light-particle-beam","section":"primary","armour":1,"grid":{"rows":[1,1],"origin":[94.2407,604.4399]},"properties":{"verified":true,"mountNumber":1}},
    {"id":"w_02","typeId":"weapon:light-particle-beam","section":"primary","armour":1,"grid":{"rows":[1,1],"origin":[235.4888,604.4399]},"properties":{"verified":true,"mountNumber":2}},
    {"id":"primary_structure","typeId":"structure","section":"primary","armour":2,"grid":{"rows":[8,10,10],"rects":[[139.8062,584.3794,146.5562,591.1294],[146.5562,584.3794,153.3062,591.1294],[153.3062,584.3794,160.0562,591.1294],[160.0562,584.3794,166.8062,591.1294],[166.8062,584.3794,173.5562,591.1294],[173.5562,584.3794,180.3062,591.1294],[180.3062,584.3794,187.0562,591.1294],[187.0562,584.3794,193.8062,591.1294],[133.0562,591.1294,139.8062,597.8794],[139.8062,591.1294,146.5562,597.8794],[146.5562,591.1294,153.3062,597.8794],[153.3062,591.1294,160.0562,597.8794],[160.0562,591.1294,166.8062,597.8794],[166.8062,591.1294,173.5562,597.8794],[173.5562,591.1294,180.3062,597.8794],[180.3062,591.1294,187.0562,597.8794],[187.0562,591.1294,193.8062,597.8794],[193.8062,591.1294,200.5562,597.8794],[132.9419,597.9419,139.6919,604.6919],[139.6919,597.9419,146.4419,604.6919],[146.4419,597.9419,153.1919,604.6919],[153.1919,597.9419,159.9419,604.6919],[159.9419,597.9419,166.6919,604.6919],[166.6919,597.9419,173.4419,604.6919],[173.4419,597.9419,180.1919,604.6919],[180.1919,597.9419,186.9419,604.6919],[186.9419,597.9419,193.6919,604.6919],[193.6919,597.9419,200.4419,604.6919]]},"properties":{"verified":true}},
    {"id":"cargo_a","typeId":"cargo","section":"primary","armour":1,"grid":{"rows":[4,4,4,4],"origin":[154.5806,622.1519]},"properties":{"verified":true,"iconValue":3,"transferRate":3}},
    {"id":"control","typeId":"control","section":"primary","armour":2,"grid":{"rows":[2,4],"origin":[200.4419,664.2056]},"properties":{"verified":true,"iconValue":2,"powerRequired":1}},
    {"id":"reactor","typeId":"reactor","section":"primary","armour":2,"grid":{"rows":[3],"origin":[115.5142,668.0874]},"properties":{"verified":true}},
    {"id":"drive","typeId":"drive","section":"primary","armour":2,"grid":{"rows":[3,3],"origin":[157.8892,681.7964]},"properties":{"verified":true,"iconValue":4}}
  ]
};
export default expandCompactHull({scs}).scs;
