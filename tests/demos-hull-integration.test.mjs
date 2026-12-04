import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEMOS} from '../shared/demos.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {damageSystemCandidates,vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {effectiveCondition,newCondition} from '../shared/ship-condition.mjs';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD} from '../shared/vorchan-trial-library.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {hullModel,modelYawCorrection,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
const id=DEMOS.id;
test('Demos registry uses exact PDF damage rectangles and complete source data',()=>{
 assert.equal(hullProfile(id),DEMOS);assert.equal(getBuiltinShip(id),DEMOS);
 const audit=validateShipRecord(DEMOS);assert.equal(audit.valid,true,JSON.stringify(audit));assert.deepEqual(audit.warnings,[]);
 assert.equal(audit.systemCount,19);assert.equal(audit.damageBoxCount,303);assert.equal(audit.mountCount,4);
 const canonical=DEMOS.scs.systems.flatMap(s=>s.damageBoxes.map(b=>b.id+':'+b.rect.map(v=>v.toFixed(2)).join(','))).join(';');
 let h=2166136261;for(const c of canonical)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;assert.equal(h,0xd372d922);
 assert.equal(DEMOS.combatPoints,575);assert.equal(DEMOS.initiativeBonus,6);assert.deepEqual(DEMOS.weaponMounts.map(m=>m.arc.coverageDegrees),[120,240,240,120]);
 assert.equal(DEMOS.selectable,true);assert.equal(DEMOS.automaticCombatReady,true);const model=hullModel(id),vorchan=hullModel(VORCHAN_LIBRARY_RECORD.id);assert.equal(model.url,vorchan.url);assert.equal(model.format,'glb-gzip');assert.equal(modelYawCorrection(model),modelYawCorrection(vorchan));assert.equal(model.mapSize,vorchan.mapSize);assert.equal(model.previewSize,vorchan.previewSize);assert.equal(model.id,id);assert.ok(SHOWCASE_MODELS.some(m=>m.id===id));
});
test('every Demos printed weapon and jump-engine hit maps to the correct SCS damage track',()=>{
 assert.deepEqual(damageSystemCandidates('plasma_accelerator','forward',id),['plasma_accelerator']);
 assert.deepEqual(damageSystemCandidates('ballistic_torpedo','forward',id),['ballistic_torpedo']);
 assert.deepEqual(damageSystemCandidates('heavy_array','forward',id),['heavy_port','heavy_starboard']);
 assert.deepEqual(damageSystemCandidates('jump_drive','aft',id),['jump_aft_centre']);
 for(const [direction,chart] of [['forward',DEMOS.hitCharts.forward],['aft',DEMOS.hitCharts.aft]]){
  for(let roll=1;roll<=20;roll++){const h=vorchanHitToken({incoming:direction,locationRoll:roll,primaryRoll:1,libraryId:id});assert.equal(h.requiresChoice,false);assert.ok(h.candidates.length,JSON.stringify(h));}
 }
 const c=effectiveCondition({libraryId:id,condition:newCondition(id)},1);
 assert.equal(c.freeThrust,10);assert.equal(c.sensorStrength,9);
});
test('Demos source-vector artwork preserves every damage box and safe editable text',()=>{
 const live=readFileSync(new URL('../public/images/demos-live.svg',import.meta.url),'utf8'),fallback=readFileSync(new URL('../public/images/demos-v3-schematic.svg',import.meta.url),'utf8');
 for(const svg of [live,fallback]){
  assert.match(svg,/viewBox="0 0 612 792"/);
  const rectangles=[];
  for(const match of svg.matchAll(/<path\b[^>]*>/g)){
   const tag=match[0];if(!tag.includes('transform="matrix(1,0,0,-1,0,793)"'))continue;
   const d=tag.match(/\sd="([^"]+)"/)?.[1];if(!d)continue;
   const n=d.match(/[+-]?(?:\d*\.\d+|\d+)/g)?.map(Number);
   if(/^M[-.\d]+ [-.\d]+V[-.\d]+H[-.\d]+V[-.\d]+H[-.\d]+Z$/.test(d)){const [x,y,y2,x2]=n;rectangles.push([Math.min(x,x2),793-Math.max(y,y2),Math.max(x,x2),793-Math.min(y,y2)]);}
   else if(/^M[-.\d]+ [-.\d]+H[-.\d]+V[-.\d]+H[-.\d]+V[-.\d]+Z$/.test(d)){const [x,y,x2,y2]=n;rectangles.push([Math.min(x,x2),793-Math.max(y,y2),Math.max(x,x2),793-Math.min(y,y2)]);}
  }
  for(const system of DEMOS.scs.systems)for(const box of system.damageBoxes)assert.ok(rectangles.some(rect=>rect.every((v,i)=>Math.abs(v-box.rect[i])<0.02)),box.id);
 }
 assert.match(live,/<text /);assert.match(live,/font-family="Badloc ICG"/);assert.match(live,/font-family="City"/);assert.doesNotMatch(live,/<title>|<script|\son\w+=|\sstyle=/);
 assert.doesNotMatch(fallback,/<text\b/);assert.match(fallback,/<use\b/);
});
const row=(shipId,ownerId,libraryId,q,r,facing)=>({id:shipId,owner_id:ownerId,label:shipId,q,r,facing,private_state:{trial:{...newVorchanTrialState(shipId,ownerId,q,r,facing),libraryId,shipDataRevision:hullProfile(libraryId).dataRevision}}});
test('actual Demos hull creates a charged launcher and fires both Heavy Array guns through existing readiness',()=>{
 const players=[{user_id:'p1'},{user_id:'p2'}];
 let s=createBattle([row('d','p1',id,3,10,0),row('v','p2',VORCHAN_LIBRARY_RECORD.id,6,7,3)],players,'standard',{combatFlow:'automatic'});
 const initial=s.ships[0].private_state.trial;assert.equal(initial.ballisticLaunchers.ballistic_torpedo.stored,6);
 assert.equal(weaponReadiness({trial:initial,mountId:'heavy_port',gun:2,turn:1}).ready,true);
 assert.equal(weaponReadiness({trial:initial,mountId:'ballistic_torpedo',turn:1}).ready,false);
 s=executeBattle(s,'p1',{type:'power'});s=executeBattle(s,'p2',{type:'power'});
 s=executeBattle(s,'p1',{type:'initiative'},()=>1);s=executeBattle(s,'p2',{type:'initiative'},()=>15);
 assert.equal(s.phase,'ballistic_launch');const o=battleView(s,'p1').ballisticOptions.find(x=>x.mountId==='ballistic_torpedo');
 assert.equal(o.stored,6);assert.ok(o.targets.some(t=>t.id==='v'));
 s=executeBattle(s,'p1',{type:'ballistic-launch',shipId:'d',orders:[{mountId:'ballistic_torpedo',salvos:[{targetId:'v',mode:'saturation',count:2}]}]});
 assert.equal(s.phase,'ew_commit');assert.equal(s.ships[0].private_state.trial.ballisticLaunchers.ballistic_torpedo.stored,4);
 assert.equal(battleView(s,'p2').ballisticMarkers[0].q,3);assert.equal(battleView(s,'p2').ballisticMarkers[0].r,10);
});
