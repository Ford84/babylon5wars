// Standalone draft review only. All visible text nodes must actually use
// bundled custom fonts, with no fallback. Check live/static at identical size.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const root=process.cwd(),bundles=resolve(root,'artwork');
const fontNames={'City':'city-medium.ttf','Badloc ICG':'Badloc ICG.ttf','Engravers Gothic BT':'EngraversGothic BT Regular.ttf'};
const css=Object.entries(fontNames).map(([family,file])=>'@font-face{font-family:"'+family+'";src:url("/fonts/'+encodeURIComponent(file)+'") format("truetype");font-weight:'+(family==='City'?500:400)+';font-style:normal;}').join('\n');
const server=createServer(async(req,res)=>{
 try{const url=new URL(req.url,'http://localhost'),path=decodeURIComponent(url.pathname);
 if(path.startsWith('/fonts/')){const f=path.slice(7);assert.ok(Object.values(fontNames).includes(f));res.setHeader('Content-Type','font/ttf');res.end(await readFile(resolve(root,'public/fonts',f)));return;}
 const id=path.slice(1);assert.match(id,/^centauri-[a-z0-9-]+$/);
 const kind=url.searchParams.get('kind')==='static'?'static':'live';
 const f=resolve(bundles,id,kind==='static'?'draft-schematic.svg':'draft-live.svg');
 const svg=(await readFile(f,'utf8')).replace(/<\?xml[^>]*\?>/,'');
 res.setHeader('Content-Type','text/html');res.end('<!doctype html><html><head><meta charset="utf-8"><style>'+css+'html,body{margin:0;background:white}svg{display:block;width:612px;height:792px}</style></head><body>'+svg+'</body></html>');
 }catch(e){res.statusCode=500;res.end(String(e));}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:612,height:792},deviceScaleFactor:2});
 for(const id of (await readdir(bundles)).filter(n=>n.startsWith('centauri-'))){
  const dir=resolve(bundles,id),url='http://127.0.0.1:'+server.address().port+'/'+id;
  await page.goto(url);const sheet=page.locator('svg').first();
  const report=await sheet.evaluate(async(svg)=>{
   const nodes=[...svg.querySelectorAll('text')].filter(t=>!t.closest('defs')&&t.textContent.trim()&&t.getAttribute('fill')!=='none');
   for(const t of nodes){const f=t.getAttribute('font-family'),w=t.getAttribute('font-weight')||400;await document.fonts.load(w+' 12px "'+f+'"',t.textContent);}
   await document.fonts.ready;
   return nodes.map((t,i)=>{t.setAttribute('data-font-probe',String(i));return {family:t.getAttribute('font-family'),computed:getComputedStyle(t).fontFamily.replace(/^["']|["']$/g,''),text:t.textContent};});
  });
  assert.ok(report.length);assert.deepEqual([...new Set(report.map(x=>x.family))].sort(),Object.keys(fontNames).sort());
  const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  const {root:dom}=await cdp.send('DOM.getDocument');
  const grouped={};
  for(const [i,r] of report.entries()){
   assert.equal(r.computed,r.family);
   const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:dom.nodeId,selector:'[data-font-probe="'+i+'"]'});
   const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
   assert.ok(fonts.length&&fonts.every(f=>f.isCustomFont&&f.glyphCount>0),JSON.stringify({id,r,fonts}));
   const g=grouped[r.family]??={nodes:0,glyphs:0,postscriptNames:[]};
   g.nodes++;g.glyphs+=fonts.reduce((n,f)=>n+f.glyphCount,0);
   for(const f of fonts)if(!g.postscriptNames.includes(f.postScriptName))g.postscriptNames.push(f.postScriptName);
  }
  await cdp.detach();
  await sheet.screenshot({path:resolve(dir,'browser-live.png')});
  await page.goto(url+'?kind=static');
  assert.equal(await page.locator('svg text').count(),0);
  await page.locator('svg').first().screenshot({path:resolve(dir,'browser-static.png')});
  await writeFile(resolve(dir,'browser-font-review.json'),JSON.stringify({id,visibleTextNodes:report.length,fonts:grouped,visualAcceptance:'pending'},null,2)+'\n');
  console.log('PASS',id,JSON.stringify(grouped));
 }
}finally{await browser.close();server.close();}
