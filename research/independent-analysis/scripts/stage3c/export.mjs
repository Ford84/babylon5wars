import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {HULL_PROFILES} from '../../../../shared/hull-registry.mjs';
import {baseSections,baseBearingSections} from '../../../../shared/starbase-rules.mjs';
import {vorchanHitToken} from '../../../../shared/vorchan-damage.mjs';
import {damageSystemCandidates} from '../../../../shared/vorchan-damage.mjs';
const work=process.env.STAGE3_WORK;
const rows=readFileSync('research/independent-analysis/game-data-corrections/stage3b-adjudicated-correction-register.jsonl','utf8').trim().split('\n').map(JSON.parse);
const ids=new Set(rows.map(r=>r.id));
const hulls=HULL_PROFILES.filter(h=>ids.has(h.id));
if(hulls.length!==ids.size) throw Error('Missing runtime hull');
const save=(name,data)=>writeFileSync(join(work,name),JSON.stringify(data));
save('runtime.json',hulls.map(h=>({id:h.id,source:h.source,charts:h.hitCharts,overrides:h.hitLocationOverrides??{},systems:h.scs?.systems?.map(({id,kind,section,armour,weaponCardId})=>({id,kind,section,armour,weaponCardId})),mounts:h.weaponMounts?.map(({id,arc})=>({id,arc}))})));
const routes={};
for(const h of hulls){
 routes[h.id]={};
 for(const [section,chart] of Object.entries(h.hitCharts)){
  routes[h.id][section]={};
  for(const [,,token] of chart) routes[h.id][section][token]=token==='primary'?['→primary']:damageSystemCandidates(token,section,h.id);
 }
}
save('routes.json',routes);
const geometricIds=new Set(rows.filter(r=>/^(arc|armour)\//.test(r.field)).map(r=>r.id));
save('geometry.json',hulls.filter(h=>geometricIds.has(h.id)).map(h=>({id:h.id,systems:h.scs.systems.map(s=>({id:s.id,armour:s.armour,boxes:s.damageBoxes.map(b=>b.rect)})),mounts:h.weaponMounts.map(m=>({id:m.id,arc:m.arc}))})));

const baseReview={};
for(const id of ['narn-jastat-v2-2e-sf','narn-jadul-v2-2e-sf']){
 const h=hulls.find(x=>x.id===id);
 let forcedAftAccepted=true;
 try{vorchanHitToken({incoming:'aft',locationRoll:1,primaryRoll:1,libraryId:id,baseBearing:180,forcedChart:'aft'});}
 catch(e){if(e.message==='Invalid forced base chart')forcedAftAccepted=false;else throw e;}
 baseReview[id]={legalSections:baseSections(h),bearing180:baseBearingSections(h,180),forcedAftAccepted};
}
save('base-review.json',baseReview);
