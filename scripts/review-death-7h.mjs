// Review the actual disabled Death draft without changing verification flags.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hullProfile} from '../shared/hull-registry.mjs';
import {hitLocation,validateHitChart} from '../shared/centauri-combat-data.mjs';
import {vorchanHitToken,initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
export function reviewDeathCharts(){
 const h=hullProfile('death-four-horsemen-draft');
 assert(h);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
 const systems=new Map(h.scs.systems.map(s=>[s.id,s]));
 const initial=initialVorchanDamage(h.id);
 assert.equal(Object.keys(initial.tracks).length,systems.size);
 const sections=['forward','port','starboard','aft','primary'],rows=[];
 let refs=0,cases=0,routes=0,rerolls=0;
 const hangarCounts={};
 for(const section of sections){
  const chart=h.hitCharts[section];assert(validateHitChart(chart));hangarCounts[section]=0;
  for(const [from,to,token] of chart){
   if(token==='primary')rows.push({section,from,to,route:'primary-reroll'});
   else{
    const ids=h.hitLocationOverrides[section]?.[token];
    assert(Array.isArray(ids)&&ids.length);assert(ids.every(id=>systems.has(id)));
    refs+=ids.length;
    rows.push({section,from,to,token,systemIds:ids});
    for(const id of ids){
     const result=applyVorchanStandardVolley({state:initial,damage:systems.get(id).armour+1,
      incoming:section==='primary'?'forward':section,forcedChart:section==='primary'?'primary':null,
      locationRoll:from,systemChoice:id,noOverkill:true});
     assert.equal(result.requiresChoice,false,JSON.stringify({section,from,id}));
     assert.equal(result.trace[0]?.systemId,id);assert.equal(result.state.tracks[id].marked,1);routes++;
    }
   }
  }
  for(let roll=1;roll<=20;roll++)for(let primary=1;primary<=20;primary++){
   const first=hitLocation(chart,roll),section2=first==='primary'?'primary':section;
   const expected=first==='primary'?hitLocation(h.hitCharts.primary,primary):first;
   const result=vorchanHitToken({incoming:section==='primary'?'forward':section,
    forcedChart:section==='primary'?'primary':null,locationRoll:roll,primaryRoll:primary,libraryId:h.id});
   assert.equal(result.requiresChoice,false);assert.equal(result.section,section2);assert.equal(result.token,expected);
   assert.deepEqual(result.candidates,h.hitLocationOverrides[section2][expected]);
   if(expected==='hangar')hangarCounts[section]++;
   if(first==='primary')rerolls++;
   cases++;
  }
 }
 assert.throws(()=>vorchanHitToken({incoming:'forward',locationRoll:0,libraryId:h.id}),RangeError);
 assert.throws(()=>vorchanHitToken({incoming:'forward',locationRoll:21,libraryId:h.id}),RangeError);
 assert.equal(vorchanHitToken({incoming:'forward',locationRoll:19,libraryId:h.id}).choiceType,'primaryRoll');
 const hit=(state,damage)=>applyVorchanStandardVolley({state,damage,incoming:'forward',locationRoll:19,primaryRoll:16,noOverkill:true});
 assert.equal(hit(initial,4).state.tracks.hangar.marked,0);
 const first=hit(initial,10);assert.equal(first.state.tracks.hangar.marked,6);
 const restored=JSON.parse(JSON.stringify(first.state));
 assert.equal(hit(restored,7).state.tracks.hangar.marked,9);
 restored.tracks.hangar.marked=20;assert.equal(hit(restored,10).state.tracks.hangar.marked,21);
 return {status:'provisional-death-routing',chartCount:5,chartRows:rows.length,systemReferences:refs,
  deterministicCases:cases,primaryRerollCases:rerolls,hangarCountsPer400:hangarCounts,
  actualRouteChecks:routes,realDraftInitialTrackCount:systems.size,liveActivationVerified:false,rows};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
 console.log(JSON.stringify(reviewDeathCharts(),null,2));
