# Centauri Stage 2 — historical fighter source preparation

Separate branch based on main bc10c51034c532625c2f0bd9d6d6071093cebda9; no dependence on Stage 1 draft. Four SCS originals reopened from centauri_official.zip, page 1; source and visual geometry checked. No activation.

| Configuration | Source SHA-256 | In service | Points each | Structure | Printed flight cells incl status |
|---|---|---:|---:|---:|---:|
| Glaive 2E/WCR v2 | 46b40116adc62bff7430e65118b2f30cecba38337e32722b62282b79bb5d00ab | 1995 | 28 | 8 | 480 |
| Phalan 2E/WCR v2 | ad6e2a151afa2c23d88ed4b661b06c21af6142f2490503b543d098578924e963 | 1882 | 22 | 12 | 672 |
| Phalan-M 2E/WCR v2 | be8091d681534451462791a86a9766f84aa75ca9ec285d2c799df8bfe0b61715 | 1870 | 25 | 12 | 672 |
| Phalan-I 2E/V6 v1 | c1678606c3eac53d71748b8b9fb287e526a1e4afc66b1efd7ef0c05450f920a2 | 2001 | 30 | 12 | 672 |

Each sheet prints 8 six-fighter flights. 2,112 structure boxes and 384 dropped-out/destroyed status boxes (2,496 unique squares) assigned to the 192 individual printed fighters. Local draft archive includes all four source renders, vector-cell ownership, editable SVGs, raw fallback outlines and font inventories. No original PDF or font binary in Git. Source WCR Glaive and Phalan unembedded Badloc, City and Engravers; Phalan-M also Times; Phalan-I embedded Badloc, City, Engravers and Tahoma. Times and Tahoma need explicit typography treatment and actual browser validation.

## Staged rule records
- Glaive: two linked Plasma Blasters; Phalan: two linked blasters or one Plasma Gun, cannot fire both in same turn. Phalan-I: three linked blasters, Phalan Variant (Uncommon). Printed fighter arc matches standard narrow fighter diagram. Existing fighter weapon port supports alternate readiness, linked damage and falloff. Generic fighter defensive fire rating -1 per gun (Compendium PDF p57 / Kitchen Sink §6.8 p59), flight-wide declaration. Verify plasma half-armour against both craft and ship damage paths; no intercept special bonus beyond printed weapon count.
- Phalan-M: two linked blasters and four Basic Fighter Missiles, one launch per fighter per turn, 8 CP per missile, 10 range, 10 damage. Full six-fighter flight with 24 missiles costs 342 CP, before navigators. Use existing shared missile identity and installation cadence, not Earth-specific capacity/rate. Existing fleet purchase typed stocks and non-Earth UI must be checked for mixed Centauri missile and torpedo reserves and reload. Compendium PDF pp55,59,107,137. The SCS says navigator available, not the price; Kitchen Sink §6.4.1 p58 supports +1 initiative and guidance exception subject to LOS. Find actual applicable navigator cost before enabling.
- Phalan-I H.O.T. source note retained verbatim: armour halving, +1 thrust, CP reduction after first four armour points removed. Need independently reviewed interpretation and purchase/geometry/runtime handling; no arbitrary free option.

## Carrier source comparison
Aurillia v1 V6 SHA cb58024c00662903b5e233d0104949eaeddeed00d9b3f159c30ced258beed97a: six fighter slots, three ordinary shuttles, 1872, 1985 and 2010 refits. Kasta v3 WCR SHA 95d8d45dfdc35d0a5808c94988cd305583622df8c7adab834c8d78ff3aeb8e44: 12 forward fighter slots, two primary ordinary shuttles, 1973 and 2007 refit. Sakar v3 WCR SHA 28223eaf6a9f58fae39cd42ae3f27a72c384a4cd15bb361320542cb1ef589d9e: four independent 12-fighter bays, four primary shuttles, 1875 and 1980 refit. The printed capacity and current main records agree; none of these sheets names a fighter class restriction or a specific complement. Do not invent one. Historical era selection must use authoritative fleet scenario year and printed service dates without changing existing unrestricted scenarios silently. Review supplement narrative before registering.

## Remaining acceptance
Promote reviewed fighter-only weapon cards through catalogue, integrate dated eligibility/purchases, missile guidance and navigator pricing, H.O.T. option and Phalan-I variant counting; verify fighter SCS template, actual bundled fonts, live selection, flight purchase, hangar launch/recovery, combat and missile stock. Preserve existing fighter tests. No runtime catalogue addition until reviewed; staged module deliberately excluded. Local git checkout DNS failed; exact-head CI required. No changes to Stage 1, production or main.
