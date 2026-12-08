import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hullProfile} from '../shared/hull-registry.mjs';
const rects={"w_08":[[290.15700000000004,358.711,296.90700000000004,365.461],[290.15700000000004,365.461,296.90700000000004,372.211]],"w_09":[[323.58200000000005,358.711,330.33200000000005,365.461],[323.58200000000005,365.461,330.33200000000005,372.211]],"w_04":[[265.557,658.111,272.307,664.861],[265.557,664.861,272.307,671.611]],"w_05":[[348.482,658.111,355.232,664.861],[348.482,664.861,355.232,671.611]],"w_06":[[207.6819999999999,556.686,214.4319999999999,563.436],[214.4319999999999,556.686,221.1819999999999,563.436]],"w_07":[[398.807,556.686,405.557,563.436],[405.557,556.686,412.307,563.436]]};
const counts=[321,315,307],periods=[[1850,1984],[1985,2004],[2005,null]];
for(const [i,year] of [1850,1985,2005].entries())test('Balciron '+year+' independent SCS and active damage coordinates',()=>{
 const id='centauri-balciron-v3-2e-wcr'+(i?'-'+year:'');const h=hullProfile(id);
 assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.combatPoints,[400,425,450][i]);assert.deepEqual(h.servicePeriod,{start:periods[i][0],end:periods[i][1]});
 assert.equal(h.scs.systems.reduce((n,s)=>n+s.damageBoxes.length,0),counts[i]);assert.equal(h.weaponMounts.length,[8,9,9][i]);
 const keys=i===0?[]:i===1?['w_04','w_05','w_08','w_09']:Object.keys(rects);
 for(const k of keys){const s=h.scs.systems.find(s=>s.id===k);assert.equal(s.weaponCardId,'light-particle-beam');assert.deepEqual(s.damageBoxes.map(b=>b.rect),rects[k]);}
 const root=new URL('../public'+h.scsImage,import.meta.url);const svg=readFileSync(root,'utf8'),live=readFileSync(new URL(root.href.replace(/-v\d+-schematic\.svg$/,'-live.svg')),'utf8');
 assert.ok(svg.includes('service '+(i===2?'2005+':periods[i].join('-'))));assert.ok(live.includes('<text '));assert.ok(!live.includes('<title>'));assert.ok(!live.includes('>ARMOR REFIT<'));assert.ok(!live.includes('includes 1985 refit'));
});
