// Real game React components, driven by authoritative guided-battle views and commands.
// No Worker, production data, or fake selectable carrier is involved.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {fixture,planned,step} from '../tests/fixtures/vorlon-heavy-fighter-guided.mjs';
import {requiredActors,battleView} from '../shared/automated-battle.mjs';
const dir='browser-screens/vorlon-heavy-fighter',base=process.env.B5W_VITE_URL??'http://127.0.0.1:5173';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1300,height:1000}}),errors=[],screens=[],commands=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(/Failed to decode downloaded font|OTS parsing/i.test(m.text()))errors.push(m.text());});
const shot=async name=>{const path=dir+'/'+name+'.png';await page.screenshot({path,fullPage:true});screens.push(name);};
async function sent(type){await page.waitForFunction(t=>window.lastCommand?.type===t,type);return page.evaluate(()=>window.lastCommand);}
async function render(s,actor,key){const detail={...battleView(s,actor),automated:true,game:{turn:s.turn,phase_id:s.phase,status:s.status}};await page.evaluate(({detail,actor,key})=>window.renderBattle(detail,actor,key),{detail,actor,key});}
try{
 await page.goto(base+'/tests/fixtures/vorlon-heavy-fighter-interface.html');await page.waitForFunction(()=>window.fixtureReady);
 await page.evaluate(()=>window.renderFighterReference());
 const card=page.locator('[data-fighter-card="vorlon-heavy-fighter-v2-2e-sf"]');await card.waitFor();
 assert.equal(await card.locator('[data-fighter-damage-box]').count(),90);
 for(const text of ['175','1050','1d6+6','2d6+9','Adaptive Armour','Dropout Modifier'])assert.ok((await card.innerText()).toLowerCase().includes(text.toLowerCase()),text);
 const art=page.locator('g.scs-font-artwork');await art.waitFor();await page.evaluate(()=>document.fonts.ready);
 const fonts=await art.evaluate(g=>[...new Set([...g.querySelectorAll('text[font-family]')].map(t=>t.getAttribute('font-family').split(',')[0].trim().replace(/^["']|["']$/g,'')))]);
 assert.deepEqual(fonts.slice().sort(),['Badloc ICG','City','Engravers Gothic BT'].sort());
 const probes=await art.evaluate(g=>[...g.querySelectorAll('text[font-family]')].filter(t=>t.textContent.trim()&&t.getAttribute('fill')!=='none').map((t,i)=>{t.setAttribute('data-fcs-probe',i);return {id:i,family:t.getAttribute('font-family'),width:t.getBBox().width,height:t.getBBox().height};}));
 assert.equal(probes.length,168);
 const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root}=await cdp.send('DOM.getDocument');
 for(const p of probes){assert.ok(p.width>0&&p.height>0);const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-fcs-probe="'+p.id+'"]'});const {fonts:used}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});assert.ok(used.length&&used.every(f=>f.isCustomFont&&f.glyphCount>0),JSON.stringify({p,used}));}
 await cdp.detach();await shot('00-reference-and-original');
 let s=fixture(),n=0,launches=0,orders=0,adaptive=0,acks=0,damage=0;
 while(s.status==='active'&&s.turn<=3&&n++<1800){
  const actor=requiredActors(s)[0];assert.ok(actor,s.phase);let a=planned(s,actor);const v=battleView(s,actor);
  const useUI=actor==='p1'&&(a.type==='hangar'&&s.turn===1||a.type==='fighter-orders'||a.type==='ew'&&a.fighterAdaptiveArmour||a.type==='fighter-attack-ok'||a.type==='fighter-damage');
  if(useUI){await render(s,actor,n);
   if(a.type==='hangar'){const f=v.hangars.carrier0.fighterAboard[0];await page.getByLabel('Launch '+f.label+' · '+f.count+' Fighters',{exact:true}).check();await shot('01-launch');await page.getByRole('button',{name:'Commit Hangar Operations',exact:true}).click();const c=await sent('hangar');assert.deepEqual(c.launchFighters,a.launchFighters);a=c;launches++;}
   else if(a.type==='fighter-orders'){
    const primary=page.locator('fieldset').filter({has:page.locator('legend',{hasText:/^Primary Weapons$/})});
    const second=page.locator('fieldset').filter({has:page.locator('legend',{hasText:/^Second Independent Shot$/})});
    await primary.waitFor();
    if(s.turn===2){
     await second.waitFor();await primary.getByRole('combobox',{name:'Weapon',exact:true}).selectOption('combined');await second.waitFor({state:'detached'});assert.equal(await second.count(),0);
     assert.equal(await primary.locator('option[value="__defensive"]').count(),0);
     await primary.getByRole('combobox',{name:'Weapon',exact:true}).selectOption('primary');await second.waitFor();
     assert.equal(await primary.locator('option[value="__defensive"]').count(),1);
     assert.equal(await second.locator('option[value="__defensive"]').count(),1);
     await primary.getByRole('combobox',{name:'Target',exact:true}).selectOption(a.orders[0].targetId);
     await second.getByRole('combobox',{name:'Target',exact:true}).selectOption(a.orders[1].targetId);await shot('02-independent-shots');
    }else{
     await primary.getByRole('combobox',{name:'Weapon',exact:true}).selectOption('combined');await second.waitFor({state:'detached'});assert.equal(await second.count(),0);
     assert.equal(await primary.locator('option[value="__defensive"]').count(),0);
     await primary.getByRole('combobox',{name:'Target',exact:true}).selectOption(a.orders[0].targetId);await shot('05-combined-shot');
    }
    await page.getByRole('button',{name:'Lock Small Craft Orders',exact:true}).click();const c=await sent('fighter-orders');assert.deepEqual(c.orders,a.orders);a=c;orders++;
   }else if(a.type==='ew'){
    const o=v.fighterAdaptiveOptions[0],field=page.locator('fieldset').filter({has:page.locator('legend',{hasText:o.label+' · Fighter '+o.slot+' Adaptive Armour'})});
    await field.waitFor();await field.getByLabel(/Add .* Armour/).selectOption('1');await shot('04-adaptive-armour');await page.getByRole('button',{name:'Lock EW Allocation',exact:true}).click();
    const c=await sent('ew');assert.equal(c.fighterAdaptiveArmour[o.flightId][o.slot].particle,1);a=c;adaptive++;
   }else if(a.type==='fighter-attack-ok'){await page.getByRole('button',{name:'OK',exact:true}).waitFor();if(acks===0)await shot('03-guided-result');await page.getByRole('button',{name:'OK',exact:true}).click();const c=await sent('fighter-attack-ok');assert.equal(c.attackId,a.attackId);a=c;acks++;}
   else if(a.type==='fighter-damage'){
    const slot=v.fighterDamage.slotDetails.find(x=>x.slot===a.slot);
    const label=page.getByRole('button',{name:new RegExp('^Fighter '+slot.slot+' · ')});
    await label.waitFor();assert.match(await label.innerText(),new RegExp('· '+(15-slot.remaining)+' Damage'));
    if(damage===1)await shot('03b-current-fighter-damage');await label.click();const c=await sent('fighter-damage');assert.equal(c.slot,a.slot);a=c;damage++;
   }
   commands.push({turn:s.turn,phase:s.phase,type:a.type,actor});
  }
  s=step(s,actor,a);
 }
 const f=s.fighterFlights.find(x=>x.owner_id==='p1');assert.equal(launches,1);assert.equal(orders,2);assert.equal(adaptive,1);assert.equal(acks,3);assert.ok(damage>0&&s.turn>=4);assert.deepEqual(f.weaponHistory,{primary:2,secondary:2,combined:3});assert.deepEqual(errors,[]);
 const result={turn:s.turn,steps:n,launches,orders,adaptive,acks,damage,screens,fonts,commands};await writeFile(dir+'/results.json',JSON.stringify(result,null,2));console.log('PASS VORLON_HEAVY_FIGHTER_INTERFACE '+JSON.stringify(result));
}catch(e){await shot('failure').catch(()=>{});console.error('Rendered controls',await page.locator('select').evaluateAll(xs=>xs.map(x=>({label:x.getAttribute('aria-label'),value:x.value,options:[...x.options].map(o=>({value:o.value,disabled:o.disabled}))}))).catch(()=>[]));console.error('Browser errors',errors);throw e;}finally{await browser.close();}
