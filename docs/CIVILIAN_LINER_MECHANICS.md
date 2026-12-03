# Civilian liner mechanics preparation

Source: Civilian Passenger Liner Version 1: 2E/RPP; 2E Compendium Cargo Holds and Hangar Bay Operations. The liner is not yet registered or selectable: the original SCS bundle and real model must pass the asset importer. This branch adds reusable prerequisite mechanics only.

- Standard Particle Beam registered using ordinary particle standard-mode resolution.
- Passenger hits preserve A/B vs C/D vs all four even when compartments sit in primary. Cargo-style fractional loss, not invented headcounts. No unsupported critical or power effects. Transfer rating is exposed, but scenario-specific transfer, passenger manifest, rescue victory and evacuation conversion are not implemented.
- Lifeboats use authoritative SCS complement, individual IDs, per-craft stats, existing hangar launch, movement, damage, recovery, escape. Normal shuttle rules are the provisional baseline; the RPP-specific lifeboat rules have not been supplied. No special escape-pod grapple exception or evacuation headcount assumed. Lifeboat overlay on original sheet and dedicated model/token are follow-up asset work.
- Civilian category added; empty until ship import. No military faction changes.
- Printed turn ratio supports speeds beyond 12, and null pivot cost prohibits pivot server-side and in movement choices. Combined tractor towing respects the ratio and pivot restriction.
- Regression tests cover helper behavior, weapon, craft damage, turn ratio and race selection. Complete repository tests and browser smoke testing required before enabling the liner. Do not merge or deploy incomplete assets.

