// AsyncLocalStorage keeps simultaneous Worker requests isolated. No global custom hull cache.
import {AsyncLocalStorage} from 'node:async_hooks';
import {setHullScopeResolver} from '../shared/hull-registry.mjs';
const scopes=new AsyncLocalStorage();
setHullScopeResolver(()=>scopes.getStore()??null);
export function withBattleHulls(hulls,fn){return scopes.run(new Map(hulls.map(h=>[h.id,h])),fn);}
