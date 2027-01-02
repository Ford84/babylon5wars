// Original Second Edition Rules Compendium PDF pp104–107. All quantities
// are individual missiles, except stored/capacity which count magazine spaces.
const freeze=o=>Object.freeze(o);
const warhead=(code,name,points,damage,range,year,extra={})=>freeze({code,name,points,damage,range,year,spaces:1,magazineStrength:damage,damageMode:'Standard',...extra});
export const SHIP_MISSILE_TYPES=freeze({
 B:warhead('B','Basic Missile',0,20,20,2165),
 F:warhead('F','Flash Missile',6,20,20,2229,{damageMode:'Flash'}),
 H:warhead('H','Heavy Missile',4,30,10,2225,{fighterModifier:-3}),
 A:warhead('A','Anti-Fighter Missile',4,15,15,2231,{fighterModifier:3}),
 L:warhead('L','Long-Range Missile',6,15,30,2225),
 P:warhead('P','Piercing Missile',16,30,20,2244,{damageMode:'Piercing',shipOnly:true}),
 X:warhead('X','HARM Missile',6,0,30,2248,{magazineStrength:20,shipOnly:true}),
 M:warhead('M','Multiwarhead Missile',24,10,15,2256,{spaces:2,magazineStrength:60,submunitions:6,flightOnly:true}),
 C:warhead('C','Chaff Missile',4,0,20,2230,{magazineStrength:0,fireModifier:-3})
});
const rack=(id,capacity,armingTurns,rangeBonus,criticalMin,defaultType='B',extra={})=>freeze({id,capacity,armingTurns,rangeBonus,criticalMin,defaultType,...extra});
export const SHIP_MISSILE_RACKS=freeze(Object.fromEntries([
 rack('class-s-missile-rack',20,2,0,20),
 rack('class-l-missile-rack',20,2,10,20),
 rack('class-r-missile-rack',20,1,0,19),
 rack('class-a-missile-rack',20,1,0,19,'A',{onlyType:'A',includedType:'A'}),
 rack('class-b-missile-rack',60,1,10,null),
 rack('reload-rack',80,0,0,20,'B',{storageOnly:true}),
 rack('class-so-missile-rack',12,2,0,20),
 // Apollo/Warlock printed cards; ordinary missile-rack natural 20 rule (Compendium p103).
 // No LH-specific exception is printed; do not infer the Class-R exception from cadence.
 rack('class-lh-missile-rack',20,1,10,20)
].map(x=>[x.id,x])));
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const integer=n=>Number.isSafeInteger(n)&&n>=0;
export function missileType(code){const t=Object.hasOwn(SHIP_MISSILE_TYPES,code)?SHIP_MISSILE_TYPES[code]:null;check(t,'Unknown ship missile type');return t;}
export function missileRack(id){const r=Object.hasOwn(SHIP_MISSILE_RACKS,id)?SHIP_MISSILE_RACKS[id]:null;check(r,'Unknown missile rack');return r;}
export function magazineSpaces(counts){return Object.entries(counts).reduce((sum,[code,n])=>{check(integer(n),'Invalid missile quantity');return sum+missileType(code).spaces*n;},0);}
export function magazineStrength(counts){magazineSpaces(counts);return Object.entries(counts).reduce((sum,[code,n])=>sum+missileType(code).magazineStrength*n,0);}
export function purchaseMissileMagazine(rackId,counts=null,{year=null,executableOnly=false}={}){
 const r=missileRack(rackId);check(counts===null||counts&&typeof counts==='object'&&!Array.isArray(counts),'Invalid magazine loadout');
 const stock=counts===null?{[r.defaultType]:r.capacity}:{...counts};
 const spaces=magazineSpaces(stock);check(spaces<=r.capacity,'Missile magazine capacity exceeded');
 let points=0;
 for(const [code,n] of Object.entries(stock)){
  if(!n){delete stock[code];continue;}
  const t=missileType(code);check(!r.onlyType||r.onlyType===code,'Missile type forbidden in this rack');
  check(year===null||Number.isInteger(year)&&year>=t.year,'Missile not available in scenario year');
  check(!executableOnly||!t.pendingImpact,'Missile impact mechanics not yet verified');
  points+=n*(code===r.includedType?0:t.points);
 }
 return {counts:stock,stored:spaces,points};
}
export function missileCounts(state,rackId){const r=missileRack(rackId);return state.missileCounts??{[r.defaultType]:state.stored};}
export function spendShipMissile(state,rackId,code){
 const counts={...missileCounts(state,rackId)},t=missileType(code);
 check((counts[code]??0)>0,'Missile type not loaded');
 check(magazineSpaces(counts)===state.stored,'Inconsistent missile inventory');
 counts[code]--;if(!counts[code])delete counts[code];
 return {...state,missileCounts:counts,stored:state.stored-t.spaces};
}
export function missileTargetAllowed(code,targetKind){const t=missileType(code);return (!t.shipOnly||!['fighter-flight','fighter','shuttle','combat-flyer'].includes(targetKind))&&(!t.flightOnly||targetKind==='fighter-flight');}
export function missileFighterModifier(code,isFighter){return isFighter?missileType(code).fighterModifier??0:0;}
export function missileProfileForType(base,code){
 const r=missileRack(base.id),t=missileType(code);
 check(!r.onlyType||r.onlyType===code,'Missile type forbidden in this rack');
 // Keep the explicitly reviewed Olympus/Dag'Kur 15-hex basic card, while
 // other launchers follow the Compendium summary chart.
 const range=code==='B'&&r.id==='class-s-missile-rack'?base.basicRange??15:t.range+r.rangeBonus;
 return {...base,missileType:code,ammunitionId:code==='B'?'basic-missile':'ship-missile-'+code,name:t.name,fixedDamage:t.damage,maximumLaunchRange:range,maximumTravelRange:3*(range-r.rangeBonus)+r.rangeBonus,missileSpaces:t.spaces,missileDamageMode:t.damageMode,missileFighterModifier:t.fighterModifier??0};
}
export function magazineExplosionPlan(rackId,state,naturalRoll,section){
 const r=missileRack(rackId);check(!r.staged&&integer(state?.stored)&&state.stored<=r.capacity&&Number.isInteger(naturalRoll)&&naturalRoll>=1&&naturalRoll<=20&&['forward','aft','port','starboard','primary'].includes(section),'Invalid magazine critical');
 const counts=missileCounts(state,rackId);check(magazineSpaces(counts)===state.stored,'Inconsistent magazine stock');
 if(r.criticalMin===null||naturalRoll<r.criticalMin||state.magazineDestroyed)return {state,explosion:null};
 const potential=magazineStrength(counts)/4;
 // Damage tracks are whole boxes; round half up once, after totalling stock.
 const damage=Math.round(potential);
 return {state:{...state,stored:0,missileCounts:{},magazineDestroyed:true,online:false,chargedTurns:0},explosion:{destroyRack:true,destroyMissiles:true,section,potential,damage,mode:'Raking',volleys:Array.from({length:Math.ceil(damage/10)},(_,i)=>Math.min(10,damage-i*10)),normalArmour:true,shield:false,adaptiveArmour:false}};
}
// Pure reload-rack transfer lifecycle. Record on power; move only on adjust.
// A destroyed launcher retains an intact magazine; a destroyed reload rack
// cannot operate. A magazine explosion cancels the pending transfer.
export function planMissileTransfers(inventory,rackIds,orders,turn,{destroyed=[],deactivated=[],allowedTypes=null}={}){
 check(Array.isArray(orders)&&Number.isInteger(turn)&&turn>=1,'Invalid missile transfer declaration');
 const used=new Set();
 return orders.map(o=>{
  const {reloadId,launcherId,code,direction}=o??{};
  check(reloadId!==launcherId&&!used.has(reloadId)&&!used.has(launcherId),'Each rack may participate in only one transfer per turn');
  check(rackIds[reloadId]==='reload-rack'&&rackIds[launcherId]&&rackIds[launcherId]!=='reload-rack','Transfer must use a reload rack');
  check(!destroyed.includes(reloadId)&&!deactivated.includes(reloadId)&&['load','unload'].includes(direction)&&!(direction==='load'&&destroyed.includes(launcherId)),'Reload rack or destination unavailable');
  check(!allowedTypes||allowedTypes.includes(code),'Missile type not permitted for this faction');
  const from=direction==='load'?reloadId:launcherId,to=direction==='load'?launcherId:reloadId;
  const a=inventory[from],b=inventory[to],t=missileType(code),r=missileRack(rackIds[to]);
  check(a&&b&&!a.magazineDestroyed&&!b.magazineDestroyed&&(missileCounts(a,rackIds[from])[code]??0)>0&&b.stored+t.spaces<=r.capacity&&(!r.onlyType||r.onlyType===code),'Invalid transfer stock or destination');
  used.add(reloadId);used.add(launcherId);return {turn,reloadId,launcherId,code,direction,from,to};
 });
}
export function resolveMissileTransfers(inventory,rackIds,plans,turn,{destroyed=[],allowedTypes=null}={}){
 const result=structuredClone(inventory),completed=[],cancelled=[];
 for(const p of plans){
  const a=result[p.from],b=result[p.to],t=missileType(p.code),r=missileRack(rackIds[p.to]);
  if(allowedTypes&&!allowedTypes.includes(p.code)||p.turn!==turn||destroyed.includes(p.reloadId)||!a||!b||a.magazineDestroyed||b.magazineDestroyed||!(missileCounts(a,rackIds[p.from])[p.code]>0)||b.stored+t.spaces>r.capacity){cancelled.push(p);continue;}
  result[p.from]=spendShipMissile(a,rackIds[p.from],p.code);
  const counts={...missileCounts(b,rackIds[p.to])};counts[p.code]=(counts[p.code]??0)+1;
  result[p.to]={...b,stored:b.stored+t.spaces,missileCounts:counts};completed.push(p);
 }
 return {inventory:result,completed,cancelled};
}

