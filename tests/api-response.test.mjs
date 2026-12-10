import test from 'node:test';
import assert from 'node:assert/strict';
import {readApiResponse} from '../src/api-response.mjs';
test('HTML failure does not leak a JSON parse exception',async()=>{await assert.rejects(readApiResponse(new Response('<!DOCTYPE html><html></html>',{status:503})),e=>e.status===503&&/HTTP 503.*Refresh the battle/.test(e.message));});
test('normal JSON and game errors are preserved',async()=>{assert.deepEqual(await readApiResponse(Response.json({ok:true})),{ok:true});await assert.rejects(readApiResponse(Response.json({error:'Battle changed'},{status:409})),e=>e.status===409&&e.message==='Battle changed');});
