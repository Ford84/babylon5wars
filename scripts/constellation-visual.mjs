import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const out='visual-evidence';
await mkdir(out,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:4178,strictPort:true}});
await server.listen();
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1224,height:1584},deviceScaleFactor:1});
 await page.goto('http://127.0.0.1:4178/');
 const original=await readFile('docs/historical-scs/constellation/original-schematic.svg','utf8');
 const candidate=await readFile('docs/historical-scs/constellation/confederation-assembled-stage8a.svg','utf8');
 for(const [name,svg] of [['federation',original],['confederation',candidate]]){
  await page.evaluate(svg=>{document.body.innerHTML='';const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;document.body.append(document.importNode(root,true));document.body.style.margin='0';document.body.style.background='white';document.body.firstElementChild.setAttribute('width','1224');document.body.firstElementChild.setAttribute('height','1584');},svg);
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:out+'/'+name+'.png'});
 }
 const master=await readFile('docs/historical-scs/constellation/confederation-master-stage10-3g-complete.svg','utf8');
 await page.evaluate(svg=>{document.body.innerHTML='';const doc=new DOMParser().parseFromString(svg,'image/svg+xml');if(doc.querySelector('parsererror'))throw Error('Invalid master SVG');document.body.append(document.importNode(doc.documentElement,true));document.body.firstElementChild.setAttribute('width','1224');document.body.firstElementChild.setAttribute('height','1584');},master);
 await page.screenshot({path:out+'/confederation-master-stage10-3g-complete.png'});
 const geometry=await page.evaluate(()=>{
  const root=document.body.firstElementChild, pageBox=root.getBoundingClientRect();
  const cells=[...root.querySelectorAll('[data-variant-cell]')].map(n=>{
   const b=n.getBoundingClientRect();return {id:n.getAttribute('data-variant-cell'),x:b.x,y:b.y,w:b.width,h:b.height};
  });
  const overlaps=[],outside=[];
  for(let i=0;i<cells.length;i++){
   const a=cells[i];
   if(a.x<pageBox.left-.5||a.y<pageBox.top-.5||a.x+a.w>pageBox.right+.5||a.y+a.h>pageBox.bottom+.5)outside.push(a.id);
   for(let j=i+1;j<cells.length;j++){
    const b=cells[j];
    if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>.5&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.5)overlaps.push([a.id,b.id]);
   }
  }
  return {cells,overlaps,outside};
 });
 await writeFile(out+'/master-geometry.json',JSON.stringify(geometry,null,2));
 assert.equal(geometry.cells.length,725);
 assert.equal(new Set(geometry.cells.map(c=>c.id)).size,725);
 assert.deepEqual(geometry.overlaps,[]);
 assert.deepEqual(geometry.outside,[]);
 await page.evaluate(svg=>{document.body.innerHTML='';document.body.append(document.importNode(new DOMParser().parseFromString(svg,'image/svg+xml').documentElement,true));document.body.firstElementChild.setAttribute('width','1224');document.body.firstElementChild.setAttribute('height','1584');},candidate);
 const report=await page.evaluate(async()=>{
  const {paintConstellationVariantSCS}=await import('/shared/confederation-constellation-variant-renderer.mjs');
  const {getBuiltinShip}=await import('/shared/ship-catalog.mjs');
  const hull=getBuiltinShip('confederation-constellation-v1-2e-st');
  const root=document.body.firstElementChild;
  const damage={tracks:{warp_1:{marked:12}},regenerativeShields:{strength:{port:23},maximum:{port:36}}};
  paintConstellationVariantSCS(root,hull,damage,['phaser_0']);
  const bounds=[...root.querySelectorAll('[data-variant-system]')].map(n=>{const b=n.getBoundingClientRect();return {id:n.getAttribute('data-variant-system'),x:b.x,y:b.y,width:b.width,height:b.height};});
  const overlaps=[];
  for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){const a=bounds[i],b=bounds[j];if(Math.min(a.x+a.width,b.x+b.width)>Math.max(a.x,b.x)&&Math.min(a.y+a.height,b.y+b.height)>Math.max(a.y,b.y))overlaps.push([a.id,b.id]);}
  return {marked:root.querySelectorAll('[data-damage-marked="true"]').length,shield:root.querySelector('[data-shield-current="port"]').textContent,maximum:root.querySelector('[data-shield-max="port"]').textContent,selected:root.querySelector('[data-variant-arc="phaser_0"]').getAttribute('data-weapon-selected'),images:root.querySelectorAll('image').length,bounds,overlaps,fonts:[...new Set([...root.querySelectorAll('text[font-family]')].map(n=>n.getAttribute('font-family')))].map(f=>({family:f,available:document.fonts.check('12px '+f)}))};
 });
 await page.screenshot({path:out+'/confederation-damaged.png'});
 await writeFile(out+'/report.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
 assert.equal(report.marked,12);
 assert.equal(report.shield,'23');
 assert.equal(report.maximum,'/36');
 assert.equal(report.selected,'true');
}finally{await browser.close();await server.close();}
