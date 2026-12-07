// Assemble non-executable review candidates from the preparation pass.
// The existing reviewed importer is the only registration path.
import {readFileSync,writeFileSync,existsSync,realpathSync} from 'node:fs';
import {resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {validateShipSchema,SHIP_SCHEMA} from './ship-import-schema.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';

const list=x=>Array.isArray(x)?x:[];
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const integer=(x,min=0)=>Number.isSafeInteger(x)&&x>=min;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const directions=['forward','aft','port','starboard'];
const sections=['forward','port','starboard','aft','primary'];
const fieldKeys=new Set(['class','serviceYear','combatPoints','rammingFactor','jumpDelay','initiativeBonus','extraPower','sensorStrength','engineEfficiency','accelerationCost','pivotCost','rollCost','turnCost','turnDelay','turnCostRatio','turnDelayRatio','defence.forward','defence.aft','defence.port','defence.starboard','shieldedDefence.forward','shieldedDefence.aft','shieldedDefence.port','shieldedDefence.starboard','hangar.fighters','hangar.shuttles','hangar.flyers']);
const knownKinds=new Set(['weapon','thruster','structure','command','sensor','engine','reactor','hangar','jump-engine','shield','jammer','tractor','self-repair','passengers','quarters','cargo','grappling-claw','control','drive']);
const valueAt=(o,path)=>path.split('.').reduce((a,k)=>object(a)&&Object.hasOwn(a,k)?a[k]:undefined,o);
function set(o,path,value){const keys=path.split('.');for(const k of keys.slice(0,-1))o=o[k]??=( {} );o[keys.at(-1)]=structuredClone(value);}
const rectOK=(r,w=612,h=792)=>Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r[0]>=0&&r[1]>=0&&r[2]<=w&&r[3]<=h&&r[2]>r[0]&&r[3]>r[1];
const rectKey=r=>r.map(n=>Math.round(n*1000)/1000).join(',');
const sameCells=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const sortedKeys=a=>list(a).filter(r=>rectOK(r)).map(rectKey).sort();
const usableArc=a=>object(a)&&[a.start,a.end,a.coverageDegrees].every(Number.isFinite)&&a.start>=0&&a.start<360&&a.end>=0&&a.end<360&&a.coverageDegrees>0&&a.coverageDegrees<=360&&((a.end-a.start+360)%360)===(a.coverageDegrees%360);
const completeChart=c=>['positioned-text','sequential-text'].includes(c?.method)&&list(c.rows).length>0&&c.rows.every((r,i)=>Array.isArray(r)&&r.length===3&&integer(r[0],1)&&integer(r[1],r[0])&&r[1]<=20&&r[0]===(i?c.rows[i-1][1]+1:1)&&typeof r[2]==='string'&&r[2].trim())&&c.rows.at(-1)[1]===20;
function reviewList(){
 const items=[],seen=new Set();
 return {items,add(code,path,message){const k=code+'|'+path+'|'+message;if(!seen.has(k)){seen.add(k);items.push({code,path,message});}}};
}
function boxRows(cells){
 const sorted=[...cells].sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 const rows=[];
 for(const r of sorted){const last=rows.at(-1);if(last&&Math.abs(last.y-r[1])<=.15)last.count++;else rows.push({y:r[1],count:1});}
 return {sorted,rows:rows.map(r=>r.count)};
}
function sourceIdentity(source){const out={};for(const k of ['sha256','page','archiveMember','revision','publication'])if(source?.[k]!==undefined)out[k]=structuredClone(source[k]);return out;}
function printedIdentity(items){
 const titles=list(items).filter(t=>typeof t.text==='string'&&Array.isArray(t.rect)&&t.rect.length===4&&t.rect.every(Number.isFinite)&&t.rect[1]>=10&&t.rect[1]<85&&t.rect[3]-t.rect[1]>=17&&t.rect[2]-t.rect[0]>=80&&/[A-Za-z]/.test(t.text)&&!/\b(?:Version|Counter|Refit|Variant|Name:|Flight Level Combat|WEAPON DATA|SPECIAL NOTES|COMBAT STATS|MANEUVERING)\b/i.test(t.text.trim()));
 const revisions=list(items).filter(t=>/^Version\s+\d+\s*:/i.test(t.text??''));
 return {title:titles.length===1?titles[0]:null,titleCandidates:titles,revision:new Set(revisions.map(t=>t.text.trim())).size===1?revisions[0]:null};
}
const envelope=(kind,source,blockers)=>({formatVersion:1,kind,status:'review-required',source:sourceIdentity(source),selectable:false,automaticCombatReady:false,registrationAllowed:false,blockers});
function mergeDerived(candidate,path,value,review){
 const prior=valueAt(candidate,path);
 if(prior===undefined)set(candidate,path,value);
 else if(!isDeepStrictEqual(prior,value)){review.add('conflicting-values',path,'Printed field and component-derived value disagree');const keys=path.split('.');let target=candidate;for(const k of keys.slice(0,-1))target=target[k];delete target[keys.at(-1)];}
}
export function assembleShip(draft,{catalog=WEAPON_CATALOG}={}){
 const review=reviewList(),add=review.add.bind(review),source=sourceIdentity(draft.record?.source);
 const record={schemaVersion:2,source,selectable:false,automaticCombatReady:false},identity=printedIdentity(draft.positionedText);
 if(identity.title)record.name=identity.title.text.trim();
 if(!source.revision&&identity.revision)source.revision=identity.revision.text.trim();
 if(source.revision&&identity.revision&&source.revision!==identity.revision.text.trim()){add('identity-conflict','source.revision','Conflicting printed revision evidence');delete source.revision;}
 add('source-review','source','Independent comparison of the original PDF, all data, both SVGs and rules is mandatory; no review receipt is generated.');
 add('identity','ship','Assign final stable hull/system IDs, printed name, faction, publication, data revision and artwork filenames during source review.');
 for(const [k,e] of Object.entries(draft.fieldEvidence??{})){
  if(!fieldKeys.has(k)||!object(e)||!Object.hasOwn(e,'value')||e.value===undefined||e.printed===undefined){add('field-evidence',k,'Field is outside the recognised extraction contract or has no printed evidence');continue;}
  if(!isDeepStrictEqual(valueAt(draft.record,k),e.value)){add('conflicting-values',k,'Partial record differs from printed field evidence');continue;}
  set(record,k,e.value);
 }
 const groups=list(draft.systemCandidates),ids=new Set(),owners=new Map(),sysById=new Map(),systems=[],unresolved=[];
 const cellCounts=new Map(),idCounts=new Map();
 for(const g of groups){idCounts.set(g.candidateId,(idCounts.get(g.candidateId)??0)+1);for(const r of list(g.cells).filter(r=>rectOK(r))){const k=rectKey(r);cellCounts.set(k,(cellCounts.get(k)??0)+1);}}
 for(const t of list(draft.smallCraftTrackCandidates))for(const r of list(t.cells).filter(r=>rectOK(r))){const k=rectKey(r);cellCounts.set(k,(cellCounts.get(k)??0)+1);}
 let completeSystems=0;
 // Account for every recovered cell, including groups whose kind is unknown.
 for(const g of groups){
  const id=g.candidateId;
  if(typeof id!=='string'||!/^grid-[1-9]\d*$/.test(id)||ids.has(id)||idCounts.get(id)!==1){add('duplicate-component-id','scs.systems','Invalid or repeated provisional component ID');continue;}
  ids.add(id);
  for(const r of list(g.cells)){
   if(!rectOK(r)){add('invalid-geometry',id,'Invalid damage rectangle');continue;}
   const k=rectKey(r);if(owners.has(k))add('duplicate-cell',id,'Damage cell also belongs to '+owners.get(k));else owners.set(k,id);
  }
  const c=g.componentIdentification,s=g.sectionIdentification,n=c?.numericEvidence?.values??{};
  if(!knownKinds.has(c?.kind)||!list(g.cells).length||!list(g.cells).every(r=>rectOK(r)&&cellCounts.get(rectKey(r))===1)){
   unresolved.push(id);add('component-unresolved',id,'Component identity or damage geometry is unresolved');continue;
  }
  const section=s?.sectionCandidate;
  const {sorted,rows}=boxRows(g.cells),sys={id,kind:c.kind,verified:false,boxes:sorted.length,rows,damageBoxes:sorted.map((rect,i)=>({id:id+':'+(i+1),rect}))};
  if(sections.includes(section)&&s.candidateId===id)sys.section=section;else add('section-unresolved',id+'.section','No unique source-backed section assignment');
  if(integer(n.armour?.value))sys.armour=n.armour.value;else add('armour-unresolved',id+'.armour','Missing or ambiguous armour circle');
  if(integer(n.iconValue?.value))sys.iconValue=n.iconValue.value;
  if(integer(n.powerRequired?.value)&&c.kind!=='weapon')sys.powerRequired=n.powerRequired.value;
  for(const issue of list(c.numericEvidence?.unresolved))add('numeric-unresolved',id+'.'+issue.field,issue.reason??'Unresolved printed numerical value');
  if(['thruster','engine','sensor','hangar'].includes(c.kind)&&!integer(sys.iconValue))add('rating-unresolved',id+'.iconValue','Printed rating is missing');
  if(c.kind==='thruster')add('thrust-direction-review',id,'Physical thrust direction must be reviewed independently of damage section');
  if(!['weapon','thruster','structure','command','sensor','engine','reactor','hangar','jump-engine'].includes(c.kind))add('special-system-review',id,'Specialised system needs its source-specific configuration and rules');
  if(sys.section!==undefined&&sys.armour!==undefined&&!list(c.numericEvidence?.unresolved).length&&(!['thruster','engine','sensor','hangar'].includes(c.kind)||integer(sys.iconValue)))completeSystems++;
  systems.push(sys);sysById.set(id,sys);
 }
 record.scs={source:{...source},sections:sections.filter(s=>systems.some(x=>x.section===s)),systems};
 if(!systems.length)add('component-unresolved','scs.systems','No identified physical systems');
 // A single sensor/hangar rating is a candidate aggregate only if all groups
 // have been identified; an unknown group might be an additional installation.
 for(const [kind,path] of [['sensor','sensorStrength'],['hangar','hangarRate']]){
  const matches=systems.filter(s=>s.kind===kind);
  if(matches.length===1&&integer(matches[0].iconValue)&&systems.length===groups.length)mergeDerived(record,path,matches[0].iconValue,review);
  else if(matches.length||kind==='sensor')add('aggregate-review',path,'Confirm all installations and their printed aggregate rating');
 }
 if(integer(record.hangar?.shuttles))record.shuttles=record.hangar.shuttles;
 if(record.hangar?.fighters===0)record.fighterComplement=[];
 const mounts=[],counts=new Map(),mountIds=new Set(),mountNumbers=new Set();
 const numberCounts=new Map(),mountIdCounts=new Map();
 for(const m of list(draft.weaponMountCandidates)){mountIdCounts.set(m.componentCandidateId,(mountIdCounts.get(m.componentCandidateId)??0)+1);if(integer(m.mountNumber,1))numberCounts.set(m.mountNumber,(numberCounts.get(m.mountNumber)??0)+1);}
 for(const m of list(draft.weaponMountCandidates)){
  const id=m.componentCandidateId,sys=sysById.get(id),card=m.weaponCardCandidate,weapon=card?.registeredId?catalog[card.registeredId]:undefined;
  if(!sys||sys.kind!=='weapon'||mountIds.has(id)||mountIdCounts.get(id)!==1||!list(m.cells).every(r=>rectOK(r))||!sameCells(sortedKeys(m.cells),sortedKeys(sys.damageBoxes.map(b=>b.rect)))){
   add('mount-geometry',id??'weaponMounts','Mount does not uniquely match its physical weapon system');continue;
  }
  mountIds.add(id);
  if(!integer(m.mountNumber,1)||numberCounts.get(m.mountNumber)!==1||mountNumbers.has(m.mountNumber)){
   add('mount-number',id,'Missing or duplicate printed mount number');continue;
  }
  mountNumbers.add(m.mountNumber);
  if(!weapon?.firingOptions?.length||card.status!=='candidate'||list(card.differences).length){
   add('weapon-card',id,'Printed weapon card is unresolved or differs from executable catalogue');continue;
  }
  const printedPower=groups.find(g=>g.candidateId===id)?.componentIdentification?.numericEvidence?.values?.powerRequired?.value;
  if(!integer(printedPower)||printedPower!==weapon.powerRequired){
   add('weapon-power',id,'Printed power diamond must match the weapon catalogue');continue;
  }
  if(!usableArc(m.arcCandidate)||sys.section!==m.sectionCandidate||!sys.section||!integer(sys.armour)){
   add('mount-incomplete',id,'Arc, section or armour is unresolved or inconsistent');continue;
  }
  if(list(m.reviewRequired).length){add('mount-incomplete',id,'Earlier mount review remains outstanding');continue;}
  sys.weaponCardId=card.registeredId;sys.mountNumber=m.mountNumber;
  const a=m.arcCandidate;
  mounts.push({id,mountNumber:m.mountNumber,weaponId:card.registeredId,section:sys.section,armour:sys.armour,damageBoxes:sys.boxes,arc:{verified:false,start:a.start,end:a.end,coverageDegrees:a.coverageDegrees,source:a.method??'Printed vector arc candidate'}});
  counts.set(card.registeredId,(counts.get(card.registeredId)??0)+1);
 }
 for(const s of systems.filter(s=>s.kind==='weapon'))if(!mounts.some(m=>m.id===s.id))add('weapon-unresolved',s.id,'Physical weapon is not yet linked to a complete mount candidate');
 record.weaponMounts=mounts;record.weapons=[...counts].sort(([a],[b])=>a.localeCompare(b)).map(([id,mounts])=>({id,mounts}));
 // Candidate chart tokens refer to actual provisional IDs, not guessed
 // runtime damage labels. Publish a complete chart only when every row maps.
 const charts={},overrides={},chartRows=[],links=list(draft.structuralSectionEvidence?.hitLocationCandidates);
 for(const [name,chart] of Object.entries(draft.printedHitCharts??{})){
  const targets=name==='side'?['port','starboard']:[name];
  if(!completeChart(chart)||targets.some(t=>!sections.includes(t))){
   add('chart-incomplete','hitCharts.'+name,'Printed chart is incomplete, ambiguous or uses an unsupported section');continue;
  }
  for(const target of targets){
   // Never overwrite a separately printed side chart.
   if((name==='side'&&Object.hasOwn(draft.printedHitCharts,target))||Object.hasOwn(charts,target)){add('chart-conflict','hitCharts.'+target,'Multiple charts claim the same section');continue;}
   const mapped=[],mapping={};let ok=true;
   for(const [lo,hi,label] of chart.rows){
    const matches=links.filter(l=>l.chart===name&&isDeepStrictEqual(l.rolls,[lo,hi])&&l.label===label);
    const l=matches.length===1?matches[0]:null;
    let token=null,linked=[];
    if(l?.redirectCandidate==='primary'&&/^primary hits?$/i.test(label.trim())&&target!=='primary'&&completeChart(draft.printedHitCharts.primary))token='primary';
    else if(l?.status==='candidate'){
     linked=list(l.candidateIdsBySection?.[target]);
     if(linked.length&&new Set(linked).size===linked.length&&linked.every(id=>sysById.get(id)?.section===target)&&!list(l.unresolvedCandidateIds).length&&!list(l.competingLabels).length){
      token='candidate_'+target+'_'+lo+'_'+hi;mapping[token]=linked;
     }
    }
    chartRows.push({chart:name,section:target,rolls:[lo,hi],printedLabel:label,token,candidateIds:linked});
    if(token)mapped.push([lo,hi,token]);else{ok=false;add('hit-location-unresolved','hitCharts.'+target+'.'+lo+'-'+hi,'Printed hit row has no unique physical-system mapping');}
   }
   if(ok){charts[target]=mapped;if(Object.keys(mapping).length)overrides[target]=mapping;}
  }
 }
 record.hitCharts=charts;if(Object.keys(overrides).length)record.hitLocationOverrides=overrides;
 if(!Object.keys(charts).length)add('chart-incomplete','hitCharts','No complete linked hit chart');
 add('hit-location-review','hitCharts','Provisional chart tokens and system IDs require source and runtime mapping review.');
 const shuttleTracks=[];
 for(const t of list(draft.smallCraftTrackCandidates)){
  if(t.kind!=='shuttle'||!list(t.cells).length||!list(t.cells).every(r=>rectOK(r)&&cellCounts.get(rectKey(r))===1)){
   add('small-craft-unresolved','smallCraftDamageTracks','Unidentified small-craft track');continue;
  }
  const id='shuttle-'+(shuttleTracks.length+1);
  for(const r of t.cells){const k=rectKey(r);if(owners.has(k))add('duplicate-cell',id,'Small-craft cell also belongs to '+owners.get(k));else owners.set(k,id);}
  shuttleTracks.push(boxRows(t.cells).sorted.map((rect,i)=>({id:id+':'+(i+1),rect})));
 }
 if(shuttleTracks.length){
  if(record.shuttles===shuttleTracks.length)record.smallCraftDamageTracks={ordinaryShuttles:shuttleTracks};
  else add('small-craft-count','smallCraftDamageTracks','Printed shuttle complement does not match recovered tracks; no active complement inferred');
 }
 if(record.shuttles>0&&record.shuttles!==shuttleTracks.length)add('small-craft-count','shuttles','Not all printed shuttle tracks are recovered');
 // Do not set verifiedIndividualBoxes, verifiedArmour, or final sheet totals.
 record.damageDiagram={status:'candidate-only',verifiedIndividualBoxes:false,verifiedArmour:false,sourceSha256:source.sha256};
 const candidateBoxes=systems.reduce((n,s)=>n+s.boxes,0);
 if(candidateBoxes>0)record.damageDiagram.totalBoxes=candidateBoxes;
 if(draft.historicalRefitEvidence?.reviewRequired)add('historical-review','source','Historical alternatives or conditional notes must be reviewed as independent configurations');
 if(draft.historicalRefitEvidence?.baseIsolationComplete===false)add('historical-isolation','source','Unbounded alternate configuration may contaminate the base evidence');
 if(list(draft.refitAndRuleEvidence).length)add('rule-review','source','Review printed special rules and deployment notes against supported mechanics');
 add('complement-review','hangar','Confirm printed complement, independent bays, small-craft capabilities and explicit absences.');
 const schema=validateShipSchema(record);
 for(const i of schema.issues)add('schema',i.path,i.message);
 const missingRequired=SHIP_SCHEMA.required.filter(k=>!Object.hasOwn(record,k));
 return {...envelope('ship',source,review.items),candidate:record,identityEvidence:identity,missingRequired,chartRows,unresolvedComponentIds:unresolved,sourceReviewItems:list(draft.reviewRequired),
  coverage:{groups:groups.length,identifiedSystems:systems.length,systemsWithCoreEvidence:completeSystems,unresolvedGroups:unresolved.length,physicalDamageCells:candidateBoxes,weaponCandidates:list(draft.weaponMountCandidates).length,assembledMounts:mounts.length,linkedCharts:Object.keys(charts).length,shuttleTracks:shuttleTracks.length},
  schemaValidation:{valid:schema.valid,issues:schema.issues}};
}
export function assembleFighter(draft){
 const review=reviewList(),add=review.add.bind(review),e=draft.fighterEvidence??{},source=draft.source,record={selectable:false,automaticCombatReady:false,source:sourceIdentity(source)};
 add('source-review','source','Independent original source and fighter rules review is mandatory; no fighter registration is performed.');
 const identity=printedIdentity(e.positionedText);
 if(identity.title)record.name=identity.title.text.trim();
 if(!record.source.revision&&identity.revision)record.source.revision=identity.revision.text.trim();
 add('identity','fighter','Confirm printed identity, faction, revision, class and dedicated fighter catalogue integration.');
 const keys=['class','serviceYear','serviceEra','combatPoints','rammingFactor','jinkingLimit','freeThrust','offensiveBonus','initiativeBonus','accelerationCost','decelerationCost','pivotCost','rollCost','turnCostPrinted','turnDelayPrinted',...directions.map(d=>'defence.'+d)];
 for(const k of keys){const field=e.fieldEvidence?.[k];if(field?.printed!==undefined&&Object.hasOwn(field,'value')&&!Object.hasOwn(e.conflictingFields??{},k))set(record,k,field.value);}
 for(const k of ['class','combatPoints','rammingFactor','jinkingLimit','freeThrust','offensiveBonus','initiativeBonus','accelerationCost','decelerationCost','pivotCost','rollCost','turnCostPrinted','turnDelayPrinted',...directions.map(d=>'defence.'+d)])if(valueAt(record,k)===undefined)add('fighter-field-unresolved',k,'Missing or conflicting printed fighter value');
 if(record.serviceYear===undefined&&record.serviceEra===undefined)add('fighter-field-unresolved','serviceYear','No unique printed year or era');
 const armours=list(e.armourCandidates);
 if(armours.length===1)for(const d of directions){const a=armours[0].values?.[d];if(integer(a?.value))set(record,'armour.'+d,a.value);}
 for(const d of directions)if(record.armour?.[d]===undefined)add('fighter-armour','armour.'+d,'Directional armour is unresolved');
 const tracks=list(e.fighterTracks),flights=list(e.printedFlights),coverage=e.trackCoverage??{},seen=new Set(),craftIds=new Set();
 const layout=list(draft.layout?.rect),w=layout.length===4?layout[2]:612,h=layout.length===4?layout[3]:792;
 let valid=tracks.length>0;
 for(const t of tracks){
  const id=String(t.flight)+':'+t.fighter;
  if(!integer(t.fighter,1)||craftIds.has(id)||!list(t.damageCells).length)valid=false;craftIds.add(id);
  for(const r of [...list(t.damageCells),t.dropoutCell,t.destroyedCell]){if(!rectOK(r,w,h)){valid=false;continue;}const k=rectKey(r);if(seen.has(k))valid=false;seen.add(k);}
 }
 const full=valid&&coverage.printedCraftLabels===tracks.length&&coverage.unmatchedDropoutLabels===0&&!list(coverage.unassignedLabels).length;
 const sizes=new Set(tracks.map(t=>list(t.damageCells).length));
 if(full&&sizes.size===1)record.structureBoxes=[...sizes][0];else add('fighter-tracks','structureBoxes','Track count, geometry or per-craft damage count remains unresolved');
 const flightSizes=new Set(flights.map(f=>list(f.fighters).length));
 const exactFlights=flights.every(f=>integer(f.number,1)&&f.complete&&isDeepStrictEqual([...list(f.fighters)].sort((a,b)=>a-b),tracks.filter(t=>t.flight===f.number).map(t=>t.fighter).sort((a,b)=>a-b)));
 if(full&&flights.length&&new Set(flights.map(f=>f.number)).size===flights.length&&exactFlights&&flightSizes.size===1&&flights.reduce((n,f)=>n+f.fighters.length,0)===tracks.length&&tracks.every(t=>t.flight!==null)){
  record.fighterCount=[...flightSizes][0];record.flightsPerPrintedSheet=flights.length;
  if(integer(record.combatPoints,1))record.fullFlightCombatPoints=record.fighterCount*record.combatPoints;
 }else add('fighter-flight-size','fighterCount','Flight size is not established by complete printed flight labels; individual craft require review');
 const cards=list(e.weaponCardCandidates),arcs=list(e.fighterArcDiagrams);
 if(!cards.length)add('fighter-weapon','weapons','No readable printed weapon card');
 if(!arcs.length||cards.some(c=>!integer(c.arcDiagramCandidateIndex)||c.arcDiagramCandidateIndex>=arcs.length))add('fighter-arc','weapons','Weapon-to-hex-mask association requires review');
 add('fighter-weapon-review','weapons','Map printed weapon cards, linked guns, ammunition and alternative modes to executable fighter rules; no ship arc is substituted.');
 if(e.flightLevelCombatProhibited===true)record.flightLevelCombatProhibited=true;
 else if(list(e.flightLevelCombat).length)record.flightLevelCombat=e.flightLevelCombat;
 else add('fighter-flight-combat','flightLevelCombat','Printed flight-level combat table is missing');
 add('fighter-rules-review','fighter','Review turn ratios, class/era, special rules and any alternate defences before catalogue registration.');
 return {...envelope('fighter',source,review.items),candidate:record,identityEvidence:identity,tracks,printedFlights:flights,weaponCardCandidates:cards,fighterArcDiagrams:arcs,registeredIds:list(draft.registeredIds),sourceReviewItems:list(draft.reviewRequired),
  coverage:{tracks:tracks.length,damageCells:tracks.reduce((n,t)=>n+list(t.damageCells).length,0),printedFlights:flights.length,fields:Object.keys(e.fieldEvidence??{}).length,armourValues:directions.filter(d=>record.armour?.[d]!==undefined).length,weaponCards:cards.length,arcDiagrams:arcs.length}};
}
export function assembleRefits(history,source,{registeredIds=[],baseCandidate=null}={}){
 const panels=list(history?.panels),tables=list(history?.ratingTables),notes=list(history?.conditionalServiceNotes),configs=[];
 const ratingEvidence=year=>tables.flatMap(t=>list(t.rows).filter(r=>Object.hasOwn(r.valuesByYear??{},String(year))).map(r=>({label:r.label,kind:r.kind,evidence:r.valuesByYear[String(year)],tableRect:t.rect})));
 const base={registeredIds,baseCandidate};
 for(const [i,p] of panels.entries()){
  const review=reviewList();review.add('historical-review','configuration','Review the complete resulting hull, all replacements and new hit charts; no base statistics are inherited automatically.');
  if(!p.bounded)review.add('historical-isolation','configuration','Alternate geometry lacks a reliable boundary');
  for(const y of list(p.includesYears))if(!integer(p.year,1)||!integer(y,1)||y>=p.year||panels.filter(q=>q.year===y).length!==1)review.add('refit-dependency','includesYears','No unique earlier panel for '+y);
  configs.push({...envelope('historical-configuration',source,review.items),candidateId:'refit-panel-'+(i+1),base,title:p.title,printedYear:p.year,pointValue:p.pointValue,printedServiceYear:p.serviceYear,
   includesYears:list(p.includesYears),dependencyCandidates:list(p.includesYears).map(y=>({year:y,candidateIds:panels.flatMap((q,j)=>q.year===y?['refit-panel-'+(j+1)]:[])})),
   instructions:list(p.instructions),alternateCells:list(p.alternateCells),componentCandidates:list(p.componentCandidates),weaponMountCandidates:list(p.weaponMountCandidates),arcCandidates:list(p.arcCandidates),unresolvedCells:list(p.unresolvedCells),matchingYearRatingEvidence:p.year==null?[]:ratingEvidence(p.year),panelEvidence:p});
 }
 const years=[...new Set(tables.flatMap(t=>list(t.years)))].filter(y=>integer(y,1)).sort((a,b)=>a-b);
 // Year columns without a unique equipment panel are independent rating evidence,
 // not a claim that another service-period variant exists.
 for(const y of years)if(panels.filter(p=>p.year===y).length!==1){
  configs.push({...envelope('historical-rating-column',source,[{code:'historical-review',path:'configuration',message:'Resolve the year column against the printed base and equipment changes; it is not an approved separate variant.'}]),candidateId:'rating-year-'+y,base,printedYear:y,ratingEvidence:ratingEvidence(y)});
 }
 return {formatVersion:1,status:'review-required',source:sourceIdentity(source),registrationAllowed:false,base,configurations:configs,conditionalServiceNotes:notes,markedCells:list(history?.markedCells),otherRefitEvidence:list(history?.otherRefitEvidence),baseIsolationComplete:history?.baseIsolationComplete,reviewRequired:['Resolve printed years, dependencies and alternative geometry; do not infer inclusive service periods or automatically copy base data.']};
}
function readJson(path){return JSON.parse(readFileSync(path,'utf8'));}
function insideRoot(root,path){const actual=realpathSync(path),r=relative(root,actual);if(r==='..'||r.startsWith('..'+sep)||resolve(root,r)!==actual)throw Error('Preparation path escapes output root: '+path);return actual;}
function writeCandidate(path,data){
 const bytes=Buffer.from(JSON.stringify(data,null,2)+'\n');
 if(existsSync(path)){if(!readFileSync(path).equals(bytes))throw Error('Refusing to overwrite existing candidate: '+path);return;}
 writeFileSync(path,bytes,{flag:'wx'});
}
function artifact(folder,name,root){
 const path=resolve(folder,name);
 if(!existsSync(path))return null;
 const bytes=readFileSync(insideRoot(root,path));return {file:name,sha256:hash(bytes),bytes:bytes.length};
}
function artwork(folder,root,review,requireLive){
 const a={};
 for(const name of ['draft-schematic.svg','draft-live.svg','review-overlay.png']){
  const item=artifact(folder,name,root);
  if(item){
   a[name]=item;
   if(name.endsWith('.svg')){
    const svg=readFileSync(insideRoot(root,resolve(folder,name)),'utf8');
    if(!/<svg(?:\s|>)/i.test(svg)||!svg.includes('viewBox'))review.push({code:'artwork-invalid',path:name,message:'SVG root or viewBox is missing'});
    if(requireLive&&!/viewBox=["']0(?:\.0+)? 0(?:\.0+)? 612(?:\.0+)? 792(?:\.0+)?["']/.test(svg))review.push({code:'artwork-layout',path:name,message:'Ship SVG does not have standard source coordinates'});
    if(name==='draft-live.svg'&&!/<text(?:\s|>)/.test(svg))review.push({code:'artwork-editable',path:name,message:'Editable source text missing'});
   }
  }else if(name==='draft-schematic.svg'||(requireLive&&name==='draft-live.svg'))review.push({code:'artwork-missing',path:name,message:'Required source artwork is not available'});
 }
 return a;
}
export function assemblePreparedBundles(directory,{catalog=WEAPON_CATALOG}={}){
 const root=realpathSync(directory),preparation=readJson(insideRoot(root,resolve(root,'preparation-report.json')));
 if(preparation.status!=='drafts-only')throw Error('Expected a drafts-only preparation report');
 const result={formatVersion:1,status:'review-required',registrationAllowed:false,shipCandidates:[],fighterCandidates:[],historicalCandidates:[],layoutReview:[],errors:[],preparationErrors:list(preparation.errors)};
 const sourceCache=new Map();
 function sourceFolder(row){
  if(typeof row.sha256!=='string'||!/^[0-9a-f]{64}$/.test(row.sha256))throw Error('Invalid source digest');
  const folder=insideRoot(root,resolve(root,row.sha256));
  if(!sourceCache.has(row.sha256)){
   const source=readFileSync(insideRoot(root,resolve(folder,'source.pdf')));
   if(source.subarray(0,5).toString()!=='%PDF-'||hash(source)!==row.sha256)throw Error('Original source.pdf differs from preparation digest');
   sourceCache.set(row.sha256,{file:'source.pdf',sha256:row.sha256,bytes:source.length});
  }
  return folder;
 }
 function readDraft(folder,name){const file=insideRoot(root,resolve(folder,name));const bytes=readFileSync(file);return {draft:JSON.parse(bytes.toString('utf8')),evidence:{file:name,sha256:hash(bytes),bytes:bytes.length}};}
 function sourceCheck(source,row,page){if(source?.sha256!==row.sha256||source.page!==page)throw Error('Draft source digest or page differs from preparation report');}
 function append(row,kind,fn){try{fn();}catch(e){result.errors.push({kind,file:row.file,sha256:row.sha256,page:row.page,reason:e.message});}}
 for(const row of list(preparation.drafts))append(row,'ship',()=>{
  const folder=sourceFolder(row),{draft,evidence}=readDraft(folder,'ship-draft.json');sourceCheck(draft.record?.source,row,1);
  if(draft.status!=='unreviewed-draft'||draft.record.selectable!==false||draft.record.automaticCombatReady!==false)throw Error('Expected a disabled unreviewed ship draft');
  const candidate=assembleShip(draft,{catalog});candidate.artifacts={source:sourceCache.get(row.sha256),evidence,...artwork(folder,root,candidate.blockers,true)};
  if(draft.conversion?.status==='review')candidate.blockers.push({code:'artwork-conversion',path:'draft-live.svg',message:draft.conversion.reason??'Conversion requires review'});
  writeCandidate(resolve(folder,'bundle-candidate.json'),candidate);
  result.shipCandidates.push({file:row.file,sha256:row.sha256,path:row.sha256+'/bundle-candidate.json',blockers:candidate.blockers.length,missingRequired:candidate.missingRequired,coverage:candidate.coverage});
 });
 for(const row of list(preparation.fighterDrafts))append(row,'fighter',()=>{
  const parent=sourceFolder(row);if(!integer(row.page,1))throw Error('Invalid fighter page');
  const folder=insideRoot(root,resolve(parent,'fighter-page-'+row.page)),{draft,evidence}=readDraft(folder,'fighter-draft.json');sourceCheck(draft.source,row,row.page);
  if(draft.status!=='unreviewed-fighter-draft'||draft.selectable!==false||draft.automaticCombatReady!==false)throw Error('Expected a disabled fighter draft');
  const candidate=assembleFighter(draft);candidate.artifacts={source:{...sourceCache.get(row.sha256),file:'../source.pdf'},evidence,...artwork(folder,root,candidate.blockers,false)};
  writeCandidate(resolve(folder,'fighter-bundle-candidate.json'),candidate);
  result.fighterCandidates.push({file:row.file,sha256:row.sha256,page:row.page,path:row.sha256+'/fighter-page-'+row.page+'/fighter-bundle-candidate.json',blockers:candidate.blockers.length,coverage:candidate.coverage});
 });
 for(const row of list(preparation.historicalRefitReview))append(row,'historical',()=>{
  const folder=sourceFolder(row),registeredIds=list(row.registeredIds),name=registeredIds.length?'refit-review.json':'ship-draft.json',{draft,evidence}=readDraft(folder,name);
  const source=registeredIds.length?{sha256:draft.sha256,page:1,archiveMember:String(row.file??'').split(':').at(-1)}:draft.record?.source;
  sourceCheck(source,row,1);
  if(registeredIds.length&&(!isDeepStrictEqual(registeredIds,draft.registeredIds)||draft.status!=='refit-review'))throw Error('Registered historical evidence differs from preparation report');
  if(!registeredIds.length&&draft.status!=='unreviewed-draft')throw Error('Expected historical evidence from an unreviewed ship draft');
  const candidate=assembleRefits(draft.historicalRefitEvidence,source,{registeredIds,baseCandidate:registeredIds.length?null:'bundle-candidate.json'});
  candidate.artifacts={source:sourceCache.get(row.sha256),evidence};
  writeCandidate(resolve(folder,'refit-bundle-candidates.json'),candidate);
  result.historicalCandidates.push({file:row.file,sha256:row.sha256,path:row.sha256+'/refit-bundle-candidates.json',configurations:candidate.configurations.length,conditionalNotes:candidate.conditionalServiceNotes.length,markedCells:candidate.markedCells.length});
 });
 for(const row of list(preparation.layoutReview))append(row,'layout',()=>{
  const folder=sourceFolder(row),{draft,evidence}=readDraft(folder,'layout-review.json');
  if(draft.sha256!==row.sha256||draft.status!=='layout-review')throw Error('Layout review differs from preparation report');
  result.layoutReview.push({file:row.file,sha256:row.sha256,pages:list(draft.pages).length,evidence,reason:draft.reason,registrationAllowed:false});
 });
 result.totals={ships:result.shipCandidates.length,fighters:result.fighterCandidates.length,historicalSources:result.historicalCandidates.length,historicalConfigurations:result.historicalCandidates.reduce((n,r)=>n+r.configurations,0),layoutSources:result.layoutReview.length,registeredBaseSources:list(preparation.registered).length,registrationAllowed:0};
 writeCandidate(resolve(root,'bundle-assembly-report.json'),result);
 return result;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==3)throw Error('Usage: node scripts/assemble-scs-bundles.mjs PREPARED_DIRECTORY');const report=assemblePreparedBundles(process.argv[2]);console.log(JSON.stringify(report.totals,null,2));if(report.errors.length||report.preparationErrors.length){console.error(JSON.stringify({errors:report.errors,preparationErrors:report.preparationErrors}));process.exitCode=1;}}
 catch(e){console.error(e.message);process.exitCode=1;}
}
