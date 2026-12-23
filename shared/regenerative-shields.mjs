// Confederation §6 and STW Conversion Rules Guide 2.5.2 §§2.2.1–8.
// Geometry, verified projector data and turn timing are supplied by the host.
const faces=['forward','port','aft','starboard'];
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const sum=xs=>xs.reduce((a,b)=>a+b,0);
export function regenerativeConfig(hull){
 const cfg=hull?.regenerativeShields;
 if(cfg===undefined)return null;
 check(hull.class!=='starbase'&&hull.class!=='enormous','Fixed platforms require separate shield review');
 check(cfg&&cfg.verified===true&&nat(cfg.absorption)&&cfg.generatorId&&Array.isArray(cfg.projectors),'Verified regenerative shield configuration required');
 const systems=new Map((hull.scs?.systems??[]).map(s=>[s.id,s]));
 const generator=systems.get(cfg.generatorId);
 check(generator?.verified&&generator.kind==='regenerative-generator'&&nat(generator.capacity)&&nat(generator.powerRequired),'Verified regenerative generator required');
 check(cfg.maxStrength&&faces.every(f=>nat(cfg.maxStrength[f])),'Four projection capacities required');
 const ids=new Set();
 const projectors=cfg.projectors.map(p=>{
  const system=systems.get(p.id);
  check(system?.verified&&system.kind==='regenerative-projector'&&nat(p.regeneration)&&nat(p.powerRequired)&&Array.isArray(p.coverage)&&p.coverage.length>0&&p.coverage.every(f=>faces.includes(f))&&new Set(p.coverage).size===p.coverage.length&&!ids.has(p.id),'Invalid regenerative projector');
  ids.add(p.id);return {id:p.id,regeneration:p.regeneration,powerRequired:p.powerRequired,coverage:[...p.coverage]};
 });
 check(projectors.length>0,'At least one projector required');
 return {generatorId:generator.id,generatorCapacity:generator.capacity,generatorPower:generator.powerRequired,medium:hull.class==='medium',absorption:cfg.absorption,maxStrength:{...cfg.maxStrength},projectors};
}
export function initialRegenerativeShields(config){
 if(!config)return null;
 const covered=Object.fromEntries(faces.map(f=>[f,config.projectors.some(p=>p.coverage.includes(f))]));
 return {strength:Object.fromEntries(faces.map(f=>[f,covered[f]?config.maxStrength[f]:0])),maximum:{...config.maxStrength},covered,losses:{},turn:0,plan:null};
}
// Each volley is independent. Call once per linked gun/pulse, and once per
// sustained turn. The caller resolves rakes as a single shield-facing volley.
export function absorbRegenerativeVolleys(state,{face,absorption,volleys,bypass=false,continuation=false}){
 check(faces.includes(face)&&nat(absorption)&&Array.isArray(volleys)&&volleys.every(nat)&&typeof bypass==='boolean'&&typeof continuation==='boolean','Invalid regenerative volley');
 check(state&&nat(state.strength[face]),'Missing regenerative projection');
 const next=structuredClone(state),results=[];
 for(const damage of volleys){
  const strength=next.strength[face],absorbed=bypass?0:Math.min(damage,absorption,strength);
  // Absorption is the per-volley limit. Every point stopped costs one strength.
  next.strength[face]-=absorbed;
  results.push({absorbed,spent:absorbed,damage:damage-absorbed});
 }
 return {state:next,volleys:results};
}
// Orders are committed in Ship Power. Normal system loads are already charged
// by the host. Only incremental costs are returned here.
export function planRegenerativePower(config,state,{turn,dead=[],deactivated=[],shutdown=false,orders={}}){
 check(config&&state&&nat(turn)&&turn>state.turn,'Invalid regenerative power turn');
 check(orders&&typeof orders==='object'&&!Array.isArray(orders),'Invalid regenerative orders');
 const {extensions={},capacityPurchases={},extraRegeneration={},allocations={},transfers=[],activeIds}=orders;
 for(const map of [extensions,capacityPurchases,extraRegeneration,allocations])check(map&&typeof map==='object'&&!Array.isArray(map),'Invalid shield order map');
 check(Array.isArray(transfers),'Invalid shield transfers');
 const inactive=new Set([...dead,...deactivated]),generatorOnline=!shutdown&&!inactive.has(config.generatorId);
 const available=config.projectors.filter(p=>generatorOnline&&!inactive.has(p.id));
 const active=activeIds??available.map(p=>p.id);
 check(Array.isArray(active)&&new Set(active).size===active.length&&active.every(id=>available.some(p=>p.id===id)),'Invalid active projectors');
 for(const map of [extensions,extraRegeneration,allocations])check(Object.keys(map).every(id=>active.includes(id)),'Inactive projector order');
 check(Object.keys(capacityPurchases).every(f=>faces.includes(f)),'Invalid projection purchase');
 const next=structuredClone(state),coverage=Object.fromEntries(faces.map(f=>[f,false])),projectors={},criticalModifiers={};
 let power=0;
 for(const f of faces){
  const n=capacityPurchases[f]??0;check(nat(n)&&n<=Math.floor(config.maxStrength[f]/2),'Invalid capacity purchase');
  check(!n||generatorOnline,'Offline generator cannot increase capacity');
  next.maximum[f]=config.maxStrength[f]+n;
  // A temporary capacity purchase must not leave more charge than the renewed maximum.
  next.strength[f]=Math.min(next.strength[f],next.maximum[f]);power+=2*n;
 }
 for(const p of available.filter(p=>active.includes(p.id))){
  const extraFaces=extensions[p.id]??[];
  check(Array.isArray(extraFaces)&&new Set([...p.coverage,...extraFaces]).size===p.coverage.length+extraFaces.length,'Invalid shield arc extension');
  let covered=[...p.coverage],cost=p.powerRequired,rate=p.regeneration-(state.losses[p.id]??0);
  for(const f of extraFaces){
   check(faces.includes(f)&&covered.some(c=>{const d=Math.abs(faces.indexOf(c)-faces.indexOf(f));return d===1||d===3;}),'Extension must be consecutive');
   const increase=cost;cost*=2;rate--;covered.push(f);
   power+=increase*(config.medium?2:1);
  }
  if(rate<0){
   check(!extraRegeneration[p.id]&&!Object.keys(allocations[p.id]??{}).length,'Disabled projector cannot regenerate');
   continue;
  }
  const bonus=extraRegeneration[p.id]??0;check(nat(bonus),'Invalid extra regeneration');
  power+=bonus;
  if(bonus>2*rate)criticalModifiers[p.id]=bonus-2*rate;
  const allocation=allocations[p.id]??{};check(allocation&&typeof allocation==='object'&&!Array.isArray(allocation),'Invalid regeneration allocation');
  let used=0;
  for(const [f,n] of Object.entries(allocation)){
   check(covered.includes(f)&&nat(n)&&next.strength[f]+n<=next.maximum[f],'Invalid projection regeneration');
   used+=n;next.strength[f]+=n;
  }
  check(used<=rate+bonus,'Projector regeneration exceeded');
  for(const f of covered)coverage[f]=true;
  projectors[p.id]={coverage:covered,rate};
 }
 // Previously collapsed facings start empty, including when coverage returns.
 for(const f of faces)if(!state.covered[f])check(state.strength[f]===0,'Collapsed projection retained strength');
 const limits=Object.fromEntries(faces.map(f=>[f,Math.floor(next.strength[f]/2)]));
 for(const t of transfers){
  check(t&&faces.includes(t.from)&&faces.includes(t.to)&&t.from!==t.to&&nat(t.amount),'Invalid shield transfer');
  const distance=Math.abs(faces.indexOf(t.from)-faces.indexOf(t.to));
  check((distance===1||distance===3)&&coverage[t.from]&&coverage[t.to]&&t.amount<=limits[t.from]&&next.strength[t.from]>=t.amount&&next.strength[t.to]+t.amount<=next.maximum[t.to],'Invalid adjacent transfer');
  limits[t.from]-=t.amount;next.strength[t.from]-=t.amount;next.strength[t.to]+=t.amount;
 }
 const extraGenerators=Math.max(0,Object.keys(projectors).length-config.generatorCapacity)*config.generatorPower;
 power+=extraGenerators;
 // Newly restored coverage may regenerate immediately. Loss of support
 // takes effect later, in Adjust Ship Systems, after the firing tiers.
 for(const f of faces)if(coverage[f])next.covered[f]=true;
 next.turn=turn;next.plan={coverage,projectors,criticalModifiers,power};
 return {state:next,power,criticalModifiers};
}
// Called in Adjust Ship Systems after physical losses have been resolved.
export function adjustRegenerativeCoverage(state,{generatorOnline,coverage}){
 check(state&&typeof generatorOnline==='boolean'&&coverage&&faces.every(f=>typeof coverage[f]==='boolean'),'Invalid shield coverage');
 const next=structuredClone(state);
 for(const f of faces){next.covered[f]=generatorOnline&&coverage[f];if(!next.covered[f])next.strength[f]=0;}
 return next;
}
export function regenerativeProjectorCritical(state,id,total){
 check(state&&typeof id==='string'&&nat(total)&&total>0,'Invalid projector critical');
 const next=structuredClone(state);
 if(total>=25)return {state:next,destroyed:true};
 const loss=total>=20?2:total>=16?1:0;
 next.losses[id]=(next.losses[id]??0)+loss;
 return {state:next,destroyed:false};
}
