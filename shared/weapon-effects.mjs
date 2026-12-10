// Presentation only. Server hit/damage outcomes never depend on animation timing.
export const isWeaponPlaybackEvent=e=>e?.event_type==='planet_cracker_fired'||e?.event_type==='weapons_fired';
export function weaponEffects(event){
 if(event?.event_type==='planet_cracker_fired'||event?.type==='planet_cracker_fired'){
  const p=event.public??event,hexes=p.hexes;
  if(!Array.isArray(hexes)||hexes.length!==4||!hexes.every(h=>Number.isSafeInteger(h.q)&&Number.isSafeInteger(h.r)))return [];
  const dq=hexes[1].q-hexes[0].q,dr=hexes[1].r-hexes[0].r;
  if(Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr))!==1||!hexes.every((h,i)=>h.q===hexes[0].q+i*dq&&h.r===hexes[0].r+i*dr))return [];
  return [{id:event.id??p.shipId,from:{q:hexes[0].q-dq,r:hexes[0].r-dr},to:{...hexes[3]},hexes:hexes.map(h=>({...h})),effect:'planet-cracker',delay:0,duration:1100,colour:'#fff0a1',hit:true}];
 }
 return (event?.public?.attacks||event?.attacks||[]).filter(a=>a.from&&a.to&&[a.from.q,a.from.r,a.to.q,a.to.r].every(Number.isFinite)).map((a,i)=>({...a,delay:i*140,duration:620,colour:a.effect==='plasma'?'#9eff78':['beam','laser'].includes(a.effect)?'#ff846f':'#8ce8ff'}));
}
export function sampleWeaponEffect(effect,elapsed){
 const age=elapsed-effect.delay,t=Math.max(0,Math.min(1,age/effect.duration));
 if(effect.effect==='planet-cracker')return {visible:age>=0&&age<effect.duration+420,t:Math.min(1,Math.max(0,age/180)),tail:0,impact:0,beamOpacity:age<0?0:Math.max(0,Math.min(1,(effect.duration+420-age)/420))};
 return {visible:age>=0&&age<effect.duration+420,t,tail:Math.max(0,t-.2),impact:effect.hit&&age>=effect.duration?Math.max(0,1-(age-effect.duration)/420):0};
}
export const weaponPlaybackDuration=effects=>Math.max(0,...effects.map(e=>e.delay+e.duration+420));
