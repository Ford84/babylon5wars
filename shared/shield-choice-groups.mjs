// Presentation helpers only. Server still validates one shield ID per attack.
const absorption=c=>c.absorptionDisabled?0:c.absorptionStrength??c.strength;
const signature=c=>[c.id,c.strength,absorption(c)];
const sorted=choices=>[...choices].sort((a,b)=>a.id.localeCompare(b.id));
export function equivalentShieldDefault(option){
 // Sustained beams may have used a particular shield on an earlier turn;
 // equal printed strength is not sufficient to infer equal protection.
 if(option.mode==='Sustained'||!option.choices.length)return '';
 const [first,...rest]=sorted(option.choices);
 return rest.every(c=>c.strength===first.strength&&absorption(c)===absorption(first))?first.id:'';
}
export function resolvedShieldChoices(options,overrides={}){
 return Object.fromEntries(options.flatMap(o=>{
  const chosen=o.choices.some(c=>c.id===overrides[o.attackId])?overrides[o.attackId]:equivalentShieldDefault(o);
  return chosen?[[o.attackId,chosen]]:[];
 }));
}
export function groupShieldChoices(options,resolved={}){
 const groups=new Map();
 for(const o of options){
  const key=JSON.stringify([o.sourceId,o.targetId,sorted(o.choices).map(signature),o.mode==='Sustained'?o.attackId:null]);
  if(!groups.has(key))groups.set(key,{key,sourceId:o.sourceId,targetId:o.targetId,choices:sorted(o.choices),attacks:[]});
  groups.get(key).attacks.push(o);
 }
 return [...groups.values()].map(g=>{
  const values=g.attacks.map(o=>resolved[o.attackId]??'');
  return {...g,selected:values.every(v=>v===values[0])?values[0]:'',mixed:new Set(values).size>1};
 });
}
export function assignShieldGroup(overrides,group,shieldId){
 if(!group.choices.some(c=>c.id===shieldId))throw new RangeError('Shield unavailable for this group');
 return {...overrides,...Object.fromEntries(group.attacks.map(o=>[o.attackId,shieldId]))};
}
