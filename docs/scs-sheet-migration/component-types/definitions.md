# Shared component definitions

`assets/scs-catalogue/component-type-definitions.json` links the 110 labelled
types to existing shared artwork, critical profiles and weapon records.
Installation mappings remain in the component-types directory. The definition
key is the type ID, such as `engine` or `weapon:flak-cannon`.

Artwork references identify entries in `shared-components.json`. Their
`component`, `icon` and, where present, `card` selections remain authoritative.
Critical profiles reference `critical-links.json` and weapon records reference
`weapon-records.json`. User-approved card overrides are returned separately as `approvedCard` from
`custom-artwork/card-approvals.json`. The composer applies its existing card
validation and override rules. Rule implementation remains in the existing game modules.
Artwork review and placement restrictions continue to apply.

The legacy generic weapon and regenerator have no shared artwork reference.
The critical profiles for these types and `regenerative-generator` remain unresolved. No new artwork or rules are inferred.
The shared shield and four Confederation weapon selections retain their existing
held status. A type reference does not authorise placing a held vector.

## Use

```sh
python3 scripts/scs-catalogue/build-component-type-definitions.py --check
python3 scripts/scs-catalogue/compose.py type-info engine
python3 scripts/scs-catalogue/compose.py type-info weapon:flak-cannon
```

A composer placement may use `typeId` in place of `id`:

```json
{"typeId": "engine", "x": 250, "y": 500}
```

The composer resolves the type to the existing shared vector ID. Its normal
placement and artwork checks still run. Use `id` for existing installation
references. A type reference alone does not create a distinct installation ID.

JavaScript consumers can import `componentType` and `resolveComponentType`
from `shared/scs-component-types.mjs`. The resolver returns references to the
existing definitions and records. Treat the returned catalogue data as read-only.

Regenerate with `python3 scripts/scs-catalogue/build-component-type-definitions.py`
after changing the type catalogue or linked registries. Stage 2 leaves existing
ship records, SVG geometry and battle state unchanged.
