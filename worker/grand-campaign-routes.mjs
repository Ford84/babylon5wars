import {submitGrandTurnSignal} from './grand-campaign-persistence.mjs';
import {submitGrandTacticalRecordCommand,settleGrandCampaignTacticalRecord} from './grand-campaign-persistence.mjs';
import {json,fail,readBody} from './http.mjs';
import {sha} from './auth.mjs';
import {createGrandCampaign,grandCampaignEnabled,grandCampaignId} from '../shared/grand-campaign-state.mjs';
import {GrandStoreError,insertGrandCampaign,loadGrandCampaign,listGrandCampaigns,acceptGrandCampaign,submitGrandIndustryCommand,submitGrandGeographyCommand,getGrandRouteQuote,submitGrandDiplomacyCommand,submitGrandResearchCommand,submitGrandColonyChoice} from './grand-campaign-persistence.mjs';

const exact = (o,keys) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(k => keys.includes(k));
export async function grandCampaignRoute({req,env,db,path,user}) {
  if (path !== '/api/grand-campaigns' && !path.startsWith('/api/grand-campaigns/')) return null;
  if (!grandCampaignEnabled(env)) return fail('Grand Campaign disabled',404);
  if (!user?.id) return fail('Sign in required',401);
  try {
    if (path === '/api/grand-campaigns' && req.method === 'GET') return json(await listGrandCampaigns(db,user.id));
    if (path === '/api/grand-campaigns' && req.method === 'POST') {
      const b = await readBody(req);
      if (!exact(b,['commandId','playerId']) || !grandCampaignId(b.commandId) || !grandCampaignId(b.playerId) || b.playerId === user.id) return fail('Invalid campaign request');
      const id = 'grand-' + await sha(user.id + ':' + b.commandId);
      const fingerprint = await sha(JSON.stringify({ownerId:user.id,playerId:b.playerId,scenario:'border-systems-v1'}));
      const state = createGrandCampaign({id,ownerId:user.id,playerId:b.playerId});
      return json(await insertGrandCampaign(db,state,fingerprint),201);
    }
    const match = path.match(/^\/api\/grand-campaigns\/([A-Za-z0-9_-]+)(\/accept|\/production|\/geography|\/route-quote|\/diplomacy|\/research|\/colonies|\/tactical-records|\/turn)?$/);
    if (!match || !grandCampaignId(match[1])) return fail('Not found',404);
    if (!match[2] && req.method === 'GET') return json(await loadGrandCampaign(db,match[1],user.id));
    if (match[2] === '/turn' && req.method === 'POST') {
      const b=await readBody(req);
      if(!exact(b,['expectedRevision','command'])||!Number.isSafeInteger(b.expectedRevision)||b.expectedRevision<0||
        !exact(b.command,['id','type','turn']))return fail('Invalid turn signal');
      if(b.command.turn!==undefined&&!Number.isSafeInteger(b.command.turn))return fail('Invalid turn signal');
      try{return json(await submitGrandTurnSignal(db,match[1],user.id,b.expectedRevision,b.command));}
      catch(e){if(e instanceof RangeError&&e.message==='Strategic turn changed')return fail('stale-revision',409);
       if(e instanceof RangeError&&e.message==='Turn command ID reused')return fail('command-id-reused',409);throw e;}
    }
    if (match[2] === '/tactical-records' && req.method === 'POST') {
      const b=await readBody(req);
      if(!exact(b,['expectedRevision','command'])||!Number.isSafeInteger(b.expectedRevision)||b.expectedRevision<0)
        return fail('Invalid tactical record request');
      if(b.command?.type==='settle'){
        if(!exact(b.command,['type','linkId'])||!grandCampaignId(b.command.linkId))return fail('Invalid settlement request');
        await settleGrandCampaignTacticalRecord(db,match[1],user.id,b.expectedRevision,b.command.linkId);
        return json(await loadGrandCampaign(db,match[1],user.id));
      }
      if(b.command?.type==='prepare-structure'&&
        !exact(b.command,['id','type','campaignId','unitMap']))return fail('Invalid structural preparation request');
      if(!exact(b.command,['id','type','campaignId','systemId','linkId','accept','unitMap'])||
        !Array.isArray(b.command.unitMap)||b.command.unitMap.length>500||
        !b.command.unitMap.every(m=>exact(m,['unitId','tacticalUnitId'])))return fail('Invalid tactical record request');
      const c=b.command;
      if(c.type==='propose'?(c.linkId!==undefined||c.accept!==undefined):
        c.type==='answer'?(c.campaignId!==undefined||c.systemId!==undefined):
        c.type==='prepare-structure'?(c.systemId!==undefined||c.linkId!==undefined||c.accept!==undefined):true)return fail('Invalid tactical record request');
      return json(await submitGrandTacticalRecordCommand(db,match[1],user.id,b.expectedRevision,c));
    }
    if (match[2] === '/colonies' && req.method === 'POST') {
      const b=await readBody(req);
      if(!exact(b,['expectedRevision','command'])||!Number.isSafeInteger(b.expectedRevision)||b.expectedRevision<0||
        !exact(b.command,['id','bodyId','groupEmpireId']))return fail('Invalid colony request');
      return json(await submitGrandColonyChoice(db,match[1],user.id,b.expectedRevision,b.command));
    }
    if (match[2] === '/research' && req.method === 'POST') {
      const b=await readBody(req);
      if(!exact(b,['expectedRevision','command'])||!Number.isSafeInteger(b.expectedRevision)||b.expectedRevision<0||
        !exact(b.command,['id','type','points','centerId','systemId','jointId']))return fail('Invalid research request');
      return json(await submitGrandResearchCommand(db,match[1],user.id,b.expectedRevision,b.command));
    }
    if (match[2] === '/diplomacy' && req.method === 'POST') {
      const b=await readBody(req);
      if(!exact(b,['expectedRevision','command'])||!Number.isSafeInteger(b.expectedRevision)||b.expectedRevision<0||
        !exact(b.command,['id','type','meetingId','other','systemId','neutralBaseId','kind','treatyKey','offerId','accept','to','give','receive']))return fail('Invalid diplomacy request');
      return json(await submitGrandDiplomacyCommand(db,match[1],user.id,b.expectedRevision,b.command));
    }
    if (match[2] === '/route-quote' && req.method === 'POST') {
      const b=await readBody(req);
      if(!exact(b,['from','to'])||!grandCampaignId(b.from)||!grandCampaignId(b.to))return fail('Invalid route request');
      return json(await getGrandRouteQuote(db,match[1],user.id,b.from,b.to));
    }
    if (match[2] === '/geography' && req.method === 'POST') {
      const b=await readBody(req);
      if(!exact(b,['expectedRevision','type','change'])||!Number.isSafeInteger(b.expectedRevision)||b.expectedRevision<0)return fail('Invalid geography request');
      if(b.type==='access'){
        if(!exact(b.change,['id','gateId','access'])||!exact(b.change.access,['mode','beaconOnline','permits'])||
          !Array.isArray(b.change.access.permits)||!b.change.access.permits.every(p=>exact(p,['empireId','fee'])))return fail('Invalid access request');
      }else if(b.type==='works'){
        if(!exact(b.change,['id','action','gateId','systemId','bodyId']))return fail('Invalid works request');
      }else return fail('Invalid geography request');
      return json(await submitGrandGeographyCommand(db,match[1],user.id,b.expectedRevision,b));
    }
    if (match[2] === '/production' && req.method === 'POST') {
      const b = await readBody(req);
      if (!exact(b,['expectedRevision','type','order','change']) || !Number.isSafeInteger(b.expectedRevision) || b.expectedRevision < 0 ||
        !((b.type === 'build' && exact(b.order,['id','facilityId','outputId','size','systemId']) && b.change === undefined) ||
          (b.type === 'status' && exact(b.change,['id','facilityId','action']) && b.order === undefined))) return fail('Invalid production request');
      return json(await submitGrandIndustryCommand(db,match[1],user.id,b.expectedRevision,b));
    }
    if (match[2] === '/accept' && req.method === 'POST') {
      const b = await readBody(req);
      if (!exact(b,['expectedRevision']) || !Number.isSafeInteger(b.expectedRevision) || b.expectedRevision < 0) return fail('Invalid revision');
      return json(await acceptGrandCampaign(db,match[1],user.id,b.expectedRevision));
    }
    return fail('Not found',404);
  } catch (e) {
    if (e instanceof GrandStoreError) {
      if (e.message === 'not-found' || e.message === 'unknown-member') return fail('Not found',404);
      if (['stale-revision','command-id-reused'].includes(e.message)) return fail(e.message,409);
    }
    if (e instanceof RangeError || e instanceof SyntaxError) return fail('Invalid campaign request');
    throw e;
  }
}
