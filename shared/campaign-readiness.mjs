// Kitchen Sink 12.4.1.3 and 12.4.2. Only server-created campaign battles
// receive these states. Standalone games have no campaignReadiness.
const check=(ok,m)=>{if(!ok)throw new RangeError(m)};
const trial=u=>u.private_state.trial;
export function readinessEffects(mode,turn){
 check(Number.isInteger(turn)&&turn>=1,'Invalid readiness turn');
 if(mode==='cruise')return {initiative:(-Math.max(0,7-turn)||0),automaticLoss:false,powerFraction:1,thrustRecovery:null};
 if(mode==='surprised')return {initiative:turn<=2?0:(-Math.max(0,7-turn)||0),automaticLoss:turn<=2,powerFraction:Math.min(1,Math.max(0,turn-2)/4),thrustRecovery:Math.max(0,turn-2)*2};
 return {initiative:0,automaticLoss:false,powerFraction:1,thrustRecovery:null};
}
export function surpriseThrust(n,mode,turn){
 if(mode!=='surprised')return n;
 return Math.min(n,Math.ceil(n/2)+readinessEffects(mode,turn).thrustRecovery);
}
export function cruiseThreshold(turn){return Math.min(20,5+2*(turn-1));}
function checkRoll(die,sides,context){const r=die.roll?die.roll(sides,1,context)[0]:die(sides);check(Number.isInteger(r)&&r>=1&&r<=sides,'Invalid readiness die');return r;}
export function initialiseCampaignReadiness(battle,ship,entry,die){
 const t=trial(ship);
 t.campaignReadiness={mode:entry.readiness,ambushAdvantage:entry.ambushAdvantage===true,checkedTurn:0,weapons:{},flights:{}};
 if(entry.readiness==='cruise'){
  for(const id of (entry.weaponMountIds??Object.keys(t.weaponReadiness??{})).slice().sort())t.campaignReadiness.weapons[id]={active:false};
  for(const f of (battle.fighterFlights??[]).filter(f=>f.carrierId===ship.id))t.campaignReadiness.flights[f.id]={active:false,pilotReadyTurn:null};
 }
 advanceShipReadiness(battle,ship,die);
}
export function advanceShipReadiness(battle,ship,die){
 const t=trial(ship),r=t.campaignReadiness,turn=battle.turn;
 if(!r||r.checkedTurn===turn)return;
 if(r.mode==='cruise'){
  const threshold=cruiseThreshold(turn);
  for(const [id,w] of Object.entries(r.weapons)){
   if(w.active)continue;
   const roll=checkRoll(die,20,{actorId:ship.owner_id,unitId:ship.id,label:'Cruise weapon activation · '+id});
   w.active=roll<=threshold;w.lastRoll=roll;
   if(!w.active||turn>1)for(const h of Object.values(t.weaponReadiness[id]??{})){h.lastFiredTurn=turn-1;h.lastActivatedTurn=turn;}
   battle.journal.push({turn,phase:'power',type:'campaign_weapon_activation',shipId:ship.id,mountId:id,roll,threshold,active:w.active});
  }
  for(const [id,f] of Object.entries(r.flights)){
   if(f.active)continue;
   const roll=checkRoll(die,20,{actorId:ship.owner_id,unitId:ship.id,label:'Cruise flight activation · '+id});
   f.active=roll<=threshold;f.lastRoll=roll;
   if(turn===1)f.pilotReadyTurn=f.active?1:1+checkRoll(die,6,{actorId:ship.owner_id,unitId:ship.id,label:'Cruise fighter pilot arrival · '+id});
   battle.journal.push({turn,phase:'power',type:'campaign_flight_activation',shipId:ship.id,flightId:id,roll,threshold,active:f.active,pilotReadyTurn:f.pilotReadyTurn});
  }
 }
 r.checkedTurn=turn;
}
export function advanceCampaignReadiness(battle,die){for(const ship of battle.ships)if(!ship.withdrawn&&!trial(ship).condition?.damage?.shipDestroyed)advanceShipReadiness(battle,ship,die);for(const f of battle.fighterFlights??[])if((f.campaignIndependent||f.campaignLinkedReadiness)&&f.campaignReadiness)f.campaignReadiness.checkedTurn=battle.turn;}
export const inactiveCruiseWeapons=t=>Object.entries(t.campaignReadiness?.weapons??{}).filter(([,w])=>!w.active).map(([id])=>id);
export function flightReady(t,id,turn){const f=t.campaignReadiness?.flights?.[id];return !f||f.active&&turn>=f.pilotReadyTurn;}
export function surpriseRestricted(t,turn){return t?.campaignReadiness?.mode==='surprised'&&turn<=2;}
export function surpriseAdvantage(source,target,turn){return turn<=2&&(source?.private_state?.trial?.campaignReadiness?.ambushAdvantage===true||source?.campaignAmbushAdvantage===true)&&surpriseRestricted(target?.private_state?.trial??target,turn);}
export function damageFloor(sides,n,advantage){return advantage?Math.max(sides===10?3:sides===6?2:1,n):n;}

export function recoveryPower(mode,turn,nominal){
 check(Number.isInteger(nominal)&&nominal>=0,'Invalid nominal reactor power');
 return Math.round(nominal*readinessEffects(mode,turn).powerFraction);
}
export function surpriseInitiativeGroup(unit,turn){return readinessEffects(unit.private_state?.trial?.campaignReadiness?.mode??unit.campaignReadiness?.mode,turn).automaticLoss?0:1;}
export function campaignGunInactive(t,mountId){return t.campaignReadiness?.weapons?.[mountId]?.active===false;}

// Sectional reactors recover nominal generation before critical loss.
export function sectionalRecoverySupply(nominal,loss,turn=null){
 check(Number.isSafeInteger(nominal)&&nominal>=0&&Number.isSafeInteger(loss)&&loss>=0,'Invalid sectional reactor rating');
 return Math.max(0,(turn===null?nominal:recoveryPower('surprised',turn,nominal))-loss);
}
export const surpriseReactorTurn=t=>t?.campaignReadiness?.mode==='surprised'?(t.campaignReadiness.checkedTurn||1):null;

// Independently deployed fighters are already in play, so no carrier-launch
// or pilot-arrival test applies. Cold weapons arm from turn 1, or turn 3
// following the printed two-turn surprise prohibition.
export function independentFighterReadinessEffects(f,turn=f.campaignReadiness?.checkedTurn??1){
 const mode=f.campaignIndependent||f.campaignLinkedReadiness?f.campaignReadiness?.mode:undefined;
 return {initiative:readinessEffects(mode,turn).initiative,restricted:mode==='surprised'&&turn<=2,mode,turn};
}
export function independentFighterReadyOn(f,rechargeTurns=1){
 if(!f.campaignIndependent&&!f.campaignLinkedReadiness)return 1;
 const mode=f.campaignReadiness?.mode;
 return mode==='surprised'?2+Math.max(1,rechargeTurns):mode==='unarmed'?Math.max(1,rechargeTurns):1;
}
