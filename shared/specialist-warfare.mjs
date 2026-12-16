import {isFirstOneTechnology} from './first-one-technology.mjs';
import {reviewedPlanetKillerProfile} from './planet-killer-source-layout.mjs';
import {reviewedShadowOutpostProfile} from './shadow-outpost-source.mjs';
// Rules Compendium: Mine Detection and Minesweepers; Kitchen Sink §§9.6.3, 9.9.3–9.9.7.
// Pure scenario-domain operations; not yet connected to battle phase commands.
const safeKey=s=>typeof s==='string'&&s.length>0&&!['__proto__','constructor','prototype'].includes(s);
const integer=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
const need=(condition,message)=>{if(!condition)throw new RangeError(message)};
const hex=p=>p&&Number.isSafeInteger(p.q)&&Number.isSafeInteger(p.r);
export function mineDistance(a,b){need(hex(a)&&hex(b),'Invalid mine coordinates');const q=a.q-b.q,r=a.r-b.r;return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));}
export function effectiveMineSignature(mine){
 const base=mine.active&&mine.kind==='dew'?mine.activeSignature:mine.signature;
 need(Number.isSafeInteger(base),'Invalid mine signature');return mine.obscured===true?Math.ceil(base*1.5):base;
}
// Bonus is independent of purchased EW and cannot be reassigned to other missions.
// Caller must pass authoritative available EW/offensive bonus after other spending.
export function mineDetectionAllocation(unit,allocated){
 need(integer(allocated)&&integer(unit?.available)&&allocated<=unit.available,'Mine detection exceeds remaining allocation');
 if(unit.kind==='ship'){const bonus=unit.minesweeperBonus??0;need(integer(bonus),'Invalid minesweeper bonus');return {spent:allocated,pulse:allocated+bonus,bonus};}
 need(['fighter','shuttle','minesweeping-shuttle'].includes(unit.kind),'Invalid detector type');
 if(unit.kind==='minesweeping-shuttle'){need(unit.available<=4,'Minesweeping shuttle offensive bonus is four');return {spent:allocated,pulse:allocated,bonus:0};}
 return {spent:allocated,pulse:Math.floor(allocated/2),bonus:0};
}
export function mineDetectionAt(unit,mine,allocated){
 const {pulse}=mineDetectionAllocation(unit,allocated),threshold=mineDistance(unit,mine)+effectiveMineSignature(mine);
 // Even a signature-zero mine in the same hex is not revealed by a unit which has no detection mission or bonus.
 const detected=pulse>0&&pulse>=threshold;return {detected,pulse,threshold,generalLock:detected?pulse-threshold:0};
}
// Batch validation precedes revelation. Input units/allocations are server-side;
// clients must not receive the master mine list or unobserved targeting instructions.
export function resolveMineDetection({turn,mines,units,allocations,previous={}}){
 need(integer(turn,1)&&Array.isArray(mines)&&Array.isArray(units)&&allocations&&typeof allocations==='object','Invalid detection batch');
 const ids=new Set(units.map(u=>u.id));need(ids.size===units.length&&units.every(u=>safeKey(u.id)&&safeKey(u.side)&&hex(u)),'Invalid detector roster');
 need(Object.keys(allocations).every(id=>ids.has(id)),'Unknown detector');
 const mineIds=new Set(mines.map(m=>m.id));need(mineIds.size===mines.length&&mines.every(m=>safeKey(m.id)&&safeKey(m.side)&&hex(m)),'Invalid mine roster');
 for(const u of units)mineDetectionAllocation(u,allocations[u.id]??0);
 const seen=structuredClone(previous),general={};
 for(const u of units){for(const m of mines){if(u.side===m.side||m.destroyed===true)continue;const d=mineDetectionAt(u,m,allocations[u.id]??0);if(!d.detected)continue;
  const side=seen[u.side]??(seen[u.side]={});if(!Object.hasOwn(side,m.id))side[m.id]={firstSeenTurn:turn};
  (general[u.id]??(general[u.id]={}))[m.id]=d.generalLock;
 }}
 return {turn,seen,general};
}
// Specific lock-on must be paid for on a later turn, by a ship only.
export function mineSpecificLock({turn,unit,mine,seen,offensiveEW}){
 need(unit?.kind==='ship'&&integer(offensiveEW,1)&&integer(unit.available)&&offensiveEW<=unit.available,'Specific mine lock requires available ship offensive EW');
 const contact=seen?.[unit.side]?.[mine.id];need(contact&&integer(contact.firstSeenTurn,1)&&contact.firstSeenTurn<turn,'Specific lock requires mine detected in an earlier turn');
 return {mineId:mine.id,unitId:unit.id,side:unit.side,offensiveEW,type:mine.kind};
}
export function mineContactView({side,mines,seen,specificLocks=[]}){
 return mines.filter(m=>!m.destroyed&&(m.side===side||Object.hasOwn(seen?.[side]??{},m.id))).map(m=>{
  if(m.side===side)return structuredClone(m);
  const identified=specificLocks.some(l=>l.mineId===m.id&&l.side===side);return {id:m.id,q:m.q,r:m.r,...(identified?{kind:m.kind}:{})};
 });
}
export function mineAttackNumber({mine,rangePenalty,fireControl,generalLock=0,specificEW=0,visible,damaging=true,proximity=false}){
 need(visible===true&&damaging===true&&!proximity,'Mine must be visible and specifically targeted by a damaging weapon');
 need(Number.isInteger(rangePenalty)&&rangePenalty<=0&&Array.isArray(fireControl)&&fireControl.length===3&&integer(generalLock)&&integer(specificEW),'Invalid mine attack inputs');
 const fc=Number.isInteger(fireControl[1])?fireControl[1]:Number.isInteger(fireControl[2])?fireControl[2]-4:null;need(fc!==null,'Weapon cannot target a mine');
 return 12-effectiveMineSignature(mine)+fc+rangePenalty*(specificEW>0?1:2)+generalLock+specificEW;
}
export function mineDamage(mine,damage){
 need(integer(damage)&&['proximity','captor','dew'].includes(mine.kind),'Invalid mine damage');
 if(mine.kind!=='dew')return {...mine,destroyed:mine.destroyed===true||damage>0};
 need(integer(mine.armour)&&integer(mine.boxes,1)&&integer(mine.marked??0)&& (mine.marked??0)<=mine.boxes,'Invalid DEW mine track');
 const marked=Math.min(mine.boxes,(mine.marked??0)+Math.max(0,damage-mine.armour));return {...mine,marked,destroyed:marked===mine.boxes||mine.destroyed===true};
}
export function minesweepingUpgradeCost(shuttlePoints){need(integer(shuttlePoints),'Invalid shuttle cost');return Math.max(10,Math.ceil(shuttlePoints*.2));}

