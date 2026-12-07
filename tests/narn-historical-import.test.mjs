import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hullProfile,hullWeapon} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {vorchanHitToken,vorchanDamageProfile} from '../shared/vorchan-damage.mjs';
import {fleetDeploymentLimits,fleetEntryPoints} from '../shared/fleet-setup.mjs';
const specs=[
 ['narn-privateer-lkarus-v1-2e-rp2',2231,450,430,475,4],
 ['narn-privateer-tlaca-v1-2e-rp2',2226,300,280,151,2],
 ['narn-tlacran-v1-2e-rp2',2217,130,110,276,2],
 ['narn-tlos-v1-2e-rp2',2223,260,240,721,4]
];
const earlyId=id=>id.replace('-v1-','-early-v1-');
const read=id=>JSON.parse(readFileSync('ship-imports/'+id+'/ship.json','utf8'));
const rectCentre=boxes=>[(Math.min(...boxes.map(b=>b.rect[0]))+Math.max(...boxes.map(b=>b.rect[2])))/2,(Math.min(...boxes.map(b=>b.rect[1]))+Math.max(...boxes.map(b=>b.rect[3])))/2];
const approx=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' != '+b);
for(const [parent,year,lateCP,cp,lateBoxes,count] of specs)test('Early source-backed configuration: '+parent,()=>{
 const id=earlyId(parent),a=read(parent),b=read(id),h=hullProfile(id),late=hullProfile(parent);
 assert.ok(h?.selectable&&h.automaticCombatReady&&late?.selectable&&late.automaticCombatReady);
 assert.ok(validateShipRecord(h).valid);
 assert.equal(h.historicalRefitOf,parent);assert.equal(h.combatPoints,cp);assert.equal(late.combatPoints,lateCP);
 assert.deepEqual(h.servicePeriod,{start:year,end:2243});assert.deepEqual(late.servicePeriod,{start:2244,end:null});
 assert.equal(h.damageDiagram.totalBoxes,lateBoxes-count*2);assert.equal(late.damageDiagram.totalBoxes,lateBoxes);
 assert.deepEqual(b.source,a.source);assert.equal(h.damageDiagram.sourceSha256,late.damageDiagram.sourceSha256);
 for(const k of ['class','rammingFactor','jumpDelay','initiativeBonus','extraPower','sensorStrength','engineEfficiency','accelerationCost','pivotCost','rollCost','turnCost','turnDelay','defence','hangar','hangarRate','shuttles','smallCraftDamageTracks'])assert.deepEqual(b[k],a[k],k);
 for(const k of Object.keys(a.scs).filter(k=>k!=='systems'))assert.deepEqual(b.scs[k],a.scs[k],k);
 const changed=a.scs.systems.filter(s=>s.weaponCardId==='light-pulse-cannon');
 assert.equal(changed.length,count);
 for(const s of a.scs.systems){
  const t=b.scs.systems.find(x=>x.id===s.id);assert.ok(t);
  if(s.weaponCardId!=='light-pulse-cannon'){assert.deepEqual(t,s);continue;}
  assert.equal(t.armour,s.armour);assert.equal(t.section,s.section);assert.equal(t.mountNumber,s.mountNumber);
  assert.equal(t.weaponCardId,'light-particle-beam');assert.equal(t.boxes,2);assert.deepEqual(t.rows,[1,1]);
  assert.equal(t.damageBoxes.length,2);
  assert.deepEqual(t.damageBoxes.map(x=>x.id),[s.id+':1',s.id+':2']);
  const x=rectCentre(s.damageBoxes),y=rectCentre(t.damageBoxes);x.forEach((v,i)=>approx(v,y[i]));
  const [r1,r2]=t.damageBoxes.map(b=>b.rect);
  approx(r1[0],r2[0]);approx(r1[2],r2[2]);approx(r1[3],r2[1]);
  for(const r of [r1,r2]){approx(r[2]-r[0],6.75);approx(r[3]-r[1],6.75);}
  const weapon=hullWeapon(id,s.id);assert.equal(weapon.id,'light-particle-beam');
  assert.deepEqual(weapon.fireControl,[3,3,3]);assert.equal(weapon.intercept,-2);assert.equal(weapon.armingTurns,1);
  const d=vorchanDamageProfile({libraryId:id,mountId:s.id,range:5,mode:'Standard'});
  assert.deepEqual(d.formula,{count:1,sides:10,bonus:4,perHex:0,damageLoss:0,piercingLoss:0});
 }
 assert.deepEqual(b.weaponMounts,a.weaponMounts.map(m=>m.weaponId==='light-pulse-cannon'?{...m,weaponId:'light-particle-beam',damageBoxes:2}:m));
 const replace=x=>x==='light_pulse_cannon'?'light_particle_beam':x;
 for(const [section,chart] of Object.entries(a.hitCharts)){
  assert.deepEqual(b.hitCharts[section],chart.map(([lo,hi,t])=>[lo,hi,replace(t)]));
  for(let roll=1;roll<=20;roll++){
   const args={incoming:section==='primary'?'forward':section,forcedChart:section,locationRoll:roll,primaryRoll:1};
   const p=vorchanHitToken({...args,libraryId:parent}),q=vorchanHitToken({...args,libraryId:id});
   assert.deepEqual(q,{...p,token:replace(p.token)});
  }
 }
 for(const [section,o] of Object.entries(a.hitLocationOverrides))assert.deepEqual(b.hitLocationOverrides[section],Object.fromEntries(Object.entries(o).map(([k,v])=>[replace(k),v])));
 for(const url of [b.scsImage,b.scsImage.replace('-v1-schematic.svg','-live.svg')]){
  const svg=readFileSync('public'+url,'utf8');assert.match(svg,/viewBox="0 0 612 792"/);
  assert.match(svg,/id="historical-configuration"/);assert.ok(svg.includes('Point Value: '+cp));assert.ok(svg.includes('Not Installed'));
  assert.equal((svg.match(/data-historical-mount=/g)||[]).length,count);
  assert.equal((svg.match(/data-historical-damage-box=/g)||[]).length,count*2);
  for(const s of changed)for(const x of b.scs.systems.find(t=>t.id===s.id).damageBoxes)assert.ok(svg.includes('data-historical-damage-box="'+x.id+'"'));
 }
 assert.equal(fleetEntryPoints({catalogId:id}),cp);
});
test('Early LKarus shares the original 33 percent limit rather than bypassing it',()=>{
 const parent=specs[0][0],early=earlyId(parent),p=hullProfile(early);
 assert.equal(p.limitedDeploymentPercent,33);assert.equal(p.limitedDeploymentFamily,parent);
 const members=[{user_id:'p1'}],e=id=>({catalogId:id,ownerId:'p1'});
 assert.throws(()=>fleetDeploymentLimits([e(parent),e(early)],members),/Limited Deployment/);
 assert.equal(fleetDeploymentLimits([e(parent),e(early),...Array.from({length:4},()=>e('narn-gquan-v3-2e-sf'))],members),true);
});
