// Source: Compendium PDF pp86,237–238,243; Shadow Medium Fighters 2E/SF v2.
const fighterId="shadow-medium-fighter-v2-2e-sf";
export const isShadowFighter=d=>(typeof d==='string'?d:d?.flightType??d?.id)===fighterId;

const uint=x=>Number.isSafeInteger(x)&&x>=0;

const fail=m=>{throw new RangeError(m)};

export function polarityBudget(f,turn){
 if(!uint(turn)||turn<1||!uint(f.launchedTurn)||f.launchedTurn>turn)fail('Missing verified fighter launch turn');
 if(turn===f.launchedTurn)return 0;
 const history=f.weaponHistory??{};
 if(turn===f.launchedTurn+1||history.polarityTwoShotTurn===turn)return 2;
 const fired=['primary','secondary','tertiary'].map(k=>history[k]??0);
 if(fired.some(n=>!uint(n)||n>turn))fail('Invalid polarity history');
 if(fired.includes(turn))return 3;
 return fired.includes(turn-1)||f.lastWeaponTurn===turn-1?2:3;
}

export function polarityOptions(data){
 return ['primary','secondary','tertiary'].map((id,i)=>({...data.weapon,id,name:data.weapon.name+' (Shot '+(i+1)+')',shotSlots:[i+1]}));
}

// Legacy saves had only flight-level history; seed individual histories once.
function slotHistory(f,slot){
 return f.polarityHistoryBySlot?.[slot]??{weaponHistory:f.polarityHistoryBySlot?{}:{...f.weaponHistory},lastWeaponTurn:f.polarityHistoryBySlot?0:f.lastWeaponTurn??0};
}
function slotState(f,slot){return {launchedTurn:f.launchedTurn,...slotHistory(f,slot)};}
function fireHistory(f,turn,id){
 const budget=polarityBudget(f,turn);
 return {lastWeaponTurn:turn,weaponHistory:{...f.weaponHistory,...(budget===2?{polarityTwoShotTurn:turn}:{}),[id]:turn}};
}
export function polarityReadiness(data,f,turn){
 if(!Array.isArray(f.fighters)){
  const budget=polarityBudget(f,turn);
  return polarityOptions(data).map((w,i)=>({...w,ready:i<budget&&f.weaponHistory?.[w.id]!==turn,readyOn:i<budget&&f.weaponHistory?.[w.id]!==turn?turn:turn+1}));
 }
 const slots=f.fighters.filter(x=>!x.destroyed&&!x.droppedOut&&x.damage<12).map(x=>x.slot);
 return polarityOptions(data).map((w,i)=>{
  const readySlots=slots.filter(slot=>{const h=slotState(f,slot);return i<polarityBudget(h,turn)&&h.weaponHistory?.[w.id]!==turn;});
  return {...w,readySlots,ready:readySlots.length>0,readyOn:readySlots.length?turn:turn+1};
 });
}

export function polarityFire(data,f,turn,id,slots=null){
 const weapon=polarityReadiness(data,f,turn).find(w=>w.id===id&&w.ready);
 if(!weapon)fail('Polarity shot unavailable');
 if(!Array.isArray(f.fighters))return {...f,...fireHistory(f,turn,id)};
 const selected=slots??weapon.readySlots;
 if(!Array.isArray(selected)||!selected.length||new Set(selected).size!==selected.length||selected.some(s=>!weapon.readySlots.includes(s)))fail('Polarity fighter shot unavailable');
 const bySlot=Object.fromEntries(f.fighters.map(x=>[x.slot,selected.includes(x.slot)?fireHistory(slotState(f,x.slot),turn,id):slotHistory(f,x.slot)]));
 return {...f,lastWeaponTurn:turn,weaponHistory:{...f.weaponHistory,[id]:turn},polarityHistoryBySlot:bySlot};
}

// Merge independent defensive reservations without replacing damage or another
// fighter's arming state. Replaying a committed reservation is idempotent.
export function mergeShadowPolarityHistory(f,update){
 if(!isShadowFighter(f)||!update.polarityHistoryBySlot)return;
 const result={};
 for(const x of f.fighters){
  const a=slotHistory(f,x.slot),b=update.polarityHistoryBySlot[x.slot];
  const history={...a.weaponHistory};
  for(const [k,v] of Object.entries(b?.weaponHistory??{}))history[k]=Math.max(history[k]??0,v);
  result[x.slot]={weaponHistory:history,lastWeaponTurn:Math.max(a.lastWeaponTurn??0,b?.lastWeaponTurn??0)};
 }
 f.polarityHistoryBySlot=result;
}

export function initialFighterDiffusers(){return {tendrils:[0,0],dischargedTurn:0};}

function checkFighterDiffusers(d){
 if(!d||!Array.isArray(d.tendrils)||d.tendrils.length!==2||d.tendrils.some(n=>!uint(n)||n>3)||!uint(d.dischargedTurn))fail('Invalid Shadow fighter diffuser state');
 return d;
}

