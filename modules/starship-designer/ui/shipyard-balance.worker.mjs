import {setClientBattleHulls} from '../../../shared/hull-registry.mjs';
import {getBuiltinShip} from '../../../shared/ship-catalog.mjs';
import {balanceConfig,simulateBalanceDuel,summariseBalance} from '../simulation/shipyard-balance.mjs';
self.onmessage=e=>{
 try{
  const {input,config}=e.data,c=balanceConfig(config),h=input.hull,ref=getBuiltinShip(input.referenceId);
  if(!ref||ref.dataRevision!==input.referenceRevision)throw Error('Local rules/reference revision differs from approved server input');
  setClientBattleHulls([h]);
  const results=[];
  for(let i=0;i<c.pairs*2;i++){
   try{results.push(simulateBalanceDuel(h,ref,c,i));}catch(e){results.push({index:i,error:e.message});}
   self.postMessage({type:'progress',done:i+1,total:c.pairs*2});
  }
  self.postMessage({type:'report',report:summariseBalance(h,ref,c,results)});
 }catch(e){self.postMessage({type:'error',message:e.message});}
 finally{setClientBattleHulls([]);}
};
