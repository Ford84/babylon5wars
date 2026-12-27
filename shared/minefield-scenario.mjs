// WCR Rev. 1, Mines (pp. 42–43); Kitchen Sink §§9.9.1–9.9.8.
// Server-authored scenario records only. No public admission until the combat
// pipeline for all mine types and specialist craft is accepted.
import {isTfsFaction,validateTfsSupplier} from './tfs-equipment-policy.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {hexInHazard} from './terrain-hazards.mjs';
import {mineDistance} from './specialist-warfare.mjs';
const check=(ok,message)=>{if(!ok)throw new RangeError(message)};
const integer=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
const identifier=x=>typeof x==='string'&&x.length>0&&!['__proto__','prototype','constructor'].includes(x);
const freeze=x=>Object.freeze(x);
export const CENTAURI_MINE_CARDS=freeze({
 rakir:freeze({name:'Rakir',kind:'proximity',cost:10,range:1,damage:16,signature:4}),
 karan:freeze({name:'Karan',kind:'captor',cost:14,range:6,accuracy:4,damage:16,signature:4}),
 kota:freeze({name:'Kota',kind:'captor',cost:18,range:10,accuracy:4,damage:12,signature:4}),
 'acar-a':freeze({name:'Acar-A',kind:'dew',cost:15,range:5,accuracy:3,signature:2,activeSignature:1,armour:2,boxes:4,weaponId:'particle-projector',rechargeTurns:2}),
 'acar-b':freeze({name:'Acar-B',kind:'dew',cost:20,range:6,accuracy:4,signature:3,activeSignature:1,armour:2,boxes:4,weaponId:'light-particle-beam',rechargeTurns:1})
});
export const MINE_TARGET_CLASSES=freeze(['capital','medium','fighter']);
export function centauriMinefieldCost(cardIds){
 check(Array.isArray(cardIds)&&cardIds.every(id=>Object.hasOwn(CENTAURI_MINE_CARDS,id)),'Unknown Centauri mine card');
 if(!cardIds.length)return 0;
 const cards=cardIds.map(id=>CENTAURI_MINE_CARDS[id]),classes=new Set(cards.map(c=>c.kind));
 // Fractions are rounded up to whole CP; no fractional fleet balance.
 return Math.ceil((100+cards.reduce((n,c)=>n+c.cost,0))*(10+classes.size-1)/10);
}
export function initialiseMinefieldScenario({mapPreset,scenario,ships,players,config}){
 if(config===undefined||config===null)return null;
 check(config.research===true,'Minefield is restricted to server-authored research scenarios');
 check(config.combatResearch===undefined||typeof config.combatResearch==='boolean','Invalid mine combat research flag');
 check(config.dewActivationResearch===undefined||typeof config.dewActivationResearch==='boolean','Invalid DEW activation research flag');
 check(config.mixedCombatResearch===undefined||typeof config.mixedCombatResearch==='boolean','Invalid mixed mine combat research flag');
 const mixed=config.mixedCombatResearch===true;
 check(!mixed||config.combatResearch===true&&config.dewActivationResearch===true&&config.dewShipCombatResearch===true,'Mixed mine combat requires explicit explosive and DEW ship combat research');
 check(mixed||!(config.dewActivationResearch&&config.combatResearch),'DEW activation research is separate from explosive combat research');
 check(config.dewShipCombatResearch===undefined||typeof config.dewShipCombatResearch==='boolean','Invalid DEW ship combat research flag');
 check(!config.dewShipCombatResearch||config.dewActivationResearch===true&&(!config.combatResearch||mixed),'DEW ship combat requires explicit activation research');
 check(scenario?.terrainType==='clear-space','Minefields require normal space, not a nebula or hyperspace');
 const map=MAP_PRESETS[mapPreset],owners=new Set(players.map(p=>p.user_id));
 check(players.every(p=>identifier(p.user_id))&&ships.every(u=>identifier(u.id)&&owners.has(u.owner_id)),'Invalid research unit or player ID');
 check(map&&Array.isArray(config.fields)&&config.fields.length>0&&config.fields.length<=owners.size,'Invalid minefield roster');
 const fields=new Set(),ids=new Set(),mines=[],costByOwner={};
 for(const field of config.fields){
  // The registered cards are Centauri. Never relabel them as Drazi stock.
  if(isTfsFaction(field.faction))validateTfsSupplier('mine','Centauri');
  check(identifier(field.ownerId)&&owners.has(field.ownerId)&&!fields.has(field.ownerId),'Invalid minefield owner');fields.add(field.ownerId);
  check(integer(field.budget)&&Array.isArray(field.zone)&&field.zone.length>0&&field.zone.every(p=>boardContains(map,p)),'Invalid minefield budget or deployment zone');
  const zone=new Set(field.zone.map(p=>`${p.q},${p.r}`));
  check(Array.isArray(field.mines)&&field.mines.length>0&&field.mines.length<=512,'Invalid mine count');
  const cost=centauriMinefieldCost(field.mines.map(m=>m.cardId));if(config.combatResearch&&!mixed)check(field.mines.every(m=>CENTAURI_MINE_CARDS[m.cardId].kind!=='dew'),'DEW combat remains outside explosive-mine research');if(config.dewActivationResearch&&!mixed)check(field.mines.every(m=>CENTAURI_MINE_CARDS[m.cardId].kind==='dew'),'DEW activation research requires DEW-only fields');check(cost<=field.budget,'Minefield exceeds scenario budget');costByOwner[field.ownerId]=cost;
  for(const m of field.mines){
   check(identifier(m.id)&&!ids.has(m.id)&&boardContains(map,m)&&zone.has(`${m.q},${m.r}`),'Invalid mine placement');ids.add(m.id);
   check(!(scenario.terrainHazards??[]).some(h=>['planet','moon','planetary-surface','moon-surface','atmosphere'].includes(h.type)&&hexInHazard(h,m)),'Mines cannot occupy a surface or atmosphere');
   const c=CENTAURI_MINE_CARDS[m.cardId],targetRanges=m.targetRanges;
   if(config.dewShipCombatResearch&&c.kind==='dew')check(!Object.hasOwn(targetRanges??{},'fighter'),'DEW ship combat research excludes fighter-size targets');
   check(targetRanges&&typeof targetRanges==='object'&&!Array.isArray(targetRanges)&&Object.keys(targetRanges).length>0&&Object.entries(targetRanges).every(([k,n])=>MINE_TARGET_CLASSES.includes(k)&&integer(n,1)&&n<=c.range),'Invalid mine targeting instructions');
   check(!ships.some(u=>u.owner_id!==field.ownerId&&mineDistance(u,m)<10),'Minefield must start at least ten hexes from approaching enemy ships');
   const obscured=(scenario.terrainHazards??[]).some(h=>['asteroid','dust'].includes(h.type)&&hexInHazard(h,m));
   mines.push({...c,id:m.id,cardId:m.cardId,side:field.ownerId,q:m.q,r:m.r,targetRanges:structuredClone(targetRanges),obscured,active:false,destroyed:false,marked:0});
  }
 }
 if(mixed)check(mines.some(m=>m.kind==='dew')&&mines.some(m=>m.kind!=='dew'),'Mixed research requires both explosive and DEW mines');
 return {research:true,...(mixed?{mixedCombatResearch:true}:{}),combatResearch:config.combatResearch===true,dewActivationResearch:config.dewActivationResearch===true,dewShipCombatResearch:config.dewShipCombatResearch===true,mines,costByOwner,seen:{},identified:{},turn:null,general:{},allocations:{},specificLocks:[],activated:[],movementEvents:[]};
}
// Source-specific minesweeping equipment. No substitute for original SCS or
// activation receipts; the hash and physical hull identity are both required.
export const MINESWEEPER_SOURCE_PROFILES=freeze({
 'centauri-seltat-v1-2e-s5':freeze({sha256:'02cdcce36f794a94ebc9cf4ec091dbba9ec561e18bd8455cc25528d6ddfc7f75',bonus:4,ordinary:0,special:2,boxes:10,thrust:4,armour:0,defence:freeze([8,10])}),
 'centauri-leevan-v3-2e-wcr':freeze({sha256:'df6fedc0612ebb5e8ad59b55c4e01da2bcd152af5e24d6a7f09008e161e2c0ce',bonus:3,ordinary:2,special:3,boxes:9,thrust:3,armour:2,defence:freeze([10,11])})
});
// Exact disabled source records may be exercised through the existing scoped
// custom-test registry; never add these research hulls to the public catalogue.
const minesweeperSourceId=hull=>typeof hull?.id==='string'&&hull.id.startsWith('custom-test:')&&hull.selectable===false&&hull.automaticCombatReady===false?hull.id.slice('custom-test:'.length):hull?.id;
export function minesweeperSourceProfile(hull){const p=MINESWEEPER_SOURCE_PROFILES[minesweeperSourceId(hull)];return p&&hull.source?.sha256===p.sha256?p:null;}