// Original Tavor WCR 3:2E/WCR p1; Kitchen Sink §8.7.1, Compendium Mass Driver.
// Staged card: deliberately not in the ordinary weapon catalogue yet.
export const MASS_DRIVER_SOURCE=Object.freeze({id:'mass-driver',class:'Matter',modes:Object.freeze(['Standard']),powerRequired:9,damage:'8d10+60',rangePenaltyPerHex:-1,rangeHexesPerStep:6,fireControl:Object.freeze([2,null,null]),intercept:null,armingTurns:4,sourceSha256:'123330705b271b7f8ca47794e94e58fd1e2dd21b1cddb5ad9bb234718a924040'});
export function massDriverEligibility(shooter,target){
 if(shooter?.speed!==0)return {allowed:false,reason:'Mass Driver launching unit must be at speed zero'};
 if(target?.kind==='planet')return {allowed:false,scenarioOnly:true,reason:'Planetary bombardment requires a dedicated scenario'};
 if(!target||target.speed!==0)return {allowed:false,reason:'Mass Driver target must be immobile'};
 if(target.isBase===true||target.class==='base'||target.class==='enormous'||target.totalDerelict===true)return {allowed:true};
 return {allowed:false,reason:'A stationary ordinary ship may still evade with manoeuvring jets'};
}
export function massDriverDamage(dice){need(Array.isArray(dice)&&dice.length===8&&dice.every(n=>integer(n,1)&&n<=10),'Mass Driver requires eight d10 results');return dice.reduce((a,b)=>a+b,60);}
// Caller resolves the facing structure and any defender aspect choice using the
// normal ship/base geometry. No location roll, armour or overflow is applied.
export function massDriverStructureDamage({track,damage}){
 need(track?.kind==='structure'&&integer(track.capacity,1)&&integer(track.marked)&&track.marked<=track.capacity&&integer(damage),'Expected facing structure track');
 const applied=Math.min(damage,track.capacity-track.marked);return {track:{...track,marked:track.marked+applied},applied,discarded:damage-applied,destroyed:track.marked+applied===track.capacity};
}

