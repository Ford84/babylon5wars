// Read-only references for sheet importers and future SCS consumers.
import definitions from '../assets/scs-catalogue/component-type-definitions.json' with {type:'json'};
import shared from '../assets/scs-catalogue/shared-components.json' with {type:'json'};
import critical from '../assets/scs-catalogue/critical-links.json' with {type:'json'};
import weapons from '../assets/scs-catalogue/weapon-records.json' with {type:'json'};
import approvedCards from '../assets/scs-catalogue/custom-artwork/card-approvals.json' with {type:'json'};

export function componentType(id) {
  if (!Object.hasOwn(definitions.definitions,id)) throw new RangeError('Unknown component type: '+id);
  return definitions.definitions[id];
}

export function resolveComponentType(id) {
  const definition=componentType(id);
  return {
    definition,
    artwork: definition.artworkId ? shared.systems[definition.artworkId] : null,
    criticalProfile: critical.profiles[definition.criticalProfileId],
    weaponRecord: definition.weaponRecordId ? weapons[definition.weaponRecordId] : null,
    approvedCard: definition.weaponRecordId ? approvedCards[id] ?? null : null
  };
}

export const componentTypeIds=()=>Object.keys(definitions.definitions);
