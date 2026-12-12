# Centauri Stage 3 — Strela and Equata source preparation

Independent draft branch from main 0d3189df05bfef613efc600373d8700dd7e6a909. Exact originals in centauri_official.zip reopened, rendered, inspected and SHA-256 checked. The two PDFs contain five historical configurations.

| Configuration | Year | CP | Sensors | Ship cells | Shuttle cells | Mounts |
|---|---:|---:|---:|---:|---:|---:|
| Strela 1970 | 1970 | 425 | 6 | 329 | 9 | 7 |
| Strela 2003 | 2003 | 440 | 6 | 325 | 9 | 9 |
| Strela 2008 | 2008 | 470 | 7 | 320 | 9 | 9 |
| Equata 2003 | 2003 | 430 | 7 | 311 | 9 | 7 |
| Equata 2008 | 2008 | 445 | 7 | 312 | 9 | 7 |

Strela: WCR Version 3: 2E/WCR p1, SHA-256 c896b18969ea5a582d92cc3e815db724100d14d16374fe3b1b3bf973817506a7. Equata: Variants-6 Version 1: 2E/V6 p1, SHA-256 e14f9faf1c6cf1ce2abb76dc6ebbbb4c24606279585ef4731b2751452b0844ef.

Both: heavy combat vessels, 150 ramming, +6 initiative, zero extra power, 3/1 efficiency, 14/15 defence, turn cost speed, delay ceil(2/3 speed), acceleration/deceleration 3, pivot 3+3, roll 2+2, fifteen-box aft jump engine, 25 turns jump delay, six fighters and one nine-box ordinary shuttle (thrust 3, armour 0, defence 10/11), hangar rate 6. Three printed hit charts, no invented port/starboard sections. Side thrusters physically primary. Strela 2003 changes only projectors 6 and 7 into four light particle beams, numbered 6–9. 2008 includes 2003, replaces three tactical lasers and two remaining projectors; retro and main armour 3 to 4, reactor 5 to 6, sensors 6 to 7. Equata changes only tactical laser 1 to assault laser in 2008, retro 3 to 4 and reactor 5 to 6; its 20-box sensor track remains rating 7. Main thruster armour 4 remains. No chameleon sensors printed.

## Mechanic review
The four weapon cards match existing executable records; no duplicate weapon mechanics. Jump power reuses jump-power.mjs and jump-operations.mjs. ELINT is true only on the two Equata configurations. Exact sensor, jump and hangar icons retained in source candidate evidence. ELINT runtime requires canonical hull registration; direct end-to-end ELINT test still pending. The original Strela prints Limited Deployment (33%); Equata prints Restricted Deployment (10%) plus Rare Strela Variant. Apply shared nested fleet family counting, treating Equata as the stricter subset of the 33% family, and the existing separate Rare one-in-nine family rule (Rules Compendium PDF p114 / Kitchen Sink §9.2.1 pp157–158). Nested percentage interpretation is consistent with existing Kendari implementation but must be accepted in source review; no new engine rule. Both historical refits of Equata retain the same Strela parent, and Strela refits count toward the parent family. Tests exercise the authoritative fleet validator using disabled fixtures and existing jump/card paths.

## Artwork and source geometry
Original Strela sheet has 368 distinct candidate square cells, Equata 326. All groups mapped to base tracks, shuttle or explicit historical replacement panels. 39 mount installations across five configurations: shaded source path sequence plus quantised arc retained. Strela mount 3 raw endpoints 126.87/233.13 (within existing 9-degree tolerance of 120/240). Aft paired beams share one diagram each side. The local review archive contains both source PDFs, original-position editable SVG drafts, fallback outlines, exact grouped cells, five candidate records and active-source overlays. ZIP SHA-256 63ca4977709ab65250154a8ae3cc0dd39031cfb95ffc5f9128c3feb753adcc22. It is NOT a canonical importer bundle: historical replacement mounts still occupy source panel positions, artwork not relocated, source font treatment not accepted. Strela uses unembedded City, Badloc, Engravers Gothic, Omni Black and OCR-A; Equata has embedded CFF faces. Actual font validation and independent review required. No originals or font binaries committed to Git. No playable registration, main merge or production deployment. Local git checkout blocked by DNS; CI pending.
