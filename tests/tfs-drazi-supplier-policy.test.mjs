import test from 'node:test';
import assert from 'node:assert/strict';
import {tfsSupplierAllowed,validateTfsSupplier,isTfsFaction} from '../shared/tfs-equipment-policy.mjs';
import {validateSatelliteDeployment} from '../shared/orbital-satellite.mjs';
test('TFS9: exclusive Drazi mine and satellite suppliers',()=>{
 for(const kind of ['mine','orbital-satellite']){
  assert.equal(tfsSupplierAllowed(kind,'Drazi'),true);
  assert.equal(tfsSupplierAllowed(kind,'Centauri'),false);
  assert.throws(()=>validateTfsSupplier(kind,'Earth Alliance'),/requires Drazi/);
 }
 assert.equal(isTfsFaction('Tirrith Free State'),true);
 assert.equal(isTfsFaction('Earth Alliance'),false);
});
test('TFS9: explicit TFS deployments require Drazi satellites',()=>{
 const earth={class:'osat',faction:'Earth Alliance'};
 const drazi={class:'osat',faction:'Drazi Freehold'};
 assert.throws(()=>validateSatelliteDeployment(earth,0,'open-space','Tirrith Free State'),/requires Drazi/);
 assert.doesNotThrow(()=>validateSatelliteDeployment(drazi,0,'planetary','Tirrith Free State'));
 assert.doesNotThrow(()=>validateSatelliteDeployment(earth,0,'open-space'));
 assert.throws(()=>validateSatelliteDeployment(drazi,1,'planetary','Tirrith Free State'),/speed zero/);
});