export function fighterDiffuserOptions(f,amount){
 if(!uint(amount))fail('Invalid post-armour damage');
 const d=checkFighterDiffusers(f.shadowDiffuser);
 if(!amount||f.destroyed)return [];
 return d.tendrils.flatMap((n,i)=>n<3?[{tendril:i,capacity:3,stored:n,absorb:Math.min(amount,3-n)}]:[]);
}

export function absorbFighterVolley(f,amount,tendril){
 if(!uint(amount)||f.destroyed)fail('Invalid fighter damage');
 const d=checkFighterDiffusers(f.shadowDiffuser);
 if(tendril===null)return {fighter:{...f,shadowDiffuser:{...d,tendrils:[...d.tendrils]}},absorbed:0,remaining:amount};
 const option=fighterDiffuserOptions(f,amount).find(t=>t.tendril===tendril);
 if(!option)fail('Choose one available fighter tendril or take damage');
 const next=[...d.tendrils];next[tendril]+=option.absorb;
 return {fighter:{...f,shadowDiffuser:{...d,tendrils:next}},absorbed:option.absorb,remaining:amount-option.absorb};
}

export function dischargeFighter(f,turn,tendril){
 const d=checkFighterDiffusers(f.shadowDiffuser);
 if(!uint(turn)||turn<1||d.dischargedTurn>=turn||f.destroyed)fail('Invalid fighter diffuser discharge');
 const next=[...d.tendrils];
 if(tendril!==null){if(![0,1].includes(tendril)||!next[tendril])fail('No stored energy in selected tendril');next[tendril]--;}
 return {...f,shadowDiffuser:{tendrils:next,dischargedTurn:turn}};
}

export function initialBombLedger({carrierId,structureId,structureBoxes,marked=0,printedCapacity,purchased}){
 if(typeof carrierId!=='string'||!carrierId||typeof structureId!=='string'||!structureId||!uint(structureBoxes)||!structureBoxes||!uint(marked)||marked>structureBoxes||!uint(printedCapacity)||!uint(purchased)||purchased>printedCapacity)fail('Invalid verified carrier or purchase');
 return {carrierId,structureId,structureBoxes,printedCapacity,purchased,destroyedCells:Array.from({length:marked},(_,i)=>i+1),links:[],nextSerial:1};
}

function copyLedger(l){
 if(!l||!uint(l.structureBoxes)||!l.structureBoxes||!uint(l.purchased)||!uint(l.printedCapacity)||l.purchased>l.printedCapacity||!uint(l.nextSerial)||!l.nextSerial||!Array.isArray(l.destroyedCells)||!Array.isArray(l.links))fail('Missing Fighter Bomb ledger');
 const cells=l.destroyedCells,validCell=n=>uint(n)&&n>=1&&n<=l.structureBoxes,ids=new Set(),active=new Set();
 if(cells.some(n=>!validCell(n))||new Set(cells).size!==cells.length)fail('Invalid destroyed structure cells');
 for(const x of l.links){
  if(!x||typeof x.id!=='string'||ids.has(x.id)||!validCell(x.cell)||!uint(x.launchedTurn)||x.launchedTurn<1||!['active','severed','lost','recovered'].includes(x.status))fail('Invalid Fighter Bomb link');
  ids.add(x.id);
  if(x.status==='active'){if(cells.includes(x.cell)||active.has(x.cell))fail('Duplicate or destroyed active link');active.add(x.cell);}
  if(['lost','severed'].includes(x.status)&&!cells.includes(x.cell))fail('Lost or severed link requires destroyed structure');
  if(x.status==='recovered'&&(!uint(x.reusableTurn)||x.reusableTurn<=x.launchedTurn))fail('Invalid recovery timing');
 }
 if(l.links.filter(x=>['active','lost','severed'].includes(x.status)).length>l.purchased)fail('Purchased Fighter Bomb allowance exceeded');
 return JSON.parse(JSON.stringify(l));
}

export function bombAvailability(ledger,turn){
 const l=copyLedger(ledger);
 if(!uint(turn)||!turn)fail('Invalid turn');
 const occupied=new Set([...l.destroyedCells,...l.links.filter(x=>x.status==='active').map(x=>x.cell)]);
 const freeCells=Array.from({length:l.structureBoxes},(_,i)=>i+1).filter(n=>!occupied.has(n));
 // A severed fighter remains in play and is never a reusable purchase.
 const spent=l.links.filter(x=>['active','severed','lost'].includes(x.status)||x.status==='recovered'&&x.reusableTurn>turn).length;
 return {remainingPurchases:Math.max(0,l.purchased-spent),freeCells,maximum:Math.min(freeCells.length,Math.max(0,l.purchased-spent))};
}

