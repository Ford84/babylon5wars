// Read-only references for sheet importers and future SCS consumers.
import {componentType,componentTypeIds} from './scs-type-definitions.mjs';
import shared from '../assets/scs-catalogue/shared-components.json' with {type:'json'};
import critical from '../assets/scs-catalogue/critical-links.json' with {type:'json'};
import weapons from '../assets/scs-catalogue/weapon-records.json' with {type:'json'};
import approvedCards from '../assets/scs-catalogue/custom-artwork/card-approvals.json' with {type:'json'};

export {componentType,componentTypeIds};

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
