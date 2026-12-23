// Readiness is an advisory player signal. Only the certified clock advances time.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
export function validateGrandTurnBoard(s){
 const b=s.turnBoard;
 check(b?.version===1&&Array.isArray(b.signals)&&Array.isArray(b.receipts),'Invalid turn board');
 const ids=new Set(),pairs=new Set(),receipts=new Set();
 for(const x of b.signals){
  const pair=JSON.stringify([x.empireId,x.turn]);
  check(s.empires.some(e=>e.id===x.empireId)&&nat(x.turn)&&x.turn<=s.economy?.turn&&
   typeof x.ready==='boolean'&&!pairs.has(pair),'Invalid readiness signal');pairs.add(pair);
 }
 for(const r of b.receipts){
  check(key(r.id)&&!receipts.has(r.id)&&s.empires.some(e=>e.id===r.empireId)&&typeof r.fingerprint==='string',
   'Invalid turn receipt');receipts.add(r.id);
 }
 return b;
}
export function recordGrandTurnSignal(s,empireId,command){
 check(s.economy&&s.members.every(m=>m.status==='accepted')&&s.empires.some(e=>e.id===empireId)&&
  command&&key(command.id)&&nat(command.turn)&&['ready','reopen'].includes(command.type),'Invalid turn signal');
 const b=s.turnBoard?validateGrandTurnBoard(s):{version:1,signals:[],receipts:[]};
 const fp=JSON.stringify([command.type,command.turn]),prior=b.receipts.find(r=>r.id===command.id);
 if(prior){check(prior.empireId===empireId&&prior.fingerprint===fp,'Turn command ID reused');return s;}
 check(command.turn===s.economy.turn,'Strategic turn changed');
 const n=structuredClone(s);n.turnBoard??=structuredClone(b);
 const signal=n.turnBoard.signals.find(x=>x.empireId===empireId&&x.turn===command.turn);
 if(signal)signal.ready=command.type==='ready';
 else n.turnBoard.signals.push({empireId,turn:command.turn,ready:command.type==='ready'});
 n.turnBoard.receipts.push({id:command.id,empireId,fingerprint:fp});
 n.revision=s.revision+1;validateGrandTurnBoard(n);return n;
}
export function grandTurnBoardView(s){
 if(!s.economy)return null;
 const b=s.turnBoard?validateGrandTurnBoard(s):{signals:[]},turn=s.economy.turn;
 return {turn,signals:s.empires.map(e=>({empireId:e.id,ready:b.signals.find(x=>x.empireId===e.id&&x.turn===turn)?.ready??false}))};
}