// RPP printed p. 28 restricts all TFS missile stocks, including the Freedom Base.
export function tfsMissileTypes(hull){
 return hull?.faction==='Tirrith Free State'||hull?.faction==='tirrith-free-state'||['civilian-freedom-station','civilian-freedom-station-2258'].includes(hull?.id)?['B','H','A']:null;
}
// Fleet setup deliberately exposes only source-reviewed executable payloads.
const liveRacks=new Set(['class-s-missile-rack','class-l-missile-rack','class-a-missile-rack','class-b-missile-rack','class-r-missile-rack','class-so-missile-rack','class-lh-missile-rack']);
export function purchaseShipMissiles(hull,loadouts={}){
 check(loadouts&&typeof loadouts==='object'&&!Array.isArray(loadouts),'Invalid ship missile loadouts');
 const mounts=[...(hull?.weaponMounts??[]).filter(m=>liveRacks.has(m.weaponId)),...(hull?.scs?.systems??hull?.systems??[]).filter(s=>s.kind==='reload-rack').map(s=>({id:s.id,weaponId:'reload-rack'}))];
 const tfs=!!tfsMissileTypes(hull);
 check(Object.keys(loadouts).every(id=>(hull?.faction==='Earth Alliance'||tfs)&&mounts.some(m=>m.id===id)),'Unknown or unsupported custom missile magazine');
 let points=0;const magazines={};
 for(const m of mounts){const p=purchaseMissileMagazine(m.weaponId,Object.hasOwn(loadouts,m.id)?loadouts[m.id]:null,{executableOnly:true});check(!tfs||Object.keys(p.counts).every(code=>['B','H','A'].includes(code)),'TFS missile type not permitted');magazines[m.id]=p.counts;points+=p.points;}
 return {magazines,points};
}
// A launch announcement includes the rack, not its selected warhead. Misses
// retain secrecy until scenario end. M is an explicit public launch exception.
export function publicShipMissileSalvo(salvo,{owner=false,scenarioOver=false}={}){
 if(!salvo.missileType||owner||scenarioOver||salvo.missileRevealed||salvo.missileType==='M')return salvo;
 const {missileType,ammunitionId,maximumTravelRange,missileRevealed,...publicFields}=salvo;
 return {...publicFields,name:'Missile'};
}

