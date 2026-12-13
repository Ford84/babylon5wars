import {useCallback,useEffect,useRef,useState} from 'react';
import {createMusicPlayer,MUTE_KEY} from './music-playback.mjs';
function storedMute(){try{return localStorage.getItem(MUTE_KEY)==='1';}catch{return false;}}
export function useBattleMusic(scene){
 const [muted,setMuted]=useState(storedMute);
 const player=useRef(null);
 const latest=useRef({scene,muted});latest.current={scene,muted};
 useEffect(()=>{
  const p=createMusicPlayer();player.current=p;p.setMuted(latest.current.muted);p.setScene(latest.current.scene);
  const unlock=()=>p.gesture();
  // Autoplay restrictions require a trusted user interaction. Retry only on interaction.
  document.addEventListener('pointerdown',unlock);
  document.addEventListener('keydown',unlock);
  document.addEventListener('click',unlock);
  const timer=setInterval(()=>p.tick(),100);
  return()=>{clearInterval(timer);document.removeEventListener('pointerdown',unlock);document.removeEventListener('keydown',unlock);document.removeEventListener('click',unlock);p.dispose();player.current=null;};
 },[]);
 useEffect(()=>{player.current?.setScene(scene);},[scene]);
 useEffect(()=>{player.current?.setMuted(muted);try{localStorage.setItem(MUTE_KEY,muted?'1':'0');}catch{/* Storage may be disabled. */}},[muted]);
 const toggle=useCallback(()=>{const next=!latest.current.muted;player.current?.setMuted(next);if(!next)player.current?.gesture();setMuted(next);},[]);
 return {muted,toggle};
}
