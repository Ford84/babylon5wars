import React from 'react';
import {firingAttackPresentation,ballisticVolleyPresentation} from '../shared/firing-result-presentation.mjs';
import {damageCalculation,damageRuleNotes,interceptionDetails,elintExplanation} from '../shared/roll-presentation.mjs';
export function InterceptionDetails({intercept,units=[]}){
 const rows=interceptionDetails(intercept);if(!rows.length)return null;
 const name=id=>{const u=[...units].sort((a,b)=>b.id.length-a.id.length).find(x=>id.startsWith(x.id+':'));return u?u.label+' · '+id.slice(u.id.length+1).replaceAll('_',' '):id.replaceAll('_',' ');};
 return <details className="rule-table"><summary>Defensive Interception Contributions ({intercept.total})</summary>{rows.map((r,i)=><p key={i}>{name(r.id)} · {r.description}</p>)}</details>;
}
export function AttackRollResult({attack:a,units=[],kind='ship'}){
 const p=firingAttackPresentation(kind,a);
 return <div className="server-dice"><p><strong>{p.automatic??('d20 '+p.roll+' · Needs '+(p.target??'—')+' Or Less')} · {p.outcome}</strong></p>{p.steps.length>0&&<p className="roll-calculation" aria-label="To-Hit Calculation">{p.steps.join(' · ')}</p>}{a.breakdown?.elintSources&&<details><summary>Effective EW And ELINT Sources</summary>{elintExplanation(a.breakdown.elintSources,id=>units.find(x=>x.id===id)?.label??id).map(line=><p key={line}>{line}</p>)}</details>}<InterceptionDetails intercept={p.intercept} units={units}/></div>;
}
export function DamageRollResult({result,volley,formula}){
 const d=volley?ballisticVolleyPresentation(formula,volley):damageCalculation(result);if(!d)return null;
 return <div className="server-dice"><p><strong>Damage Dice: {d.formula}</strong></p>{d.penalty&&<p>{d.penalty}</p>}<p>{d.arithmetic} · <strong>{volley?volley.damage:result.damage} Before Armour</strong></p>{damageRuleNotes(result).map(note=><p key={note}>{note}</p>)}</div>;
}

