// Keep the legacy full-refresh API for lobby/setup and explicit commands.
export async function fetchBattleSync(api,{gameId,previewOnly=false,cached=null,force=false}={}){
 const url=gameId?'/games/'+encodeURIComponent(gameId):null;
 if(!force&&url&&cached?.automated&&['active','finished'].includes(cached.game?.status)&&Number.isSafeInteger(cached.game.revision)){
  const detail=await api(url+'?knownRevision='+cached.game.revision);
  if(detail?.unchanged===true){
   if(detail.revision!==cached.game.revision)throw Error('Unexpected battle revision');
   return {unchanged:true};
  }
  const events=previewOnly?[]:await api(url+'/events');
  return {detail,events};
 }
 const [user,games,detail,events]=await Promise.all([api('/me'),api('/games'),url?api(url):null,url&&!previewOnly?api(url+'/events'):[]]);
 return {user,games,detail,events};
}
