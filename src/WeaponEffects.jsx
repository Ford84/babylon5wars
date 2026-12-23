import {AttackRollResult,DamageRollResult} from './RollResults.jsx';
import React,{useEffect,useRef,useState} from 'react';
import {isWeaponPlaybackEvent,weaponEffects,sampleWeaponEffect,weaponPlaybackDuration} from '../shared/weapon-effects.mjs';
export function useWeaponPlayback(events,gameId,ready=true,paused=false){
 const seen=useRef({gameId:null,ids:new Set()}),[volley,setVolley]=useState(null);
 const latest=ready&&events.find(e=>isWeaponPlaybackEvent(e)&&weaponEffects(e).length);
 useEffect(()=>{
  if(!ready){seen.current={gameId:null,ids:new Set()};setVolley(null);return;}
  if(paused)return;
  const shots=events.filter(isWeaponPlaybackEvent);
  if(seen.current.gameId!==gameId){seen.current={gameId,ids:new Set(shots.map(e=>e.id))};setVolley(null);return;}
  const fresh=shots.filter(e=>!seen.current.ids.has(e.id));
  for(const e of shots)seen.current.ids.add(e.id);
  if(fresh.length){const e=fresh[0],special=fresh.filter(x=>x.event_type==='planet_cracker_fired');const ordinary=fresh.find(x=>x.event_type==='weapons_fired'&&weaponEffects(x).length);const effects=[...(ordinary?weaponEffects(ordinary):[]),...special.flatMap(weaponEffects)];let delay=weaponPlaybackDuration(effects);for(const event of fresh.filter(x=>['terrain_meteor_strike','ballistic_salvo_disposition','energy_mine_roll'].includes(x.event_type)).reverse()){const hits=weaponEffects(event);effects.push(...hits.map(h=>({...h,delay:h.delay+delay})));delay+=weaponPlaybackDuration(hits);}if(effects.length)setVolley({id:e.id,startedAt:performance.now(),effects});}
 },[events,gameId,ready,paused]);
 useEffect(()=>{if(!volley)return;const timeout=setTimeout(()=>setVolley(null),weaponPlaybackDuration(volley.effects)+100);return()=>clearTimeout(timeout);},[volley]);
 return {volley,latest,replay:()=>latest&&setVolley({id:latest.id,startedAt:performance.now(),effects:weaponEffects(latest)})};
}
export function ShotResults({event,replay}){
 if(!event)return null;
 if(event.event_type==='energy_mine_roll'){const m=event.public.mine;return <section className="panel"><h2>Latest Energy Mine · Turn {event.turn}</h2><p>{m.impact.kind} · {m.impact.hex?`Hex ${m.impact.hex.q}, ${m.impact.hex.r}`:'No detonation'}</p><button className="secondary" onClick={replay}>Replay Energy Mine</button></section>;}
 if(event.event_type==='ballistic_salvo_disposition'){const p=event.public;return <section className="panel"><h2>Latest Ballistic Result · Turn {event.turn}</h2><p>{p.disposition.replaceAll('_',' ')} · {p.hits??0} Hits · {p.intercepted??0} Automatically Intercepted</p><button className="secondary" onClick={replay}>Replay Ballistic Effects</button></section>;}
 if(event.event_type==='terrain_meteor_strike'){const p=event.public;return <section className="panel"><h2>Latest Meteor Strike · Turn {event.turn}</h2><p>Damage {p.rawDamage}{p.intercepted?' − '+Math.abs(p.interceptRating)+' Interception':''} = {p.damage} Before Armour</p><button className="secondary" onClick={replay}>Replay Meteor Strike</button></section>;}
 if(event.event_type==='planet_cracker_fired')return <section className="panel"><h2>Latest Weapon Fire · Turn {event.turn}</h2><p>Planet-Cracker Beam · {(event.public.removedUnits??[]).length} Units And {(event.public.removedObjects??[]).length} Objects Removed · No Attack Or Damage Roll</p><button className="secondary" onClick={replay}>Replay Weapon Effects</button></section>;
 return <section className="panel"><h2>Latest Weapon Fire · Turn {event.turn}</h2>{event.public.attacks.map(a=><div key={a.id}><AttackRollResult attack={a}/>{a.hit&&!a.damageDiscarded?<DamageRollResult result={a.damageResult||{dice:a.damageDice,damage:a.damage}}/>:<p>{a.damageDiscarded?'Target Already Destroyed · No Further Damage':'No Damage Roll'}</p>}</div>)}<button className="secondary" onClick={replay}>Replay Weapon Effects</button></section>;
}
export default function WeaponEffects2D({volley,xy}){
 const [elapsed,setElapsed]=useState(0);
 useEffect(()=>{if(!volley)return;let frame;const tick=()=>{const time=performance.now()-volley.startedAt;setElapsed(time);if(time<weaponPlaybackDuration(volley.effects))frame=requestAnimationFrame(tick);};tick();return()=>cancelAnimationFrame(frame);},[volley]);
 if(!volley)return null;
 return <g pointerEvents="none" aria-label="Weapon Fire Animation">{volley.effects.map(e=>{
  const s=sampleWeaponEffect(e,elapsed);if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){s.t=1;s.tail=0;}if(!s.visible)return null;
  const a=xy(e.from.q,e.from.r),b=xy(e.to.q,e.to.r),point=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}),head=point(s.t),tail=point(e.effect==='beam'?0:s.tail);
  if(e.effect==='planet-cracker')return <g key={e.id} data-planet-cracker-effect="true" opacity={s.beamOpacity}><title>Planet-Cracker Beam</title><line x1={a.x} y1={a.y} x2={head.x} y2={head.y} stroke="#ff963d" strokeWidth="12" strokeLinecap="round"/><line x1={a.x} y1={a.y} x2={head.x} y2={head.y} stroke={e.colour} strokeWidth="5" strokeLinecap="round"/><line x1={a.x} y1={a.y} x2={head.x} y2={head.y} stroke="white" strokeWidth="1.8" strokeLinecap="round"/></g>;
  if(e.effect==='meteor'||e.effect==='meteor-fragment')return <g key={e.id}><title>Meteor Strike</title>{s.t<1&&<path d="M-4 -1 L-1 -4 L3 -2 L4 1 L1 4 L-3 2 Z" fill={e.colour} stroke="#d2c7ba" strokeWidth=".7" transform={`translate(${head.x} ${head.y}) rotate(${s.t*220}) scale(${e.effect==='meteor-fragment'?.6:1})`}/>}{s.impact>0&&<circle cx={b.x} cy={b.y} r={3+(1-s.impact)*8} fill="none" stroke="#ffb277" opacity={s.impact}/>}</g>;
  if(e.effect==='energy-mine-blast'||e.effect==='energy-mine-fizzle')return <g key={e.id}><title>{e.effect==='energy-mine-fizzle'?'Failed detonation':'Energy mine blast'}</title>{s.impact>0&&<circle cx={b.x} cy={b.y} r={e.effect==='energy-mine-fizzle'?3+(1-s.impact)*3:6+(1-s.impact)*10} fill={e.effect==='energy-mine-fizzle'?'none':e.colour} fillOpacity={s.impact*.25} stroke={e.colour} opacity={s.impact}/>}</g>;
  if(e.effect==='ballistic-defence')return <g key={e.id}><title>Defensive interception</title>{s.impact>0&&<><circle cx={b.x} cy={b.y} r={4+(1-s.impact)*12} stroke={e.colour} fill="none" opacity={s.impact}/><path d="M-5 0 H5 M0 -5 V5 M-3 -3 L3 3 M-3 3 L3 -3" stroke="white" opacity={s.impact} transform={`translate(${b.x} ${b.y})`}/></>}</g>;
  if(e.effect==='ballistic'){const angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;return <g key={e.id}><title>{e.interceptionFlash?'Automatically intercepted':e.specialist??e.projectile} · {e.count??1} launched</title>{s.t<1&&Array.from({length:e.formationCount??1},(_,i)=>{const offset=(i-((e.formationCount??1)-1)/2)*3;return <g key={i} transform={`translate(${head.x} ${head.y}) rotate(${angle}) translate(0 ${offset})`}><line x1={-Math.min(18,Math.hypot(head.x-tail.x,head.y-tail.y))} y1="0" x2="-2" y2="0" stroke={e.colour} opacity=".65" strokeWidth="1.5"/>{e.projectile==='torpedo'?<ellipse rx="3.5" ry="1.8" fill={e.colour}/>:<path d="M4 0 L-2 -1.5 L-3 0 L-2 1.5 Z" fill={e.colour}/>}</g>;})}{s.impact>0&&Array.from({length:e.impactCount??1},(_,i)=><circle key={i} cx={b.x} cy={b.y} r={3+(1-s.impact)*(e.specialist==='flash'?17:e.specialist==='heavy'?13:9)+i*3} fill="none" stroke={e.colour} opacity={s.impact/(1+i*.4)} strokeDasharray={['em','harm','ionic','chaff'].includes(e.specialist)?'2 3':undefined}/>)}</g>;}
  return <g key={e.id}><title>{e.hit?'Hit':'Miss'} · Weapon Fire</title>{s.t<1&&<><line x1={tail.x} y1={tail.y} x2={head.x} y2={head.y} stroke={e.colour} strokeWidth={e.effect==='plasma'?3:1.6} strokeLinecap="round"/><circle cx={head.x} cy={head.y} r={e.effect==='plasma'?2.2:1.4} fill="white"/></>}{s.impact>0&&<circle cx={b.x} cy={b.y} r={3+(1-s.impact)*9} fill="none" stroke={e.colour} opacity={s.impact} strokeWidth="2"/>}</g>;
 })}</g>;
}
