import {surpriseRestricted} from './campaign-readiness.mjs';
import {advancedJumpDetonationRisk} from './advanced-jump-recharge.mjs';
import {psiEffectsAt} from './shadow-special-scenarios.mjs';
// Compendium PDF pp238–239 (Phasing Drive, Half-Phasing), p240 (telepathy).
const structuredCopy=structuredClone;
const sizes={"light_combat":0,"medium":1,"heavy_combat":2,"capital":3,"enormous":4};
export const hasPhasing=h=>h?.shadow?.phasingDrive===true;

const int=n=>Number.isSafeInteger(n)&&n>=0;

const fail=m=>{throw new RangeError(m)};

const drive=h=>h?.scs?.systems?.find(s=>s.kind==='phasing-drive');

export function phasingIssues(h){
 const ds=h?.scs?.systems?.filter(s=>s.kind==='phasing-drive')??[];
 if(!hasPhasing(h)&&!ds.length)return [];
 if(!hasPhasing(h)||ds.length!==1||!ds[0].verified||!int(ds[0].boxes)||!ds[0].boxes||!int(h.jumpDelay)||!h.jumpDelay||!h.shadow?.diffusers?.length||!h.shadow?.bioDrive)return [{path:'shadow.phasingDrive',message:'Requires one verified Phasing Drive, printed jump delay, Bio-Drives and tendril map'}];
 return [];
}

export function phaseMode(damage,turn){
 const p=damage?.shadowPhase;
 return p?.turn===turn?p.mode:null;
}

export function phaseStatus(unit,turn){
 const damage=unit?.private_state?.trial?.condition?.damage??unit?.public_state?.damage;
 return phaseMode(damage,turn);
}

export function phaseRestrictions(damage,turn,weaponId=null){
 const mode=phaseMode(damage,turn),half=mode==='half',full=mode==='out'||mode==='in';
 const dock=damage?.shadowRescue;
 const docking=!!dock&&dock.startedTurn<=turn,psi=psiEffectsAt(damage,turn);
 return {mode,half,full,fireBlocked:full||docking||!!psi?.weaponsBlocked||half&&weaponId==='vortex-disruptor',fighterBlocked:half||full||!!psi?.hangarBlocked,fireModifier:half?-10:0,reserved:half?damage.shadowPhase.drives:[]};
}

export function phaseDefenceModifier(unit,turn,ballistic=false){
 return phaseStatus(unit,turn)==='half'?(ballistic?-8:-4):0;
}

export function phaseAvailability(h,trial,turn,{mode='out',telepathLocked=false,powerOff=false,lockedSystems=[],linked=false,rescue=false}={}){
 const d=trial?.condition?.damage,p=drive(h),reasons=[];
 if(!hasPhasing(h)||!p)return {ready:false,reasons:['No Phasing Drive'],risk:0};
 if(!['out','in','half'].includes(mode)||!int(turn)||!turn)fail('Invalid phasing request');
 const marked=d?.tracks?.[p.id]?.marked;
 if(!int(marked)||marked>p.boxes)fail('Missing verified Phasing Drive track');
 if(d.shipDestroyed)reasons.push('Ship Destroyed');
 if(telepathLocked||psiEffectsAt(d,turn)?.driveBlocked)reasons.push('Telepathic Lock');
 if(surpriseRestricted(trial,turn)||powerOff||trial.powerAllocation?.deactivated?.includes(p.id))reasons.push('Phasing Drive Unpowered');
 if(linked)reasons.push('Release External Links First');
 if(phaseMode(d,turn))reasons.push('Phasing Drive Already Used This Turn');
 if(lockedSystems.includes(p.id)||marked>=p.boxes)reasons.push('Phasing Drive Destroyed Or Offline');
 if(mode==='half'){
  if(marked)reasons.push('Half-Phasing Requires Intact Drive');
  if(d.shadowRescue)reasons.push('Rescue Docking In Progress');
 }else{
  if(d.shadowRescue&&(!rescue||d.shadowRescue.role!=='rescuer'||!d.shadowRescue.completedTurn||d.shadowRescue.completedTurn>=turn))reasons.push('Rescue Docking Not Complete');
  if((trial.jump?.readyTurn??1)>turn)reasons.push('Recharging Until Turn '+trial.jump.readyTurn);
  if(h.shadowEquipment){
   const q=d.specialist?.diffusers;
   if(!q?.systems?.length||!q?.segments?.length)reasons.push('Missing Diffuser State');
   else if(q.segments.some(t=>t.destroyed)||q.systems.some(x=>d.tracks[x.id]?.marked>=x.boxes||x.repairLocked||lockedSystems.includes(x.id)))reasons.push('Destroyed Tendril Prevents Full Phasing');
  }else{
   if(!d.shadowDiffusers?.devices?.length)reasons.push('Missing Diffuser State');
   else if(d.shadowDiffusers.devices.some(x=>x.tendrils.some(t=>t.destroyed)))reasons.push('Destroyed Tendril Prevents Full Phasing');
  }
 }
 return {ready:reasons.length===0,reasons,risk:mode==='half'?0:advancedJumpDetonationRisk(marked,p.boxes),driveId:p.id,marked};
}

