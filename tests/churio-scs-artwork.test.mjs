import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VARLA_PRIDO,CHURIO_MOGRATH} from '../shared/churio-ships.mjs';
import {PRIMUS} from '../shared/primus.mjs';
import {hullSystems,hullThrusters} from '../shared/hull-registry.mjs';

const read=name=>readFileSync(new URL('../public/images/'+name+'.svg',import.meta.url),'utf8');
const overlay=svg=>svg.slice(svg.lastIndexOf('<g id="churio-refit">'));
const rects=svg=>[...svg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="6\.75" height="6\.75"[^>]*\/>/g)].map(m=>{const x=Number(m[1]),y=Number(m[2]);return [x,y,x+6.75,y+6.75].join(',');}).sort();
const originalPaths=svg=>[...svg.matchAll(/<path\b[^>]*\/>/g)].map(m=>m[0]);
for(const [slug,hull,original,title,added] of [
 ['varla-prido',VARLA_PRIDO,'primus','Varla Prido (Primus Refit)',['twin_13','twin_14','heavy_15']],
 ['mograth-churio',CHURIO_MOGRATH,'mograth','Mograth (Confederation Refit)',['guardian_7','guardian_8','jump_aft_centre']]
]){
 test(slug+' artwork retains the source paths, fonts and actual custom damage coordinates',()=>{
  const live=read(slug+'-live'),custom=overlay(live),base=live.slice(0,live.lastIndexOf('<g id="churio-refit">'));
  assert.equal(live,read(slug+'-v2-schematic'));
  assert.match(live,/viewBox="0 0 612 792"/);
  assert.ok(live.includes('>'+title+'</tspan>'));
  assert.match(base,/font-family="Badloc ICG"/);
  const sourcePaths=originalPaths(read(original+'-live'));
  const expected=hull.scs.systems.filter(s=>added.includes(s.id)).flatMap(s=>s.damageBoxes);
  if(slug==='varla-prido'){
   // Only the superseded two-cell bottom row (fill and border for each cell)
   // may be removed. Every other original path must remain in original order.
   const superseded=p=>['M254.25 373.5001V380.2501H247.5V373.5001H254.25Z','M265.5 373.5001V380.2501H258.75V373.5001H265.5Z'].some(d=>p.includes('d="'+d+'"'));
   assert.equal(sourcePaths.filter(superseded).length,4);
   assert.deepEqual(originalPaths(base),sourcePaths.filter(p=>!superseded(p)));
   const hangar=hull.scs.systems.find(s=>s.id==='hangar');
   assert.equal(hangar.damageBoxes.length,15);
   assert.deepEqual(hangar.damageBoxes.slice(0,12).map(b=>b.rect),PRIMUS.scs.systems.find(s=>s.id==='hangar').damageBoxes.filter(b=>b.rect[1]<412.75).map(b=>b.rect));
   const newRow=hangar.damageBoxes.slice(-3);
   assert.deepEqual(rects(base),newRow.map(b=>b.rect.join(',')).sort());
   const firstBorder=base.indexOf('d="M249.75 380.2501V387.0001H243V380.2501H249.75Z"');
   assert.ok(firstBorder>=0);
   for(const b of newRow){
    const cell='<rect x="'+b.rect[0]+'" y="'+b.rect[1]+'" width="6.75" height="6.75"';
    assert.ok(base.indexOf(cell)>=0&&base.indexOf(cell)<firstBorder,'New row must paint behind original hangar');
   }
   assert.doesNotMatch(live,/<rect x="243" y="412\.25" width="27" height="8"/);
  }else assert.deepEqual(originalPaths(base),sourcePaths);
  assert.deepEqual(rects(custom),expected.map(b=>b.rect.join(',')).sort());
  assert.match(custom,/font-family="Engravers Gothic BT"/);
  assert.match(custom,/font-family="Omni Black"/);
  assert.match(custom,/font-family="City" font-size="[^"]+" font-weight="500"/);
  assert.doesNotMatch(custom,/font-family="City Medium"/);
  if(slug==='varla-prido'){
   assert.match(custom,/M225 463\.5V486H231\.75/);
   assert.match(custom,/M235\.7498 510\.7501V533\.2501/);
   assert.doesNotMatch(custom,/clip-path="url\(#churio-arc-forward\)"/);
   assert.match(custom,/clip-path="url\(#churio-arc-aft\)"/);
  }else{
   assert.match(custom,/M340\.25 180\.4998V205\.2498/);
   assert.match(custom,/M334\.75 173\.2498 311\.125/);
   assert.match(custom,/M334\.75 130\.4998 311\.125/);
  }
  assert.match(custom,/M352\.125 218\.2498C356\.4741/);
  assert.match(custom,/M351\.2812 231\.1873H/);
 });
}

