// Actual registered hulls and public assets through the normal game renderer.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {IDS} from './reconstruct-shadow-primordial-drafts.mjs';
const engine=process.argv.includes('--webkit')?'webkit':'chrome';
const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chrome'?{channel:'chrome'}:{})});
try{
 for(const base of IDS){
  const id=base+'-primordial',dir='ship-imports-pending/'+id,screens='browser-screens/shadow-primordial-artwork/'+id;
  const h=JSON.parse(await readFile(dir+'/ship-draft.json','utf8')),review=JSON.parse(await readFile(dir+'/primordial-review.json','utf8'));
  const paths=[id+'-live.svg',id+'-v1-schematic.svg'];
  await mkdir(screens,{recursive:true});
  const page=await browser.newPage({viewport:{width:1400,height:1100},deviceScaleFactor:2});
  try{
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/OTS parsing|Failed to decode downloaded font/i.test(m.text()))errors.push(m.text())});
   for(const p of paths)assert.deepEqual(await readFile('public/images/'+p),await readFile(dir+'/'+p),p+' differs from reviewed draft');
   await page.goto('http://127.0.0.1:5173/tests/fixtures/shadow-primordial-artwork.html?id='+id);
   const sheet=page.locator('svg.live-scs-page'),art=sheet.locator('g.scs-font-artwork');
   await art.waitFor({state:'attached',timeout:60000});
   const report=await art.evaluate(async(g,{fonts,changes})=>{
    const nodes=[...g.querySelectorAll('text')],out=[];
    for(const [family,count] of Object.entries(fonts)){
     const matching=nodes.filter(n=>n.getAttribute('font-family')===family),first=matching.find(n=>n.textContent.trim());
     const request=(family==='City Medium Italic'?'italic':'normal')+' '+(family==='City'?'500':'400')+' 12px "'+family+'"';
     const loaded=(await document.fonts.load(request)).some(f=>f.status==='loaded'&&f.family.replace(/^["']|["']$/g,'')===family);
     if(first)first.setAttribute('data-primordial-font-probe',String(out.length));
     out.push({family,count:matching.length,expected:count,loaded,bbox:first?.getBBox().width??0});
    }
    await document.fonts.ready;
    const changed=changes.map(c=>{
     const n=nodes[c.index],b=n?.getBBox(),p=n?.getCTM(),actual=n?.textContent;
     const box=b&&p?{x:b.x,y:b.y,width:b.width,height:b.height}:null;
     return {index:c.index,expected:c.to,actual,box,declaredWidth:c.width};
    });
    return {fonts:out,changed,count:nodes.length};
   },{fonts:review.artwork.fonts,changes:review.artwork.changes});
   assert.equal(report.count,review.artwork.textElements);
   const powerLabel=await art.locator('text').allTextContents();
   assert.ok(powerLabel.includes('Extra Power: '+(h.extraPower>0?'+':'')+h.extraPower),id+' original power label');
   for(const f of report.fonts){assert.equal(f.count,f.expected);assert.ok(f.loaded&&f.bbox>0,JSON.stringify(f));}
   for(const c of report.changed){
    assert.equal(c.actual,c.expected,id+' changed line '+c.index);
    assert.ok(c.box&&Number.isFinite(c.box.width),JSON.stringify(c));
    if(c.expected.trim())assert.ok(c.box.width<=c.declaredWidth+4,JSON.stringify(c));
   }
   if(engine==='chrome'){
    const cdp=await page.context().newCDPSession(page);
    try{await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root}=await cdp.send('DOM.getDocument');
     for(const [i,f] of report.fonts.entries()){
      const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-primordial-font-probe="'+i+'"]'});
      const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
      assert.ok(fonts.length&&fonts.every(p=>p.isCustomFont&&p.glyphCount>0),JSON.stringify(fonts));f.platform=fonts;
     }
    }finally{await cdp.detach();}
   }
   assert.equal(await sheet.locator('g[data-shadow-tendril]').count(),h.shadowEquipment.segments.length);
   await sheet.screenshot({path:screens+'/'+engine+'-live.png'});
   await page.locator('#damage-all').click();
   const geometry=await sheet.evaluate(svg=>({actual:[...svg.querySelectorAll(':scope > g > rect[fill="#df1538"]')].filter(r=>!r.closest('[data-shadow-tendril]')).map(r=>{const x=Number(r.getAttribute('x')),y=Number(r.getAttribute('y'));return [x,y,x+Number(r.getAttribute('width')),y+Number(r.getAttribute('height'))];}),expected:window.expectedRects}));
   const sorted=a=>a.map(r=>r.map(n=>n.toFixed(3)).join(',')).sort();
   assert.equal(geometry.actual.length,h.damageDiagram.totalBoxes);assert.deepEqual(sorted(geometry.actual),sorted(geometry.expected));
   const first=h.shadowEquipment.segments[0],second=h.shadowEquipment.segments[1];
   assert.equal(await sheet.locator('[data-shadow-tendril="'+first.id+'"] text').textContent(),'3/'+first.capacity);
   assert.equal(await sheet.locator('[data-shadow-tendril="'+second.id+'"]').getAttribute('data-destroyed'),'true');
   await sheet.screenshot({path:screens+'/'+engine+'-damage.png'});
   await page.goto('http://127.0.0.1:5173/images/'+paths[1]);
   await page.locator('svg').waitFor({state:'attached'});
   assert.equal(await page.locator('svg text').count(),0,'Static asset must use outlined glyphs');
   await page.locator('svg').screenshot({path:screens+'/'+engine+'-static.png'});
   assert.deepEqual(errors,[]);
   await writeFile(screens+'/'+engine+'-report.json',JSON.stringify({...report,id,damageBoxes:geometry.actual.length,tendrils:h.shadowEquipment.segments.length},null,2)+'\n');
   console.log('PASS '+id+' '+engine+' '+geometry.actual.length+' damage cells');
  }finally{await page.close();}
 }
}finally{await browser.close();}