export function halfDriveOptions(h,trial,ratings,turn){
 if(!hasPhasing(h)||trial.movement?.turn!==turn||trial.movement.state?.started||trial.movement.engineThrustSpent>0)return [];
 return (h.scs.systems??[]).filter(s=>s.kind==='thruster'&&trial.condition.damage.tracks[s.id]?.marked===0&&ratings[s.id]===s.iconValue&&s.iconValue>0&&!(trial.movement.thrusterLedger?.[s.id]?.used>0)).map(s=>({id:s.id,rating:s.iconValue}));
}

export function startFullPhase(h,trial,turn,mode,options={},roll=null){
 if(!['out','in'].includes(mode))fail('Invalid full phasing mode');
 const a=phaseAvailability(h,trial,turn,{...options,mode});if(!a.ready)fail(a.reasons.join('; '));
 if(a.risk&&(!int(roll)||roll<1||roll>100)||!a.risk&&roll!==null)fail('Use server-owned overload roll only when required');
 const n=structuredCopy(trial),d=n.condition.damage,exploded=a.risk>0&&roll<=a.risk;
 d.shadowPhase={turn,mode,driveId:a.driveId,markedAtStart:a.marked,overload:a.risk?{roll,risk:a.risk,exploded}:null};
 if(exploded)d.shipDestroyed=true;
 if(mode==='out'){
  const ids=(h.weaponMounts??[]).map(m=>m.id);
  n.powerAllocation={...n.powerAllocation,deactivated:[...new Set([...(n.powerAllocation?.deactivated??[]),...ids])]};
  for(const id of ids)for(const history of Object.values(n.weaponReadiness?.[id]??{})){history.lastActivatedTurn=turn+1;history.lastFiredTurn=turn;}
 }
 n.jump={...n.jump,readyTurn:turn+h.jumpDelay};
 return n;
}

export function startHalfPhase(h,trial,turn,ids,ratings,freeThrust,options={}){
 const a=phaseAvailability(h,trial,turn,{...options,mode:'half'});if(!a.ready)fail(a.reasons.join('; '));
 const available=halfDriveOptions(h,trial,ratings,turn);
 if(!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||ids.some(id=>!available.some(x=>x.id===id)))fail('Choose two unused undamaged Bio-Drives before moving');
 const cost=ids.reduce((n,id)=>n+ratings[id],0);
 if(!int(freeThrust)||freeThrust<cost)fail('Insufficient free thrust to reserve both Bio-Drives');
 const n=structuredCopy(trial);
 n.condition.damage.shadowPhase={turn,mode:'half',driveId:a.driveId,markedAtStart:0,drives:[...ids]};
 // Physical ratings are reserved for this turn, not marked as damage.
 // Preserve original ledger entries so critical handling never treats this as overthrust.
 return n;
}

