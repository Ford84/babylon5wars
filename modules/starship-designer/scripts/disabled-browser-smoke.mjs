import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1400,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 const f=await page.request.get('http://localhost:5173/api/features');assert.equal((await f.json()).starshipDesigner.enabled,false);
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.getByLabel('Player Name').fill('DesignerDisabled'+Date.now());await page.getByLabel('Password').fill('Local-disabled-test-Strong');await page.getByRole('button',{name:'Create Account'}).click();await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Starship Designer',exact:true}).count(),0);
 const response=await page.evaluate(async()=>{const headers={authorization:'Bearer '+sessionStorage.getItem('b5w_token'),'content-type':'application/json'};const yard=await fetch('/api/shipyard',{headers});const battle=await fetch('/api/games',{method:'POST',headers,body:JSON.stringify({title:'Module Disabled Game',mode:'solo-test'})});const data=await battle.json();return {yard:yard.status,battle:battle.status,id:data.id};});
 assert.equal(response.yard,403);assert.equal(response.battle,201);
 const game=await page.evaluate(async id=>{const r=await fetch('/api/games/'+id,{headers:{authorization:'Bearer '+sessionStorage.getItem('b5w_token')}});return {status:r.status,body:await r.json()}},response.id);
 assert.equal(game.status,200);assert.equal(game.body.game.title,'Module Disabled Game');assert.deepEqual(errors,[]);console.log('PASS: disabled designer hidden; direct API denied; ordinary login, battle creation and lobby operational');
}finally{await browser.close();}
