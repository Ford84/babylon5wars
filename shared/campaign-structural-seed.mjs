// Optional hull-only condition carried into a newly created tactical battle.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_:-]{0,127}$/.test(x);
export function validateCampaignStructuralSeed(u){
 const s=u.structuralSeed;
 check(s?.version===1&&s.catalogId===u.catalogId&&s.dataRevision===(u.dataRevision??null)&&
  Array.isArray(s.tracks)&&s.tracks.length>0&&new Set(s.tracks.map(t=>t.id)).size===s.tracks.length&&
  s.tracks.every(t=>key(t.id)&&key(t.section)&&nat(t.boxes)&&t.boxes>0&&nat(t.marked)&&t.marked<=t.boxes),
  'Invalid structural seed');
 return s;
}
export function applyCampaignStructuralSeed(u,ship,hull){
 if(!u.structuralSeed)return;
 const s=validateCampaignStructuralSeed(u),systems=hull.scs.systems.filter(x=>x.kind==='structure');
 check(s.tracks.length===systems.length&&s.tracks.every(t=>systems.some(x=>x.id===t.id&&x.section===t.section&&x.boxes===t.boxes)),
  'Structural hull revision changed');
 const damage=ship.private_state?.trial?.condition?.damage;
 check(damage?.tracks,'Missing tactical structural tracks');
 for(const t of s.tracks){
  check(damage.tracks[t.id],'Missing tactical structural track');
  damage.tracks[t.id].marked=t.marked;
  if(t.marked===t.boxes){
   check(t.section!=='primary','Destroyed primary requires return-to-service review');
   damage.destroyedSections??=[];
   if(!damage.destroyedSections.includes(t.section))damage.destroyedSections.push(t.section);
  }
 }
}
