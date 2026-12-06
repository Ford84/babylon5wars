import React,{useState,useRef,useEffect} from 'react';
const fmt=n=>Number.isFinite(n)?n.toLocaleString('en-GB',{maximumFractionDigits:2}):'—';
export default function BalanceLaboratory({api,testPath}){
 const [seed,setSeed]=useState(42),[pairs,setPairs]=useState(3),[turns,setTurns]=useState(3),[range,setRange]=useState(6),[progress,setProgress]=useState(null),[report,setReport]=useState(null),[error,setError]=useState('');
 const active=useRef(null);
 useEffect(()=>()=>{active.current?.worker?.terminate();active.current=null;},[]);
 const cancel=()=>{active.current?.worker?.terminate();active.current=null;setProgress(null);};
 async function run(){
  if(active.current)return;
  const job={};active.current=job;setReport(null);setError('');setProgress({done:0,total:pairs*2});
  try{
   const input=await api(testPath+'/balance-input');if(active.current!==job)return;
   const worker=new Worker(new URL('./shipyard-balance.worker.mjs',import.meta.url),{type:'module'});job.worker=worker;
   worker.onmessage=e=>{if(active.current!==job)return;const m=e.data;if(m.type==='progress')setProgress(m);else if(m.type==='report'){setReport(m.report);cancel();}else if(m.type==='error'){setError(m.message);cancel();}};
   worker.onerror=e=>{if(active.current!==job)return;setError(e.message||'Balance worker failed');cancel();};
   worker.postMessage({input,config:{seed,pairs,turns,range}});
  }catch(e){if(active.current===job){setError(e.message);cancel();}}
 }
 function download(value=report,name='shipyard-balance-report.json'){
  const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function exportInput(){try{const value=await api(testPath+'/balance-input');download(value,'shipyard-balance-input.json');}catch(e){setError(e.message)}}
 const metrics=[['Approved / Reference CP','combatPoints'],['Survival (%)','survivalRate',100],['Mean Shots','meanShots'],['Mean Hits','meanHits'],['Mean Raw Damage','meanRawDamage'],['Mean Enemy Boxes Marked','meanDamageInflicted'],['Mean Own Boxes Marked','meanDamageReceived'],['Mean Own Damage (%)','meanDamageFraction',100],['Enemy Boxes Per 100 CP','damagePer100CP'],['Mean Reactor Shutdown Turns','meanShutdownTurns'],['Mean Deactivated System-Turns','meanDeactivatedSystemTurns']];
 return <section className="sd-section" aria-label="Combat Balance Laboratory">
  <h3>Combat Balance Laboratory</h3><p>Controlled Stationary Duels Against The Approved Revision's Original Reference Hull. Both Sides Use The Same Automated Policy And Mirrored Seeds. No Live Battles Are Created.</p>
  <div className="sd-fields">
   {[['Mirrored Pairs',pairs,setPairs,[1,2,3,6,12]],['Turn Limit',turns,setTurns,[1,2,3,4,5,6]],['Starting Range',range,setRange,[3,6,12]]].map(([label,value,set,options])=><label className="sd-field" key={label}>{label}<select disabled={!!progress} value={value} onChange={e=>set(Number(e.target.value))}>{options.map(n=><option key={n} value={n}>{n}</option>)}</select></label>)}
   <label className="sd-field">Random Seed<input type="number" min="0" max="4294967295" step="1" disabled={!!progress} value={seed} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isSafeInteger(n)&&n>=0&&n<=4294967295)setSeed(n)}}/></label>
  </div>
  <button disabled={!!progress} onClick={run}>Run Balance Benchmark</button><button className="secondary" disabled={!!progress} onClick={exportInput}>Export Benchmark Input</button>{progress&&<><button className="secondary" onClick={cancel}>Cancel Benchmark</button><p role="status">{progress.done} / {progress.total} Duels Processed</p><progress max={progress.total} value={progress.done}/></>}
  {error&&<p className="error" role="alert">{error}</p>}
  {report&&<section aria-label="Balance Results"><h4>Benchmark Results</h4><p role="status">{report.completed} / {report.requested} Duels Completed · {report.failed} Failed</p>
   {!report.complete&&<p className="error">Incomplete Benchmark — Do Not Treat This As A Complete Comparison.</p>}
   <p>Experimental Wins {report.outcomes.custom} · Reference Wins {report.outcomes.reference} · Mutual Destruction {report.outcomes['mutual-destruction']} · Turn Limit {report.outcomes['turn-limit']}</p>
   <div className="sd-eng-table-scroll"><table><thead><tr><th>Metric</th><th>{report.custom.name}</th><th>{report.reference.name}</th></tr></thead><tbody>{metrics.map(([label,key,scale=1])=><tr key={key}><th>{label}</th>{[report.custom,report.reference].map((s,i)=><td key={i}>{fmt(s[key]==null?null:s[key]*scale)}</td>)}</tr>)}</tbody></table></div>
   <details><summary>Individual Duels</summary>{report.results.map(r=><p key={r.index}>#{r.index+1} · Seed {r.seed??'—'} · {r.error?'Failed: '+r.error:r.winner+' · '+r.turnsCompleted+' Turns · '+r.custom.damageReceived+' / '+r.reference.damageReceived+' Boxes Marked'}</p>)}</details>
   <details open><summary>Method And Limitations</summary>{report.limitations.map(t=><p key={t}>{t}</p>)}</details>
   <button className="secondary" onClick={()=>download()}>Export Balance Report</button>
  </section>}
 </section>;
}
