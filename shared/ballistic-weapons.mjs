import {damageFloor} from './campaign-readiness.mjs';
import {missileCounts,missileRack,purchaseMissileMagazine,spendShipMissile,missileType,missileTargetAllowed,missileProfileForType,magazineSpaces} from './ship-missile-technology.mjs';
import {markNonStackingInterceptors} from './interception-policy.mjs';
import {crewDamageDice} from './crew-rules.mjs';
// B5W 2E Compendium pp. 101, 106–107 (PDF pages 102, 107–108).
// Pure ballistic primitives. The authoritative battle controller must supply
// launch geometry, owner, EW, defensive allocations and phase; never trust a client.
import {rollDice} from './dice.mjs';
import {ballisticProfile as BALLISTIC_TORPEDO} from './weapons/ballistic-torpedo.mjs';
import {ballisticSalvoProfile} from './ballistic-profiles.mjs';
import {weaponTechnologyOrigin} from './first-one-technology.mjs';
export {BALLISTIC_TORPEDO};
const require=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const int=(n,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const hex=p=>p&&Number.isSafeInteger(p.q)&&Number.isSafeInteger(p.r);
export function ballisticDistance(a,b){
 require(hex(a)&&hex(b),'Invalid ballistic hex');
 const q=a.q-b.q,r=a.r-b.r;
 return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));
}
function stateValid(state,profile){
 require(state&&int(state.stored,0,profile.capacity)&&int(state.turn,1)&&typeof state.online==='boolean','Invalid launcher state');
 require(profile.magazine||profile.confederationGenerated||profile.finiteAmmo||state.online||state.stored===0,'Offline launcher cannot store torpedoes');
 if(profile.magazine){require(int(state.chargedTurns,0,profile.armingTurns)&& (state.online||state.chargedTurns===0),'Invalid missile rack charge state');if(state.missileCounts)require(magazineSpaces(state.missileCounts)===state.stored,'Invalid missile inventory');}
 if(profile.generated)require(int(state.chargedTurns,0,profile.armingTurns)&&state.stored===(state.chargedTurns===profile.armingTurns?1:0)&& (state.online||state.chargedTurns===0),'Invalid generated torpedo charge state');
}
export function newBallisticLauncher({profile=BALLISTIC_TORPEDO,turn=1,stored=profile.capacity,online=true,loadout=null}={}){
 require(!profile.impactOnly,'Projectile-only profile cannot create a launcher');
 const load=profile.magazine?purchaseMissileMagazine(profile.id,loadout??{[missileRack(profile.id).defaultType]:stored},{executableOnly:true}):null;
 if(load)stored=load.stored;
 const state={turn,stored:online||profile.magazine||profile.confederationGenerated||profile.finiteAmmo?stored:0,online,...(load?{missileCounts:load.counts}:{}),...(profile.generated||profile.magazine?{chargedTurns:online&&stored?profile.armingTurns:0}: {})};stateValid(state,profile);return state;
}
// One charge per powered turn. Reapplying the same power command cannot create
// charge. A deactivation loses stored shots immediately, not shots in flight.
export function updateBallisticPower(state,{turn,powered,destroyed=false,profile=BALLISTIC_TORPEDO}){
 stateValid(state,profile);require(int(turn,state.turn,state.turn+1)&&typeof powered==='boolean'&&typeof destroyed==='boolean','Invalid ballistic power transition');
 const online=powered&&!destroyed&&!state.magazineDestroyed;
 if(!online)return {...state,turn,online:false,stored:profile.magazine||profile.confederationGenerated||profile.finiteAmmo?state.stored:0,...(profile.generated||profile.magazine?{chargedTurns:0}:{})};
 if(profile.finiteAmmo)return {...state,turn,online:true};
 if(profile.magazine)return {...state,turn,online:true,chargedTurns:Math.min(profile.armingTurns,state.chargedTurns+(turn>state.turn||!state.online?1:0))};
 if(profile.generated){
  const chargedTurns=Math.min(profile.armingTurns,state.chargedTurns+(turn>state.turn||!state.online?1:0));
  return {...state,turn,online:true,chargedTurns,stored:chargedTurns===profile.armingTurns?1:0};
 }
 const firstColdTurn=state.campaignColdStart===true&&!state.online;
 const {campaignColdStart,...rest}=state;
 return {...rest,turn,online:true,stored:Math.min(profile.capacity,state.stored+(turn>state.turn||firstColdTurn?profile.chargePerPoweredTurn:0))};
}
export function ballisticLaunchLimit(profile,jammed=false){
 return jammed?Math.floor(profile.maximumLaunchRange/2):profile.maximumLaunchRange;
}
// A single atomic commitment per mount per turn. Geometry is calculated by
// the server (checkMountArc / lineOfSight / defenceRange) before invoking this.
export function commitBallisticLaunch({state,profile=BALLISTIC_TORPEDO,turn,source,mountId,orders,targets,geometry}){
 stateValid(state,profile);
 require(state.online&&state.turn===turn&&state.committedTurn!==turn&&!state.magazineDestroyed,'Launcher unavailable or already committed');
 require(source?.id&&source.owner_id&&hex(source)&&typeof mountId==='string'&&mountId,'Invalid launch identity');
 require(Array.isArray(orders)&&Array.isArray(targets)&&typeof geometry==='function','Invalid launch orders');
 const byId=new Map(targets.map(t=>[t.id,t])),seen=new Set();let spent=0,next=state;
 const salvos=orders.flatMap((order,i)=>{
  require(order&&typeof order.targetId==='string'&&!seen.has(order.targetId),'Combine same-target shots into one order');
  const target=byId.get(order.targetId);
  require(target&&target.owner_id!==source.owner_id&&!target.withdrawn&&hex(target),'Invalid enemy target');
  require(int(order.count,1,profile.capacity),'Invalid salvo size');
  require(['normal','saturation'].includes(order.mode)&&(!(profile.generated||profile.magazine)||order.mode==='normal'&&order.count===1),'Invalid salvo mode');
  require(order.count===1||order.mode==='saturation'||target.kind==='fighter-flight'||profile.confederationGenerated&&order.mode==='normal','Multiple normal shots require a fighter flight');
  if(profile.confederationGenerated)require(order.mode==='normal','Confederation torpedoes use independent attacks');
  const code=profile.magazine?(order.missileType??missileRack(profile.id).defaultType):null;
  require(profile.magazine||order.missileType===undefined,'Missile type only applies to missile racks');
  const rawShot=code?missileProfileForType(profile,code):profile;
  const reduce=n=>{for(let i=0;i<(profile.rangeLoss??0);i++)n=Math.round(n*.8);return n;};
  const nebula=n=>profile.terrain==='nebula'?Math.floor(n/2):n;
  const shot=code?{...rawShot,maximumLaunchRange:nebula(reduce(rawShot.maximumLaunchRange)),maximumTravelRange:nebula(reduce(rawShot.maximumTravelRange))}:rawShot;
  if(code){require(!missileType(code).pendingImpact&&missileTargetAllowed(code,target.kind??'ship'),'Missile type unavailable or illegal target');next=spendShipMissile(next,profile.id,code);}
  const g=geometry(source,target,mountId);
  require(g?.arcAllowed===true&&g.losClear===true&&typeof g.jammed==='boolean','Launch geometry not verified');
  require(ballisticDistance(source,target)<=ballisticLaunchLimit(shot,g.jammed),'Target outside launch range');
  seen.add(target.id);spent+=order.count;
  const salvo={id:JSON.stringify(['ballistic',turn,source.id,mountId,i]),turn,sourceId:source.id,ownerId:source.owner_id,mountId,targetId:target.id,targetKind:target.kind??'ship',mode:order.mode,count:order.count,origin:{q:source.q,r:source.r},weaponId:profile.id,technologyOrigin:weaponTechnologyOrigin(profile,source.public_state),...(profile.magazine?{ammunitionId:shot.ammunitionId,missileType:code,maximumTravelRange:shot.maximumTravelRange}:{})};
  return profile.confederationGenerated?Array.from({length:order.count},(_,j)=>({...salvo,id:JSON.stringify(['ballistic',turn,source.id,mountId,i,j]),count:1})):[salvo];
 });
 require(spent<=state.stored,'Insufficient stored torpedoes or missiles');
 if(profile.maximumShotsPerTurn!=null)require(spent<=profile.maximumShotsPerTurn,'Launcher rate of fire exceeded');
 if(profile.magazine)require(spent<=1&&(!spent||state.chargedTurns===profile.armingTurns),'Missile rack not ready');
 return {state:{...next,stored:profile.magazine?next.stored:state.stored-spent,committedTurn:turn,...((profile.generated||profile.magazine)&&spent?{chargedTurns:0}:{})},salvos};
}
export function ballisticImpact(salvo,target,profile=BALLISTIC_TORPEDO){
 require(salvo&&hex(salvo.origin)&&target?.id===salvo.targetId,'Invalid impact target');
 if(target.withdrawn||target.destroyed)return {eligible:false,reason:'Target has left combat'};
 const distance=ballisticDistance(salvo.origin,target);
 return {eligible:distance<=profile.maximumTravelRange,distance,origin:{...salvo.origin},reason:distance>profile.maximumTravelRange?'Target beyond travel range':null};
}
// Ballistic defence never degrades by number of intercepting guns.
// Caller must already validate unique defensive reserves and firing geometry.
export function ballisticInterception(contributions){
 require(Array.isArray(contributions),'Invalid interception');
 const seen=new Set();
 const items=contributions.map(c=>{
  require(c&&typeof c.gunId==='string'&&!seen.has(c.gunId)&&Number.isSafeInteger(c.base)&&(c.base<0||c.automaticIntercept===true&&c.base===0),'Invalid or repeated interception');
  seen.add(c.gunId);return {...c};
 });
 const applied=markNonStackingInterceptors(items).map(c=>({...c,modifier:c.automaticIntercept?0:c.suppressedByNonStacking?0:c.base}));
 return {total:applied.reduce((n,c)=>n+c.modifier,0),contributions:applied};
}
export function saturationHits({count,targetNumber,roll,step=4}){
 require(int(count,1)&&Number.isSafeInteger(targetNumber)&&int(roll,1,20)&&int(step,1),'Invalid saturation resolution');
 return roll>targetNumber?0:Math.min(count,1+Math.floor((targetNumber-roll)/step));
}
// Ship salvo only. Fighter-flight spread and saturation must route through the
// flight/defender allocation engine; do not silently treat the flight as a ship.
export function rollBallisticShipSalvo({salvo,target,targetNumber,die,profile=BALLISTIC_TORPEDO}){
 require(salvo?.targetKind!=='fighter-flight'&&salvo?.mode&&int(salvo.count,1,profile.capacity),'Use fighter-specific ballistic resolution');
 require(Number.isSafeInteger(targetNumber),'Invalid target number');
 const impact=ballisticImpact(salvo,target,profile);
 if(!impact.eligible)return {salvoId:salvo.id,impact,roll:null,hits:0};
 const [roll]=rollDice(die,20,1,{actorId:salvo.ownerId,label:profile.magazine?'Ship Missile Attack':profile.generated||profile.id==='basic-fighter-missile'?profile.name+' Attack':'Ballistic Torpedo Attack',unitId:salvo.sourceId,targetId:salvo.targetId,attackId:salvo.id});
 return {salvoId:salvo.id,impact,roll,hits:saturationHits({count:salvo.count,targetNumber,roll,step:profile.saturationStep})};
}
export function rollBallisticDamage({salvo,hitIndex,die,profile=BALLISTIC_TORPEDO,damageLoss=0,surprise=false,targetNumber,attackRoll}){
 require(int(hitIndex,1,salvo.count)&&int(damageLoss,0),'Invalid ballistic damage');
 const resolved=salvo.weaponId?ballisticSalvoProfile(salvo):profile;
 if(Number.isSafeInteger(resolved.fixedDamage))return {hitIndex,values:[],damage:Math.max(0,resolved.fixedDamage-damageLoss),independentLocation:true,independentArmour:true};
 if(resolved.accuracyDamage){require(Number.isSafeInteger(targetNumber)&&int(attackRoll,1,20)&&attackRoll<=targetNumber,'Invalid antimatter hit accuracy');const x=Math.min(resolved.accuracyDamage.maximumX,targetNumber-attackRoll);return {hitIndex,values:[],damage:Math.max(0,x*resolved.accuracyDamage.multiplier+resolved.accuracyDamage.bonus-damageLoss),independentLocation:true,independentArmour:true};}
 const d=resolved.damageDice;
 const values=rollDice(die,d.sides,d.count,{actorId:salvo.ownerId,label:'Ballistic Torpedo Damage',unitId:salvo.sourceId,targetId:salvo.targetId,attackId:salvo.id,hitIndex});
 const effectiveDice=crewDamageDice(values.map(v=>Math.max(1,damageFloor(d.sides,v,surprise)-damageLoss)),d.sides,salvo.crewQuality??'standard');
 return {hitIndex,values,...(salvo.crewQuality&&salvo.crewQuality!=='standard'?{effectiveDice}:{}),damage:effectiveDice.reduce((n,v)=>n+v,d.bonus),independentLocation:true,independentArmour:true};
}
