import {advanceHex} from './movement-rules.mjs';
// Presentation only. Server hit/damage outcomes never depend on animation timing.
export const isWeaponPlaybackEvent=e=>e?.event_type==='energy_mine_roll'&&e.public?.mine?.revealed===true&&e.public.mine.stage==='complete'||e?.event_type==='ballistic_salvo_disposition'||e?.event_type==='planet_cracker_fired'||e?.event_type==='weapons_fired'||e?.event_type==='terrain_meteor_strike';
export function weaponEffects(event){
 if((event?.event_type??event?.type)==='energy_mine_roll'){
  const m=event.public?.mine,hex=h=>h&&Number.isSafeInteger(h.q)&&Number.isSafeInteger(h.r);
  if(m?.revealed!==true||m.stage!=='complete'||!hex(m.origin)||!hex(m.target)||!['hit','scatter','fizzle'].includes(m.impact?.kind))return [];
  const kind=m.impact.kind,id=event.id??m.id,origin={q:m.origin.q,r:m.origin.r},target={q:m.target.q,r:m.target.r};
  if(kind!=='fizzle'&&!hex(m.impact.hex))return [];
  const travel={id:id+'-travel',from:origin,to:target,effect:'energy-mine-travel',delay:0,duration:620,colour:'#a8eaff',hit:false};
  if(kind==='fizzle')return [travel,{id:id+'-fizzle',from:target,to:target,effect:'energy-mine-fizzle',delay:620,duration:100,colour:'#9ca8b8',hit:true}];
  const centre={q:m.impact.hex.q,r:m.impact.hex.r},effects=[travel];
  if(kind==='scatter')effects.push({...travel,id:id+'-scatter',from:target,to:centre,delay:620,duration:320});
  const delay=kind==='scatter'?940:620;
  for(const [i,h] of [centre,...Array.from({length:6},(_,i)=>advanceHex(centre,i))].entries())effects.push({id:id+'-blast-'+i,from:h,to:h,effect:'energy-mine-blast',delay,duration:100,colour:i?'#75baff':'#e6fbff',hit:true,centre:i===0});
  return effects;
 }
 if((event?.event_type??event?.type)==='ballistic_salvo_disposition'){
  const p=event.public;if(!p)return [];const from=p.origin,to=p.targetAtResolution;
  if(!['hit','missed','intercepted'].includes(p.disposition)||!from||!to||![from.q,from.r,to.q,to.r].every(Number.isFinite))return [];
  const projectile=typeof p.weaponId==='string'&&p.weaponId.includes('torpedo')?'torpedo':typeof p.weaponId==='string'&&(p.weaponId.includes('missile')||p.weaponId.includes('rocket'))?'missile':'generic';
  // Only the terminal public event may select a specialist warhead effect.
  const specialist=p.weaponId==='confederation-em-missile'?'em':p.weaponId==='confederation-ionic-rocket-pod'?'ionic':({F:'flash',H:'heavy',A:'anti-fighter',L:'long-range',P:'piercing',X:'harm',M:'multiwarhead',C:'chaff'})[p.missileType]??null;
  const palette={em:'#b5a0ff',ionic:'#83eaff',flash:'#fff2b0',heavy:'#ff945c','anti-fighter':'#ffd28a','long-range':'#ffb15b',piercing:'#f8f5ff',harm:'#b7a0ff',multiwarhead:'#ffd18c',chaff:'#b7c7d8'};
  const base={id:event.id??p.salvoId,projectile,specialist,formationCount:Math.min(6,Math.max(1,Number.isSafeInteger(p.count)?p.count:1)),from:{q:from.q,r:from.r},to:{q:to.q,r:to.r},effect:'ballistic',delay:0,duration:620,colour:palette[specialist]??(projectile==='torpedo'?'#9effe0':'#ffb15b'),hit:p.disposition==='hit',disposition:p.disposition,count:p.count,hits:p.hits,intercepted:p.intercepted,missReason:p.missReason};
  const count=Math.max(1,Number.isSafeInteger(p.count)?p.count:1),stopped=p.disposition==='intercepted'?count:Math.min(count,Math.max(0,Number.isSafeInteger(p.intercepted)?p.intercepted:0));
  const deflected=p.missReason==='interception_modifier'&&p.disposition==='missed';
  const survivors=count-stopped, hits=p.disposition==='hit'?Math.min(survivors,Math.max(1,Number.isSafeInteger(p.hits)?p.hits:1)):0;
  const remaining=[];
  if(hits)remaining.push({...base,id:base.id+'-remaining',formationCount:Math.min(6,hits),impactCount:Math.min(3,Math.max(hits,specialist==='multiwarhead'?p.hits??1:1)),hit:true});
  if(survivors>hits){
   const dq=to.q-from.q,dr=to.r-from.r,scale=Math.max(1,Math.abs(dq),Math.abs(dr));
   const missTo={q:to.q-dr/scale+.65*dq/scale,r:to.r+dq/scale+.65*dr/scale};
   if(!dq&&!dr)missTo.q+=1;
   remaining.push({...base,id:base.id+'-miss',to:missTo,formationCount:Math.min(6,survivors-hits),hit:false});
  }
  for(const e of remaining){if(e.hit&&specialist==='multiwarhead')e.formationCount=Math.min(6,Math.max(e.formationCount,Number.isSafeInteger(p.hits)?p.hits:1));}
  if(!stopped&&!deflected){if(remaining.length===2){remaining[0].formationCount=Math.min(5,remaining[0].formationCount);remaining[1].formationCount=Math.min(6-remaining[0].formationCount,remaining[1].formationCount);}return remaining;}
  // Illustrative interception point, not a simulated hex or actual interceptor position.
  const mid={q:from.q+(to.q-from.q)*.72,r:from.r+(to.r-from.r)*.72},effects=[];
  if(stopped)effects.push({...base,id:base.id+'-stopped',to:mid,duration:446,formationCount:Math.min(6,stopped),hit:true,interceptionFlash:true});
  effects.push({id:base.id+'-defence',from:mid,to:mid,effect:'ballistic-defence',delay:330,duration:116,colour:'#8ce8ff',hit:true});
  effects.push(...remaining);
  // Bound the total visual formation across all outcome groups.
  let budget=6;for(const e of effects.filter(e=>e.effect==='ballistic')){const later=effects.filter(x=>x.effect==='ballistic').slice(effects.filter(x=>x.effect==='ballistic').indexOf(e)+1).length;e.formationCount=Math.min(e.formationCount,Math.max(1,budget-later));budget-=e.formationCount;}
  return effects;
 }
 if(event?.event_type==='terrain_meteor_strike'||event?.type==='terrain_meteor_strike'){
  const p=event.public??event;
  if(!Number.isSafeInteger(p.q)||!Number.isSafeInteger(p.r)||!Number.isInteger(p.heading)||p.heading<0||p.heading>5||!Number.isFinite(p.damage)||p.damage<0)return [];
  const to={q:p.q,r:p.r},from=advanceHex(to,p.heading),mid={q:(from.q+to.q)/2,r:(from.r+to.r)/2},id=event.id??p.shipId;
  if(!p.intercepted)return [{id:id+'-rock',from,to,effect:'meteor',delay:0,duration:760,colour:'#a49b91',hit:true}];
  const result=[{id:id+'-rock',from,to:mid,effect:'meteor',delay:0,duration:410,colour:'#a49b91',hit:true},{id:id+'-interceptor',from:to,to:mid,effect:'meteor-interceptor',delay:240,duration:170,colour:'#8ce8ff',hit:true}];
  if(p.damage>0)result.push({id:id+'-residue',from:mid,to,effect:'meteor-fragment',delay:410,duration:340,colour:'#a49b91',hit:true});
  return result;
 }
 if(event?.event_type==='planet_cracker_fired'||event?.type==='planet_cracker_fired'){
  const p=event.public??event,hexes=p.hexes;
  if(!Array.isArray(hexes)||hexes.length!==4||!hexes.every(h=>Number.isSafeInteger(h.q)&&Number.isSafeInteger(h.r)))return [];
  const dq=hexes[1].q-hexes[0].q,dr=hexes[1].r-hexes[0].r;
  if(Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr))!==1||!hexes.every((h,i)=>h.q===hexes[0].q+i*dq&&h.r===hexes[0].r+i*dr))return [];
  return [{id:event.id??p.shipId,from:{q:hexes[0].q-dq,r:hexes[0].r-dr},to:{...hexes[3]},hexes:hexes.map(h=>({...h})),effect:'planet-cracker',delay:0,duration:1100,colour:'#fff0a1',hit:true}];
 }
 return (event?.public?.attacks||event?.attacks||[]).filter(a=>a.from&&a.to&&[a.from.q,a.from.r,a.to.q,a.to.r].every(Number.isFinite)).map((a,i)=>({...a,delay:i*140,duration:620,colour:a.effect==='plasma'?'#9eff78':['beam','laser'].includes(a.effect)?'#ff846f':'#8ce8ff'}));
}
export function sampleWeaponEffect(effect,elapsed,reducedMotion=false){
 if(reducedMotion){const age=elapsed-effect.delay;return {visible:age>=0&&age<effect.duration+420,t:1,tail:1,impact:effect.hit&&effect.effect!=='planet-cracker'&&age>=effect.duration?1:0,beamOpacity:effect.effect==='planet-cracker'&&age>=0&&age<effect.duration+420?.65:0};}
 const age=elapsed-effect.delay,t=Math.max(0,Math.min(1,age/effect.duration));
 if(effect.effect==='planet-cracker')return {visible:age>=0&&age<effect.duration+420,t:Math.min(1,Math.max(0,age/180)),tail:0,impact:0,beamOpacity:age<0?0:Math.max(0,Math.min(1,(effect.duration+420-age)/420))};
 return {visible:age>=0&&age<effect.duration+420,t,tail:Math.max(0,t-(effect.effect==='ballistic'?.12:.2)),impact:effect.hit&&age>=effect.duration?Math.max(0,1-(age-effect.duration)/420):0};
}
export const weaponPlaybackDuration=effects=>Math.max(0,...effects.map(e=>e.delay+e.duration+420));
