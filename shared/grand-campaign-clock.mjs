// Tactical turns require explicit trusted certification. Pulses are never converted.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
export function initialiseGrandClock(s){
 check(!s.clock&&s.economy,'Clock requires an uninitialised campaign with economy');
 return {...structuredClone(s),clock:{version:1,policy:'certified-four-v1',baseTurn:s.economy.turn,turn:s.economy.turn,slots:[]}};
}
export function validateGrandClock(s){
 const c=s.clock;
 check(c?.version===1&&c.policy==='certified-four-v1'&&nat(c.baseTurn)&&nat(c.turn)&&
  c.turn===s.economy?.turn&&Array.isArray(c.slots),'Invalid strategic clock');
 const ids=new Set(),refs=new Set();
 for(let i=0;i<c.slots.length;i++){
  const x=c.slots[i];
  check(key(x.id)&&key(x.sourceRef)&&!ids.has(x.id)&&!refs.has(x.sourceRef)&&x.ordinal===i+1,
   'Invalid tactical turn certification');
  ids.add(x.id);refs.add(x.sourceRef);
 }
 check(c.turn===c.baseTurn+Math.floor(c.slots.length/4),'Strategic clock mismatch');
 return c;
}
// resolveBoundary is the existing strategic upkeep coordinator, supplied by the store.
export function certifyGrandTacticalTurn(s,receipt,resolveBoundary){
 const c=validateGrandClock(s);
 check(s.members.every(m=>m.status==='accepted')&&receipt&&key(receipt.id)&&key(receipt.sourceRef)&&
  nat(receipt.ordinal)&&receipt.ordinal>0,'Invalid tactical turn certification');
 const old=c.slots.find(x=>x.id===receipt.id);
 if(old){check(old.sourceRef===receipt.sourceRef&&old.ordinal===receipt.ordinal,'Certification ID reused');return s;}
 check(receipt.ordinal===c.slots.length+1&&!c.slots.some(x=>x.sourceRef===receipt.sourceRef),
  'Certifications must be unique and consecutive');
 let n=structuredClone(s);
 if(receipt.ordinal%4===0)n=resolveBoundary(n,c.turn+1);
 n.clock.slots.push({id:receipt.id,sourceRef:receipt.sourceRef,ordinal:receipt.ordinal});
 n.clock.turn=c.baseTurn+Math.floor(receipt.ordinal/4);
 n.revision=s.revision+1;validateGrandClock(n);return n;
}
export function grandClockView(s){
 if(!s.clock)return null;
 const c=validateGrandClock(s);
 return {turn:c.turn,completedSlots:c.slots.length%4,slotsPerTurn:4,policy:c.policy};
}
