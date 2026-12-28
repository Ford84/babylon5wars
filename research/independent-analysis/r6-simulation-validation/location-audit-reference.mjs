import {readFileSync} from 'node:fs';
import {hullProfile} from '../shared/hull-registry.mjs';
for(const name of ['head-on','mixed-fleet']){
 const {ledger}=JSON.parse(readFileSync('/tmp/r6-'+name+'-ledger.json'));
 const ships=Object.fromEntries(ledger.initial.ships.map(s=>[s.id,s.private_state.trial.libraryId]));
 const attacks=new Map();let count=0;const issues=[],missing=[];
 for(const step of ledger.steps)for(const e of step.events){
  if(e.type==='attack_rolled'&&e.attack)attacks.set(e.attack.id,e.attack.targetId);
  if(e.type==='weapons_fired')for(const a of e.attacks??[])attacks.set(a.id,a.targetId);
  if(e.type==='location_rolled'){
   const target=attacks.get(e.attackId),h=hullProfile(ships[target]),chart=h?.hitCharts?.[e.chart];
   if(!chart){missing.push([e.attackId,e.chart,target]);continue}
   const token=chart.find(([a,b])=>a<=e.roll&&e.roll<=b)?.[2];count++;
   if(token!==e.token)issues.push([e.attackId,e.chart,e.roll,e.token,token]);
  }
 }
 console.log(name,JSON.stringify({count,missing:missing.length,issues}));
}
