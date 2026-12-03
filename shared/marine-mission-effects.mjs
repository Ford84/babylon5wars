// 2E Marine Missions; Kitchen Sink 9.7.3.2–5.
import {hullProfile} from './hull-registry.mjs';
import {captureDefenders} from './boarding-rules.mjs';
import {rollDice} from './dice.mjs';
const t=x=>x.private_state.trial,h=x=>hullProfile(t(x).libraryId);
export const marineQuality=x=>x? (h(x)?.marineSoldierQuality??(/gaim/i.test(h(x)?.faction??'')?2:/narn/i.test(h(x)?.faction??'')?1:0)):0;
export const canWreakHavoc=(s,p)=>!!s.scenario?.rammingPlayers?.includes(p.ownerId)||marineQuality(s.ships.find(x=>x.id===p.sourceId))===2;
export function havocEffects(trial,turn){return trial?.marineHavoc?.turn===turn?trial.marineHavoc:{initiative:0,sensors:0,thrust:0,lockOn:0};}
export function havocLockOn(target,turn,lockedOn){return lockedOn?(havocEffects(target?.private_state?.trial,turn).lockOn||0):0;}
export function applyHavoc(target,kind,turn,die,context){
 const n=t(target),v=n.marineHavoc?.turn===turn+1?n.marineHavoc:{turn:turn+1,initiative:0,sensors:0,thrust:0,lockOn:0};
 const key=kind==='lock-on'?'lockOn':kind;
 const amount=kind==='lock-on'?1:kind==='thrust'&&h(target).graviticDrive?0:rollDice(die,kind==='initiative'?6:3,1,{...context,label:'Marine Havoc '+kind})[0];
 v[key]+=amount;n.marineHavoc=v;return {kind,amount,turn:turn+1};
}
export function rescueObjectives(s,p){return (s.scenario?.marineObjectives??[]).filter(o=>o.type==='rescue'&&o.targetId===p.targetId&&o.ownerId===p.ownerId&&!(s.marineObjectiveResults??[]).some(r=>r.id===o.id));}
export function satelliteEligible(target){return ['osat','orbital_satellite'].includes(h(target)?.class)&&h(target)?.unmanned===true;}
export function satelliteOffline(trial,turn){const x=trial?.marineSatellite;return !!x&&(x.holdingPartyId!=null||x.permanent===true||turn<=x.untilTurn);}
export function resetSatelliteWeapons(trial,turn){for(const guns of Object.values(trial.weaponReadiness??{}))for(const w of Object.values(guns))w.lastActivatedTurn=turn;for(const l of Object.values(trial.ballisticLaunchers??{}))if(l&&typeof l==='object')Object.assign(l,{stored:0,online:false});}
export function refreshMarineSatellites(s){
 for(const target of s.ships){const n=t(target),x=n.marineSatellite;if(!x)continue;
  if(x.holdingPartyId&&!(s.boardingParties??[]).some(p=>p.id===x.holdingPartyId&&p.status==='aboard')){delete x.holdingPartyId;x.untilTurn=s.turn;}
  if(!satelliteOffline(n,s.turn)){resetSatelliteWeapons(n,s.turn);delete n.marineSatellite;}
 }
}
export function captureGarrison(target){const n=t(target),c=n.marineCapture;return Math.max(0,c?.crewRemaining??captureDefenders(h(target).rammingFactor??0,marineQuality(target)===2))+Math.max(0,n.marineReserve??h(target).marineComplement??0);}
export function captureDefenderLoss(target,loss){const n=t(target),c=n.marineCapture??={crewRemaining:captureDefenders(h(target).rammingFactor??0,marineQuality(target)===2)};const crewLoss=Math.min(c.crewRemaining,loss);c.crewRemaining-=crewLoss;n.marineReserve=Math.max(0,(n.marineReserve??h(target).marineComplement??0)-(loss-crewLoss));}
export function captureMorale(s,owner){return s.spaceBattleWinner===owner;}
export function captureHit(roll,quality,won,shift=0){return roll-Number(quality===2)-Number(won)+shift<=5;}
export function transferCapturedShip(s,target,newOwner,parties){
 const n=t(target),old=target.owner_id,original=n.originalOwnerId??old;n.originalOwnerId=original;
 target.owner_id=newOwner;n.ownerId=newOwner;n.capturedWeaponsLocked=newOwner!==original;target.public_state.capture={originalOwnerId:original,ownerId:newOwner,locked:n.capturedWeaponsLocked,turn:s.turn};
 // The surviving assault force becomes the new security garrison. Other
 // surviving ship crew surrender; neither side gains fresh defending units.
 const allied=(s.boardingParties??[]).filter(p=>p.targetId===target.id&&p.ownerId===newOwner&&p.status==='aboard');n.marineCapture={crewRemaining:allied.length};n.marineReserve=0;
 for(const p of allied)p.status='garrison';
 for(const c of [...(s.shuttles??[]),...(s.fighterFlights??[])])if(c.carrierId===target.id&&c.status==='aboard'&&c.owner_id!==newOwner)c.status='captured';
 for(const l of s.tractorLinks??[])if(l.sourceId===target.id)l.released=true;
 s.tractorLinks=(s.tractorLinks??[]).filter(l=>l.sourceId!==target.id);
 // Clear previous EW / offensive orders. The new owner can move the prize next turn.
 n.ewAllocation={turn:s.turn,defensive:0,offensive:{},elint:{},available:0,unallocated:0};
 return {shipId:target.id,previousOwnerId:old,ownerId:newOwner,recaptured:newOwner===original,weaponLock:n.capturedWeaponsLocked};
}
