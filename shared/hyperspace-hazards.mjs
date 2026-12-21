// Kitchen Sink §§12.5.9–11, Tables 14–15 (printed pp261–263);
// Compendium PDF p233 (printed p232). Pure rules; no faction defaults.
import {hyperspaceWhirlpoolRoll,hyperspaceWaveformSize,hyperspaceRapidsSeverity} from './hyperspace-currents.mjs';
import {advanceHex} from './movement-rules.mjs';
import {isLightCombatVessel} from './reactor-survival.mjs';
const fail=m=>{throw new RangeError(m)};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const direction=n=>nat(n)&&n<6;
const point=p=>p&&Number.isSafeInteger(p.q)&&Number.isSafeInteger(p.r);
const distance=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r));
const className=profile=>String(profile?.class??'').toLowerCase().replaceAll(' ','_').replaceAll('-','_');
export const WAVEFORM_MULTIPLIERS=Object.freeze({none:0,light_fighter:.5,medium_fighter:.75,heavy_fighter:1,shuttle:1,medium:2,heavy_combat:4,capital:6,enormous:10});
export function waveformClass(profile,kind='ship'){
 const size=className(profile);
 if(kind==='shuttle')return 'shuttle';
 if(kind==='fighter-flight'||kind==='fighter'){
  if(['light_fighter','medium_fighter','heavy_fighter'].includes(size))return size;
  fail('Unreviewed waveform fighter size '+size);
 }
 // Kitchen Sink §9.1.4, p.156: LCVs count as medium ships unless noted.
 // Tables 14–15 give no LCV exception. Keep the underlying hull class intact.
 if(isLightCombatVessel(profile))return 'medium';
 if(['medium','heavy_combat','capital','enormous'].includes(size))return size;
 fail('Unreviewed waveform hull size '+size);
}
export function waveformDamage({speed,waveSpeed=0,size,profile}){
 if(!nat(speed)||!nat(waveSpeed)||!Object.hasOwn(WAVEFORM_MULTIPLIERS,size)||size==='none')fail('Invalid waveform damage input');
 const effectiveSize=hyperspaceWaveformSize(size,profile),factor=WAVEFORM_MULTIPLIERS[effectiveSize];
 return {size,effectiveSize,factor,relativeSpeed:speed+waveSpeed,damage:Math.round((speed+waveSpeed)*factor),mode:'standard',armourApplies:true};
}
const WHIRLPOOL_MULTIPLIERS=Object.freeze({light_fighter:.5,medium_fighter:.5,heavy_fighter:.5,shuttle:.5,medium:2,heavy_combat:4,capital:6,enormous:10});
export function whirlpoolSingularity({roll,size,speed,profile,agile=false,eliteHelmsman=false,pilotQuality=0,travellerImmune=false}){
 if(!nat(speed)||!Object.hasOwn(WHIRLPOOL_MULTIPLIERS,size)||!nat(pilotQuality)||pilotQuality>2||typeof travellerImmune!=='boolean')fail('Invalid whirlpool unit');
 // A reviewed Traveller-drive adapter must supply the exception explicitly.
 if(travellerImmune)return {outcome:'unaffected',adjustedRoll:null,sideDamage:0,primaryDamage:0};
 const fighter=size.endsWith('_fighter'),otherBonuses=(size==='enormous'?2:0)-(agile?1:0)-(eliteHelmsman?1:0)-(fighter?pilotQuality:0);
 const adjustedRoll=hyperspaceWhirlpoolRoll(roll,profile,{otherBonuses}),damage=Math.floor(speed*WHIRLPOOL_MULTIPLIERS[size]);
 return {adjustedRoll,outcome:adjustedRoll<=4?'ride-edge':adjustedRoll<=8?'flung':adjustedRoll<=15?'expelled':'destroyed',sideDamage:adjustedRoll>=16?0:damage,primaryDamage:adjustedRoll>=5&&adjustedRoll<=15?damage:0};
}
export function whirlpoolThrustCost({base,range,withSpiral}){
 if(!nat(base)||!nat(range)||typeof withSpiral!=='boolean')fail('Invalid whirlpool thrust cost');
 if(range>50)return base;
 const factor=range<=10?(withSpiral?.5:2):range<=30?(withSpiral?2/3:1.5):(withSpiral?.75:1.25);
 return Math.round(base*factor);
}
// Axial hex geometry: choose the neighbour on the requested side of the
// radial line closest to the angular tangent; tie goes towards the centre.
export function whirlpoolStep(position,centre,{clockwise=true,inward=false}={}){
 if(!point(position)||!point(centre)||typeof clockwise!=='boolean')fail('Invalid whirlpool geometry');
 const radius=distance(position,centre);if(radius===0||radius>50)return {...position};
 const xy=p=>({x:p.q+p.r/2,y:p.r*Math.sqrt(3)/2}),a=xy({q:position.q-centre.q,r:position.r-centre.r});
 const candidates=Array.from({length:6},(_,d)=>advanceHex(position,d)).map(p=>{const b=xy({q:p.q-position.q,r:p.r-position.r});return {p,range:distance(p,centre),tangent:(a.x*b.y-a.y*b.x)*(clockwise?1:-1)};}).filter(x=>inward?x.range<radius:x.range<=radius&&x.tangent>1e-9);
 candidates.sort((a,b)=>inward?b.tangent-a.tangent||a.range-b.range:b.tangent-a.tangent||a.range-b.range);
 return candidates[0]?.p??{...position};
}
export function rapidsThrustCost({base,severity,profile,resistanceLevels=2,withFlow}){
 if(!nat(base)||!nat(severity)||severity>10||typeof withFlow!=='boolean')fail('Invalid rapids thrust cost');
 const strength=hyperspaceRapidsSeverity(severity,profile,{resistanceLevels});
 return {strength,cost:Math.round(base*(10+(withFlow?-1:1)*strength)/10)};
}
export function rapidsDrift(position,{severity,flowDirection,profile,resistanceLevels=2}){
 if(!point(position)||!direction(flowDirection)||!nat(severity)||severity>10)fail('Invalid rapids drift');
 const strength=hyperspaceRapidsSeverity(severity,profile,{resistanceLevels});let to={q:position.q,r:position.r};
 for(let i=0;i<strength;i++)to=advanceHex(to,flowDirection);
 return {strength,to};
}
// Scenario setup contract only. Callers store this immutable selection at
// initialisation; it is never a movement-command input.
export function validateRapidsResistance(input={},ownerIds=[]){
 if(!input||Array.isArray(input)||typeof input!=='object'||Object.entries(input).some(([id,n])=>!ownerIds.includes(id)||![0,1,2].includes(n)))fail('Invalid pre-scenario rapids resistance declaration');
 return Object.freeze(Object.fromEntries(ownerIds.map(id=>[id,input[id]??2])));
}

