// Rules-backed optional enhancement ledger. Applies prices, not gameplay effects.
import {FIGHTER_CATALOG,fighterAllowedInHangar} from '../../../shared/fighter-catalog.mjs';
const official='2E Rules Compendium PDF p.';
const fail=m=>{throw new RangeError(m)};
const int=(v,l,min=0)=>Number.isSafeInteger(v)&&v>=min?v:fail('Invalid '+l);
const r=v=>Math.round(v);
const finite=(v,l)=>typeof v==='number'&&Number.isFinite(v)?v:fail('Invalid '+l);
const dates={gunsight:2243,advanced_defensive_targeting:2190,improved_sensors:2210,improved_engines:2227,improved_reactor:2230,improved_thruster:2235,hardened_armour:2198,advanced_engine_module:2258,jump_accelerator:2175};
export function priceEnhancements(h,baseCP,requests=[],{allowUnofficial=false,year=null,allowDraftTargets=false}={}){
 int(baseCP,'enhancement base CP',1);
 if(!Array.isArray(requests))fail('Enhancements must be an array');
 if(year!==null)int(year,'scenario year',1);
 const items=[],issues=[],warnings=[],seen=new Set();
 const systems=h.scs?.systems||[],weapons=h.weapons||[],mounts=h.weaponMounts||[];
 const get=(id,kind,draftOK=false)=>{const s=systems.find(x=>x.id===id&&(!kind||x.kind===kind));if(!s||s.verified!==true&&!(draftOK&&allowDraftTargets))fail('Unknown or unverified target '+id);return s;};
 const weapon=(id,draftOK=false)=>{const m=mounts.find(x=>x.id===id);if(!m)fail('Unknown mount '+id);get(id,'weapon',draftOK);const w=weapons.find(x=>x.id===m.weaponId);if(!w)fail('Missing weapon card '+id);return w;};
 const current=new Map(systems.filter(s=>s.kind==='thruster').map(s=>[s.id,s.iconValue]));
 let crew=false;
 for(const q of requests){
  if(!q||typeof q.rule!=='string')fail('Missing enhancement rule');
  const k=q.rule, key=k+':'+(q.target??'ship');
  if(k!=='improved_thruster'&&seen.has(key))fail('Duplicate enhancement '+key);
  seen.add(key);
  if(year!==null&&dates[k]&&year<dates[k])fail(k+' unavailable in '+year);
  if(year===null&&dates[k])warnings.push({code:'date-unchecked',detail:k});
  let cp,page=153,source='official optional rule',formula='';
  const shipOnly=()=>{if(q.target!=null)fail(k+' applies to ship, not system');};
  switch(k){
   case 'elite_crew':case 'ultra_elite_crew':shipOnly();if(crew)fail('Crew qualities cannot stack');crew=true;cp=baseCP*(k==='elite_crew'?.5:1.25);page=159;formula=k==='elite_crew'?'50%':'125%';break;
   case 'expert_navigator':shipOnly();cp=Math.floor(baseCP*.07);page=158;formula='7%, fractions dropped';break;
   case 'expert_helmsman':shipOnly();cp=baseCP*(['capital','enormous'].includes(h.class)?.025:.05);page=157;formula='5%, half for capital or larger';break;
   case 'expert_technician':shipOnly();cp=baseCP*.09;page=158;formula='9%';break;
   case 'expert_jump_officer':shipOnly();if(!systems.some(s=>s.kind==='jump-engine'))fail('Jump officer needs jump engine');cp=baseCP*.05;page=158;formula='5%';break;
   case 'expert_security_officer':shipOnly();if(!allowUnofficial)fail('Kitchen Sink rule requires explicit opt-in');if(typeof q.authoritarian!=='boolean')fail('Specify government eligibility');cp=baseCP*.05*(q.authoritarian?1:1.5);source='unofficial Kitchen Sink optional rule';page=238;formula='5%, +50% for non-authoritarian';break;
   case 'advanced_engine_module':shipOnly();if(finite(h.engineEfficiency?.power,'engine power')/finite(h.engineEfficiency?.thrust,'engine thrust')<=1)fail('Engine already at minimum ratio');cp=baseCP*.1;page=154;formula='10% original CP';break;
   case 'jump_accelerator':shipOnly();if(!systems.some(s=>s.kind==='jump-engine'))fail('Accelerator requires existing jump drive');cp=baseCP*.1;page=155;formula='10% original CP';break;
   case 'improved_reactor':{shipOnly();const n={medium:1,heavy_combat:2,capital:3,enormous:4}[h.class];if(!n)fail('Class not covered by reactor rule');if(!systems.some(s=>s.kind==='reactor'))fail('Missing reactor');cp=n*10*(finite(h.extraPower,'extra power')<0?3:1);formula=n+' added power at 10 CP each; triple for deficit';break;}
   case 'improved_sensors':{const s=get(q.target,'sensor');const v=int(s.iconValue??s.sensorStrength,'sensor rating',1)+1;if(h.minesweeper||q.minesweeperRating!=null)fail('Minesweeper dual-rating upgrade needs separate review');cp=5*v*(h.elint?2:1);formula='5 × new EW, doubled for ELINT';break;}
   case 'improved_engines':{const s=get(q.target,'engine'),v=int(s.iconValue,'free thrust',1),n=int(q.increments??1,'engine increments',1);if(n>Math.floor(v/2)||n>1&&year!==null&&year<2246)fail('Engine improvement exceeds date or 50% cap');if(n>1&&year===null)warnings.push({code:'date-unchecked',detail:'Multiple engine increments require 2246'});cp=0;for(let j=1;j<=n;j++)cp+=5*(v+j)*(h.class==='enormous'?2:1);formula='5 × successive new ratings';break;}
   case 'improved_thruster':{const s=get(q.target,'thruster');if(q.directionConfirmed!==true)fail('Confirm same-direction thruster group');const group=systems.filter(t=>t.kind==='thruster'&&t.section===s.section);if(!group.length||group.some(t=>!current.has(t.id)))fail('Missing thruster group');const n=int(current.get(s.id),'current rating',1);if(n>=2*int(s.iconValue,'original rating',1))fail('Thruster improvement exceeds double original rating');cp=2*group.reduce((v,t)=>v+int(current.get(t.id),'direction rating',1),0);current.set(s.id,n+1);formula='2 × current group rating (confirmed section direction)';break;}
   case 'hardened_armour':{const s=get(q.target);if(int(s.armour,'armour')===0)fail('Armour zero cannot be hardened');cp=int(s.boxes,'boxes',1)*Math.max(s.armour,2)/2;page=154;formula='boxes × max(armour,2) / 2';break;}
   case 'advanced_defensive_targeting':{const w=weapon(q.target,true);if(![-1,-2,-3].includes(w.intercept))fail('Intercept not eligible');const options=w.firingOptions;if(!Array.isArray(options)||options.length!==1||options[0].turns!==1)fail('Defensive firing frequency not established');const n=int(options[0].shots,'defensive shots',1);cp=({[-2]:8,[-3]:16,[-4]:24})[w.intercept-1]*n;formula='new intercept cost × defensive shots';break;}
   case 'gunsight':{const w=weapon(q.target);if(!Array.isArray(w.firingOptions)||w.firingOptions.length!==1)fail('Complex weapon maximum requires review');const d=w.firingOptions[0].damageDice;if(!d||!Number.isFinite(d.count)||!Number.isFinite(d.sides)||!Number.isFinite(d.bonus??0))fail('Missing maximum damage');cp=(d.count*d.sides+(d.bonus??0))/4;page=152;formula='maximum single-shot damage / 4';break;}
   default:issues.push({code:'unsupported-enhancement',detail:k});continue;
  }
  if(!Number.isFinite(cp)||cp<0)fail('Invalid enhancement cost');
  items.push({feature:k,target:q.target??null,cp:r(cp),source,reference:(source.startsWith('official')?official:'Kitchen Sink PDF p.')+page,formula});
 }
 return {items,subtotalCP:items.reduce((n,i)=>n+i.cp,0),issues,warnings};
}
export function priceFighters(h,complement=[]){
 if(!Array.isArray(complement))fail('Fighter complement must be array');
 const seen=new Set(),items=[];let count=0;
 for(const entry of complement){if(seen.has(entry.id))fail('Duplicate fighter type');seen.add(entry.id);const f=FIGHTER_CATALOG.find(x=>x.id===entry.id);if(!f||!fighterAllowedInHangar(h,f))fail('Unknown or incompatible fighter '+entry.id);const n=int(entry.count,'fighter count',1);count+=n;items.push({feature:f.name,quantity:n,unitCP:int(f.combatPoints,'fighter unit CP',1),cp:n*f.combatPoints,source:'published fighter catalogue'});}
 if(count>int(h.hangar?.fighters??0,'fighter capacity'))fail('Fighter capacity exceeded');
 // Independent mixed-capacity bays require explicit allocation; do not claim legal loadout.
 const issues=h.hangar?.bays?.length>1&&items.length>0?[{code:'bay-allocation',detail:'Confirm individual bay assignment; aggregate fighter cost only'}]:[];
 return {items,subtotalCP:items.reduce((n,i)=>n+i.cp,0),issues,warnings:[]};
}