// Convert only the exact source complement, once at operations initialisation.
// Ordinary and specialist craft use the normal shuttle lifecycle, but retain
// their distinct printed armour, thrust, defence and damage track lengths.
export function applyMinesweeperComplement(hull,ship,shuttles){
 const p=minesweeperSourceProfile(hull);if(!p)return [];
 const craft=shuttles.filter(c=>c.carrierId===ship.id&&Number.isSafeInteger(c.slot)&&c.slot>=1&&c.slot<=p.ordinary+p.special);
 check(craft.length===p.ordinary+p.special&&new Set(craft.map(c=>c.slot)).size===craft.length,'Minesweeper complement does not match source');
 return craft.map(c=>{
  const special=c.slot>p.ordinary,stats={...c.stats,boxes:p.boxes,thrust:p.thrust,armour:special?p.armour:0,defence:{forward:p.defence[0],aft:p.defence[0],port:p.defence[1],starboard:p.defence[1]}};
  return special?{...c,craftType:'minesweeping-shuttle',label:ship.label+' · Minesweeping Shuttle '+(c.slot-p.ordinary),stats:{...stats,id:minesweeperSourceId(hull)+'-minesweeping-shuttle',mineDetectionBonus:4}}:{...c,stats};
 });
}

// Only the exact source-derived specialist shuttle profiles are admitted as
// custom shuttle targets; an arbitrary craftType or client ID is insufficient.
export function isMinesweepingShuttle(craft){
 if(craft?.kind!=='shuttle'||craft.craftType!=='minesweeping-shuttle')return false;
 const s=craft.stats;if(!s)return false;
 return Object.entries(MINESWEEPER_SOURCE_PROFILES).some(([id,p])=>s.id===id+'-minesweeping-shuttle'&&s.boxes===p.boxes&&s.thrust===p.thrust&&s.armour===p.armour&&s.mineDetectionBonus===4&&s.defence?.forward===p.defence[0]&&s.defence?.aft===p.defence[0]&&s.defence?.port===p.defence[1]&&s.defence?.starboard===p.defence[1]);
}
