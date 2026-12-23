// An explicitly designated battle supplies a sequence of completed local turns.
// A campaign pulse has no implied duration. Binding is a trusted scenario action.
import {certifyGrandTacticalTurn,validateGrandClock} from './grand-campaign-clock.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const gameKey=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(x);
export const battleTurnRef=(gameId,turn)=>'battle-'+gameId+'-turn-'+turn;
function observation(o){
 check(o&&gameKey(o.gameId)&&nat(o.turn)&&o.turn>=1&&nat(o.revision)&&o.revision>=1&&
  ['active','finished'].includes(o.status),'Invalid battle clock observation');
}
export function validateGrandBattleClock(s){
 const c=validateGrandClock(s),sources=c.sources??[];
 check(Array.isArray(sources),'Invalid battle clock sources');
 const games=new Set();let priorEnd=0;
 for(const b of sources){
  check(gameKey(b.gameId)&&!games.has(b.gameId)&&nat(b.firstTurn)&&b.firstTurn>=1&&
   nat(b.firstOrdinal)&&b.firstOrdinal>priorEnd&&nat(b.throughTurn)&&b.throughTurn>=b.firstTurn-1&&
   nat(b.lastRevision)&&b.lastRevision>=1,'Invalid battle clock binding');
  const count=b.throughTurn-b.firstTurn+1;
  check(b.firstOrdinal+count-1<=c.slots.length,'Battle clock exceeds certified turns');
  for(let i=0;i<count;i++){
   const slot=c.slots[b.firstOrdinal+i-1];
   check(slot?.sourceRef===battleTurnRef(b.gameId,b.firstTurn+i),'Battle clock receipt mismatch');
  }
  games.add(b.gameId);priorEnd=b.firstOrdinal+count-1;
 }
 return c;
}
// The first partial turn is excluded unless this is the initial battle revision.
export function bindGrandBattleClock(s,o,previous=null){
 const c=validateGrandBattleClock(s);observation(o);
 const sources=c.sources??[],last=sources.at(-1);
 if(last?.gameId===o.gameId)return s;
 check(!sources.some(b=>b.gameId===o.gameId),'Battle clock source already used');
 if(last){
  observation(previous);
  check(previous.gameId===last.gameId&&previous.status==='finished'&&previous.revision>=last.lastRevision&&
   last.throughTurn===Math.max(last.firstTurn-1,previous.turn-1),'Previous source is not fully settled');
 }
 check(o.status==='active','New clock source must be active');
 const firstTurn=o.revision===1&&o.turn===1?1:o.turn+1;
 check(nat(firstTurn),'Battle turn exceeds exact range');
 const n=structuredClone(s);
 (n.clock.sources??=[]).push({gameId:o.gameId,firstTurn,firstOrdinal:c.slots.length+1,
  throughTurn:firstTurn-1,lastRevision:o.revision});
 n.revision=s.revision+1;validateGrandBattleClock(n);return n;
}
// Only persisted, revision-consistent observations may be supplied by the store.
export function applyGrandBattleClock(s,o,resolveBoundary){
 const c=validateGrandBattleClock(s);observation(o);
 const b=c.sources?.at(-1);
 check(b&&b.gameId===o.gameId&&o.revision>=b.lastRevision&&o.turn>=(b.throughTurn===b.firstTurn-1?b.throughTurn:b.throughTurn+1),
  'Battle clock source changed or regressed');
 const end=o.turn-1;
 if(end<=b.throughTurn)return s;
 let n=structuredClone(s);
 // Bound work per request. A subsequent reconciliation resumes from the receipt.
 const through=Math.min(end,b.throughTurn+64);
 for(let turn=b.throughTurn+1;turn<=through;turn++){
  const ref=battleTurnRef(o.gameId,turn);
  n=certifyGrandTacticalTurn(n,{id:'auto-'+ref,sourceRef:ref,ordinal:n.clock.slots.length+1},resolveBoundary);
  const current=n.clock.sources.at(-1);current.throughTurn=turn;current.lastRevision=o.revision;
 }
 n.revision=s.revision+1;validateGrandBattleClock(n);return n;
}
