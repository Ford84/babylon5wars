# EA Stage 4: updated importer integration (7 December 2026)

Main snapshot edfec2a9e6e2b8ad5a0cd8ee67cc3ee7c8c872bb merged into previous reconciled EA candidate 30573c9becb47199a64946b95acc49776b469c7e as 05d794d850f62db582038ed0fd32b68026dc063f. 35 incoming changed files; no overlapping blob edits. Full new preparation/assembly, inventory and review workflow included.

GitHub Actions run 47931621039 on exact 05d794d: 109/109 focused EA/shared combat/import tests passed, activation verification passed, 433 assets checked with zero errors/warnings. This commit adds the generic reviewed missile-magazine mechanic declaration (existing Stage 4C implementation, no new weapon rules) and three regression cases, passed locally on the exact source kit with this change. The Class-LH remains gated.

## Read-only original bundle compatibility

Used locally held existing EA_Phase_4E_Capital_Ship_Preparation.zip bundle data, no originals committed. The four registered EA light hulls pass prepareShip and shipCapabilityReport when excluding only their own existing IDs for inspection; existing approvals unchanged. Hyperion, Omega and Orestes had no blockers. Temporary copies of Nova and Oracle use their exact base hull IDs as limitedDeploymentFamily (33% restriction retained). Oracle declares multiple-sensor-arrays (primary 6, forward 4, total 10) and its existing 20 missile cells are copied into canonical missileMagazines rectangles without moving cells. All five then passed actual import:ship --batch dry-run, all ten SVG assets accepted, zero development routes, zero registrations, zero source-review receipts. These corrections belong to Stage 5 source review, not a completed source verification. No new ships imported.

## Gates and limitations

Targeted tests and importer dry-run do not establish a clean consolidated merge gate. Require actual PR gate before merging. Remaining specialist work (LH, incomplete Badger aft missile/guidance, called-shot exceptions, carrier-specific Poseidon rules) remains separate and unsupported configurations must remain gated. Full capital source comparison and final review receipts are Stage 5. No new hull source, original PDFs, font binaries or models added by this integration.
