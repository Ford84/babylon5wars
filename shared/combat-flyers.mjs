import {NARN_ARMED_BREACHING_POD,isArmedBreachingPod} from './breaching-pod-catalog.mjs';
import {YACHT} from './armed-yacht.mjs';
import {ELITE_SHUTTLE_ID,isEliteArmedShuttle} from './elite-shuttle.mjs';
// B5W 2E: White Star v3 SCS; Kitchen Sink §§3.2.4, 3.3.11, 4.13, 6.2, 6.5–6.9, 8.5.3.1, 9.6, 10.1.
import UNI_PULSE_CANNON from './weapons/uni-pulse-cannon.mjs';
import LIGHT_FUSION_CANNON from './weapons/light-fusion-cannon.mjs';
import {shuttleWeapon} from './weapons/light-particle-gun.mjs';
import {jammerTargeting} from './jammers.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const int=(x,min=0)=>Number.isInteger(x)&&x>=min;
const mod=x=>(x%6+6)%6;
const facing=x=>int(x)&&x<6;
const gunIds=Object.freeze([1,2]);
// Version 3 SCS numbered diagram #1 is port-forward, #2 starboard-forward.
export const FLYER_CANNON_ARCS=Object.freeze({1:Object.freeze({verified:true,start:300,end:0,coverageDegrees:60}),2:Object.freeze({verified:true,start:0,end:60,coverageDegrees:60})});
export const COMBAT_FLYER=Object.freeze({id:'minbari-combat-flyer',kind:'combat-flyer',combatClass:'shuttle',cost:70,thrust:10,boxes:16,armour:1,offensiveBonus:4,initiativeBonus:10,rammingFactor:17,defence:Object.freeze({forward:9,aft:9,port:7,starboard:7}),weapon:Object.freeze({...LIGHT_FUSION_CANNON,gunIds})});
// Official Secundus v2 2E/SF card. Standard forward hex wedge (60 degrees).
export const LARISI=Object.freeze({id:'centauri-larisi-assault-shuttle',kind:'combat-flyer',combatClass:'shuttle',name:'Larisi Assault Shuttle',cost:30,thrust:8,boxes:9,armour:1,offensiveBonus:3,initiativeBonus:9,rammingFactor:10,defence:Object.freeze({forward:8,aft:8,port:8,starboard:8}),weapon:Object.freeze(shuttleWeapon(Object.freeze([1]))),source:Object.freeze({publication:'Centauri Secundus Assault Cruiser — Ships of the Fleet',revision:'Version 2: 2E/SF',sha256:'50a96c9da9a01c19d5fd12e60e8931a8d320a435b264be30005cadd29f5b5f31'})});
// Torotha Assault Frigate, Ships of the Fleet v2 2E/SF p.1: two optional 16-box craft, one forward gun.
export const ASSAULT_FLYER=Object.freeze({id:'minbari-assault-flyer',kind:'combat-flyer',combatClass:'shuttle',name:'Assault Flyer',cost:40,thrust:8,boxes:16,armour:1,offensiveBonus:3,initiativeBonus:10,rammingFactor:17,defence:Object.freeze({forward:9,aft:9,port:7,starboard:7}),weapon:Object.freeze({...LIGHT_FUSION_CANNON,gunIds:Object.freeze([1])}),source:Object.freeze({publication:'Minbari Torotha Assault Frigate — Ships of the Fleet',revision:'Version 2: 2E/SF',sha256:'d4a97d0db5f0613a6d46f106487cf6f4f9346c11c8fc31f70fcd66dcadc90e44'})});
// T'Loth Version 3: 2E/SF, printed T'Khar card and twelve individual tracks.
// Kitchen Sink 9.6: shuttle ramming factor = damage boxes + armour.
export const TKHAR=Object.freeze({id:'narn-tkhar-assault-shuttle',kind:'combat-flyer',combatClass:'shuttle',name:"T'Khar Assault Shuttle",cost:30,thrust:7,boxes:8,armour:2,offensiveBonus:2,initiativeBonus:9,rammingFactor:10,defence:Object.freeze({forward:9,aft:9,port:9,starboard:9}),weapon:Object.freeze({id:'tkhar-particle-gun',name:'Particle Gun',class:'Particle',damage:'1d6+5',rangePenaltyPerHex:-2,rechargeTurns:1,gunIds:Object.freeze([1])}),source:Object.freeze({publication:"Narn T'Loth Assault Cruiser — Ships of the Fleet",revision:'Version 3: 2E/SF',sha256:'d3a76c4040dd9b2abe0263ff883e164d2487222195d319b0f26958dc8421aca3'})});
// Rules Compendium printed p120 (PDF p121), Hades card.
export const HADES=Object.freeze({id:'earth-hades-assault-shuttle',kind:'combat-flyer',combatClass:'shuttle',name:'Hades Assault Shuttle',cost:30,thrust:6,boxes:10,armour:2,offensiveBonus:3,initiativeBonus:9,rammingFactor:12,defence:Object.freeze({forward:8,aft:8,port:8,starboard:8}),weapon:Object.freeze({...UNI_PULSE_CANNON,gunIds:Object.freeze([1])}),source:Object.freeze({publication:'Second Edition Rules Compendium',page:120,pdfPage:121})});
// Astur and Falenna v2 2E/WCR p1: 8-box Lakrit with one forward Plasma Blaster.
export const LAKRIT=Object.freeze({id:'centauri-lakrit-assault-shuttle',kind:'combat-flyer',combatClass:'shuttle',name:'Lakrit Assault Shuttle',cost:20,thrust:6,boxes:8,armour:1,offensiveBonus:1,initiativeBonus:9,rammingFactor:9,defence:Object.freeze({forward:9,aft:9,port:9,starboard:9}),weapon:Object.freeze({id:'lakrit-plasma-blaster',name:'Plasma Blaster',class:'Plasma',damage:'1d3+2',damageDiceSides:3,damageLossPerHex:1,rangePenaltyPerHex:-2,rechargeTurns:1,gunIds:Object.freeze([1])}),source:Object.freeze({publication:'Wars of the Centauri Republic — Centauri Astur Assault Ship and Falenna Garrison Ship',revision:'Version 2: 2E/WCR',page:1,sha256:'fbf929010f8238753664185325a8496db7556d2a65165b0934537bdcbcdff9bc'})});
const lakritSources=Object.freeze({'centauri-astur-v2-2e-wcr':'fbf929010f8238753664185325a8496db7556d2a65165b0934537bdcbcdff9bc','centauri-astur-v2-2e-wcr-1985':'fbf929010f8238753664185325a8496db7556d2a65165b0934537bdcbcdff9bc','centauri-astur-v2-2e-wcr-2005':'fbf929010f8238753664185325a8496db7556d2a65165b0934537bdcbcdff9bc','centauri-falenna-v2-2e-wcr':'5ec56bc39bf31b6bba72420df11f284e6a51fdc4977c70892c8a33309d06cc3c','centauri-falenna-v2-2e-wcr-1975':'5ec56bc39bf31b6bba72420df11f284e6a51fdc4977c70892c8a33309d06cc3c','centauri-orto-v3-2e-wcr':'aa187ca0131b53bf1d2f077d592eef61cc88b462f0856429d61714b6c032b62f'});
export function lakritCapacityForHull(h){return h?.faction==='Centauri Republic'&&Object.hasOwn(lakritSources,h.id)&&h.source?.sha256===lakritSources[h.id]?(h.id==='centauri-orto-v3-2e-wcr'?12:h.id.startsWith('centauri-astur-')?24:6):0;}
export const LARISI_ARCS=Object.freeze({1:Object.freeze({verified:true,start:330,end:30,coverageDegrees:60})});
export function armedShuttleProfile(craft){const id=craft?.craftType??craft?.stats?.id??craft?.id;if(id===ELITE_SHUTTLE_ID&&isEliteArmedShuttle(craft))return craft.stats;if(id===NARN_ARMED_BREACHING_POD.id)return NARN_ARMED_BREACHING_POD;if(id===YACHT.id)return YACHT;if(id===LARISI.id)return LARISI;if(id===LAKRIT.id)return LAKRIT;if(id===ASSAULT_FLYER.id)return ASSAULT_FLYER;if(id===TKHAR.id)return TKHAR;if(id===HADES.id)return HADES;if(id===COMBAT_FLYER.id||craft?.kind==='combat-flyer'&&!craft.craftType)return COMBAT_FLYER;return null;}
export function armedShuttleArcs(craft){const p=armedShuttleProfile(craft);return p===LAKRIT||p===LARISI||p===ASSAULT_FLYER||p===TKHAR||p===HADES||p===YACHT||p===NARN_ARMED_BREACHING_POD||isEliteArmedShuttle(craft)?LARISI_ARCS:p===COMBAT_FLYER?FLYER_CANNON_ARCS:{};}
export function armedShuttleName(craft){if(armedShuttleProfile(craft)===NARN_ARMED_BREACHING_POD)return NARN_ARMED_BREACHING_POD.name;return isEliteArmedShuttle(craft)?'Elite Armed Shuttle (Provisional)':armedShuttleProfile(craft)===YACHT?YACHT.name:armedShuttleProfile(craft)===LAKRIT?LAKRIT.name:armedShuttleProfile(craft)===LARISI?'Larisi Assault Shuttle':armedShuttleProfile(craft)===ASSAULT_FLYER?'Assault Flyer':armedShuttleProfile(craft)===TKHAR?TKHAR.name:armedShuttleProfile(craft)===HADES?HADES.name:'Combat Flyer';}
export function createArmedShuttles(carrier,count,profile,capacity,reviewedMaximum=profile===LAKRIT?24:profile===LARISI||profile===TKHAR?12:2){check([LAKRIT,LARISI,COMBAT_FLYER,ASSAULT_FLYER,TKHAR,HADES].includes(profile)&&int(count)&&int(capacity)&&count<=capacity&&int(reviewedMaximum)&&capacity<=reviewedMaximum,'Invalid armed shuttle complement');check(typeof carrier?.id==='string'&&typeof carrier.owner_id==='string','Carrier and owner required');return Array.from({length:count},(_,i)=>({id:carrier.id+(profile===LAKRIT?'-lakrit-':profile===LARISI?'-larisi-':profile===ASSAULT_FLYER?'-assault-flyer-':profile===TKHAR?'-tkhar-':profile===HADES?'-hades-':'-flyer-')+(i+1),kind:'combat-flyer',craftType:profile.id,owner_id:carrier.owner_id,carrierId:carrier.id,slot:i+1,status:'aboard',damage:0,lastDamagedTurn:0,lastDropoutTurn:0,weaponHistory:{},q:carrier.q,r:carrier.r,facing:carrier.facing,motionFacing:carrier.motionFacing??carrier.facing,speed:carrier.speed??0,rolled:false}));}
export function flyerPurchase(count,{capacity=2,hullCost=750}={}){check(int(count)&&int(capacity)&&count<=capacity&&int(hullCost),'Invalid Flyer complement');return {count,craftCost:count*COMBAT_FLYER.cost,totalCost:hullCost+count*COMBAT_FLYER.cost};}
export function createCombatFlyers(carrier,count){flyerPurchase(count);check(typeof carrier?.id==='string'&&typeof carrier.owner_id==='string','Carrier and owner required');return Array.from({length:count},(_,i)=>({id:`${carrier.id}-flyer-${i+1}`,kind:'combat-flyer',owner_id:carrier.owner_id,carrierId:carrier.id,slot:i+1,status:'aboard',damage:0,lastDamagedTurn:0,lastDropoutTurn:0,weaponHistory:{},q:carrier.q,r:carrier.r,facing:carrier.facing,motionFacing:carrier.motionFacing??carrier.facing,speed:carrier.speed??0,rolled:false}));}
const deployed=x=>!!armedShuttleProfile(x)&&x.status==='deployed'&&int(x.damage)&&x.damage<armedShuttleProfile(x).boxes;
const heading=x=>mod((x.motionFacing??x.facing)+(x.speed<0?3:0));
const sameHex=(a,b)=>a.q===b.q&&a.r===b.r;
const position=x=>x&&Number.isInteger(x.q)&&Number.isInteger(x.r)&&Number.isInteger(x.speed)&&facing(x.facing)&&facing(x.motionFacing??x.facing);
export function flyerInitiative(craft,turn,die){check(int(turn,1)&&int(die,1)&&die<=20,'Invalid initiative roll');const launchPenalty=craft.launchedTurn===turn-1?-10:0,bonus=armedShuttleProfile(craft)?.initiativeBonus??10;return {roll:die,bonus,launchPenalty,total:die+bonus+launchPenalty};}
export function flyerCarrierInitiativeModifier(lastHangarTurn,turn){return lastHangarTurn===turn-1?-4:0;}
// Shared hangar accounting: other occupants/actions are authoritative server counts.
export function applyFlyerHangar({carrier,flyers,turn,launch=[],recover=[],loss=[],capacity,rate,otherOccupied=0,otherActions=0,available,phase,launchFacings=null,compatibleRecoveryIds=[]}){
 check(phase==='hangar'&&int(turn,1)&&position(carrier)&&Array.isArray(flyers)&&[capacity,rate,otherOccupied,otherActions].every(x=>int(x))&&typeof available==='boolean','Invalid hangar snapshot');
 check([launch,recover,loss].every(Array.isArray)&&new Set([...launch,...recover,...loss]).size===launch.length+recover.length+loss.length,'Duplicate hangar selection');
 const own=flyers.filter(x=>x.carrierId===carrier.id&&x.status==='aboard');const get=id=>flyers.find(x=>x.id===id);
 check(new Set(flyers.map(x=>x.id)).size===flyers.length,'Duplicate Flyer ID');
 check(loss.every(id=>own.some(x=>x.id===id))&&launch.every(id=>own.some(x=>x.id===id)),'Invalid aboard Flyer');
 check(otherOccupied+own.length-loss.length<=capacity,'Resolve damaged hangar losses first');
 check(!launch.length&&!recover.length||available&&launch.length+recover.length+otherActions<=rate,'Hangar unavailable or rate exceeded');
 check(Array.isArray(compatibleRecoveryIds),'Verified recovery compatibility required');
 check(recover.every(id=>{const x=get(id);return deployed(x)&&(x.carrierId===carrier.id||compatibleRecoveryIds.includes(id))&&x.owner_id===carrier.owner_id&&position(x)&&sameHex(x,carrier)&&heading(x)===heading(carrier)&&Math.abs(x.speed)>=Math.abs(carrier.speed)&&Math.abs(x.speed)<=Math.abs(carrier.speed)+armedShuttleProfile(x).thrust;}),'Invalid recovery geometry');
 check(otherOccupied+own.length-loss.length-launch.length+recover.length<=capacity,'Insufficient hangar space');
 const launchHeading=id=>launchFacings?.[id]??carrier.facing;check(launch.every(id=>facing(launchHeading(id))),'Invalid verified launch facing');
 return {flyers:flyers.map(x=>loss.includes(x.id)?{...x,status:'destroyed',damage:armedShuttleProfile(x).boxes}:launch.includes(x.id)?{...x,status:'deployed',q:carrier.q,r:carrier.r,facing:launchHeading(x.id),motionFacing:carrier.motionFacing??carrier.facing,speed:carrier.speed,launchedTurn:turn,movement:null}:recover.includes(x.id)?{...x,status:'aboard',carrierId:carrier.id,movement:null}:x),hangarActionTurn:launch.length+recover.length?turn:null};
}
const vectors=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
export function startFlyerMovement(craft,turn){check(deployed(craft)&&position(craft)&&int(turn,1)&&craft.movement?.turn!==turn,'Invalid movement start');return {...craft,movement:{turn,remaining:Math.abs(craft.speed),spent:0,started:false,delay:craft.movement?.delay??0,slideDirection:null,normalSinceSlide:true,combatPivot:false,complete:false,history:[]}};}
export function moveCombatFlyer(craft,action,{turn,phase='movement',allMovementComplete=false}={}){
 check(deployed(craft)&&position(craft)&&craft.movement?.turn===turn&&action&&typeof action.type==='string','Invalid Flyer move');
 const n=structuredClone(craft),m=n.movement;let cost=0,path=[];
 const requireDirection=()=>check([-1,1].includes(action.direction),'Invalid direction');
 const travel=()=>heading(n);
 const normaliseOpposite=()=>{if(mod(n.facing-n.motionFacing)===3){n.motionFacing=n.facing;n.speed=-n.speed;}};
 const advance=dir=>{const [q,r]=vectors[dir];n.q+=q;n.r+=r;path.push({q:n.q,r:n.r});m.remaining--;m.delay=Math.max(0,m.delay-1);};
 if(action.type==='combat-pivot'){
  check(phase==='combat-pivot'&&allMovementComplete&&m.complete&&!m.combatPivot,'Combat pivot not available');
  check(Number.isInteger(action.steps)&&Math.abs(action.steps)>=1&&Math.abs(action.steps)<=3,'Invalid pivot angle');cost=3*Math.abs(action.steps);n.facing=mod(n.facing+action.steps);normaliseOpposite();m.combatPivot=true;
 }else{
  check(phase==='movement'&&!m.complete,'Movement closed');
  switch(action.type){
   case 'speed':{check(!m.started&&Number.isInteger(action.change)&&action.change!==0&&[0,3].includes(mod(n.facing-n.motionFacing)),'Speed change requires start and aligned facing');cost=Math.abs(action.change);n.speed+=action.change;m.remaining=Math.abs(n.speed);if(m.delay>0)m.delay=Math.max(0,m.delay+Math.ceil(Math.abs(n.speed)/3)-Math.ceil(Math.abs(craft.speed)/3));break;}
   case 'advance':{check(int(action.hexes,1)&&action.hexes<=m.remaining,'Invalid advance');for(let i=0;i<action.hexes;i++)advance(travel());m.normalSinceSlide=true;break;}
   case 'slide':{requireDirection();check(m.remaining>0&&m.normalSinceSlide&&(m.slideDirection===null||m.slideDirection===action.direction),'Invalid slide');cost=1;advance(mod(travel()+action.direction));m.normalSinceSlide=false;m.slideDirection=action.direction;break;}
   case 'turn':{requireDirection();check((action.steps??1)===1&&m.delay===0,'Shuttles cannot snap turn or ignore delay');const delay=Math.ceil(Math.abs(n.speed)/3),shorten=action.shortenBy??0;check(int(shorten)&&shorten<=Math.max(0,delay-1),'Invalid turn shortening');cost=Math.max(1,delay)+shorten;n.motionFacing=mod(n.motionFacing+action.direction);n.facing=n.motionFacing;m.delay=delay-shorten;break;}
   case 'pivot':{check(Number.isInteger(action.steps)&&Math.abs(action.steps)>=1&&Math.abs(action.steps)<=3,'Invalid pivot angle');cost=Math.abs(action.steps);n.facing=mod(n.facing+action.steps);normaliseOpposite();break;}
   case 'roll':cost=1;n.rolled=!n.rolled;break;
   case 'done':check(m.remaining===0,'Complete movement first');m.complete=true;break;
   default:throw new RangeError('Unsupported shuttle manoeuvre (no jinking)');
  }
 }
 check(m.spent+cost<=armedShuttleProfile(craft).thrust,'Insufficient Flyer thrust');m.spent+=cost;m.started=true;m.history.push({type:action.type,cost,path,facing:n.facing,motionFacing:n.motionFacing,speed:n.speed});return n;
}
// Same-hex and directional defence are supplied by existing authoritative geometry.
export function flyerDefence(direction){check(Object.hasOwn(COMBAT_FLYER.defence,direction),'Resolve incoming direction first');return COMBAT_FLYER.defence[direction];}
export function flyerAttackPreview(craft,target,{gun,turn,range,baseDefence,arcVerified,arcAllows,lineOfSight,intercept=0,otherModifier=0,jammer={},shieldModifier=0,interceptorWeb=0,targetJinking=0}={}){
 check(deployed(craft)&&target&&target.owner_id!==craft.owner_id&&armedShuttleProfile(craft).weapon.gunIds.includes(gun)&&int(turn,1)&&int(range)&&int(baseDefence)&&Number.isInteger(intercept)&&intercept<=0&&Number.isInteger(otherModifier)&&Number.isInteger(shieldModifier)&&shieldModifier<=0&&Number.isInteger(interceptorWeb)&&interceptorWeb<=0&&int(targetJinking),'Invalid Flyer targeting');
 check(typeof target.id==='string','Target ID required');
 const p=armedShuttleProfile(craft),offensiveBonus=Math.max(0,p.offensiveBonus-(craft.mineDetectionSpent??0)),base=p.weapon.rangePenaltyPerHex*range,j=jammerTargeting({baseRangePenalty:base,offensiveEW:0,ordinaryLockOn:true,jammer});const extraJammer=j.rangePenalty-base,defensive=Math.min(extraJammer,-targetJinking);const pivotPenalty=craft.movement?.turn===turn&&craft.movement.combatPivot?-1:0;
 const blockers=[];if(isArmedBreachingPod(craft)&&craft.podAttachment)blockers.push('Attached pod cannot fire');if(arcVerified!==true||arcAllows!==true)blockers.push('Verified numbered firing arc required');if(lineOfSight!==true)blockers.push('Clear line of sight required');if(craft.weaponHistory?.[gun]===turn)blockers.push('Cannon already used');if(craft.movement?.turn!==turn||!craft.movement.complete)blockers.push('Movement not complete');if(['destroyed','aboard','escaped','dropped-out'].includes(target.status))blockers.push('Target unavailable');
 return {ready:blockers.length===0,blockers,gun,targetId:target.id,turn,...(p.weapon.damageLossPerHex?{range}:{}),baseDefence,offensiveBonus,defensiveEW:0,rangePenalty:base,jammerPenalty:extraJammer,defensivePenalty:defensive,pivotPenalty,intercept,shieldModifier,...(interceptorWeb?{interceptorWeb}:{}),otherModifier,threshold:baseDefence+offensiveBonus+base+defensive+pivotPenalty+intercept+shieldModifier+interceptorWeb+otherModifier};
}
export function resolveFlyerShot(craft,preview,roll,damageDie){
 check(deployed(craft)&&!(isArmedBreachingPod(craft)&&craft.podAttachment)&&preview?.ready===true&&armedShuttleProfile(craft).weapon.gunIds.includes(preview.gun)&&int(preview.turn,1)&&craft.weaponHistory?.[preview.gun]!==preview.turn&&Number.isInteger(preview.threshold)&&int(roll,1)&&roll<=20,'Invalid or spent Flyer shot');
 const hit=roll<=preview.threshold,w=armedShuttleProfile(craft).weapon,linked=w.linked===true,dice=linked?damageDie:[damageDie];
 if(hit)check(Array.isArray(dice)&&dice.length===(linked?w.guns:1)&&dice.every(d=>int(d,1)&&d<=(w.damageDiceSides??6)),'Invalid damage dice');
 if(w.damageLossPerHex)check(int(preview.range),'Range required for diminishing damage');
 const volleys=hit?dice.map(d=>Math.max(0,d+Number(w.damage.match(/\+([0-9]+)$/)?.[1]??0)-(w.damageLossPerHex??0)*(preview.range??0))):[];
 return {craft:{...craft,weaponHistory:{...craft.weaponHistory,[preview.gun]:preview.turn}},result:{gun:preview.gun,targetId:preview.targetId,roll,threshold:preview.threshold,hit,damage:volleys[0]??0,...(linked?{volleys}:{}),class:w.class,mode:'standard'}};
}
// Use separately for each incoming volley after shields/special weapon effects; never pool linked hits.
export function applyFlyerDamage(craft,volleys,turn){check(deployed(craft)&&Array.isArray(volleys)&&int(turn,1),'Invalid damage target');const p=armedShuttleProfile(craft);let damage=craft.damage;const results=volleys.map(v=>{check(int(v.damage)&&['normal','half','ignore'].includes(v.armourMode),'Explicit damage/armour mode required');const armour=v.armourMode==='ignore'?0:v.armourMode==='half'?Math.floor(p.armour/2):p.armour;const applied=Math.min(p.boxes-damage,Math.max(0,v.damage-armour));damage+=applied;return {applied,armour};});return {craft:{...craft,damage,status:damage===p.boxes?'destroyed':craft.status,lastDamagedTurn:damage>craft.damage?turn:craft.lastDamagedTurn},results};}
export function flyerDropout(craft,{turn,roll=null,voluntary=false,modifier=0,phase,forced=false}={}){check(deployed(craft)&&int(turn,1)&&Number.isInteger(modifier)&&craft.lastDropoutTurn!==turn&&(phase==='dropout'||forced),'Invalid dropout timing');const remaining=armedShuttleProfile(craft).boxes-craft.damage;const required=armedShuttleProfile(craft)===COMBAT_FLYER&&craft.lastDamagedTurn===turn&&remaining<10;if(required&&!voluntary&&!forced)check(int(roll,1)&&roll<=10,'D10 dropout roll required');const dropped=forced||voluntary||required&&roll+modifier>remaining;return {...craft,lastDropoutTurn:turn,status:dropped?'dropped-out':craft.status};}
// Group up to six independent shuttles for enemy EW only; no movement/combat formation.
export function validateFlyerEWGroup(ids,units){check(Array.isArray(ids)&&ids.length>=1&&ids.length<=6&&new Set(ids).size===ids.length&&ids.every(id=>units.some(x=>x.id===id&&x.status==='deployed'&&['shuttle','combat-flyer'].includes(x.kind))),'Invalid shuttle EW group');const selected=ids.map(id=>units.find(x=>x.id===id));check(selected.every(x=>x.owner_id===selected[0].owner_id),'Mixed-owner EW group');return [...ids];}

export const isAssaultShuttle=craft=>[LAKRIT,LARISI,ASSAULT_FLYER,TKHAR,HADES].includes(armedShuttleProfile(craft));
export const assaultShuttleProfileForHull=h=>h?.assaultShuttleComplement?.id===LAKRIT.id&&lakritCapacityForHull(h)>0?LAKRIT:h?.assaultShuttleComplement?.id==='larisi'?LARISI:h?.assaultShuttleComplement?.id==='minbari-assault-flyer'?ASSAULT_FLYER:h?.assaultShuttleComplement?.id==='narn-tkhar-assault-shuttle'&&h.faction==='Narn Regime'?TKHAR:h?.assaultShuttleComplement?.id===HADES.id&&h.faction==='Earth Alliance'?HADES:null;