export function harmAttackModifier(salvo,target,turn){
 if(salvo.missileType!=='X')return 0;
 const ew=target.private_state?.trial?.ewAllocation??target.public_state?.ew;
 return ew?.turn===turn?Math.max(0,ew.offensive?.[salvo.sourceId]??0):0;
}
export function harmLossForTurn(trial,turn){return trial?.harmSensorLoss?.turn===turn?Math.max(0,trial.harmSensorLoss.loss):0;}
export function recordHarmHit(trial,turn,roll){
 check(Number.isInteger(turn)&&turn>=1&&Number.isInteger(roll)&&roll>=1&&roll<=6,'Invalid HARM hit');
 return {...trial,harmSensorLoss:{turn:turn+1,loss:harmLossForTurn(trial,turn+1)+roll}};
}
export function multiwarheadCount(salvo,activeCount){
 check(integer(activeCount),'Invalid fighter complement');
 return salvo.missileType==='M'?Math.min(6,activeCount,salvo.submunitionCount??6):salvo.count;
}

export function recordChaffHit(state,sourceId,turn){
 check(typeof sourceId==='string'&&sourceId&&Number.isInteger(turn)&&turn>=1,'Invalid chaff hit');
 const old=state.chaff?.turn===turn?state.chaff.sources:[];
 return {...state,chaff:{turn,sources:[...new Set([...old,sourceId])]}};
}
export function chaffPenalty(unit,turn=unit?.movement?.turn){
 const c=unit?.private_state?.trial?.chaff??unit?.chaff;
 return !!c&&c.turn===turn&&Array.isArray(c.sources)?-3*new Set(c.sources).size:0;
}

