import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 const page=await browser.newPage({viewport:{width:650,height:830}});
 await page.goto('http://127.0.0.1:5173/');
 const css=readFileSync('src/style.css','utf8');
 const aliases=['City-Medium','EngraversGothicBT-Regular','BadlocICG','OmniBlack','OCR-A'];
 const faces=(css.match(/@font-face\s*\{[^}]+\}/g)||[]).filter(s=>aliases.some(a=>s.includes('font-family:"'+a+'"')));
 assert.equal(faces.length,5);
 const dir='browser-screens/tfs-blockade-runner';mkdirSync(dir,{recursive:true});
 for(const [name,count] of [['blockade-runner',119],['system-monitor',160]]){
 const svg=readFileSync('docs/tfs/vector-source/tfs-'+name+'-editable.svg','utf8');
 await page.setContent('<style>'+faces.join('\n')+'body{margin:0;background:white}</style>'+svg);
 const report=await page.evaluate(async aliases=>{
 const result=[];
 for(const family of aliases){
 const loaded=await document.fonts.load('12px "'+family+'"');
 result.push({family,loaded:loaded.length>0&&loaded.every(f=>f.status==='loaded'),used:document.querySelectorAll('[font-family="'+family+'"]').length});
 }
 await document.fonts.ready;
 return {fonts:result,textElements:document.querySelectorAll('svg text').length};
 },aliases);
 assert.equal(report.textElements,count);
 for(const f of report.fonts){assert.ok(f.loaded,f.family+' failed to load');assert.ok(f.used,f.family+' unused');}
 await page.locator('svg').first().screenshot({path:dir+'/'+name+'-original-fonts.png'});
 writeFileSync(dir+'/'+name+'-font-report.json',JSON.stringify(report,null,2));
 console.log(name,JSON.stringify(report));
 if(name==='blockade-runner'){
 const mapping=JSON.parse(readFileSync('docs/tfs/vector-source/blockade-runner-original-mapping.json','utf8'));
 const damage=await page.evaluate(tracks=>{
 const root=document.querySelector('svg'),ns='http://www.w3.org/2000/svg';
 const g=document.createElementNS(ns,'g');root.append(g);
 const marks={w_01:4,port_thrust:15,sensors:2,shuttle_1:3};
 let total=0,marked=0;
 for(const [id,track] of Object.entries(tracks)){
 for(const [i,cell] of track.damageBoxes.entries()){
 const [x,y,X,Y]=cell.rect;
 if(!(x>=0&&y>=0&&X<=612&&Y<=792&&X>x&&Y>y))throw Error(cell.id);
 total++;
 if(i>=(marks[id]||0))continue;
 const rect=document.createElementNS(ns,'rect');
 for(const [k,v] of Object.entries({x,y,width:X-x,height:Y-y,fill:'#df1538','fill-opacity':0.75,'data-damage-overlay':cell.id}))rect.setAttribute(k,v);
 g.append(rect);marked++;
 }
 }
 return {total,marked,shuttleMarks:g.querySelectorAll('[data-damage-overlay^="shuttle_1:"]').length};
 },mapping.tracks);
 assert.deepEqual(damage,{total:286,marked:24,shuttleMarks:3});
 // Exercise the actual production loader with the original source, without
 // changing the activated artwork or damage mapping before promotion.
 const loaderPage=await browser.newPage({viewport:{width:650,height:830}});
 try{
 await loaderPage.route('**/images/tfs-blockade-runner-live.svg',route=>route.fulfill({contentType:'image/svg+xml',body:svg}));
 await loaderPage.goto('http://127.0.0.1:5173/');
 await loaderPage.evaluate(async()=>{
 const React=(await import('/node_modules/.vite/deps/react.js')).default;
 const client=await import('/node_modules/.vite/deps/react-dom_client.js');
 const {default:ScsArtwork}=await import('/src/ScsArtwork.jsx');
 const host=document.createElement('div');host.id='original-loader-review';document.body.append(host);
 (client.createRoot??client.default?.createRoot)(host).render(React.createElement('svg',{viewBox:'0 0 612 792',width:612,height:792},React.createElement(ScsArtwork,{source:'/images/tfs-blockade-runner-v1-schematic.svg'})));
 });
 const loaded=loaderPage.locator('#original-loader-review g.scs-font-artwork');
 await loaded.waitFor({state:'attached',timeout:60000});
 const loaderReport=await loaded.evaluate(async(el,aliases)=>{
 await document.fonts.ready;
 const fonts=aliases.map(family=>({family,used:el.querySelectorAll('[font-family="'+family+'"]').length,loaded:[...document.fonts].some(f=>f.family.replace(/["']/g,'')===family&&f.status==='loaded')}));
 const images=[...el.querySelectorAll('image')];
 const decoded=await Promise.all(images.map(async node=>{const href=node.getAttribute('href');if(!href||/\s/.test(href))return false;const img=new Image();img.src=href;try{await img.decode();return img.naturalWidth>0;}catch{return false;}}));
 return {textElements:el.querySelectorAll('text').length,fonts,images:images.length,decoded};
 },aliases);
 assert.equal(loaderReport.textElements,119);
 assert.equal(loaderReport.images,1);
 assert.deepEqual(loaderReport.decoded,[true]);
 for(const f of loaderReport.fonts){assert.ok(f.used,f.family+' unused in production loader');assert.ok(f.loaded,f.family+' not loaded in production loader');}
 await loaderPage.locator('#original-loader-review svg').screenshot({path:dir+'/original-production-loader.png'});
 writeFileSync(dir+'/original-production-loader-report.json',JSON.stringify(loaderReport,null,2));
 }finally{await loaderPage.close();}

 await page.locator('svg').first().screenshot({path:dir+'/blockade-runner-original-damaged.png'});
 writeFileSync(dir+'/original-damage-report.json',JSON.stringify(damage,null,2));
 }

 }
} finally {await browser.close();}
