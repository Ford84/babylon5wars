import {validateGrandService,grandServiceView} from './grand-campaign-service.mjs';
import {validateGrandStructures,grandStructuresView} from './grand-campaign-structures.mjs';
import {validateGrandCustody,grandCustodyView} from './grand-campaign-custody.mjs';
import {validateGrandBattlefieldCleanup,grandBattlefieldCleanupView} from './grand-campaign-battlefield-cleanup.mjs';
import {validateGrandOperations,grandOperationsView} from './grand-campaign-operations.mjs';
import {validateGrandLifecycle,grandLifecycleView} from './grand-campaign-lifecycle.mjs';
import {validateGrandTurnBoard,grandTurnBoardView} from './grand-campaign-turn-board.mjs';
import {initialiseGrandSalvageRecords,validateGrandSalvageRecords,grandSalvageRecordView} from './grand-campaign-salvage-records.mjs';
import {initialiseGrandConversionRecords,validateGrandConversionRecords,grandConversionRecordView} from './grand-campaign-conversion-records.mjs';
import {initialiseGrandRestorationRecords,validateGrandRestorationRecords,grandRestorationRecordView} from './grand-campaign-restoration-records.mjs';
import {validateGrandBattleClock} from './grand-campaign-battle-clock.mjs';
import {initialiseGrandAdministration,validateGrandAdministration,grandAdministrationView} from './grand-campaign-administration.mjs';
import {validateGrandClock,grandClockView} from './grand-campaign-clock.mjs';
import {initialiseGrandTacticalRecords,validateGrandTacticalRecords,grandTacticalRecordView} from './grand-campaign-tactical-records.mjs';
import {validateGrandEconomy,initialiseGrandEconomy,exampleGrandEconomy,grandEconomyView} from './grand-campaign-economy.mjs';
import {validateGrandIndustry,initialiseGrandIndustry,exampleGrandIndustry,grandIndustryView} from './grand-campaign-industry.mjs';
import {validateGrandGeography,initialiseGrandGeography,exampleGrandGeography,grandGeographyView,resetGrandGateAccess} from './grand-campaign-geography.mjs';
import {validateGrandDiplomacy,initialiseGrandDiplomacy,exampleGrandDiplomacy,grandDiplomacyView} from './grand-campaign-diplomacy.mjs';
import {validateGrandVisibility,initialiseGrandVisibility,grandVisibilityView,filterGrandMapViews} from './grand-campaign-visibility.mjs';
import {validateGrandResearch,initialiseGrandResearch,exampleGrandResearch,grandResearchView} from './grand-campaign-research.mjs';
import {validateGrandColonies,initialiseGrandColonies,exampleGrandColonies,grandColonyView} from './grand-campaign-colonies.mjs';
// Strategic identity and territorial records. No tactical or economic resolution.
const key = v => typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(v);
const object = v => v !== null && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
const natural = v => Number.isSafeInteger(v) && v >= 0;
const label = v => typeof v === 'string' && v.trim().length > 0 && v.length <= 120;
function requireValue(ok, message) { if (!ok) throw new RangeError(message); }
function index(items, name) {
  requireValue(Array.isArray(items), 'Invalid ' + name);
  const result = new Map();
  for (const item of items) {
    requireValue(object(item) && key(item.id) && !result.has(item.id), 'Duplicate or invalid ' + name);
    result.set(item.id, item);
  }
  return result;
}
export const grandCampaignEnabled = env => env?.GRAND_CAMPAIGN_ENABLED === true || env?.GRAND_CAMPAIGN_ENABLED === 'true' || env?.GRAND_CAMPAIGN_ENABLED === '1';
export const grandCampaignId = key;

// Fictional fixture values are not published scenario statistics.
export function exampleGrandCampaign() {
  return { name: 'Border systems (test scenario)', empires: [
    { id: 'alpha', name: 'Alpha Union' }, { id: 'beta', name: 'Beta League' }
  ], systems: [
    { id: 'west', name: 'West system', ownerEmpireId: 'alpha', bodies: [
      { id: 'west-1', name: 'West I', kind: 'terrestrial' }
    ] },
    { id: 'east', name: 'East system', ownerEmpireId: 'beta', bodies: [
      { id: 'east-1', name: 'East I', kind: 'oceanic' }
    ] },
    { id: 'frontier', name: 'Frontier', ownerEmpireId: null, bodies: [] }
  ] };
}

