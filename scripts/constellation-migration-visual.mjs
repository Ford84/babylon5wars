import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import hull from '../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs';
import {confederationCell} from '../shared/confederation-constellation-presentation.mjs';

const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:0,strictPort:false},logLevel:'error'});
await server.listen();
let browser,page;
const errors=[];
try{
 browser=await chromium.launch({headless:true});
 page=await browser.newPage({viewport:{width:1100,height:1050}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 const address=server.httpServer.address();
 await page.goto('http://127.0.0.1:'+address.port+'/tests/fixtures/confederation-migration.html');
 await page.locator('g.scs-font-artwork').waitFor({state:'attached',timeout:90000});
 assert.equal(await page.locator('[data-variant-cell]').count(),725);
 assert.equal(await page.locator('[data-scs-damage-cell]').count(),4);
 assert.equal(await page.locator('[data-confederation-shield]').count(),4);
 assert.equal(await page.locator('[data-confederation-mount]').count(),24);
 const cell=hull.scs.systems.find(s=>s.id==='forward_structure').damageBoxes[0];
 const rect=page.locator('[data-scs-damage-cell="'+cell.id+'"] rect').first();
 const [x,y,r,b]=confederationCell(cell.id);
 assert.ok(Math.abs(Number(await rect.getAttribute('x'))-x)<0.001);
 assert.ok(Math.abs(Number(await rect.getAttribute('y'))-y)<0.001);
 assert.ok(Math.abs(Number(await rect.getAttribute('width'))-(r-x))<0.001);
 assert.ok(Math.abs(Number(await rect.getAttribute('height'))-(b-y))<0.001);
 const shield=face=>page.locator('[data-confederation-shield="'+face+'"] text');
 assert.equal(await shield('forward').textContent(),'0');
 assert.equal(await shield('port').textContent(),'12');
 const mount=page.locator('[data-confederation-mount]').first();
 await mount.focus();
 await page.keyboard.press('Enter');
 assert.equal(await mount.getAttribute('aria-pressed'),'true');
 await page.keyboard.press('Space');
 assert.equal(await mount.getAttribute('aria-pressed'),'false');
 await mount.locator('rect').click();
 assert.equal(await mount.getAttribute('aria-pressed'),'true');
 await page.getByRole('button',{name:'Update live condition'}).click();
 assert.equal(await page.locator('[data-scs-damage-cell]').count(),2);
 assert.equal(await shield('port').textContent(),'23');
 assert.equal(await mount.getAttribute('aria-pressed'),'true');
 assert.deepEqual(errors,[]);
 await mkdir('visual-evidence',{recursive:true});
 await page.locator('svg.live-scs-page').screenshot({path:'visual-evidence/confederation-live.png'});
 console.log('Live sheet verified: 725 cells, 4 shields, 24 selectable mounts and updated damage.');
}catch(error){
 console.error('Browser errors:',errors);
 if(page)console.error('Page text:',(await page.locator('body').innerText().catch(()=>'' )).slice(0,3000));
 throw error;
}finally{
 await browser?.close();
 await server.close();
}
