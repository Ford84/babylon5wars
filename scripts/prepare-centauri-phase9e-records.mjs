// The group numbers are the exact reviewed PDF rectangles from the 9E
// source geometry artifact. Split adjacent tracks are united only when
// they occupy the same physical printed icon. No geometry is invented.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {CENTAURI_STAGE4_CANDIDATES as candidates} from '../shared/centauri-stage4-source.mjs';
const root='artwork-review/centauri-phase9e',out=process.argv[2]||'registration-bundles';
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const pinned=json('docs/centauri-phase9e-local-artwork-review.json').entries;
const structures=['forward','port','starboard','primary','aft'];
// [id, groups, armour, rating] and [groups, weapon ID, section, armour,
// start,end, source path sequence, two measured boundary bearings].
const BL='battle-laser',MC='matter-cannon',TA='twin-array',HP='heavy-plasma-cannon';
const spec=[
 {structure:[[14,5],[31,39,5],[30,38,5],[28,29,6],[42,5]],
  thrusters:[['forward_port_thrust',[15],4,4],['forward_starboard_thrust',[16],4,4],['port_thrust',[41],4,6],['starboard_thrust',[40],4,6],['aft_inner_port_thrust',[43],4,3],['aft_inner_starboard_thrust',[44],4,3],['aft_outer_port_thrust',[45],4,2],['aft_outer_starboard_thrust',[46],4,2]],
  central:[['command',[17],6],['sensors',[21],6,8,4],['hangar',[18],5,6],['reactor',[32],6],['engine',[33],6,9],['jump_aft',[49],6,null,4]],
  weapons:[
   [[1,3,6],BL,'forward',3,300,60,1441,306.87,53.13],[[2,4,7],BL,'forward',3,300,60,1468,306.87,53.13],
   [[19,22,24],BL,'port',3,240,0,456,239.81,359.44],[[20,23,25],BL,'starboard',3,0,120,497,120.19,.57],
   [[12],MC,'forward',3,300,60,1396,306.87,53.13],[[13],MC,'forward',3,300,60,1425,306.87,53.13],
   [[48],MC,'aft',3,180,300,1370,300.19,180.56],[[47],MC,'aft',3,60,180,1338,59.81,179.44],
   [[50],TA,'aft',3,90,270,1680,90.53,269.47],[[51],TA,'aft',3,90,270,1725,90.53,269.47],
   [[10],TA,'forward',3,240,120,1495,239.81,120.74],
   [[26],TA,'port',3,180,0,1603,180.12,359.44],[[34],TA,'port',3,180,0,1630,180.12,359.44],[[36],TA,'port',3,180,0,1657,180.12,359.44],
   [[27],TA,'starboard',3,0,180,1522,179.88,.56],[[35],TA,'starboard',3,0,180,1549,179.88,.56],[[37],TA,'starboard',3,0,180,1576,179.88,.56]],
  shuttles:[5,8,9,11],delay:[4,3],accel:5,pivot:4,roll:4,ram:300,defence:[17,19],
  forward:[[1,5,'retro_thrust'],[6,8,BL],[9,9,TA],[10,11,MC],[12,18,'forward_structure'],[19,20,'primary']],
  side:[[1,5,'side_thrust'],[6,7,BL],[8,10,TA],[11,18,'side_structure'],[19,20,'primary']],
  aft:[[1,5,'main_thrust'],[6,8,'jump_drive'],[9,11,MC],[12,13,TA],[14,18,'aft_structure'],[19,20,'primary']],
  primary:[[1,9,'primary_structure'],[10,12,'sensors'],[13,15,'engine'],[16,17,'hangar'],[18,19,'reactor'],[20,20,'command']]},
 {structure:[[12,5],[24,4],[23,4],[20,6],[35,4]],
  thrusters:[['forward_port_thrust',[10],4,4],['forward_starboard_thrust',[11],4,4],['port_thrust',[25,27],5,6],['starboard_thrust',[26,28],5,6],['aft_port_thrust',[36],4,3],['aft_starboard_thrust',[37],4,3],['aft_centre_thrust',[38,39],4,4]],
  central:[['command',[16],6],['sensors',[15],6,8,4],['hangar',[17],4,2],['reactor',[21],6],['engine',[22],5,9],['jump_aft',[42],5,null,3]],
  weapons:[[[4,6,8],BL,'forward',3,300,60,769,306.87,53.13],[[3,5,7],BL,'forward',3,300,60,796,306.87,53.13],
   [[29,31,33],BL,'port',3,300,0,957,306.87,0],[[30,32,34],BL,'starboard',3,0,60,984,53.13,0],
   [[13],MC,'forward',3,240,0,823,239.81,359.44],[[14],MC,'forward',3,0,120,852,120.19,.57],
   [[18],TA,'port',3,180,0,1042,180.12,359.44],[[19],TA,'starboard',3,0,180,1015,179.88,.57],
   [[9],TA,'forward',3,270,90,948,89.47,270.53],[[40],TA,'aft',3,120,0,1522,122.36,359.44],[[41],TA,'aft',3,0,240,1549,237.64,.56]],
  shuttles:[1,2],delay:[1,1],accel:4,pivot:4,roll:3,ram:220,defence:[16,18],
  forward:[[1,5,'retro_thrust'],[6,8,BL],[9,9,TA],[10,11,MC],[12,18,'forward_structure'],[19,20,'primary']],
  side:[[1,4,'side_thrust'],[5,6,BL],[7,8,TA],[9,18,'side_structure'],[19,20,'primary']],
  aft:[[1,5,'main_thrust'],[6,8,'jump_drive'],[9,11,TA],[12,18,'aft_structure'],[19,20,'primary']],
  primary:[[1,10,'primary_structure'],[11,13,'sensors'],[14,16,'engine'],[17,17,'hangar'],[18,19,'reactor'],[20,20,'command']]},
 {structure:[[6,5],[25,5],[24,5],[22,6],[29,4]],
  thrusters:[['forward_port_thrust',[11],4,3],['forward_starboard_thrust',[12],4,3],['port_thrust',[20],4,5],['starboard_thrust',[19],4,5],['aft_port_thrust',[26,28],4,5],['aft_starboard_thrust',[27,30],4,5]],
  central:[['command',[21],6],['sensors',[18],6,8,4],['hangar',[23],5,1],['reactor',[17],6],['engine',[15],5,9],['jump_aft',[31],4,null,3]],
  weapons:[[[2,4,5],BL,'forward',4,300,60,917,306.87,53.13],[[10],HP,'port',3,240,0,1418,239.81,359.44],[[9],HP,'starboard',3,0,120,1427,120.19,.57],
   [[16],MC,'port',3,240,0,1380,239.81,359.44],[[14],MC,'starboard',3,0,120,1409,120.19,.57],
   [[8],TA,'forward',3,180,60,848,180.96,58.66],[[7],TA,'forward',3,300,180,821,179.03,301.34],[[13],TA,'forward',3,240,120,861,239.81,120.74]],
  shuttles:[1,3],delay:[2,3],accel:3,pivot:3,roll:3,ram:250,defence:[15,17],
  forward:[[1,3,'retro_thrust'],[4,5,BL],[6,9,TA],[10,18,'forward_structure'],[19,20,'primary']],
  side:[[1,3,'side_thrust'],[4,6,HP],[7,9,MC],[10,18,'side_structure'],[19,20,'primary']],
  aft:[[1,7,'main_thrust'],[8,12,'jump_drive'],[13,18,'aft_structure'],[19,20,'primary']],
  primary:[[1,10,'primary_structure'],[11,12,'sensors'],[13,15,'engine'],[16,17,'hangar'],[18,19,'reactor'],[20,20,'command']]}
];
const distance=(a,b)=>Math.abs(((a-b+540)%360)-180);
for(const [i,h] of candidates.entries()){
 const s=spec[i],id=h.id,dir=join(root,id),p=pinned.find(x=>x.id===id),g=json(join(dir,'source-geometry.json'));
 assert.equal(g.sourceSha256,h.source.sha256);
 const groups=new Map(g.groups.map(x=>[x.index,x.rects])),used=new Set(),systems=[],weaponMounts=[];
 function cells(ids){return ids.flatMap(k=>{assert.ok(groups.has(k)&&!used.has(k),id+' group '+k);used.add(k);return groups.get(k)}).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);}
 function track(name,kind,section,armour,ids,extra={}){
  const rr=cells(ids),rows=[];for(const r of rr){if(!rows.length||Math.abs(rows.at(-1)[0][1]-r[1])>.15)rows.push([]);rows.at(-1).push(r);}
  const value={id:name,kind,section,armour,verified:true,boxes:rr.length,rows:rows.map(r=>r.length),damageBoxes:rr.map((rect,j)=>({id:name+':'+(j+1),rect})),...extra};systems.push(value);return value;
 }
 for(const [j,parts] of s.structure.entries())track(structures[j]+'_structure','structure',structures[j],parts.at(-1),parts.slice(0,-1));
 for(const [name,ids,armour,rating] of s.thrusters){const section=name.split('_')[0];track(name,'thruster',section,armour,ids,{iconValue:rating,thrustSection:section});}
 for(const [name,ids,armour,rating,power] of s.central){const kind=name==='sensors'?'sensor':name==='jump_aft'?'jump-engine':name;track(name,kind,name==='jump_aft'?'aft':'primary',armour,ids,{...(rating==null?{}:{iconValue:rating}),...(power==null?{}:{powerRequired:power})});}
 for(const [j,[ids,w,section,armour,start,end,seq,rawA,rawB]] of s.weapons.entries()){
  assert.ok((distance(start,rawA)<=9&&distance(end,rawB)<=9)||(distance(end,rawA)<=9&&distance(start,rawB)<=9),id+' arc '+(j+1));
  const mountNumber=j+1,name='weapon_'+mountNumber,system=track(name,'weapon',section,armour,ids,{weaponCardId:w,mountNumber});
  weaponMounts.push({id:name,mountNumber,weaponId:w,section,armour,damageBoxes:system.boxes,arc:{start,end,coverageDegrees:(end-start+360)%360,verified:true,source:'Original Showdowns-5 p1 shaded seven-hex sector, vector path '+seq+'; measured boundary bearings '+rawA+' / '+rawB+' degrees; shaded sweep visually checked'}});
 }
 const ordinaryShuttles=s.shuttles.map((n,j)=>cells([n]).map((rect,k)=>({id:'shuttle-'+(j+1)+':'+(k+1),rect})));
 assert.equal(used.size,groups.size);assert.equal(systems.reduce((n,x)=>n+x.boxes,0),h.shipBoxes);assert.equal(systems.length,[36,29,25][i]);assert.equal(ordinaryShuttles.flat().length,h.shuttleBoxes);
 const counts={};for(const m of weaponMounts)counts[m.weaponId]=(counts[m.weaponId]||0)+1;assert.deepEqual(counts,h.weaponCounts);
 const hitCharts={forward:s.forward,port:s.side,starboard:s.side,aft:s.aft,primary:s.primary};
 const hitLocationOverrides={};
 for(const [section,chart] of Object.entries(hitCharts)){
  hitLocationOverrides[section]={};for(const [lo,hi,token] of chart){if(token==='primary')continue;
   let choices=systems.filter(x=>x.section===section&&(x.id===token||x.weaponCardId===token||token==='side_structure'&&x.kind==='structure'||['retro_thrust','side_thrust','main_thrust'].includes(token)&&x.kind==='thruster'||token==='jump_drive'&&x.kind==='jump-engine')).map(x=>x.id);
   assert.ok(choices.length,id+' '+section+' '+token);hitLocationOverrides[section][token]=choices;
  }
 }
 const record={schemaVersion:2,id,name:h.name,faction:h.faction,class:'capital',dataRevision:1,source:{...h.source,classification:'official-aog'},selectable:false,automaticCombatReady:false,serviceYear:h.serviceYear,servicePeriod:{start:h.serviceYear,end:null},variantOf:h.variantOf,deployment:'Common',combatPoints:h.combatPoints,rammingFactor:s.ram,jumpDelay:20,initiativeBonus:0,extraPower:0,sensorStrength:8,engineEfficiency:{power:3,thrust:1},accelerationCost:s.accel,pivotCost:[s.pivot,s.pivot],rollCost:[s.roll,s.roll],turnCost:Array.from({length:12},(_,j)=>j+1),turnDelay:Array.from({length:12},(_,j)=>Math.ceil((j+1)*s.delay[0]/s.delay[1])),turnCostRatio:{numerator:1,denominator:1},turnDelayRatio:{numerator:s.delay[0],denominator:s.delay[1]},defence:{forward:s.defence[0],aft:s.defence[0],port:s.defence[1],starboard:s.defence[1]},shuttles:h.shuttles,hangarRate:h.hangarRateCandidate,hangar:{fighters:h.fighters,shuttles:h.shuttles,shuttleThrust:4,shuttleArmour:0,shuttleDamageBoxes:10,shuttleDefence:[8,10],bays:[{systemId:'hangar',section:'primary',capacity:h.fighters+h.shuttles,launchRate:h.hangarRateCandidate,fighters:h.fighters,shuttles:h.shuttles}]},fighterComplement:[],weapons:Object.entries(h.weaponCounts).map(([id,mounts])=>({id,mounts})),weaponMounts,scs:{sections:['forward','port','starboard','primary','aft'],systems},hitCharts,hitLocationOverrides,smallCraftDamageTracks:{ordinaryShuttles},damageDiagram:{status:'source-vector-geometry-reviewed',verifiedIndividualBoxes:true,verifiedArmour:true,totalBoxes:h.shipBoxes,smallCraftBoxes:h.shuttleBoxes,sourceSha256:h.source.sha256},scsImage:'/images/'+id+'-v1-schematic.svg',traits:h.traitsPrinted,modelDeferred:true,...(h.limitedDeploymentFamily?{limitedDeploymentFamily:h.limitedDeploymentFamily,limitedDeploymentPercent:h.limitedDeploymentPercent}:{}),specialNotes:[...(h.limitedDeploymentPercent?['Limited Deployment (33%).']:[]),'Unreliable Ship: '+h.traitsPrinted.join(', ')+'.',...(i===1?['Editorial correction: speed 3 turn cost 3, consistent with printed formula.']:i===2?['Editorial correction: sensor hits 11–12; original hangar rating 1 retained.']:[])]};
 const target=join(out,id);mkdirSync(target,{recursive:true});writeFileSync(join(target,'ship.json'),JSON.stringify(record,null,2)+'\n');
 for(const [suffix,key] of [['-live.svg','liveSha256'],['-v1-schematic.svg','staticSha256']]){const path=join(dir,id+suffix);assert.equal(sha(path),p[key]);copyFileSync(path,join(target,id+suffix));}
 console.log('PASS physical source partition',id,systems.length,h.shipBoxes,ordinaryShuttles.flat().length,weaponMounts.length);
}
