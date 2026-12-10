// Server-owned private subphase barrier. A task never changes the public
// turn/phase or public readiness locks. Only the responsible viewer sees it.
// The serial is private and must never enter the public dice/event sequence.
const current=s=>s.status==='active'&&s.privatePhaseTask?.turn===s.turn&&s.privatePhaseTask?.phase===s.phase?s.privatePhaseTask:null;
const fail=()=>{throw new RangeError('Action unavailable');};
export function privatePhaseActor(s){return current(s)?.actorId??null;}
export function queuePrivatePhase(s,{actorId,kind,choices,context}){
 if(s.status!=='active'||s.privatePhaseTask||typeof actorId!=='string'||!actorId||typeof kind!=='string'||!kind||!Array.isArray(choices)||!choices.length||choices.some(x=>typeof x!=='string'&&!Number.isSafeInteger(x)))fail();
 const serial=(s.privatePhaseSerial??0)+1;
 s.privatePhaseSerial=serial;
 s.privatePhaseTask={id:'private-'+s.turn+'-'+serial,turn:s.turn,phase:s.phase,actorId,kind,choices:structuredClone(choices),context:structuredClone(context)};
 return s;
}
export function privatePhaseView(s,viewerId){
 const task=current(s);
 if(!task||task.actorId!==viewerId||s.diceRequest)return null;
 return {id:task.id,kind:task.kind,choices:structuredClone(task.choices),...(['css-actual-damage','css-grouped-damage'].includes(task.kind)?{shipId:task.context.targetId,...(['fighterSlot','flashFighterSlot'].includes(task.context.key)?{choiceType:'fighterSlot'}:{})}:{})};
}
export function completePrivatePhase(s,actorId,command){
 const task=current(s);
 if(!task||task.actorId!==actorId||s.diceRequest||command?.type!=='private-phase-complete'||Object.keys(command).some(k=>!['type','taskId','value'].includes(k))||command.taskId!==task.id||!task.choices.includes(command.value))fail();
 delete s.privatePhaseTask;
 return {...task,value:command.value};
}