import {crewFor,crewDefence,crewJumpDelay,crewTurnDelay,crewHangarRate} from '../shared/crew-rules.mjs';
import {enhancementInitiative,enhancementMovementHull} from '../shared/ship-enhancement-rules.mjs';
import {turnCostAtSpeed,vorchanTurnDelayAtSpeed,turnChartDivisor} from '../shared/staged-movement.mjs';
import {defensiveInterceptRating} from '../shared/defensive-targeting-rules.mjs';

const tspanText=(svg,x)=>[...svg.matchAll(/<tspan\b[^>]*\bx="([^"]+)"[^>]*>([^<]*)<\/tspan>/g)].filter(m=>m[1].split(' ')[0]===String(x)).map(m=>m[2]);
const hasLabel=(svg,x,label)=>assert.ok(tspanText(svg,x).includes(String(label)),'Missing '+label+' at '+x);
for(const [slug,hull,engineX,sensorX,thrusters] of [
 ['varla-prido',VARLA_PRIDO,302.497,262.372,[[254.499,'forward_port_thrust'],[364.749,'forward_starboard_thrust'],[205.499,'port_thrust'],[404.749,'starboard_thrust'],[177.499,'aft_port_outer_thrust'],[436.249,'aft_starboard_outer_thrust'],[233.749,'aft_port_thrust'],[379.999,'aft_starboard_thrust']]],
 ['mograth-churio',CHURIO_MOGRATH,419.497,200.1236,[[276.999,'forward_port_thrust'],[346.749,'forward_starboard_thrust'],[88.499,'port_thrust'],[530.749,'starboard_thrust'],[263.249,'aft_port_thrust'],[355.249,'aft_starboard_thrust']]]
]){
 test(slug+' printed effective design ratings agree with the game before damage',()=>{
  const svg=read(slug+'-live'),crew=crewFor(hull),d=crewDefence(hull),movement=enhancementMovementHull(hull,{}),systems=hull.scs.systems;
  const system=id=>systems.find(s=>s.id===id);
  for(const v of ['Fwd/Aft Defense: '+d.forward,'Stb/Port Defense: '+d.port,'Extra Power: '+(hull.extraPower+crew.extraPower),'Initiative Bonus: +'+enhancementInitiative(hull,{}),'Engine Efficiency: '+hull.engineEfficiency.power+'/'+hull.engineEfficiency.thrust])hasLabel(svg,405,v);
  hasLabel(svg,216,'Jump Delay: '+crewJumpDelay(hull.jumpDelay,crew.quality)+' Turns');
  hasLabel(svg,engineX,system('engine').iconValue+crew.freeThrust);
  hasLabel(svg,sensorX,hull.sensorStrength+crew.sensorStrength);
  for(const [x,id] of thrusters)hasLabel(svg,x,system(id).iconValue+crew.thrusterRating);
  const texts=[...svg.matchAll(/<tspan\b[^>]*>(Turn (?:Cost|Delay)\s+[\d ]+)<\/tspan>/g)].map(m=>m[1]);
  const values=label=>texts.find(t=>t.startsWith(label)).trim().split(/\s+/).slice(2).map(Number);
  const speeds=Array.from({length:12},(_,i)=>i+1);
  assert.deepEqual(values('Turn Cost'),speeds.map(speed=>turnCostAtSpeed(speed,movement.turnCost,turnChartDivisor(movement,'turnCost',2))));
  assert.deepEqual(values('Turn Delay'),speeds.map(speed=>crewTurnDelay(vorchanTurnDelayAtSpeed(speed,movement.turnDelay,turnChartDivisor(movement,'turnDelay',3)),speed,hull)));
  assert.match(svg,/Effective undamaged ratings/);
  if(slug==='varla-prido'){
   assert.match(svg,/<g id="churio-mount-15"><g transform="rotate\(180 361\.5 738\.75\)/);
   hasLabel(svg,250.85,crewHangarRate(hull.hangarRate,hull.hangar.fighters+hull.hangar.shuttles,crew.quality));
   hasLabel(svg,301.5,'Accel/Decel: '+movement.accelerationCost+' Thrust');
   hasLabel(svg,301.5,'Pivot Cost: '+movement.pivotCost.join('+')+' Thrust');
   hasLabel(svg,301.5,'Roll Cost: '+movement.rollCost.join('+')+' Thrust');
   assert.match(svg,/Forward thrusters: armour 6; elite rating 4\./);
   assert.doesNotMatch(svg,/source conflict/);
  }else{
   const w=hull.weapons.find(w=>w.id==='guardian-array');
   for(const id of ['guardian','guardian_7','guardian_8'])assert.ok(svg.includes('Intercept Rating: '+defensiveInterceptRating(hull,id,w.intercept)+' (ADT)'));
  }
 });
}

test('confirmed Primus forward thruster armour and thrust propagate to Varla Prido, including live artwork',()=>{
 const ids=['forward_port_thrust','forward_starboard_thrust'];
 const positions=[[252.7481,254.499],[362.9981,364.749]];
 for(const [hull,slug,rating] of [[PRIMUS,'primus',3],[VARLA_PRIDO,'varla-prido',4]]){
  const svg=read(slug+'-live');
  for(const [i,id] of ids.entries()){
   const system=hullSystems(hull.id).find(s=>s.id===id);
   assert.equal(system.armour,6);
   assert.equal(system.iconValue,3);
   assert.equal(hullThrusters(hull.id)[id],rating);
   hasLabel(svg,positions[i][0],6);
   hasLabel(svg,positions[i][1],rating);
   assert.deepEqual(system.damageBoxes,PRIMUS.scs.systems.find(s=>s.id===id).damageBoxes);
  }
 }
 // Keep the original font-independent schematic intact: these are the
 // source glyphs for armour 6 and thrust 3 at their original positions.
 const fallback=read('primus-v3-schematic');
 for(const [armourX,thrustX] of positions){
  assert.ok(fallback.includes('href="#scs-letter-59" transform="matrix(0.01125 0 0 -0.01125 '+armourX+' -572.6681)"'));
  assert.ok(fallback.includes('href="#scs-letter-60" transform="matrix(0.006 0 0 -0.006 '+thrustX+' -589.5001)"'));
 }
 assert.equal(read('varla-prido-live'),read('varla-prido-v2-schematic'));
});

test('added forward Twin Arrays match original Primus arcs and vector icons',()=>{
 const original=PRIMUS.weaponMounts.find(m=>m.id==='twin_5').arc;
 const forward=VARLA_PRIDO.weaponMounts.filter(m=>m.weaponId==='twin-array'&&m.section==='forward');
 assert.equal(forward.length,6);
 for(const {arc} of forward)assert.deepEqual([arc.start,arc.end,arc.coverageDegrees],[original.start,original.end,original.coverageDegrees]);
 const donor=read('primus-v3-schematic');
 const paths=originalPaths(donor);
 const start=paths.findIndex(p=>p.includes('M239.9185 504.8845')&&p.includes('fill="#696a6d"'));
 assert.ok(start>=0);
 const icon=paths.slice(start,start+9);
 const svg=read('varla-prido-live');
 for(const n of [13,14]){
  const mount=svg.slice(svg.indexOf('<g id="churio-mount-'+n+'">'),svg.indexOf('<g id="churio-mount-'+(n+1)+'">'));
  assert.deepEqual(originalPaths(mount).slice(-9),icon);
 }
});

test('campaign arc descriptions agree with the five installed firing sectors',()=>{
 for(const [ship,ids,orientation,start,end,width] of [
  [VARLA_PRIDO,['twin_13','twin_14'],'forward',240,120,240],
  [VARLA_PRIDO,['heavy_15'],'aft',90,270,180],
  [CHURIO_MOGRATH,['guardian_7','guardian_8'],'ship-relative',0,360,360]
 ])for(const id of ids){
  const {arc}=ship.weaponMounts.find(m=>m.id===id);
  assert.deepEqual([arc.orientation,arc.start,arc.end,arc.coverageDegrees],[orientation,start,end,width]);
  assert.doesNotMatch(arc.source,/proposed/);
 }
});
