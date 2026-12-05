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
  assert.equal(read('public'+h.scsImage),sheets.schematic);
  assert.equal(read('public'+h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg')),sheets.live);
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