export function shipMagazineRackIds(hull){return Object.fromEntries([...(hull?.weaponMounts??[]).filter(m=>liveRacks.has(m.weaponId)).map(m=>[m.id,m.weaponId]),...(hull?.scs?.systems??hull?.systems??[]).filter(s=>s.kind==='reload-rack').map(s=>[s.id,'reload-rack'])]);}
export function missileTransferChoices(hull,trial,turn,{destroyed=[],deactivated=[]}={}){
 const ids=shipMagazineRackIds(hull),inventory=trial.ballisticLaunchers??{},out=[];
 for(const [reloadId,kind] of Object.entries(ids).filter(([,kind])=>kind==='reload-rack'))for(const [launcherId,weaponId] of Object.entries(ids).filter(([,kind])=>kind!=='reload-rack'))for(const direction of ['load','unload']){
 const from=direction==='load'?reloadId:launcherId;
 if(!inventory[from])continue;
 for(const code of Object.keys(missileCounts(inventory[from],ids[from]))){const o={reloadId,launcherId,code,direction};try{planMissileTransfers(inventory,ids,[o],turn,{destroyed,deactivated,allowedTypes:tfsMissileTypes(hull)});out.push(o);}catch{}}
 }
 return out;
}
export function commitShipMissileTransfers(hull,trial,turn,orders,condition,allocation){
 const ids=shipMagazineRackIds(hull);
 if(!Array.isArray(orders))throw new RangeError('Invalid missile transfers');
 if(!orders.length)return trial.missileTransfers?.length?{...trial,missileTransfers:[]}:trial;
 if(allocation.reactorShutdown||condition.commandDisabled||trial.jump?.maintaining)throw new RangeError('Reload racks cannot transfer this turn');
 const plans=planMissileTransfers(trial.ballisticLaunchers??{},ids,orders,turn,{destroyed:condition.destroyedSystems,deactivated:allocation.deactivated,allowedTypes:tfsMissileTypes(hull)});
 return {...trial,missileTransfers:plans};
}
export function finishShipMissileTransfers(hull,trial,turn,destroyed=[]){
 const plans=trial.missileTransfers??[];if(!plans.length)return {trial,completed:[],cancelled:[]};
 const r=resolveMissileTransfers(trial.ballisticLaunchers,shipMagazineRackIds(hull),plans,turn,{destroyed,allowedTypes:tfsMissileTypes(hull)});
 return {...r,trial:{...trial,ballisticLaunchers:r.inventory,missileTransfers:[]}};
}
export const missileTransferBlocks=(trial,mountId,turn)=>(trial.missileTransfers??[]).some(p=>p.turn===turn&&p.launcherId===mountId);

// The missile description specifies Piercing but no exception to the general
// 4 OEW paint and -4 rule. Apply those at impact without granting ship EW as
// a missile attack bonus. Fixed warheads roll no damage dice (no per-die loss).
export function piercingMissileEligibility(salvo,offensiveEW){return salvo.missileType!=='P'||offensiveEW>=4;}
