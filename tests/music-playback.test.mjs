import test from 'node:test';
import assert from 'node:assert/strict';
import {createMusicPlayer,musicScene,MUSIC_TRACKS,MUSIC_VOLUME} from '../src/music-playback.mjs';
function fixture(){
 let time=0;const created=[];
 const player=createMusicPlayer({now:()=>time,audio:src=>{
  const handlers=new Map();
  const el={src,paused:true,currentTime:0,volume:1,muted:false,duration:1000,play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true;},load(){},removeAttribute(){},addEventListener(k,f){handlers.set(k,f);},removeEventListener(k){handlers.delete(k);},emit(k){handlers.get(k)?.();}};
  created.push(el);return el;
 }});
 return {player,created,step(n){time+=n;player.tick();}};
}
test('music scene depends on battle identity, not turn or phase',()=>{
 const state={signedIn:true,gameId:'a',status:'active'};
 assert.equal(musicScene({...state,turn:1}),musicScene({...state,turn:9}));
 assert.equal(musicScene({...state,status:'setup'}),'setup');
 assert.equal(musicScene({...state,status:undefined}),undefined);
 assert.equal(musicScene({...state,previewOnly:true}),null);
 assert.equal(musicScene({...state,signedIn:false}),null);
});
test('setup and battle transition, mute persists and battle intro does not repeat',()=>{
 const {player,created,step}=fixture();
 player.setScene('setup');assert.equal(created.length,0);player.gesture();
 assert.equal(created[0].src,MUSIC_TRACKS.setup.src);
 player.setMuted(true);assert.equal(created[0].muted,true);
 player.setScene('battle:a');assert.equal(created[1].src,MUSIC_TRACKS.battle.src);assert.equal(created[1].currentTime,0);assert.equal(created[1].muted,true);
 step(1000);assert.equal(created[1].volume,MUSIC_VOLUME/2);
 step(1000);assert.equal(created[0].paused,true);
 player.setMuted(false);assert.equal(created[1].muted,false);
 player.setScene('battle:a');assert.equal(created.length,2);
 created[1].currentTime=808.5;step(100);
 assert.equal(created[2].currentTime,25);step(2000);assert.equal(created[1].paused,true);
 player.dispose();assert.equal(created[2].paused,true);
});
test('lobby return preserves track position, new battle plays introduction',()=>{
 const {player,created,step}=fixture();player.setScene('setup');player.gesture();step(2000);
 created[0].currentTime=100;player.setScene('battle:a');step(2000);
 created[1].currentTime=300;player.setScene('setup');step(2000);assert.equal(created[2].currentTime,100);
 player.setScene('battle:a');step(2000);assert.equal(created[3].currentTime,300);
 player.setScene('battle:b');assert.equal(created[4].currentTime,0);player.dispose();
});