export function validateGrandCampaign(s) {
  requireValue(object(s) && s.schemaVersion === 1 && key(s.id) && key(s.ownerId) && label(s.name) && natural(s.revision), 'Invalid grand campaign header');
  const empires = index(s.empires, 'empire');
  const systems = index(s.systems, 'system');
  requireValue(empires.size > 0 && systems.size > 0, 'Campaign needs empires and systems');
  for (const e of empires.values()) requireValue(label(e.name), 'Invalid empire name');
  const bodies = new Set();
  for (const system of systems.values()) {
    requireValue(label(system.name) && (system.ownerEmpireId === null || empires.has(system.ownerEmpireId)), 'Invalid system ownership');
    for (const body of index(system.bodies, 'body').values()) {
      requireValue(!bodies.has(body.id) && label(body.name) && ['terrestrial','oceanic','barren','irradiated','asteroid','gas-giant'].includes(body.kind), 'Invalid celestial body');
      bodies.add(body.id);
    }
  }
  const members = index(s.members, 'member');
  requireValue(members.has(s.ownerId) && members.get(s.ownerId).role === 'owner', 'Missing owner');
  const assigned = new Set();
  for (const m of members.values()) {
    requireValue(['owner','player'].includes(m.role) && (m.role === 'owner') === (m.id === s.ownerId) && ['pending','accepted'].includes(m.status) && (m.role !== 'owner' || m.status === 'accepted') && empires.has(m.empireId) && !assigned.has(m.empireId), 'Invalid empire membership');
    assigned.add(m.empireId);
  }
  requireValue(Array.isArray(s.transfers), 'Invalid ownership history');
  const receipts = new Set();
  for (const t of s.transfers) {
    requireValue(object(t) && key(t.id) && !receipts.has(t.id) && systems.has(t.systemId) &&
      (t.fromEmpireId === null || empires.has(t.fromEmpireId)) && (t.toEmpireId === null || empires.has(t.toEmpireId)) && label(t.reason), 'Invalid ownership receipt');
    receipts.add(t.id);
  }
  if (s.economy !== undefined) validateGrandEconomy(s);
  if (s.industry !== undefined) validateGrandIndustry(s);
  if (s.geography !== undefined) validateGrandGeography(s);
  if (s.diplomacy !== undefined) validateGrandDiplomacy(s);
  if (s.visibility !== undefined) validateGrandVisibility(s);
  if (s.research !== undefined) validateGrandResearch(s);
  if (s.colonies !== undefined) validateGrandColonies(s);
  if (s.tacticalRecords !== undefined) validateGrandTacticalRecords(s);
  if (s.administration !== undefined) validateGrandAdministration(s);
  if (s.restorationRecords !== undefined) validateGrandRestorationRecords(s);
  if (s.conversionRecords !== undefined) validateGrandConversionRecords(s);
  if (s.salvageRecords !== undefined) validateGrandSalvageRecords(s);
  if (s.assetLifecycle !== undefined) validateGrandLifecycle(s);
  if (s.operations !== undefined) validateGrandOperations(s);
  if (s.battlefieldCleanup !== undefined) validateGrandBattlefieldCleanup(s);
  if (s.custody !== undefined) validateGrandCustody(s);
  if (s.structures !== undefined) validateGrandStructures(s);
  if (s.serviceRecords !== undefined) validateGrandService(s);
  if (s.turnBoard !== undefined) validateGrandTurnBoard(s);
  if (s.clock !== undefined) validateGrandBattleClock(s);
  return s;
}

