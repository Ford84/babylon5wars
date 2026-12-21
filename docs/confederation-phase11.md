# Confederation Phase 11 integration status

**In progress.** The existing draft remains unready for review. No Confederation hull, fighter or weapon is enabled for combat. The Phase 10 transcription is research data, not a runtime catalogue.

## Authority

Use the Phase 9 Rules Compendium, Phase 10 reconciled baseline and approved decisions, and the Phase 11 offline package. The latter provides partial deterministic contracts and does not establish host integration. Original sources reviewed include the Second Edition Rules Compendium, Kitchen Sink, supplied Confederation design and weapon tables, and STW Conversion Rules Guide v2.5.2. See [rules index](rules-index.md) for inherited propulsion and shield rules and tests.

Source SHA-256 values

- Second Edition Rules Compendium `3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3`
- Kitchen Sink `5d233f73b3a1aff701d9d157417ab29ced8080d887e5aad25b4e8c7b2ed7faf2`
- [STW guide](https://planetside.firenebula.com/startrek/resources/strulesv252.pdf) `5029c1d87e8e7221b32a99e444057ac12605764632469273faf55e5da9f5deb4`
- Confederation weapon table `c5c2697b7a45a48055f0ff7ca04ce59393d743234152eb564128e1b6a6f8b8f8`
- Confederation design notes `a71dcd5ba6198ce866f92b57411051a21327dda54cfca2d7186461ccc25fdac5`

## Integrated so far

- Explicit, verified configuration gates impulse allocation and emergency manoeuvres, warp orders and departure, and regenerative shield power and damage. Existing hulls retain their original rules.
- Regenerative shield criticals, coverage collapse and independent volleys use shared damage, power and upkeep paths. Hybrid shield bypass and combined-class adaptive protection use the existing defence modules.
- Section ablative reserves follow armour in the shared damage path. Phase 10 corrections remain in the research baseline.
- Power controls expose the opt-in warp and regenerative orders. Synthetic test hulls exercise the runtime without registering or activating ships.

### Additional integration

- Phase 9 §§10–11 and Phase 10 W-039/W-040 define the linked tri-phasic pulse cards. The shared fire path journals each pulse's damage die, applies linked counts and separate protection, and bypasses shield technologies while retaining armour. These definitions are available only to explicitly installed test equipment.
- Phase 9 §16 permits advanced sensors and advanced ELINT as separate capabilities. The shared EW command validates ordinary and pod capacity separately, restricts pod capacity to scout support, and removes it when the pod is destroyed. Advanced ELINT bypasses sensor disruption immunity only while its pod operates. AEGIS accepts explicitly verified nonzero armour and retains independent, non-stacking targeting.
- Runtime tests exercise the command dispatcher, guided fire, damage replay and EW allocation with synthetic hulls. No playable hull or fighter is registered by these changes.

## Outstanding completion criteria

| Area | Remaining work |
| --- | --- |
| Registration and propulsion | Complete verified hull adapters, power-loss and ionically disabled engine recovery; validate all timing and source-specific cases. |
| Shielding and fighters | Verify First One, ramming and energy-drain interactions; complete mixed flights and restoration. |
| Weapons | Complete sustained/piercing fire, remaining phaser profiles, adaptation awards, interceptor modes and energy webs. Linked tri-phasic pulses have a runtime test; other linked modes remain open. |
| Special damage | Integrate ionic and EM shutdown, repair and power loss, immediate rocket criticals, and remaining critical categories. |
| Ballistics | Integrate finite stocks, reload, RF capacity, variable damage and flak spillover using the existing ballistic and carrier paths. |
| EW and boarding | Complete remaining EW interactions and Chopper attachment and replenishment. |

Unresolved specifications remain in the Phase 9 register and Phase 10 baseline. The omitted basic critical result 13, special shield composition, EM transition and incomplete ship data require authoritative decisions or verification. No missing statistics have been inferred.

## Verification

`tests/confederation-runtime.test.mjs` covers shared power, damage replay, criticals, movement and an automatic battle turn with synthetic equipment. Existing focused defence, warp, firing and battle tests also run. The full asset build uses a complete checkout. Record final regression results and the reviewed commit in the PR before declaring completion.

### Latest focused verification

- `node --test tests/confederation-runtime.test.mjs tests/advanced-fire-resolution.test.mjs tests/*elint*.test.mjs tests/*aegis*.test.mjs` passed 27 tests.
- The synthetic battle tests cover a linked tri-phasic shot and ELINT allocation against advanced sensors, including loss of pod capacity and disruption immunity after pod destruction.
- Phase 11A–11F remains incomplete. The remaining rows above are required before this draft can be marked ready.

### Fighter shielding

Phase 9 §8 and the Phase 10 reconciled fighter records distinguish active defence from normal defence and printed armour from shield-off armour. The shared fighter path now supports explicitly verified, uniform flight orders. Voluntary shutdown grants the printed thrust bonus. Forced loss removes protection without granting that bonus. Both reactor and capacitor power controls expose the order for eligible owned flights. Reviewed pre-battle rocket-pod sacrifice is supported through fleet purchase, weapon availability and flight statistics. Its thrust bonus stacks with voluntary shield shutdown. No catalogue entries or ships have been activated.

The runtime test `tests/confederation-fighter-shields.test.mjs` uses a synthetic flight through the battle dispatcher and checks ownership, per-turn orders, armour, defence, thrust and special-system loss. The test also checks pre-battle sacrifice and its interaction with shielding. Mixed flights and restoration remain unimplemented.

### Verification results

- Latest full `npm test` passed 4,026 tests and `npm run build` passed. Vite reports its existing large-chunk warning.
- The focused 27-test run and 24 CI planner tests passed after the final test additions.

#### Earlier verification

- Scoped CI domain and specialist selection ran 98 test files, 756 tests passed.
- Full asset build `npm run build` passed in a complete checkout. Vite reported its existing large-chunk warning.
- Full `npm test` ran 4,022 tests with 4,021 passing and one failure in `automated-api.test.mjs` at the same-hex scenario, reporting “Resolve carrier escape first”. The affected test and the complete API test file passed on isolated reruns. The failure remains recorded pending investigation of the random scenario.
- Earlier full-suite failures exposed missing optional fighter geometry in the new adapter. The adapter was corrected and the affected carrier, Chameleon and fighter regression tests passed.

The completion criteria above remain open. In particular, shield-facing adjudication for ambiguous geometry and unsupported special interactions need a live decision path before any hull can use these shields. The current synthetic fixtures are for verification only.

### Verification at the fighter integration revision

The complete source archive and assets were verified locally. After the pre-battle sacrifice addition, `npm test` passed 4,029 tests with no failures. `npm run build` passed on a separate run with the existing Vite chunk-size warning. A concurrent build attempt was killed during rendering; the standalone build passed. The tested source matches the PR implementation. No production deployment was performed.

### Propulsion and power follow-up

The permanent power-loss checkpoint now feeds shared effective-condition and power allocation calculations. It persists across turns and caps loss at nominal capacity. The source-specific damage event routing and ionically disabled nacelle recovery remain pending. No hull was activated.

### Shield-facing follow-up

Guided ship-fire resolution now pauses for the defender to choose between adjacent regenerative facings at an exact 45-degree boundary. The rolled damage is retained while the choice is made. The facing helper tests cover all four boundaries and numerical tolerance. Fighter and ballistic resolution still require equivalent live choices, and same-hex bearing and special protection interactions remain unverified.

### Shield-facing follow-up

The shared shield geometry helper now returns an explicit defender choice at
equal-facing boundaries. Fighter and standard ballistic damage resolution
can pause for that choice and replay with the selected facing. The focused
synthetic test checks the pause, legal selection and retained shield state.
Unknown same-hex bearings remain subject to existing geometry adjudication.

Local full regression passed 4,032 tests and the full asset build passed
with the existing Vite chunk-size warning. The final additional assertions
in the focused shield test passed separately. These results are local.

Propulsion, power and shielding are still not fully closed. Source-specific
permanent-loss routing, ionically disabled nacelle recovery, special shield
composition and other unverified interactions remain deferred. Piercing
and other specialised paths require separate verification. No hull is enabled.

### Designer decisions — propulsion, power and shields

The designer confirmed that ordinary rules govern destroyed systems and power
loss unless a Confederation exception is explicitly stated. Disabled warp
nacelles remain offline for the battle. A maximum reactor critical uses the
normal reactor procedure, including destruction risk. Same-hex fighters do
not bypass Confederation shielding.

The shared reactor-critical path now handles the Confederation repeat-breach
consequence. Warp checkpoints retain disabled nacelles and exclude them from
departure checks. Same-hex fighter protection is opt-in through the reviewed
`confederationRules.verified` profile flag. Existing races retain their rules.
Where no exact regenerative bearing is available, the defender must choose
a facing; the code does not assign a fabricated angle.

The normal power budget already accounts for destroyed systems. The separate
permanent-loss checkpoint is retained for explicit permanent-loss exceptions.
No new power loss is inferred merely from destruction.

Focused tests cover persistent nacelle disable, battle warp resolution,
ordinary reactor critical resolution, and same-hex protection. The disable
checkpoint is available to source-reviewed system-disable events. Event
routing for specialised effects remains part of the special-damage stage.
No Confederation hulls or fighters have been enabled.

Special shield interactions and same-hex cases without a verified approach
still need source-specific verification. Keep the PR draft until the remaining
Phase 11 criteria are met.

Verification for the designer-decision follow-up: full local `npm test`
passed 4,035 tests and `npm run build` passed with the existing Vite chunk
warning. The final focused run passed 39 tests, including two additional
battle/critical assertions added after the full run began.

### Ionic propulsion and power routing follow-up

For explicitly tagged, source-reviewed fighter Ionic Lascannon, capital-ship
Ionic Lascannon and Ionic Interceptor standard volleys, the ship-fire replay
and fighter-to-ship damage paths now pass the weapon's own ionic profile into
the shared physical damage resolver. It applies the profile's divisor to the
actual structure boxes marked after armour and protection, with a minimum loss
of one for positive damage. A damaged warp nacelle is latched offline for the
battle. The source profile is required so ordinary Ion or EM attacks do not
inherit Confederation effects. The existing common power checkpoint retains
losses and the reactor budget reads them on subsequent projections.

This is partial integration. The ionic weapon cards are not enabled, and the
other effects of these weapons still require implementation. Fighter-origin
routing has not yet been exercised with a registered Confederation fighter.
Ionic Rocket Pod, EM Missile, generic system shutdown, repair, charge loss,
critical modifiers and other special effects remain open. The reviewed source
also lacks complete hit-location charts for the Phase 10 ship candidates, so
no actual Confederation hull has been accepted or activated. Synthetic tests
are not a substitute for source-verified hull acceptance.

Focused local verification passed 44 propulsion, power, damage, guided-fire
and fighter-ship tests. The central CI planner tests passed 24 tests. Full
GitHub CI has not been verified for this follow-up.

### Ionic shutdown and hull source audit

A physically damaged powered system hit by an explicitly tagged ionic
Lascannon or interceptor now records a persistent shutdown. The existing
power and defensive condition paths consume the shutdown, preserve its power
cost while offline, and block firing. Weapon charge history is reset on the
hit turn. Non-powered physical systems receive the source-specific stacking
critical modifier during the hit turn. Ordinary self-repair clears the
shutdown after all physical boxes on the system have been repaired. This is
an explicit interpretation of the source phrase “until repaired”. A nacelle's
separate battle-long disable remains in place after repair.

The implementation does not cover general damage control for hulls without
self-repair, ionic jump reset or every specialist system. The source-specific
Ionic Rocket Pod and EM Missile battle routes remain open. In particular the
EM missile's immediate-to-next-turn transition and hybrid shield targeting
remain flagged for source reconciliation. No weapon or hull was activated.
See `confederation-hull-acceptance-audit.md` for the SWAC source review and a
correction to the earlier claim that its printed points and movement values
were missing.

A source-tagged Ionic Rocket Pod standard volley can now apply the listed
flat structure power loss after actual damage, using two for a non-primary
structure hit and three when primary is reached. The per-volley choice of
three if an overkill damages both structure areas is an interpretation. This
does not implement the pod's immediate critical or its ballistic launcher and
therefore does not enable the pod.

A checked EM Missile structure-loss reducer now applies a server-supplied
D10 to the permanent power pool without physical damage. It requires a
verified structure ID. It is not yet called by the ballistic battle path,
which still needs source-specific protection, hit-location and dice replay.

### Constellation preparation

The Confederation design explicitly installs a jump engine, and the original
Constellation SCS installs four warp nacelles. Per designer direction, the
candidate uses the original five-turn warp delay. The Confederation statistics table sets the separate jump delay to 24 turns.
The original SCS supplies the otherwise missing reactor track (15 boxes,
armour 4), photon tube track size (eight boxes) and photon fire control
(+4/+2/−3). The Confederation document takes priority for its changed values.
`research/confederation/constellation-test-profile.json` records the source
values, original hit charts and the remaining review items. It is a test-only
research fixture, not a playable hull or a complete import.

Three candidate weapon cards now transcribe Mk XVIII Phaser, Mk VIII/IX Pulse
Interceptor and Mk XII Heavy Pulse Interceptor values. The phaser-bank wording
is treated as the Phaser as directed. Their core dice and pulse profile tests
pass. Mode switching recognises both interceptor cards, and an explicitly
configured Confederation passive web remains at its rated strength while an
interceptor is operational. Generated torpedo spread, per-turn launch limits,
reload and preservation while offline have a tested standalone state machine.

The test fixture is not yet usable in fleet setup or battles. Photon launcher
state is not yet connected to live battle launch and flash-damage resolution.
Sustained piercing, complete interceptor attack and defence behaviour, the
hybrid/regenerative interactions, revised physical hit charts, and integrated
battle acceptance remain open. No unreviewed hull is enabled. The original SCS
charts are a source basis and do not automatically include the newly added
jump engine, hybrid shields or interceptor mounts.

The standalone photon damage calculation now uses the shared antimatter hit
margin routine with the source's 2X+10 and X maximum ten. The launcher state
and calculation are not yet connected to live ballistic or Flash replay.
Focused local Constellation, interceptor, existing Earth/Guardian and CI
planner regression passed 97 tests; the additional photon-damage test passed
separately. GitHub CI has not been verified for this revision.

The existing ballistic launcher primitive now also accepts the explicit
Confederation generated-torpedo profile. It retains stored torpedoes while
unpowered, reloads by two for the Constellation candidate and expands multiple
shots into independent single-shot salvos. Existing launcher behaviour remains
unchanged for other profiles. This profile is not registered for battle setup,
and the ballistic impact-to-Flash bridge remains outstanding.

### Historical Constellation candidate (superseded by Stage 5)

The test-only hull in `shared/confederation-constellation-test.mjs` now
assembles the documented systems and weapons and adapts the original three
hit charts. Every installed test track has a possible result. Original
forward and aft category ranges are retained, with new weapon and shield
tracks added to the relevant defender choices. Primary result 9 provisionally
selects the original tractor or the added jump engine. Projector coverage,
hybrid shield positions, and placement of new side/turret mounts are working
assumptions for this test and need independent review against a finished SCS.
The fixture has no verified physical damage diagram and is not selectable.

The source-reviewed photon profile now uses the ballistic launcher and the
existing Flash replay for real battle turns. Hit-margin damage and the
combined ballistic/antimatter class are carried into replay. Chameleon damage
replay for this projectile remains explicitly unsupported. An attached pod
uses the Flash replay's own collateral path rather than a second conventional
ballistic collateral hit. The Mk XVIII's sustained mode retains piercing's
attack modifier, EW requirement and damage routing. The heavy interceptor
accepts the target sizes shown in its fire-control row.

`tests/confederation-constellation-battle.test.mjs` runs a battle turn with
power, photon launch, movement, photon Flash damage and a piercing Phaser
shot. It also checks chart coverage, sustained arming and targeting, the
interceptor target classes, and a synthetic hybrid-plus-regenerative damage
interaction. Focused local regression passed 169 tests. These results do not
establish complete three-turn sustained continuation, all photon small-craft
and specialist interactions, all shield combinations, visual SCS acceptance,
or multiplayer fleet selection. Full GitHub CI has not been verified.

A follow-up fixes sustained piercing so previously paid system armour is not
charged again on continuation. The Constellation battle test covers the
piercing attack modifier and EW requirement, three-turn arming and retained
armour history. A full three-turn live battle continuation is still pending.

Final focused regression after the sustained piercing follow-up passed 170
tests, including the provisional integrated Constellation battle. No full
GitHub CI, browser test, deployment or fleet registration was performed.

### Constellation source correction

The Confederation Constellation Class Patrol Cruiser table takes precedence over
the older SCS. Use 2247+, 1,175 points, initiative +7, ramming 222, jump delay 24,
acceleration 2, pivot and roll 2+2, turn cost ¼ speed and delay ½ speed.
Record 12 (8) [4] forward/aft and 19 (15) [11] port/starboard. Use the first
values as base defence so active modifiers are applied separately. Verify the
conditional values during shield acceptance. Its revised systems
come from the Confederation design, while the original source supplies the
reactor and torpedo tracks. This correction does not activate the hull.

### Hybrid shielding and Burst Beam / storm interaction

The Constellation test hull identifies its four hybrid systems explicitly.
Applying Phase 9 §5's beneficial EM/gravitic properties, the standard Burst
Beam does not automatically select the hybrid field, following the gravitic
shield exception in Second Edition Rules Compendium PDF pp. 87–88. A physical
hit still follows the ordinary component procedure. A hybrid may accept an
electromagnetic storm strike as an EM shield when eligible. These two choices
are interpretations of the combined-field rule, not additional shield layers.
`tests/confederation-constellation-battle.test.mjs` checks both battle paths
and an ordinary EM shield regression. The designer subsequently confirmed four 180° hybrid arcs.

### Ionic jump-engine follow-up

For a source-tagged Lascannon or interceptor, a damaging hit to a jump engine
records a recharge reset. Projection applies the ordinary crew-adjusted jump
delay from the hit turn once, without shortening a longer existing delay.
An ionically shut-down jump engine is unavailable to jump commands. This
interprets the supplied weapon table's timer reset as applying to a hit on the
drive. Unknown jump delays remain unknown. General damage control, EM missile
and ionic rocket battle routing, and other special effects remain open; this
does not complete stage 1 or enable a hull.

### Ionic rocket and repair follow-up

The supplied weapon table gives the Ionic Rocket Pod four rounds, one shot per
turn, range 10, fire control +6/+6/+6 and 1D8+9 damage. A staged ballistic
profile preserves its ammunition when unpowered and routes its physical hit to
the existing ionic structure power-loss reducer. It does not implement the
additional immediate 2D10+2 system critical, and is not enabled for a hull.
The standard projection now clears an ionic shutdown when any authoritative
repair path restores all marked boxes; this does not create a new general
damage-control action. Nacelle battle-long disable remains separate. EM missile
impact, general damage-control actions and the remaining special critical and
shutdown paths are still outstanding; Stage 1 remains incomplete.

The shared critical resolver can now evaluate a separate ionic rocket critical
as the sum of two D10s plus two, excluding ordinary damage modifiers.
The ballistic battle path does not yet roll or apply that critical immediately.
EM missile timing and hybrid shield targeting remain unresolved in the
Confederation Rules Compendium, chapter 13.

### EM missile designer decision and staged impact

The designer has ruled that an EM missile's system shutdown lasts for the
remainder of the battle, and that any operating shield, including the hybrid,
prevents contact with the hull. The staged ship ballistic impact path now
checks a covering conventional or regenerative shield before rolling a hit
location. An unshielded hit applies the non-physical system shutdown or the
server-rolled D10 permanent structure power loss. An affected warp nacelle is
disabled for the battle, and weapon charge is reset. The shutdown is not
cleared by ordinary physical repair. The projectile-only profile does not
create a launcher or infer an ammunition capacity. Fighter dropout, specialist
systems and complete launcher registration remain unverified. Ionic Rocket
Pod immediate critical routing and general damage-control actions also remain
open; Stage 1 is not complete.

### EM fighter and ionic rocket follow-up

Staged EM missile fighter impacts now queue a non-physical D10 dropout check
with the source's +5 modifier, resolved at end of turn. Working shields stop
the hit, and the ordinary First One EM immunity remains in force. The staged
Ionic Rocket Pod ship-impact replay now rolls and journals its separate
2D10+2 critical, excluding the ordinary damage modifier; secondary rolls and
diffuser choices remain in the ballistic replay checkpoint. Its normal
end-turn damage check is still separate. Forced shutdown also blocks the
affected independent hangar without destroying its capacity.

The staged projectile now supports a reviewed launcher mount that explicitly
supplies magazine capacity and rate; it still cannot create a launcher without
those values. This is not complete Stage 1 acceptance: actual EM launcher
magazine and purchase data remain unverified; fighter and specialist paths
require integrated battle acceptance, including Chameleon and shuttle cases;
general damage control is not implemented. No hull or weapon is enabled.

### Constellation propulsion and normal power

CONFEDERATION B5 wars.docx, Constellation Class Patrol Cruiser table and
equipment list (unpaginated). Use 14 thrust at 56 normal power, 4 per extra
thrust, 2 per speed change, two rating-12 aft thrusters and ¼ / ½ speed
turn cost / delay even beyond speed 12. Warp has four 45-box tracks and
a five-turn delay independent of the 24-turn jump recharge.

Designer ruling: reactor capacity follows normal installed demand plus signed
surplus. The Constellation has zero surplus. The inventory note of 98 is
not a cap. Destroyed systems release no power.
Tests in tests/confederation-constellation-{source,propulsion}.test.mjs.

### Constellation shield acceptance

Confederation Rules Compendium §§5–6 and CONFEDERATION B5 wars.docx,
Constellation equipment list. Designer directions supersede the old
same-hex fighter exception. Resolve damage against the regenerative
projection first. Apply one strength-4 hybrid shield from the four confirmed
180° arcs only to the remainder of each volley or pulse. The web
affects accuracy only. Defence progresses 12/8/4 forward and aft and
19/15/11 abeam. Hybrid power recovery is unspecified, so no power credit
is assigned. Retain the test fixture's single-facing projector assignments.
Designer clarification (21 December 2026) — each volley costs the facing
one strength per damage point stopped, up to the lower of its remaining
strength and its absorption rating. Apply the limit independently to each
pulse. Pass any excess through other shields before hull damage. For example, two 12-point pulses
reaching a fresh Constellation projection spend 20 of 36 and pass 4 through.
The existing per-turn capacity plan now caps stored strength when a boost
expires. Regeneration can restore empty projections. Determine final
coverage after criticals, including forced shutdowns and reactor failure.
See tests/confederation-constellation-shields.test.mjs and
tests/confederation-constellation-battle.test.mjs.

### Constellation weapon integration

Confed Weapon Table.docx (unpaginated), Mk XVIII Phaser, Mk VIII/IX and
Mk XII Heavy Pulse Interceptor, Photon Torpedo Launcher. Use the installed
arcs and counts from CONFEDERATION B5 wars.docx, Constellation Class Patrol
Cruiser. Retain the source SCS fire control for W-048. The Mk XVIII uses
piercing throughout sustained fire. Power and resolution read the same
three-turn card. Each pulse has its own damage dice. Ship launch options
mark generated photons as independent, including a full spread at one ship.
Flash results use the saved post-interception margin, 2X+10 with X capped
at 10. No additional damage roll is made. Chameleon replay remains excluded.
Tests: confederation-constellation-weapons, confederation-constellation-battle
and confederation-torpedoes. The multi-turn test supplies qualifying movement
and exercises power and damage resolution without driving the browser.

### Stage 5 — Constellation control sheet

Source: Constellation_Reviewed_Editable_Source.zip, reviewed vector layout
and Federation Constellation 2E/ST v4 p.1 (original SHA-256
b9958f0776d7d14538b4cc243fee7d5a0f0008a7bae47b1925e4e3195c5818be).
CONFEDERATION B5 wars.docx, Constellation inventory and table override
the older specifications. The three-pronged tractor symbol on the left
of primary, just above the aft boundary, has four cells and armour 3.
Use that track and primary 9. The forward hangar moves to forward 3,
freeing primary 14–15 for the jump engine. Keep primary 1–8 for structure,
forward 10–18 and aft 13–18 for structure, and both outer 19–20 transfers.
The new hybrid, projector, phaser and interceptor ranges are design choices
for the changed loadout. F/P emitters belong to forward and S/A to aft.
Group choices stay in their own section. These are revised charts,
not a transcription of the Federation equipment probabilities.

Both SVGs use the 612 × 792 viewBox. The viewer binds 725 physical
cells to 49 tracks. Each shield icon shows current strength above its
capacity (/36 at normal capacity). Only the physical equipment has damage
boxes. The four values follow the regenerative checkpoint. See tests/confederation-constellation-scs.test.mjs
and tests/confederation-constellation-battle.test.mjs. Stage 6 registers the reviewed hull separately from the test fixture.

## Constellation fleet acceptance (Stage 6)

Only confederation-constellation-v1-2e-st enters the Confederation fleet.
The 1,175-point patrol cruiser uses the reviewed SCS, four shield reserves,
four warp engines and 24 mounts. The six-box hangar retains its printed
launch rate of six. Shuttle deployment awaits craft ratings. Use the
generic tactical counter pending a reviewed model. Battles combining
Chameleon systems and photon Flash are rejected at setup pending replay support.

Run `node --test tests/confederation-constellation-*.test.mjs` for
import, registration and battle coverage. Require the PR checks to pass
before merging. Other Confederation hulls remain outside this acceptance.