export function phaseDamageFatal(damage,id,marked){
 const p=damage?.shadowPhase;
 if(p&&['in','out','half'].includes(p.mode)&&p.driveId===id&&marked>p.markedAtStart){damage.shipDestroyed=true;damage.shadowPhase={...p,fatalDriveDamage:true};return true;}
 return false;
}

const matching=(a,b)=>a.q===b.q&&a.r===b.r&&a.speed===b.speed&&a.facing===b.facing&&(a.motionFacing??a.facing)===(b.motionFacing??b.facing);

export function rescueEligibility({rescuerHull,targetHull,rescuer,target,turn,telepathLocked=false,targetLocked=false,linked=false}){
 const a=rescuer.trial,b=target.trial,da=a.condition.damage,db=b.condition.damage;
 if(!hasPhasing(rescuerHull)||!hasPhasing(targetHull)||rescuer.id===target.id||rescuer.owner_id!==target.owner_id||!matching(rescuer,target)||da.shipDestroyed||db.shipDestroyed||da.shadowRescue||db.shadowRescue||telepathLocked||targetLocked||psiEffectsAt(da,turn)?.dockingEscapeBlocked||psiEffectsAt(db,turn)?.dockingEscapeBlocked||linked||phaseMode(da,turn)||phaseMode(db,turn))return false;
 if(!Object.hasOwn(sizes,rescuerHull.class)||!Object.hasOwn(sizes,targetHull.class)||sizes[rescuerHull.class]<sizes[targetHull.class])return false;
 const available=phaseAvailability(rescuerHull,a,turn);
 const unavailable=phaseAvailability(targetHull,b,turn);
 return available.ready&&!unavailable.ready&&unavailable.reasons.some(r=>r==='Destroyed Tendril Prevents Full Phasing'||r==='Phasing Drive Destroyed Or Offline');
}

export function beginRescue(args){
 if(!rescueEligibility(args))fail('No eligible disabled Shadow vessel at matching position, heading and speed');
 const {rescuer,target,turn}=args,a=structuredCopy(rescuer.trial),b=structuredCopy(target.trial);
 a.condition.damage.shadowRescue={role:'rescuer',partnerId:target.id,startedTurn:turn,completedTurn:null};
 b.condition.damage.shadowRescue={role:'rescued',partnerId:rescuer.id,startedTurn:turn,completedTurn:null};
 return {rescuer:a,target:b};
}

export function completeRescue({rescuer,target,turn,matchingTravel}){
 const a=structuredCopy(rescuer.trial),b=structuredCopy(target.trial),da=a.condition.damage,db=b.condition.damage,link=da.shadowRescue;
 if(!link||link.role!=='rescuer'||link.partnerId!==target.id||db.shadowRescue?.partnerId!==rescuer.id||link.startedTurn!==turn)fail('Invalid rescue docking pair');
 if(!matchingTravel||!matching(rescuer,target)||da.shipDestroyed||db.shipDestroyed){delete da.shadowRescue;delete db.shadowRescue;return {rescuer:a,target:b,completed:false};}
 da.shadowRescue.completedTurn=turn;db.shadowRescue.completedTurn=turn;return {rescuer:a,target:b,completed:true};
}

export function phaseCanRam(a,b,turn){
 return (phaseStatus(a,turn)==='half')===(phaseStatus(b,turn)==='half');
}

export function finishPhase(h,trial,turn,{insideSolid=false}={}){
 const n=structuredCopy(trial),d=n.condition.damage,p=d.shadowPhase;
 if(!hasPhasing(h)||p?.turn!==turn)return {trial:n,departed:false,arrived:false,destroyed:!!d.shipDestroyed};
 if(p.mode==='half'&&insideSolid)d.shipDestroyed=true;
 if((d.tracks[p.driveId]?.marked??0)>p.markedAtStart)d.shipDestroyed=true;
 const destroyed=!!d.shipDestroyed;
 delete d.shadowPhase;
 return {trial:n,departed:!destroyed&&p.mode==='out',arrived:!destroyed&&p.mode==='in',destroyed};
}
