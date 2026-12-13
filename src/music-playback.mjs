// Client-only background music. Scene identity never depends on turn, phase or ship.
export const MUSIC_TRACKS=Object.freeze({
 setup:Object.freeze({src:'/audio/setup-theme.mp3',loopStart:0,loopEnd:204.5}),
 battle:Object.freeze({src:'/audio/battle-theme.mp3',loopStart:25,loopEnd:810})
});
export const MUSIC_VOLUME=.35;
export const FADE_MS=2000;
export const MUTE_KEY='b5w_music_muted';
export function musicScene({signedIn,designing,previewOnly,gameId,status}){
 if(!signedIn||designing||previewOnly)return null;
 if(gameId&&!status)return undefined; // Keep the existing music while a battle loads.
 return gameId&&status==='active'?'battle:'+gameId:'setup';
}
export function createMusicPlayer({audio=src=>new Audio(src),now=()=>performance.now(),volume=MUSIC_VOLUME}={}){
 let scene=null,current=null,retiring=null,fade=null,unlocked=false,muted=false,disposed=false;
 const positions=new Map();
 const track=key=>key==='setup'?MUSIC_TRACKS.setup:MUSIC_TRACKS.battle;
 const gain=(channel,n)=>{if(channel)try{channel.el.volume=Math.max(0,Math.min(1,n));}catch{/* Mobile browsers may manage volume themselves. */}};
 const stop=channel=>{if(!channel)return;channel.el.pause();channel.el.removeEventListener('ended',channel.ended);channel.el.removeEventListener('error',channel.error);channel.el.removeAttribute('src');channel.el.load();};
 function releaseRetiring(){stop(retiring);retiring=null;fade=null;}
 function play(channel){
  if(!channel||channel.failed||channel.pending||!channel.el.paused||disposed)return;
  channel.pending=true;
  try{Promise.resolve(channel.el.play()).then(()=>{channel.pending=false;},()=>{channel.pending=false;});}catch{channel.pending=false;}
 }
 function make(key,start){
  const config=track(key),el=audio(config.src),channel={key,config,el,pending:false,failed:false,looping:false};
  el.preload='auto';el.loop=false;el.muted=muted;gain(channel,0);
  if(start>0)try{el.currentTime=start;}catch{/* An unloaded element may reject seeking. */}
  channel.error=()=>{channel.failed=true;if(current===channel){releaseRetiring();fade=null;}};
  channel.ended=()=>{if(current!==channel||disposed)return;el.currentTime=config.loopStart;gain(channel,volume);play(channel);};
  el.addEventListener('error',channel.error);el.addEventListener('ended',channel.ended);
  return channel;
 }
 function remember(channel){
  if(channel&&Number.isFinite(channel.el.currentTime))positions.set(channel.key,channel.el.currentTime>=channel.config.loopEnd?channel.config.loopStart:channel.el.currentTime);
 }
 function transition(key,start){
  releaseRetiring();const previous=current;
  current=key?make(key,start):null;
  retiring=previous;fade={at:now(),from:previous?.el.volume??0};
  if(current){if(!retiring)gain(current,volume);play(current);}
  if(!current&&!retiring)fade=null;
 }
 function setScene(next){
  if(disposed||next===undefined||next===scene)return;
  remember(current);scene=next;
  if(unlocked)transition(scene,positions.get(scene)??0);
 }
 function gesture(){
  if(disposed)return;
  unlocked=true;
  if(scene&&!current)transition(scene,positions.get(scene)??0);
  if(current)play(current);
 }
 function setMuted(value){
  muted=!!value;for(const c of [current,retiring])if(c)c.el.muted=muted;
 }
 function tick(){
  if(disposed)return;
  if(fade){
   const progress=Math.min(1,Math.max(0,(now()-fade.at)/FADE_MS));
   gain(retiring,fade.from*(1-progress));gain(current,volume*progress);
   if(progress===1)releaseRetiring();
  }
  if(!current||fade||current.failed||current.el.paused)return;
  const {el,config,key}=current;
  const end=Number.isFinite(el.duration)?Math.min(el.duration,config.loopEnd):config.loopEnd;
  if(el.currentTime>=end-FADE_MS/1000&&end>config.loopStart+FADE_MS/1000){
   transition(key,config.loopStart);
  }
 }
 function dispose(){disposed=true;stop(current);current=null;releaseRetiring();}
 return {setScene,gesture,setMuted,tick,dispose};
}
