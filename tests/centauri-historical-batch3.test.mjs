import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {BATCH3_HISTORICAL_IDS,CENTAURI_REPAIRED_SCS_IDS} from '../scripts/historical-scs-damage-browser.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {changedHistoricalSheets,historicalArchive,typographyReview} from '../scripts/historical-scs-typography.mjs';
const expected=JSON.parse(readFileSync('docs/historical-scs/batch3-manifest.json','utf8'));
for(const [id,want] of Object.entries(expected))test(id+' standalone service period, traits and typography',async()=>{
 const h=hullProfile(id),arch=historicalArchive(id);
 assert.deepEqual(await verifyActivation(IMPORTED_SHIP_SOURCES.find(r=>r.id===id)),[]);
 assert.ok(BATCH3_HISTORICAL_IDS.includes(id));
 assert.ok(h.selectable&&h.automaticCombatReady);
 assert.equal(h.source.sha256,want.source);assert.equal(h.combatPoints,want.points);
 assert.equal(h.servicePeriod.end===null?h.servicePeriod.start+'+':h.servicePeriod.start+'-'+h.servicePeriod.end,want.period);
 assert.equal(h.scsImage,want.asset);assert.equal(arch.scsImage,want.asset);
 assert.equal(h.scs.systems.reduce((n,s)=>n+s.damageBoxes.length,0),want.boxes);
 assert.equal((h.smallCraftDamageTracks?.ordinaryShuttles??[]).flat().length,want.craft);
 const traitIds={'Vulnerable to Criticals':'vulnerable-to-criticals','Ablated Armor':'ablated-armour','Sluggish':'sluggish'};
 for(const [label,trait] of Object.entries(traitIds))assert.equal((h.traits??[]).includes(trait),want.traits.includes(label),id+' '+trait);
 const staticSvg=readFileSync('public'+want.asset,'utf8'),livePath='public'+want.asset.replace(/-v\d+-schematic\.svg$/,'-live.svg'),live=readFileSync(livePath,'utf8');
 assert.ok(live.includes('Service: '+want.period+'</tspan>'));assert.ok(!live.includes('Unreliable (After'));
 assert.ok(!live.includes('>In Service:'));
 for(const label of Object.keys(traitIds))assert.equal(live.includes('>'+label+'</tspan>'),want.traits.includes(label));
 assert.ok(staticSvg.includes('aria-label="Service: '+want.period+'"'));
 assert.ok(!staticSvg.includes('aria-label="Unreliable (After'));
 assert.deepEqual(changedHistoricalSheets([livePath]),[id]);
 assert.deepEqual(changedHistoricalSheets(['public'+want.asset]),[id]);
 assert.deepEqual(changedHistoricalSheets(['docs/historical-scs/typography/'+id+'.json']),[id]);
 for(const font of typographyReview(id).requiredFonts)assert.ok(live.includes('font-family="'+font.family+'"'));
 const boxes=[...h.scs.systems.flatMap(s=>s.damageBoxes),...(h.smallCraftDamageTracks?.ordinaryShuttles??[]).flat()];
 for(let i=0;i<boxes.length;i++)for(let j=0;j<i;j++)assert.ok(Math.max(...boxes[i].rect.map((x,k)=>Math.abs(x-boxes[j].rect[k])))>=.01,id+' duplicate '+boxes[i].id+' '+boxes[j].id);
});

test('newer Plasma Kutai typography and surplus-shuttle proof routing remain active',()=>{
 for(const id of ['centauri-plasma-kutai-v1-2e-s5','centauri-plasma-kutai-v1-2e-s5-2206']){
  assert.ok(CENTAURI_REPAIRED_SCS_IDS.includes(id));assert.ok(!BATCH3_HISTORICAL_IDS.includes(id));
  assert.deepEqual(changedHistoricalSheets(['docs/historical-scs/typography/'+id+'.json']),[id]);
  assert.ok(typographyReview(id).requiredFonts.some(f=>f.family==='City'));
 }
});

test('legacy artwork slugs resolve exactly once to canonical historical hull IDs',()=>{
 assert.deepEqual(changedHistoricalSheets(['public/images/accelerator-primus-2206-live.svg','public/images/kendari-upgraded-2196-live.svg']),['centauri-accelerator-primus-v1-2e-s5-2206','centauri-kendari-upgraded-v2-2e-sf2-2196']);
});
