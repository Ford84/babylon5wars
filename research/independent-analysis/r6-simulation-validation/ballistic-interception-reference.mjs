import {writeFileSync} from 'node:fs';
import {createBattle,executeBattle,battleView} from '../../../shared/automated-battle.mjs';
import {hullProfile} from '../../../shared/hull-registry.mjs';
import {newVorchanTrialState} from '../../../shared/vorchan-trial-library.mjs';
import {BALLISTIC_TORPEDO} from '../../../shared/ballistic-weapons.mjs';
const hull=hullProfile('centauri-vorchan-v3-2e-sf'),oldMounts=hull.weaponMounts,oldWeapons=hull.weapons;
hull.weaponMounts=oldMounts.map(m=>m.id==='plasma_forward'?{...m,weaponId:'ballistic-torpedo'}:m);
hull.weapons=oldWeapons.map(w=>w.id==='plasma-accelerator'?{...BALLISTIC_TORPEDO,modes:['Standard'],firingOptions:[{turns:1,shots:1,damageDice:BALLISTIC_TORPEDO.damageDice}]}:w);
try{
 const players=[{user_id:'p1'},{user_id:'p2'}];
 const rows=[{id:'a',owner_id:'p1',label:'A',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'B',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
 let s=createBattle(rows,players,'standard',{combatFlow:'automatic'}),log=[],rolls=[];
 function cmd(p,c,values=[]){let i=0,before={turn:s.turn,phase:s.phase};s=executeBattle(s,p,c,n=>{let value=values[i++]??1;rolls.push({sides:n,value});return value});log.push({before,player:p,command:c,events:structuredClone(s.journal??[])});}
 for(const p of ['p1','p2'])cmd(p,{type:'power'});
 cmd('p1',{type:'initiative'},[2]);cmd('p2',{type:'initiative'},[7]);
 cmd('p1',{type:'ballistic-launch',shipId:'a',orders:[{mountId:'plasma_forward',salvos:[{targetId:'b',count:1,mode:'normal'}]}]});
 cmd('p2',{type:'ballistic-launch',shipId:'b',orders:[]});
 cmd('p1',{type:'ew',offensive:{b:8}});cmd('p2',{type:'ew',defensive:0,offensive:{a:8}});
 for(const p of s.moveOrder)cmd(p,{type:'movement-done'});
 cmd('p1',{type:'fire',fire:{shots:[]}});
 cmd('p2',{type:'fire',fire:{shots:[{shipId:'b',mountId:'twin_nose_starboard',gun:1,role:'defensive'},{shipId:'b',mountId:'twin_nose_starboard',gun:2,role:'defensive'}]}});
 const v=battleView(s,'p2').ballisticDefence[0];const assignments=[1,2].map(gun=>({shipId:'b',mountId:'twin_nose_starboard',gun,attackId:v.id}));
 cmd('p2',{type:'defence',ballisticAssignments:assignments},[20,10,10,6]);
 if(s.ballisticPending)cmd('p2',{type:'ballistic-choice',attackId:s.ballisticPending.attackId,hitIndex:0,value:'twin_nose_port'},[1,1,1,1,1]);
 writeFileSync(process.argv[2] ?? '/tmp/r6-ballistic-capture.json',JSON.stringify({fixture:'synthetic torpedo replacement, not published Vorchan',rolls,log,final:{turn:s.turn,phase:s.phase,pending:s.ballisticPending}}));
 console.log('final',s.turn,s.phase,'events',s.journal.map(e=>e.type));
}finally{hull.weaponMounts=oldMounts;hull.weapons=oldWeapons;}