export function createGrandCampaign({ id, ownerId, playerId, definition = exampleGrandCampaign(), economyDefinition = undefined }) {
  requireValue(key(id) && key(ownerId) && key(playerId) && ownerId !== playerId, 'Two distinct accounts required');
  requireValue(object(definition) && Array.isArray(definition.empires) && definition.empires.length === 2, 'Two empire definition required');
  const d = structuredClone(definition);
  const state = { schemaVersion: 1, id, ownerId, name: d.name, revision: 0,
    empires: d.empires, systems: d.systems, members: [
      { id: ownerId, role: 'owner', status: 'accepted', empireId: d.empires[0].id },
      { id: playerId, role: 'player', status: 'pending', empireId: d.empires[1].id }
    ], transfers: [] };
  const economic = economyDefinition ?? (JSON.stringify(d) === JSON.stringify(exampleGrandCampaign()) ? exampleGrandEconomy() : null);
  let next = economic ? initialiseGrandEconomy(state,economic) : state;
  if (JSON.stringify(d) === JSON.stringify(exampleGrandCampaign()) && economic) next = initialiseGrandIndustry(next,exampleGrandIndustry());
  if (JSON.stringify(d) === JSON.stringify(exampleGrandCampaign()) && economic) next = initialiseGrandGeography(next,exampleGrandGeography());
  if (JSON.stringify(d) === JSON.stringify(exampleGrandCampaign()) && economic) next = initialiseGrandDiplomacy(next,exampleGrandDiplomacy());
  if (JSON.stringify(d) === JSON.stringify(exampleGrandCampaign()) && economic) next=initialiseGrandResearch(next,exampleGrandResearch());
  if (JSON.stringify(d) === JSON.stringify(exampleGrandCampaign()) && economic) next=initialiseGrandColonies(next,exampleGrandColonies());
  return validateGrandCampaign(initialiseGrandSalvageRecords(initialiseGrandConversionRecords(initialiseGrandRestorationRecords(initialiseGrandAdministration(initialiseGrandTacticalRecords(initialiseGrandVisibility(next)))))));
}

// Internal adjudication boundary. No public ownership-transfer endpoint in 13B.
export function applyTerritoryDecision(state, decision) {
  validateGrandCampaign(state);
  requireValue(state.members.every(m => m.status === 'accepted'), 'Invitation pending');
  requireValue(object(decision) && key(decision.id) && key(decision.systemId) && label(decision.reason), 'Invalid territory decision');
  const previous = state.transfers.find(t => t.id === decision.id);
  if (previous) {
    requireValue(previous.systemId === decision.systemId && previous.toEmpireId === decision.toEmpireId && previous.reason === decision.reason, 'Decision ID reused');
    return state;
  }
  const next = structuredClone(state), system = next.systems.find(s => s.id === decision.systemId);
  requireValue(system && (decision.toEmpireId === null || next.empires.some(e => e.id === decision.toEmpireId)) && system.ownerEmpireId !== decision.toEmpireId, 'Invalid territory transfer');
  next.transfers.push({ id: decision.id, systemId: system.id, fromEmpireId: system.ownerEmpireId, toEmpireId: decision.toEmpireId, reason: decision.reason });
  system.ownerEmpireId = decision.toEmpireId;
  resetGrandGateAccess(next,system.id);
  next.revision++;
  return validateGrandCampaign(next);
}

export function grandCampaignView(state, actorId) {
  validateGrandCampaign(state);
  const member = state.members.find(m => m.id === actorId);
  if (!member) return null;
  if (member.status === 'pending') return { id: state.id, name: state.name, revision: state.revision, invitation: true };
  // 13B's example map is public to participants. Private orders and intelligence
  // require separate audience projections in later stages.
  const map=filterGrandMapViews(state,member.empireId,grandGeographyView(state,member.empireId),grandDiplomacyView(state,member.empireId));
  return structuredClone({ id: state.id, name: state.name, revision: state.revision,
    empireId: member.empireId, empires: state.empires, ...map, tactical:grandTacticalRecordView(state,member.empireId), administration:grandAdministrationView(state,member.empireId), restoration:grandRestorationRecordView(state,member.empireId), conversion:grandConversionRecordView(state,member.empireId), salvage:grandSalvageRecordView(state,member.empireId), clock:grandClockView(state), turnBoard:grandTurnBoardView(state), lifecycle:grandLifecycleView(state,member.empireId), operations:grandOperationsView(state,member.empireId), battlefieldCleanup:grandBattlefieldCleanupView(state,member.empireId), custody:grandCustodyView(state,member.empireId), structures:grandStructuresView(state,member.empireId), service:grandServiceView(state,member.empireId), economy: grandEconomyView(state,member.empireId),
    industry: grandIndustryView(state,member.empireId), research:grandResearchView(state,member.empireId), colonies:grandColonyView(state,member.empireId), notices:grandVisibilityView(state,member.empireId)?.notices??[] });
}

export function acceptGrandInvitation(state, actorId) {
  validateGrandCampaign(state);
  const member = state.members.find(m => m.id === actorId);
  requireValue(member && member.role === 'player', 'Invitation not found');
  if (member.status === 'accepted') return state;
  const next = structuredClone(state);
  next.members.find(m => m.id === actorId).status = 'accepted';
  next.revision++;
  return validateGrandCampaign(next);
}
