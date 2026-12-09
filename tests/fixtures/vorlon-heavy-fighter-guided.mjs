import assert from 'node:assert/strict';
import {createBattle,executeBattle,requiredActors,battleView} from '../../shared/automated-battle.mjs';
import {runPassiveActions} from '../../shared/battle-passive.mjs';
import {activeShuttles,activeFighterFlights,shuttleCombatUnit} from '../../shared/vorchan-operations.mjs';
import {hullProfile} from '../../shared/hull-registry.mjs';
import {fighterFlightData,SENTRI_FLIGHT_DATA,fighterOptionsForCarrier} from '../../shared/fighter-catalog.mjs';
import {newFighterFlight} from '../../shared/centauri-combat-data.mjs';
import {fighterTargeting} from '../../shared/fighter-targeting.mjs';
import {fighterShipPreview} from '../../shared/fighter-ship-combat.mjs';
export const id='vorlon-heavy-fighter-v2-2e-sf';
const units=s=>[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)].map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]??{}}));
let rolls=0;
const die=(n,ctx)=>n===20?(ctx?.label?.includes('Initiative')?(++rolls%19)+1:ctx?.label?.includes('Location')?16:1+(++rolls%2)):n===6?4:1;
export function fixture(){
 rolls=0;
 const hull=hullProfile('centauri-primus-v3-2e-sf'),players=[{user_id:'p1'},{user_id:'p2'}];
 const rows=players.map((p,i)=>({id:'carrier'+i,owner_id:p.user_id,label:'Test carrier '+i,q:5+i,r:10,facing:i?4:1,speed:0,private_state:{trial:{libraryId:hull.id,shipDataRevision:hull.dataRevision,fighterFlights:{[SENTRI_FLIGHT_DATA.id]:1}}}}));
 const s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided'});
 // Test-only substitution after validated fleet creation. No fake carrier is registered;
 // this is not a legal cross-faction purchase and does not modify the production catalogue.
 const f=s.fighterFlights.find(x=>x.owner_id==='p1');Object.assign(f,newFighterFlight(id,6),{label:'Vorlon Heavy Fighter test flight'});
 assert.ok(!fighterOptionsForCarrier(hull).some(x=>x.id===id));return s;
}
export function defaultCommand(s,actor){let command;const v=battleView(s,actor);runPassiveActions({...s,passivePlayerId:actor},undefined,{requiredActors:x=>command?[]:requiredActors(x),attackShips:units,ccewEligible:x=>x.ships.filter(ship=>v.closeCombatOptions.some(o=>o.shipId===ship.id)),executeCommand:(x,who,a)=>{command=a;return {...x,journal:[]};}});assert.ok(command,s.phase);return command;}
export function step(s,actor,command){try{return executeBattle(JSON.parse(JSON.stringify(s)),actor,command,die);}catch(e){throw Error('T'+s.turn+' '+s.phase+' '+actor+' '+JSON.stringify(command)+': '+e.message,{cause:e});}}
export function planned(s,actor){let a=defaultCommand(s,actor);const f=s.fighterFlights.find(x=>x.owner_id===actor),enemy=s.fighterFlights.find(x=>x.owner_id!==actor),target=s.ships.find(x=>x.owner_id!==actor);
 if(a.type==='hangar'&&s.turn===1)a={...a,launchFighters:[f.id]};
 if(a.type==='fighter-orders'&&s.turn>=2&&f?.status==='deployed'&&f.fighters.some(x=>!x.destroyed&&!x.droppedOut)){
  const options=actor==='p1'?(s.turn===2?['primary','secondary']:['combined']):['primary'];
  const orders=[];for(const weaponId of options){const t=enemy?.status==='deployed'&&enemy.fighters.some(x=>!x.destroyed&&!x.droppedOut)&&fighterTargeting(f,enemy,{weaponId}).allowed?enemy:target;if(t&&(t===enemy||fighterShipPreview(f,t,{turn:s.turn,weaponId}).allowed))orders.push({attackerId:f.id,targetId:t.id,weaponId});}a={...a,orders};
 }
 if(a.type==='ew'&&actor==='p1'&&s.turn>=3){const o=battleView(s,actor).fighterAdaptiveOptions??[];if(o.length){const x=o[0],k=Object.keys(x.available).find(k=>x.available[k]>0);a={...a,fighterAdaptiveArmour:{[x.flightId]:{[x.slot]:{[k]:1}}}};}}
 return a;
}
