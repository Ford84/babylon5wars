import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {shipMirrorStatement,fleetEntryFromStoredShip} from '../worker/battle-persistence.mjs';
test('Ship mirror skips unchanged rows and writes a changed or stale mirror only in its own game',()=>{
 const sqlite=new DatabaseSync(':memory:');
 try{
  sqlite.exec('CREATE TABLE ships(id TEXT,game_id TEXT,owner_id TEXT,q INTEGER,r INTEGER,facing INTEGER,speed INTEGER,public_state_json TEXT,private_state_json TEXT)');
  const ship={id:'s',owner_id:'p',q:0,r:1,facing:2,speed:3,public_state:{libraryId:'h'},private_state:{trial:{}}};
  const insert=sqlite.prepare('INSERT INTO ships VALUES(?,?,?,?,?,?,?,?,?)');
  for(const game of ['g','other'])insert.run(ship.id,game,ship.owner_id,ship.q,ship.r,ship.facing,ship.speed,JSON.stringify(ship.public_state),JSON.stringify(ship.private_state));
  const db={prepare:sql=>({bind:(...args)=>({sql,args})})};
  const write=(game,s)=>{const p=shipMirrorStatement(db,game,s);return sqlite.prepare(p.sql).run(...p.args).changes;};
  assert.equal(write('g',ship),0);
  assert.equal(write('g',{...ship,q:4}),1);
  assert.equal(write('g',{...ship,q:4}),0);
  assert.equal(sqlite.prepare("SELECT q FROM ships WHERE game_id='other'").get().q,0);
  assert.equal(write('g',ship),1,'A stale mirror is corrected');
  assert.deepEqual(fleetEntryFromStoredShip(sqlite.prepare("SELECT * FROM ships WHERE game_id='g'").get()),{ownerId:'p',catalogId:'h',fighterFlights:{},fighterAmmo:{},combatFlyers:0,boarding:{},fleetService:'standard',q:0,r:1,facing:2,speed:3});
 }finally{sqlite.close();}
});
