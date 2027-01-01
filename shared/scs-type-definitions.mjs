import catalogue from '../assets/scs-catalogue/component-type-definitions.json' with {type:'json'};

function freeze(value){
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
  Object.values(value).forEach(freeze);
  Object.freeze(value);
 }
 return value;
}

// One read-only definition per type, shared by every sheet and battle.
const definitions=freeze(catalogue.definitions);
export function componentType(id){
 if(!Object.hasOwn(definitions,id))throw new RangeError('Unknown component type: '+id);
 return definitions[id];
}
export const componentTypeIds=()=>Object.keys(definitions);