export function launchBomb(ledger,{turn,count,range,inArc,ready=true,phaseBlocked=false}){
 const l=copyLedger(ledger),a=bombAvailability(l,turn);
 if(!uint(count)||!count||count>a.maximum||!uint(range)||range>10||inArc!==true||ready!==true||phaseBlocked)fail('Illegal Fighter Bomb launch');
 const links=a.freeCells.slice(0,count).map(cell=>({id:l.carrierId+':bomb:'+l.nextSerial++,cell,status:'active',launchedTurn:turn}));
 l.links.push(...links);
 return {ledger:l,links};
}

export function syncBombStructure(ledger,marked){
 const l=copyLedger(ledger);
 if(!uint(marked)||marked<l.destroyedCells.length||marked>l.structureBoxes)fail('Structure damage cannot be repaired or exceed capacity');
 const prior=new Set(l.destroyedCells),severed=[];
 for(let cell=1;l.destroyedCells.length<marked&&cell<=l.structureBoxes;cell++)if(!prior.has(cell)){
  l.destroyedCells.push(cell);const link=l.links.find(x=>x.status==='active'&&x.cell===cell);
  if(link){link.status='severed';severed.push(link.id);}
 }
 return {ledger:l,severed};
}

export function loseBombFighter(ledger,id){
 const l=copyLedger(ledger),link=l.links.find(x=>x.id===id);
 if(!link||!['active','severed'].includes(link.status))fail('Unknown or settled fighter loss');
 const structureLost=link.status==='active';
 if(structureLost&&!l.destroyedCells.includes(link.cell))l.destroyedCells.push(link.cell);
 link.status='lost';
 return {ledger:l,structureLost,marked:l.destroyedCells.length,carrierDestroyed:l.destroyedCells.length===l.structureBoxes};
}

export function recoverBombFighter(ledger,{id,fighter,turn,landingLegal}){
 const l=copyLedger(ledger),link=l.links.find(x=>x.id===id);
 if(!link||link.status!=='active'||landingLegal!==true||!uint(turn)||turn<=link.launchedTurn||fighter.destroyed||fighter.droppedOut||!uint(fighter.damage)||fighter.damage>=12)fail('Fighter cannot return to its linked carrier');
 const d=checkFighterDiffusers(fighter.shadowDiffuser),transfer=fighter.damage+d.tendrils.reduce((n,x)=>n+x,0);
 link.status='recovered';link.reusableTurn=turn+1;
 return {ledger:l,transfer};
}

export function recoveryEnergyPlan({amount,device,tendrils,allocations}){
 if(!uint(amount)||typeof device!=='string'||!Array.isArray(tendrils)||!Array.isArray(allocations))fail('Invalid recovery transfer');
 const seen=new Set();let absorbed=0;
 const updates=allocations.map(a=>{
  const t=tendrils.find(t=>t.id===a.tendrilId&&t.systemId===device&&!t.destroyed);
  if(!t||seen.has(t.id)||!uint(a.amount)||!a.amount||a.amount>t.capacity-t.stored)fail('Choose tendrils of a single online diffuser');
  seen.add(t.id);absorbed+=a.amount;
  return {tendrilId:t.id,stored:t.stored+a.amount};
 });
 const capacity=tendrils.filter(t=>t.systemId===device&&!t.destroyed).reduce((n,t)=>n+Math.max(0,t.capacity-t.stored),0);
 if(absorbed!==Math.min(amount,capacity))fail('Available selected diffuser capacity must be used before overflow');
 return {device,updates,absorbed,overflow:amount-absorbed,ignoresArmour:true};
}

export function automaticFighterTendril(f,amount){
 const options=fighterDiffuserOptions(f,amount);
 return options.sort((a,b)=>b.absorb-a.absorb||a.stored-b.stored||a.tendril-b.tendril)[0]?.tendril??null;
}
export function finishShadowFighterDiffusers(flight,turn,choices=null){
 if(!isShadowFighter(flight))return flight;
 return {...flight,fighters:flight.fighters.map(f=>{
  if(f.destroyed||f.damage>=12||f.shadowDiffuser.dischargedTurn>=turn)return f;
  // Provisional automatic policy until the defender choice is wired.
  const selected=choices&&Object.hasOwn(choices,f.slot)?choices[f.slot]:f.shadowDiffuser.tendrils.map((n,i)=>({n,i})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n||a.i-b.i)[0]?.i??null;
  return dischargeFighter(f,turn,selected);
 })};
}
export const hasFighterBombCarrier=h=>h?.shadow?.fighterBomb===true;

// Persisted choice keys are deliberately strings: zero is a real tendril, not a falsey cancellation.
export function fighterTendrilChoice(value){
 if(value==='damage')return null;
 if(value==='tendril:0'||value==='tendril:1')return Number(value.slice(8));
 throw new RangeError('Invalid Shadow fighter tendril choice');
}
