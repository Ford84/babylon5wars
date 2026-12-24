import mapping from '../shared/ships/tirrith/tfs-blockade-runner-mapping.mjs';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='browser-screens/tfs-blockade-runner';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1100,height:1420},deviceScaleFactor:1});
 await page.goto('http://127.0.0.1:5173/');
 const response=await page.request.get('http://127.0.0.1:5173/docs/tfs/blockade-runner-draft.svg');
 assert.ok(response.ok(),'SVG request failed');
 const svg=await response.text();
 await page.setContent('<!doctype html><html><head><base href="http://127.0.0.1:5173/"><style>body{margin:0}</style></head><body>'+svg+'</body></html>');
 assert.equal(await page.locator('body > svg').count(),1);
 await page.evaluate(async()=>{await document.fonts.load('15px City');await document.fonts.load('500 15px City');await document.fonts.ready});
 const report=await page.evaluate(()=>({root:document.querySelector('body > svg')?.localName,shipCells:document.querySelectorAll('[data-cell]').length,shuttleCells:document.querySelectorAll('[data-shuttle-cell]').length,fonts:[...document.fonts].map(f=>({family:f.family,weight:f.weight,status:f.status})),overflow:[...document.querySelectorAll('text')].map(e=>({text:e.textContent,b:e.getBoundingClientRect().toJSON()})).filter(e=>e.b.left<0||e.b.top<0||e.b.right>1100||e.b.bottom>1420)}));
 await writeFile(out+'/report.json',JSON.stringify(report,null,2));
 await page.locator('body > svg').screenshot({path:out+'/blockade-runner.png',timeout:120000,animations:'disabled'});
 const overlay=await page.evaluate(({systems})=>{const root=document.querySelector('body > svg'),ns='http://www.w3.org/2000/svg',g=document.createElementNS(ns,'g');g.setAttribute('transform','scale('+1087/612+' '+1400/792+')');root.append(g);let maxError=0,count=0;const damage={w_01:4,port_thrust:15,sensors:2};for(const s of systems){const cells=[...root.querySelectorAll('[data-track="'+s.svgTrack+'"] [data-cell]')];for(let i=0;i<s.damageBoxes.length;i++){const [x,y,X,Y]=s.damageBoxes[i].rect,b=cells[i].getBBox();maxError=Math.max(maxError,Math.abs(x*1087/612-b.x),Math.abs(y*1400/792-b.y),Math.abs((X-x)*1087/612-b.width),Math.abs((Y-y)*1400/792-b.height));if(i>=(damage[s.id]??0))continue;const rect=document.createElementNS(ns,'rect');for(const [k,v] of Object.entries({x,y,width:X-x,height:Y-y,fill:'#b91c1c','fill-opacity':0.75,'data-damage-overlay':s.damageBoxes[i].id}))rect.setAttribute(k,v);g.append(rect);count++;}}return {count,maxError};},{systems:mapping.scs.systems});
 assert.equal(overlay.count,21);assert.ok(overlay.maxError<0.01,JSON.stringify(overlay));
 await page.locator('body > svg').screenshot({path:out+'/blockade-runner-damaged.png',timeout:120000,animations:'disabled'});
 await writeFile(out+'/damage-report.json',JSON.stringify(overlay,null,2));
 console.log(JSON.stringify(overlay));
 console.log(JSON.stringify(report));assert.equal(report.root,'svg');assert.equal(report.shipCells,277);assert.equal(report.shuttleCells,9);assert.equal(report.fonts.filter(f=>f.status==='loaded').length,2);assert.equal(report.overflow.length,0);
}finally{await browser.close()}