// No public ship may mount the staged weapon. The synthetic test hull's
// verified geometry is a fixture, never a claim about the Tavor SCS.
export function massDriverResearchMount(hull,mount){return typeof hull?.id==='string'&&hull.id.startsWith('custom-test:mass-driver-')&&mount?.weaponId==='mass-driver'&&mount.arc?.verified===true;}
// Compendium PDF p91: only a total derelict lacks local manoeuvring escape.
// Conservative research interpretation: require physical destruction of every
// reviewed engine and thruster, not a temporary shutdown, spent thrust or flag.
// Gravitic/organic and other specialist propulsion remain unreviewed.
export function massDriverTotalDerelict(target,hull){
 if(target?.speed!==0||!hull||hull.graviticDrive||hull.shadowEquipment||hull.powerModel==='capacitor'||!['capital','heavy_combat'].includes(hull.class))return false;
 const trial=target.private_state?.trial,damage=trial?trial.condition?.damage:target.public_state?.damage;
 if(!damage?.tracks||damage.shipDestroyed||target.withdrawn)return false;
 const systems=hull.scs?.systems??[],engines=systems.filter(s=>s.kind==='engine'),thrusters=systems.filter(s=>s.kind==='thruster');
 return engines.length>0&&thrusters.length>0&&[...engines,...thrusters].every(s=>s.verified===true&&integer(s.boxes,1)&&integer(damage.tracks[s.id]?.marked)&&damage.tracks[s.id].marked===s.boxes);
}
// Compendium Hyperspace Travel, Kitchen Sink §§12.5.7, 12.5.13. Single-map
// hyperspace uses ordinary weapon rules and the actual post-current positions.
// Hidden endpoints cannot use the public damage/target-eligibility path.
export const massDriverDarkMatterHexes=hazards=>(hazards??[]).filter(h=>h.type==='dark-matter-cloud').flatMap(h=>h.hexes??[]);
export function massDriverResearchTerrain(terrain,terrainHazards=[],shooter=null,target=null){
 if(!['clear-space','nebula','hyperspace'].includes(terrain)||!Array.isArray(terrainHazards)||shooter?.contactOnly||target?.contactOnly)return false;
 const clouds=massDriverDarkMatterHexes(terrainHazards);
 if(!clouds.length)return !terrainHazards.some(h=>h.type==='dark-matter-cloud');
 return [shooter,target].every(u=>u&&integer(u.q,-Number.MAX_SAFE_INTEGER)&&integer(u.r,-Number.MAX_SAFE_INTEGER)&&!clouds.some(p=>p.q===u.q&&p.r===u.r));
}
export function massDriverResearchTarget(shooter,target,hull,isBase=false){
 const e=massDriverEligibility(shooter,{...target,class:hull?.class,isBase,totalDerelict:massDriverTotalDerelict(target,hull)});if(!e.allowed)return e;
 if(!hull||['fighter-flight','shuttle','combat-flyer','planet'].includes(target.kind))return {allowed:false,reason:'Mass Driver requires a reviewed ship or base'};
 if(!['capital','heavy_combat','base','enormous'].includes(hull.class)&&!isBase)return {allowed:false,reason:'No printed Mass Driver fire control for this derelict size'};
 const trial=target.private_state?.trial,adaptive=trial?.advancedSystems?.adaptiveArmour;
 // The reviewed enormous targets are exceptions to the *defence* gate only.
 // Their motion gate still applies, and a stationary ordinary First One ship
 // is not automatically a total derelict. No race-based geometry is inferred.
 const shadow=!!hull.shadowEquipment,capacitor=hull.powerModel==='capacitor',firstOne=isFirstOneTechnology(hull);
 const outpost=shadow&&reviewedShadowOutpostProfile(hull),planetKiller=capacitor&&reviewedPlanetKillerProfile(hull);
 if(trial?.chameleon||((shadow||capacitor||firstOne)&&!outpost&&!planetKiller))return {allowed:false,reason:'Mass Driver specialist defences require further research'};
 if(trial&&outpost&&!trial.condition?.damage?.specialist?.diffusers)return {allowed:false,reason:'Mass Driver requires authoritative Shadow diffuser damage state'};
 if(trial&&planetKiller&&(!trial.vorlonPower?.capacitors?.power_capacitor||!trial.advancedSystems))return {allowed:false,reason:'Mass Driver requires authoritative capacitor and shield state'};
 if((adaptive&&!hull.adaptiveArmour)||(trial&&hull.adaptiveArmour&&(!adaptive||!adaptive.allocated||!integer(adaptive.allocated.matter??0))))return {allowed:false,reason:'Mass Driver requires reviewed adaptive armour state'};
 return {allowed:true};
}
