import {writeFileSync} from 'node:fs';
import {createBattle,executeBattle} from '../../../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../../../shared/vorchan-trial-library.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}];
const rows=[{id:'a',owner_id:'p1',label:'Alpha',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'Beta',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
let s=createBattle(rows,players,'standard',{combatFlow:'automatic'}), log=[], rolls=[];
function cmd(player,command,values=[]){let i=0;const before={turn:s.turn,phase:s.phase};s=executeBattle(s,player,command,n=>{const value=values[i++]??5;rolls.push({sides:n,value});return value});log.push({before,player,command,events:structuredClone(s.journal??[])});}
for(const p of ['p1','p2'])cmd(p,{type:'power'});
cmd('p1',{type:'initiative'},[2]);cmd('p2',{type:'initiative'},[7]);
for(const p of ['p1','p2'])cmd(p,{type:'ew',defensive:0,offensive:{[p==='p1'?'b':'a']:8}});
for(const p of s.moveOrder)cmd(p,{type:'movement-done'});
cmd('p1',{type:'fire',fire:{shots:[{shipId:'a',targetId:'b',mountId:'plasma_forward',gun:1,role:'offensive',chargeTurns:3,order:1}]}});
cmd('p2',{type:'fire',fire:{shots:[{shipId:'b',mountId:'twin_nose_port',gun:1,role:'defensive'},{shipId:'b',mountId:'twin_nose_port',gun:2,role:'defensive'}]}});
cmd('p2',{type:'defence',assignments:[{shipId:'b',mountId:'twin_nose_port',gun:1,attackId:'a:plasma_forward:1'},{shipId:'b',mountId:'twin_nose_port',gun:2,attackId:'a:plasma_forward:1'}]},[20,1,1,1,1,1,1]);
writeFileSync(process.argv[2] ?? '/tmp/r6-intercept-two-capture.json',JSON.stringify({scenario:'two Vorchans controlled defence',rolls,log,final:{turn:s.turn,phase:s.phase,readiness:s.ships[1].private_state.trial.weaponReadiness.twin_nose_port}}));
console.log('turn',s.turn,'phase',s.phase,'journal',s.journal.map(x=>x.type).join(','));
