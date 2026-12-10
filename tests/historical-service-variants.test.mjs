import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HISTORICAL_SOURCES,deriveSheets,deriveRecord} from '../scripts/derive-historical-sheets.mjs';
import {hullProfile,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {hullModel,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {bundleDifferences,verifySerializedRoundTrip} from '../scripts/audit-ship-bundles.mjs';
import {fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {createBattle} from '../shared/automated-battle.mjs';
import {enhancementCriticalModifier} from '../shared/ship-enhancement-rules.mjs';
import {rollSluggishInitiative} from '../shared/initiative-sequence.mjs';
// Historical artwork was subsequently rebuilt with the service period in the
// datacard and the applicable traits in the notes panel. Preserve the original
// geometry and every untouched glyph/text node; verify exactly the changed rows.
const tags=(svg,pattern)=>[...svg.matchAll(pattern)].map(m=>m[0]);
function difference(a,b){
 const counts=new Map();for(const x of b)counts.set(x,(counts.get(x)??0)+1);
 return a.filter(x=>{if(counts.get(x)>0){counts.set(x,counts.get(x)-1);return false;}return true;});
}
const liveNodes=svg=>tags(svg,/<text\b[^>]*>[\s\S]*?<\/text>/g);
const glyphNodes=svg=>tags(svg,/<use\b[^>]*\/>/g);
const liveValue=node=>node.match(/<tspan\b[^>]*>([^<]*)<\/tspan>/)?.[1];
const glyphValue=node=>node.match(/data-text="([^"]*)"/)?.[1];
const matrix=node=>node.match(/transform="matrix\(([^)]+)\)"/)?.[1].split(',').map(Number);
function assertReviewedArtwork(c,sourceStatic,sourceLive,actualStatic,actualLive,late){
 const period=late?String(c.to+1)+'+':c.from+'-'+c.to,label='Service: '+period;
 const removedRows=['In Service: '+c.from,c.conditional,...c.lines.map(x=>'   '+x)].sort();
 const notes=late?c.lines:c.slug==='accelerator-primus'?['None']:[];
 const addedRows=[label,...notes];
 const base=svg=>svg.replace(/(<svg\b[^>]*?) aria-label="[^"]*"/,'$1');
 const noLive=svg=>base(svg).replace(/<text\b[^>]*>[\s\S]*?<\/text>/g,'').replace(/\n+/g,'\n').trim();
 const noStatic=svg=>base(svg).replace(/<g aria-label="[^"]*">[\s\S]*?<\/g>/g,'').replace(/<use data-text="[^"]*"[^>]*\/>/g,'').replace(/\n+/g,'\n').trim();
 assert.ok(noLive(actualLive)===noLive(sourceLive),'Live non-text geometry must remain identical');
 assert.ok(noStatic(actualStatic)===noStatic(sourceStatic),'Static non-glyph geometry must remain identical');
 const originalLive=liveNodes(sourceLive),newLive=liveNodes(actualLive);
 const removedLive=difference(originalLive,newLive),addedLive=difference(newLive,originalLive);
 assert.deepEqual(removedLive.map(liveValue).sort(),removedRows);
 assert.deepEqual(addedLive.map(liveValue).sort(),addedRows.slice().sort());
 for(const node of addedLive){
  assert.match(node,/font-family="City"/);assert.match(node,/font-weight="500"/);
  const value=liveValue(node),span=node.match(/<tspan\b[^>]*>/)?.[0],xs=span.match(/\bx="([^"]+)"/)[1].split(' ').map(Number),y=Number(span.match(/\by="([^"]+)"/)[1]);
  assert.equal(xs.length,value.length);assert.ok(xs.every((x,i)=>Number.isFinite(x)&&(i===0||x>xs[i-1])));
  const expectedX=value===label?(c.slug==='accelerator-primus'?216:216.5088):c.x;
  const expectedY=value===label?99.75:c.staticY+10*notes.indexOf(value);
  assert.ok(Math.abs(xs[0]-expectedX)<.001);assert.ok(Math.abs(y-expectedY)<.001);
  assert.ok(xs.at(-1)<(value===label?355:205));
 }
 const sourceGlyphs=glyphNodes(sourceStatic),newGlyphs=glyphNodes(actualStatic),removedGlyphs=difference(sourceGlyphs,newGlyphs);
 const removedByRow=new Map();for(const node of removedGlyphs){const y=matrix(node)[5];removedByRow.set(y,(removedByRow.get(y)??'')+glyphValue(node));}
 assert.deepEqual([...removedByRow.values()].sort(),removedRows);
 const groups=[...actualStatic.matchAll(/<g aria-label="([^"]*)">([\s\S]*?)<\/g>/g)];
 assert.deepEqual(groups.map(m=>m[1]),addedRows);
 const groupedGlyphs=groups.flatMap(m=>glyphNodes(m[2]));
 assert.deepEqual(difference(newGlyphs,sourceGlyphs).sort(),groupedGlyphs.sort());
 for(const [,value,body] of groups){
  const glyphs=glyphNodes(body),positions=glyphs.map(matrix);
  assert.equal(glyphs.map(glyphValue).join(''),value);
  const expectedX=value===label?(c.slug==='accelerator-primus'?216:216.5088):c.x;
  const expectedY=value===label?99.75:c.staticY+10*notes.indexOf(value);
  assert.ok(Math.abs(positions[0][4]-expectedX)<.001);
  assert.ok(positions.every((p,i)=>p[0]===9&&p[1]===0&&p[2]===0&&p[3]===-9&&Math.abs(p[5]-expectedY)<.001&&(i===0||p[4]>positions[i-1][4])));
 }
}
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const c of HISTORICAL_SOURCES)test(c.slug+' exact source derivation and separate registered service periods',async()=>{
 const original=JSON.parse(read('ship-imports/'+c.slug+'/ship.historical-source.json'));
 const schematic=read('public/images/'+c.slug+'-v'+c.version+'-schematic.svg'),live=read('public/images/'+c.slug+'-live.svg');
 for(const late of [false,true]){
  const expected=deriveRecord(c,original,late),dir=late?c.slug+'-'+(c.to+1):c.slug;
  const actual=JSON.parse(read('ship-imports/'+dir+'/ship.json')),h=hullProfile(actual.id);
  assert.deepEqual(actual,expected);assert.equal(validateShipSchema(actual).valid,true);
  assert.deepEqual(bundleDifferences(actual,h),[]);assert.equal(await verifySerializedRoundTrip(actual),true);
  assert.deepEqual(shipCapabilityReport(actual,{existing:HULL_PROFILES}).activation.blockers,[]);
  assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.equal(h.activationEvidence.hullId,h.id);assert.equal(actual.selectable,false);assert.equal(actual.automaticCombatReady,false);
  for(const key of ['scs','damageDiagram','weaponMounts','hitCharts','hitLocationOverrides','smallCraftDamageTracks','source','modelConfig'])assert.deepEqual(actual[key],original[key],key);
  assert.equal(hullModel(h.id).url,original.modelUrl);
  assert.equal(showcaseSheet(SHOWCASE_MODELS.find(m=>m.id===h.id)).url,h.scsImage);
  const sheets=deriveSheets(c,schematic,live,late);
  assertReviewedArtwork(c,schematic,live,read('public'+h.scsImage),read('public'+h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg')),late);
  const noEditableText=x=>x.replace(/<text\b[^>]*>[\s\S]*?<\/text>/g,'').replace(/\n+/g,'\n');
  const noGlyphs=x=>x.replace(/<use data-text="[^"]*"[^>]*\/>/g,'').replace(/\n+/g,'\n');
  assert.equal(noEditableText(sheets.live),noEditableText(live));assert.equal(noGlyphs(sheets.schematic),noGlyphs(schematic));
  assert.ok(sheets.live.includes('>'+sheets.label+'</tspan>'));assert.ok(!sheets.live.includes(c.conditional));
  for(const line of c.lines)assert.equal(sheets.live.includes('>   '+line+'</tspan>'),late);
  assert.equal(enhancementCriticalModifier(h,{},'sensors'),late?1:0);
  assert.deepEqual(rollSluggishInitiative(h,()=>3),late&&c.traits.includes('sluggish')?[3,3]:null);
  const opponent=hullProfile('centauri-vorchan-v3-2e-sf'),row=(id,owner,profile,q)=>({id,owner_id:owner,label:profile.name,q,r:10,facing:0,speed:0,private_state:{trial:{libraryId:profile.id,shipDataRevision:profile.dataRevision,fighterFlights:{}}}});
  let rolls=0;createBattle([row('a','p1',h,5),row('b','p2',opponent,8)],[{user_id:'p1'},{user_id:'p2'}],'standard',{initialDie:()=>{rolls++;return 1;}});
  assert.equal(rolls,late&&c.traits.includes('ablated-armour')?h.scs.systems.length:0);
 }
 const a=hullProfile(c.id),b=hullProfile(c.id+'-'+(c.to+1));assert.notEqual(a.id,b.id);assert.notEqual(a.scsImage,b.scsImage);
 assert.equal(a.variantOf,b.variantOf);assert.equal(a.limitedDeploymentFamily,b.limitedDeploymentFamily);
 const parent=a.variantOf,check=ids=>fleetDeploymentLimits(ids.map(catalogId=>({catalogId,ownerId:'p1'})),[{user_id:'p1'}],hullProfile);
 if(c.slug==='accelerator-primus'){assert.throws(()=>check([a.id,b.id,parent]),/Uncommon/);assert.equal(check([a.id,b.id,parent,parent]),true);}
 else {assert.throws(()=>check([a.id,b.id,...Array(8).fill('centauri-vorchan-v3-2e-sf')]),/Limited Deployment/);assert.equal(check([a.id,b.id,...Array(9).fill('centauri-vorchan-v3-2e-sf')]),true);}
});
