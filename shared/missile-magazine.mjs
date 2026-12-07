// AoG 2E Compendium, Class-S rack. Pure natural-die critical planning.
// The caller must run this even if the rack's damage track was destroyed,
// and route each raking volley through the rack's supporting section.
import {CLASS_S_MISSILE_RACK} from './ballistic-profiles.mjs';
export function classSMagazineExplosion({state,naturalRoll,section}){
 if(!state||!Number.isSafeInteger(state.stored)||state.stored<0||state.stored>CLASS_S_MISSILE_RACK.capacity||!Number.isInteger(naturalRoll)||naturalRoll<1||naturalRoll>20||!['forward','aft','port','starboard','primary'].includes(section))throw new RangeError('Invalid magazine critical');
 if(naturalRoll!==20||state.stored===0)return {state,explosion:null};
 const damage=state.stored*CLASS_S_MISSILE_RACK.fixedDamage/4;
 const volleys=Array.from({length:Math.ceil(damage/10)},(_,i)=>Math.min(10,damage-i*10));
 return {state:{...state,stored:0,online:false,chargedTurns:0},explosion:{destroyRack:true,destroyMissiles:true,section,damage,mode:'Raking',volleys,normalArmour:true,shield:false,adaptiveArmour:false}};
}

// Replay each volley against the supporting section, using the ordinary hit charts
// and the same per-shot armour ledger as the shared raking engine. The journal
// contains only server dice and defender choices; no client damage amounts.
import {hullProfile} from './hull-registry.mjs';
import {applyVorchanStandardVolley,vorchanHitToken} from './vorchan-damage.mjs';
export function replayMagazineExplosion({state,explosion,journal=[]}){
 const h=hullProfile(state.libraryId),chart=explosion.section;
 if(!h||!h.hitCharts[chart]||!Array.isArray(journal))throw new RangeError('Unverified magazine hit chart');
 let current=structuredClone(state),cursor=0,armourPaid=[],trace=[];
 const incoming=chart==='primary'?'forward':chart;
 class Pending extends Error{constructor(prompt){super('Magazine decision required');this.prompt=prompt;}}
 function read(kind,volley,choices=[]){
  const e=journal[cursor++];
  if(!e)throw new Pending({kind,volley,choices});
  if(e.kind!==kind||e.volley!==volley||(kind==='system'?!choices.includes(e.value):!Number.isInteger(e.value)||e.value<1||e.value>20))throw new RangeError('Invalid magazine replay entry');
  return e.value;
 }
 try{
  for(let i=0;i<explosion.volleys.length&&!current.shipDestroyed;i++){
   const forcedChart=current.sectionsLost?.includes(chart)?'primary':chart;
   const locationRoll=read('location',i),hit=vorchanHitToken({incoming,locationRoll,libraryId:current.libraryId,forcedChart});
   const primaryRoll=hit.requiresChoice&&hit.choiceType==='primaryRoll'?read('primary',i):null;
   const args={state:current,damage:explosion.volleys[i],incoming,locationRoll,primaryRoll,forcedChart,armourPaid};
   let r=applyVorchanStandardVolley(args);
   if(r.requiresChoice&&r.choiceType==='system')r=applyVorchanStandardVolley({...args,systemChoice:read('system',i,r.choices)});
   if(r.requiresChoice)throw new RangeError('Unresolved magazine location');
   current=r.state;trace.push(...r.trace.map(x=>({...x,magazineVolley:i+1})));armourPaid.push(...r.trace.map(x=>x.systemId));
  }
 }catch(e){if(e instanceof Pending)return {complete:false,state:current,trace,pending:e.prompt};throw e;}
 if(cursor!==journal.length)throw new RangeError('Unused magazine decisions');
 return {complete:true,state:current,trace,pending:null};
}