// Experimental scenario geometry: finite straight contiguous line with a
// fixed direction/speed, or static line. No guessed infinite-map extension.
export function validateHyperspaceWaveforms(input=[]){
 if(!Array.isArray(input)||input.length>32)fail('Invalid hyperspace waveform list');
 const ids=new Set();
 return input.map(w=>{
  if(!w||typeof w.id!=='string'||!w.id||w.id.length>80||ids.has(w.id)||!Array.isArray(w.hexes)||!w.hexes.length||w.hexes.length>10000||w.hexes.some(p=>!point(p)||Math.abs(p.q)>10000||Math.abs(p.r)>10000))fail('Invalid hyperspace waveform');
  ids.add(w.id);
  if(Object.keys(w).some(k=>!['id','hexes','speed','direction'].includes(k)))fail('Unknown waveform property');
  const speed=w.speed??0,dir=w.direction??0;
  if(!nat(speed)||speed>20||!direction(dir))fail('Invalid waveform movement');
  const cells=w.hexes.map(({q,r})=>({q,r})),keys=new Set(cells.map(p=>p.q+':'+p.r));
  if(keys.size!==cells.length)fail('Duplicate waveform hex');
  if(cells.length>1){
   const [a,b]=cells,dq=b.q-a.q,dr=b.r-a.r;
   if(!(dq===0||dr===0||dq+dr===0)||cells.some(p=>dq*(p.r-a.r)!==dr*(p.q-a.q)))fail('Waveform must be a straight row');
   const order=[...cells].sort((a,b)=>a.q-b.q||a.r-b.r);
   if(order.some((p,i)=>i&&distance(p,order[i-1])!==1))fail('Waveform row must be contiguous');
  }
  return {id:w.id,hexes:cells,speed,direction:dir};
 });
}

// Rapids, §12.5.11: acceleration/deceleration and slides compare their
// translational impulse to the flow; turns compare alignment before/after.
// The printed example explicitly makes a turn away from alignment opposing.
// Pivots, rolls and extended turns need a separate source-reviewed policy.
export function rapidsManoeuvreWithFlow(state,action,flowDirection){
 if(!direction(flowDirection)||!direction(state.motionFacing??state.facing))fail('Invalid rapids heading');
 const mod=n=>(n%6+6)%6,sep=(a,b)=>Math.min(mod(a-b),mod(b-a));
 const reference=state.motionFacing??state.facing,heading=mod(reference+(state.speed<0?3:0));
 if(action.type==='speed'){
  if(!Number.isSafeInteger(action.change)||!action.change)fail('Invalid rapids speed change');
  return sep(mod(reference+(action.change<0?3:0)),flowDirection)<=1;
 }
 if(![-1,1].includes(action.direction))fail('Invalid rapids manoeuvre direction');
 if(action.type==='slide')return sep(mod(heading+action.direction),flowDirection)<=1;
 if(action.type==='turn')return sep(mod(heading+action.direction*(action.steps??1)),flowDirection)<sep(heading,flowDirection);
 fail('Unreviewed rapids manoeuvre');
}
export function validateRapidsFields(input=[]){
 if(!Array.isArray(input)||input.length>32)fail('Invalid rapids field list');
 const seen=new Set(),ids=new Set();
 return input.map(f=>{
  if(!f||typeof f.id!=='string'||!f.id||f.id.length>80||ids.has(f.id)||!nat(f.severity)||f.severity<1||f.severity>10||!direction(f.flowDirection)||!Array.isArray(f.hexes)||!f.hexes.length||f.hexes.length>10000||f.hexes.some(p=>!point(p)||Math.abs(p.q)>10000||Math.abs(p.r)>10000))fail('Invalid rapids field');
  if(Object.keys(f).some(k=>!['id','severity','flowDirection','hexes'].includes(k)))fail('Unknown rapids field property');
  ids.add(f.id);
  const hexes=f.hexes.map(({q,r})=>{const k=q+':'+r;if(seen.has(k))fail('Overlapping rapids fields require reviewed combination rules');seen.add(k);return {q,r};});
  return {id:f.id,severity:f.severity,flowDirection:f.flowDirection,hexes};
 });
}

// Scenario-defined, single singularity. Multiple overlapping spirals are not
// defined by §12.5.9, so reject them rather than stack invented effects.
export function validateWhirlpool(input){
 if(!input||Array.isArray(input)||typeof input.id!=='string'||!input.id||input.id.length>80||!point(input.centre)||Math.abs(input.centre.q)>10000||Math.abs(input.centre.r)>10000||typeof input.clockwise!=='boolean'||Object.keys(input).some(k=>!['id','centre','clockwise'].includes(k)))fail('Invalid hyperspace whirlpool');
 return {id:input.id,centre:{q:input.centre.q,r:input.centre.r},clockwise:input.clockwise};
}
export const whirlpoolRange=(p,w)=>distance(p,w.centre);
export function whirlpoolFlowDirection(p,w){
 const to=whirlpoolStep(p,w.centre,{clockwise:w.clockwise});
 return Array.from({length:6},(_,d)=>d).find(d=>{const n=advanceHex(p,d);return n.q===to.q&&n.r===to.r;});
}
