# Shared component review

The 108 proposed groups yielded **109 shared references**. The 61 EM
shields use a separate source from the four indexed Confederation hybrid
shields. The 18 legacy fragments link to the corresponding Constellation
installations, including the printed I 9 mount of the Type VIII interceptor.
They add no new installations to the 7,546 indexed ones.

## Damage grid verification

The first review treated a registered vector as evidence of original artwork.
That missed **eight rebuilt grids**. Checking the uploaded register against
the source sheets confirmed 101 of the 109 selections. We withdrew all eight
custom donors. The table below records every change.

| Previous selection | Boxes | Result |
|---|---:|---|
| Varla Prido Heavy Array | 8 | Use the Darmoti Escort Warship mount, key and complete matching card. |
| Confederation regenerative projector | 7 | Held. Only the separate Federation six-cell version is verified. |
| Confederation warp engine | 45 | Held. Only the separate Federation 26-cell version is verified. |
| Hybrid EM/gravitic shield | 12 | Held. The ordinary EM shield is a different system. |
| Type VIII interceptor | 3 | Held. No printed counterpart established. |
| Type XII heavy interceptor | 4 | Held. No printed counterpart established. |
| Type XVIII phaser | 6 | Held. A Federation phaser bank is a different profile. |
| Confederation photon torpedo | 8 | Held. The Federation launcher has a different profile. |

The Constellation conversion notes document the resized outlines and newly
drawn damage tracks. The reference PDF is the original Federation
Constellation v4, not an original for the custom Confederation fit. The
Varla Prido refit also uses a separately drawn eight-cell track. The original
Darmoti panel agrees with the registered Heavy Array on power, damage, mode,
fire control, range penalty, interception and rate of fire.

The revised register has **104 verified references** across 73 source PDFs,
covering 2,316 painted paths and 1,043 boxes. Five references have no
verified grid. Two others have separate, held Confederation variants.
The composer blocks the rejected installations and their legacy aliases.
The [manifest](../../assets/scs-catalogue/shared-components.json) retains the
rejected selections and binds each decision to the source digests. Ship
records and live sheets have not been changed.

## Evidence and limits

The independent comparison checks path data, individual transforms, paint
and multiplicity against the PDF page. It also counts square outlines within
the source bounds, including compound paths. The Lupa mount is translated
back to its original position for the count. The Battlewagon forward structure
is a 12 by 4 block with 48 printed cells and 96 original fill and stroke paths.
This check covers the shared component shapes. It does not certify every
installation, text glyph, legend or weapon card. A matching sheet establishes
provenance only and does not establish official status.

To repeat the check, supply a directory of source PDFs or ZIPs with PyMuPDF
1.26.6 installed. The tool matches file hashes and fails on any missing source.

```sh
python3 scripts/scs-catalogue/verify-component-grids.py /path/to/scs-sources
```

* **78 weapons** have original icon-bearing cards. All 82 installed weapon
  IDs resolve to the saved game records. Their review digests include those
  records. The remaining 17 entries in the 99-record rules collection have
  no installation in this index. This review does not grant combat readiness.
* **Four Confederation weapons** have original cards without weapon icons on
  both Constellation SVGs. The power diamond is a different symbol. The
  composer blocks automatic placement and allows examination of the original
  card through `export --part card --draft`. A replacement requires a
  genuine icon-bearing panel for the same profile.
* The regenerative generator still has the game's `needs-review` critical
  profile. The projector uses its own specialised resolver. No critical
  table has been inferred from similar artwork.
* Rack capacities on the chosen cards are A 20, B 60, L 20, LH 20, S 20
  and SO 12. The Planet-Cracker card retains the printed 96 power rating.
  Its scenario resolver uses zero ordinary power. Laser/pulse arrays and
  lightning weapons keep their full multi-panel originals.
* The links preserve individual system IDs, placement and game data. The
  historical 120 raster-containing source selections remain blocked.
  The library has no authority to change ship-specific grid geometry or
  activate an unverified weapon.

### Grome source

The [Grome Telgar Defence Frigate selection](../../public/images/grome-telgar-flak-source.svg)
comes from *League-2*, PDF page 88. The Flak Cannon has a four-cell mount,
a separate recognition symbol and the complete weapon panel. Its registered
profile has two power, interception −3, damage 1d10+2 and fighter fire
control +4. Four Freedom Station mounts share this identity.
To reproduce from the original PDF with PyMuPDF 1.26.6, run

```sh
python3 scripts/scs-catalogue/extract-telgar-flak.py League-2.pdf /tmp/telgar.svg
cmp /tmp/telgar.svg public/images/grome-telgar-flak-source.svg
python3 scripts/scs-catalogue/component-library.py shared-audit
python3 -m unittest discover -s tests/scs-catalogue
```

## Reference register

Counts exclude the 18 legacy aliases. A dash in the card column indicates a
non-weapon. The cell count applies only to the named source reference. Held rows show the rejected count.

| Shared ID | Indexed | Source SVG | PDF comparison | Boxes | Card |
|---|---:|---|---|---:|---|
| `kind:aegis-sensor-pod` | 2 | [earth-hyperion-aegis-cruiser](../../public/images/earth-hyperion-aegis-cruiser-live.svg) | earth hyperion aegis cruiser, p. 1 | 5 | — |
| `kind:capacitor` | 12 | [vorlon-heavy-carrier](../../public/images/vorlon-heavy-carrier-live.svg) | vorlon heavy carrier, p. 1 | 32 | — |
| `kind:cargo` | 123 | [centauri-privateer-pillum-v1-2e-v6](../../public/images/centauri-privateer-pillum-v1-2e-v6-live.svg) | centauri privateer pillum command ship, p. 1 | 15 | — |
| `kind:command` | 259 | [centauri-daverous-v2-2e-wcr](../../public/images/centauri-daverous-v2-2e-wcr-live.svg) | centauri daverous civilian base, p. 1 | 25 | — |
| `kind:control` | 15 | [narn-dsharda-pulse](../../public/images/narn-dsharda-pulse-live.svg) | narn dsharda freighter, p. 1 | 6 | — |
| `kind:drive` | 15 | [minbari-blue-dwarf-v1-4-r1](../../public/images/minbari-blue-dwarf-v1-4-r1-live.svg) | blue dwarf standard model, p. 1 | 10 | — |
| `kind:energy-diffuser` | 32 | [shadow-battle-cruiser-v1-2e-wa](../../public/images/shadow-battle-cruiser-v1-2e-wa-live.svg) | shadow battlecruiser, p. 1 | 7 | — |
| `kind:engine` | 244 | [earth-hermes](../../public/images/earth-hermes-live.svg) | earth hermes, p. 1 | 15 | — |
| `kind:hangar` | 356 | [amar](../../public/images/amar-live.svg) | centauri amar fast carrier, p. 1 | 1 | — |
| `kind:jammer` | 37 | [minbari-ashinar-v1-2e-babcom-2067](../../public/images/minbari-ashinar-v1-2e-babcom-2067-live.svg) | minbari ashinar escort frigate, p. 1 | 8 | — |
| `kind:jump-engine` | 152 | [centauri-privateer-dux-v1-2e-v6](../../public/images/centauri-privateer-dux-v1-2e-v6-live.svg) | centauri privateer dux jump cruiser, p. 1 | 20 | — |
| `kind:passengers` | 4 | [civilian-passenger-liner](../../public/images/civilian-passenger-liner-live.svg) | Civilian Passenger Liner, p. 1 | 40 | — |
| `kind:phasing-drive` | 12 | [shadow-strike-destroyer-v4-2e-v4](../../public/images/shadow-strike-destroyer-v4-2e-v4-live.svg) | shadow strike destroyer, p. 1 | 15 | — |
| `kind:pilot` | 13 | [shadow-destroyer-v2-2e-sf](../../public/images/shadow-destroyer-v2-2e-sf-live.svg) | shadow destroyer, p. 1 | 8 | — |
| `kind:quarters` | 5 | [centauri-javelin-v1-2e-rp2](../../public/images/centauri-javelin-v1-2e-rp2-live.svg) | centauri javelin fast courier, p. 1 | 6 | — |
| `kind:reactor` | 321 | [centauri-equata-v1-2e-v6](../../public/images/centauri-equata-v1-2e-v6-live.svg) | centauri equata intruder, p. 1 | 17 | — |
| `kind:regenerative-generator` | 2 | [federation-constellation](../../public/images/federation-constellation-live.svg) | Federation Constellation v4, p. 1 | 12 | — |
| `kind:regenerative-projector` | 8 | [federation-constellation](../../public/images/federation-constellation-live.svg) | Federation Constellation v4, p. 1 | 6 | — |
| `kind:reload-rack` | 3 | [earth-hyperion-missile-cruiser](../../public/images/earth-hyperion-missile-cruiser-live.svg) | earth hyperion missile cruiser, p. 1 | 9 | — |
| `kind:self-repair` | 34 | [vorlon-transport](../../public/images/vorlon-transport-live.svg) | vorlon transport, p. 1 | 3 | — |
| `kind:sensor` | 288 | [earth-hyperion-aegis-cruiser](../../public/images/earth-hyperion-aegis-cruiser-live.svg) | earth hyperion aegis cruiser, p. 1 | 18 | — |
| `kind:shield` | 4 | [confederation-constellation](../../public/images/confederation-constellation-live.svg) | Held | Held (12) | — |
| `kind:structure` | 1009 | [raider-battlewagon-v3-2e-sf](../../public/images/raider-battlewagon-v3-2e-sf-live.svg) | Raider Battlewagon v3, p. 1 | 48 | — |
| `kind:thruster` | 1644 | [centauri-balcirax-v3-2e-wcr](../../public/images/centauri-balcirax-v3-2e-wcr-live.svg) | centauri balcirax attack destroyer, p. 1 | 8 | — |
| `kind:tractor` | 25 | [secundus](../../public/images/secundus-live.svg) | centauri secundus war cruiser, p. 1 | 4 | — |
| `kind:warp-engine` | 8 | [federation-constellation](../../public/images/federation-constellation-live.svg) | Federation Constellation v4, p. 1 | 26 | — |
| `weapon:antimatter-converter` | 10 | [sharaal](../../public/images/sharaal-live.svg) | minbari sharaal war cruiser, p. 1 | 7 | Original |
| `weapon:assault-laser` | 38 | [altaron](../../public/images/altaron-live.svg) | centauri altaron destroyer, p. 1 | 6 | Original |
| `weapon:ballistic-torpedo` | 3 | [elutarian](../../public/images/elutarian-live.svg) | centauri elutarian destroyer, p. 1 | 5 | Original |
| `weapon:battle-laser` | 53 | [centauri-kraken-v2-2e-sf](../../public/images/centauri-kraken-v2-2e-sf-live.svg) | centauri kraken starbase, p. 1 | 6 | Original |
| `weapon:burst-beam` | 11 | [narn-arcismus](../../public/images/narn-arcismus-live.svg) | narn arcismus supply ship, p. 1 | 6 | Original |
| `weapon:class-a-missile-rack` | 2 | [earth-hyperion-aegis-cruiser](../../public/images/earth-hyperion-aegis-cruiser-live.svg) | earth hyperion aegis cruiser, p. 1 | 6 | Original |
| `weapon:class-b-missile-rack` | 18 | [earth-orion](../../public/images/earth-orion-live.svg) | earth orion, p. 1 | 9 | Original |
| `weapon:class-l-missile-rack` | 16 | [earth-warlock](../../public/images/earth-warlock-live.svg) | earth warlock, p. 1 | 6 | Original |
| `weapon:class-lh-missile-rack` | 4 | [earth-warlock](../../public/images/earth-warlock-live.svg) | earth warlock, p. 1 | 8 | Original |
| `weapon:class-s-missile-rack` | 23 | [earth-hyperion-missile-cruiser](../../public/images/earth-hyperion-missile-cruiser-live.svg) | earth hyperion missile cruiser, p. 1 | 6 | Original |
| `weapon:class-so-missile-rack` | 2 | [earth-olympus-alpha](../../public/images/earth-olympus-alpha-live.svg) | earth olympus-alpha corvette, p. 1 | 6 | Original |
| `weapon:confederation-mk-viii-interceptor` | 10 | [confederation-constellation](../../public/images/confederation-constellation-live.svg) | Held | Held (3) | Held |
| `weapon:confederation-mk-xii-interceptor` | 4 | [confederation-constellation](../../public/images/confederation-constellation-live.svg) | Held | Held (4) | Held |
| `weapon:confederation-mk-xviii-phaser` | 8 | [confederation-constellation](../../public/images/confederation-constellation-live.svg) | Held | Held (6) | Held |
| `weapon:confederation-photon-torpedo` | 2 | [confederation-constellation](../../public/images/confederation-constellation-live.svg) | Held | Held (8) | Held |
| `weapon:discharge-cannon` | 1 | [vorlon-heavy-destroyer](../../public/images/vorlon-heavy-destroyer-live.svg) | vorlon heavy destroyer, p. 1 | 15 | Original |
| `weapon:discharge-gun` | 11 | [vorlon-destroyer-escort](../../public/images/vorlon-destroyer-escort-live.svg) | vorlon destroyer escort, p. 1 | 10 | Original |
| `weapon:discharge-pulsar` | 1 | [vorlon-strike-cruiser](../../public/images/vorlon-strike-cruiser-live.svg) | vorlon strike cruiser, p. 1 | 12 | Original |
| `weapon:electro-pulse-gun` | 28 | [morshin](../../public/images/morshin-live.svg) | minbari morshin carrier, p. 1 | 6 | Original |
| `weapon:energy-mine` | 18 | [narn-dagkar](../../public/images/narn-dagkar-live.svg) | narn dag'kar missile frigate, p. 1 | 5 | Original |
| `weapon:federation-light-phaser-bank` | 2 | [federation-constellation](../../public/images/federation-constellation-live.svg) | Federation Constellation v4, p. 1 | 4 | Original |
| `weapon:federation-medium-phaser-bank` | 4 | [federation-constellation](../../public/images/federation-constellation-live.svg) | Federation Constellation v4, p. 1 | 6 | Original |
| `weapon:federation-photon-torpedo` | 4 | [federation-constellation](../../public/images/federation-constellation-live.svg) | Federation Constellation v4, p. 1 | 8 | Original |
| `weapon:flak-cannon` | 4 | [grome-telgar-flak-source.svg](../../public/images/grome-telgar-flak-source.svg) | League-2, p. 88 | 4 | Original |
| `weapon:fusion-cannon` | 300 | [ashinta](../../public/images/ashinta-live.svg) | minbari ashinta close escort, p. 1 | 8 | Original |
| `weapon:gravity-net` | 10 | [rogata](../../public/images/rogata-live.svg) | minbari rogata tug, p. 1 | 8 | Original |
| `weapon:guardian-array` | 25 | [balvarin](../../public/images/balvarin-live.svg) | centauri balvarin carrier, p. 1 | 4 | Original |
| `weapon:heavy-array` | 10 | [darmoti](../../public/images/darmoti-live.svg) | centauri darmoti escort warship, p. 1 | 8 | Original |
| `weapon:heavy-blast-cannon` | 1 | [belt-alliance-heavy-gunboat-v2-2e-sf2](../../public/images/belt-alliance-heavy-gunboat-v2-2e-sf2-live.svg) | Belt Alliance Heavy Gunboat, p. 1 | 6 | Original |
| `weapon:heavy-bolter` | 4 | [earth-hecate-beta](../../public/images/earth-hecate-beta-live.svg) | earth hecate-beta cruiser, p. 1 | 10 | Original |
| `weapon:heavy-interceptor-battery` | 4 | [earth-poseidon](../../public/images/earth-poseidon-live.svg) | earth poseidon, p. 1 | 6 | Original |
| `weapon:heavy-laser-cannon` | 44 | [narn-jastat](../../public/images/narn-jastat-live.svg) | narn ja'stat starbase, p. 1 | 8 | Original |
| `weapon:heavy-laser-pulse-array` | 6 | [earth-omega-command-destroyer](../../public/images/earth-omega-command-destroyer-live.svg) | earth omega command destroyer, p. 1 | 10 | Original |
| `weapon:heavy-molecular-slicer-beam` | 5 | [shadow-carrier-v2-2e-sf-primordial](../../public/images/shadow-carrier-v2-2e-sf-primordial-live.svg) | shadow carrier, p. 1 | 15 | Original |
| `weapon:heavy-particle-beam` | 1 | [centauri-lupa-particle-v2-2e-v4](../../public/images/centauri-lupa-particle-v2-2e-v4-live.svg) | centauri lupa attack boats, p. 1 | 6 | Original |
| `weapon:heavy-particle-cannon` | 4 | [earth-warlock](../../public/images/earth-warlock-live.svg) | earth warlock, p. 1 | 12 | Original |
| `weapon:heavy-phasing-pulse-cannon` | 2 | [shadow-destroyer-v2-2e-sf](../../public/images/shadow-destroyer-v2-2e-sf-live.svg) | shadow destroyer, p. 1 | 9 | Original |
| `weapon:heavy-plasma-cannon` | 59 | [narn-lkarus](../../public/images/narn-lkarus-live.svg) | lkarus, p. 1 | 8 | Original |
| `weapon:heavy-pulse-cannon` | 45 | [narn-jastat](../../public/images/narn-jastat-live.svg) | narn ja'stat starbase, p. 1 | 6 | Original |
| `weapon:imperial-laser` | 34 | [centauri-aurillia-v1-2e-v6](../../public/images/centauri-aurillia-v1-2e-v6-live.svg) | centauri aurillia cruiser, p. 1 | 8 | Original |
| `weapon:improved-neutron-laser` | 14 | [shantavi](../../public/images/shantavi-live.svg) | minbari shantavi heavy battle frigate, p. 1 | 11 | Original |
| `weapon:interceptor-mk-i` | 115 | [earth-orion](../../public/images/earth-orion-live.svg) | earth orion, p. 1 | 4 | Original |
| `weapon:interceptor-mk-ii` | 53 | [earth-osat-heavy-alpha](../../public/images/earth-osat-heavy-alpha-live.svg) | earth osat heavy, p. 1 | 4 | Original |
| `weapon:interceptor-prototype` | 4 | [earth-laertes-police-corvette](../../public/images/earth-laertes-police-corvette-live.svg) | earth laertes corvette, p. 1 | 4 | Original |
| `weapon:ion-torpedo` | 23 | [narn-jastat](../../public/images/narn-jastat-live.svg) | narn ja'stat starbase, p. 1 | 5 | Original |
| `weapon:laser-pulse-array` | 26 | [earth-nova](../../public/images/earth-nova-live.svg) | earth nova, p. 1 | 9 | Original |
| `weapon:light-blast-cannon` | 7 | [belt-alliance-heavy-gunboat-v2-2e-sf2](../../public/images/belt-alliance-heavy-gunboat-v2-2e-sf2-live.svg) | Belt Alliance Heavy Gunboat, p. 1 | 4 | Original |
| `weapon:light-bolter` | 2 | [earth-hecate-beta](../../public/images/earth-hecate-beta-live.svg) | earth hecate-beta cruiser, p. 1 | 6 | Original |
| `weapon:light-laser-cannon` | 4 | [earth-tethys-laser-boat](../../public/images/earth-tethys-laser-boat-live.svg) | earth tethys laser variant, p. 1 | 4 | Original |
| `weapon:light-molecular-slicer-beam` | 3 | [shadow-patrol-cruiser-v1-2e-wa](../../public/images/shadow-patrol-cruiser-v1-2e-wa-live.svg) | shadow patrol cruiser, p. 1 | 10 | Original |
| `weapon:light-particle-beam` | 304 | [centauri-daverous-v2-2e-wcr](../../public/images/centauri-daverous-v2-2e-wcr-live.svg) | centauri daverous civilian base, p. 1 | 2 | Original |
| `weapon:light-plasma-cannon` | 16 | [narn-rothan](../../public/images/narn-rothan-live.svg) | narn rothan plasma destroyer, p. 1 | 4 | Original |
| `weapon:light-pulse-cannon` | 136 | [narn-jadul](../../public/images/narn-jadul-live.svg) | narn ja'dul civilian starbase, p. 1 | 4 | Original |
| `weapon:lightning-cannon` | 26 | [vorlon-dreadnought](../../public/images/vorlon-dreadnought-live.svg) | vorlon dreadnought, p. 1 | 15 | Original |
| `weapon:lightning-gun` | 4 | [vorlon-strike-cruiser](../../public/images/vorlon-strike-cruiser-live.svg) | vorlon strike cruiser, p. 1 | 11 | Original |
| `weapon:mag-gun` | 9 | [narn-jastat](../../public/images/narn-jastat-live.svg) | narn ja'stat starbase, p. 1 | 9 | Original |
| `weapon:matter-cannon` | 56 | [centauri-kraken-v2-2e-sf](../../public/images/centauri-kraken-v2-2e-sf-live.svg) | centauri kraken starbase, p. 1 | 7 | Original |
| `weapon:medium-blast-cannon` | 4 | [belt-alliance-heavy-gunboat-v2-2e-sf2](../../public/images/belt-alliance-heavy-gunboat-v2-2e-sf2-live.svg) | Belt Alliance Heavy Gunboat, p. 1 | 5 | Original |
| `weapon:medium-bolter` | 3 | [earth-hecate-beta](../../public/images/earth-hecate-beta-live.svg) | earth hecate-beta cruiser, p. 1 | 8 | Original |
| `weapon:medium-laser-cannon` | 49 | [earth-nova-alpha](../../public/images/earth-nova-alpha-live.svg) | earth nova-alpha dreadnought, p. 1 | 6 | Original |
| `weapon:medium-phasing-pulse-cannon` | 2 | [shadow-scout-v2-2e-sf](../../public/images/shadow-scout-v2-2e-sf-live.svg) | shadow scout, p. 1 | 7 | Original |
| `weapon:medium-plasma-cannon` | 96 | [centauri-taras-v1-2e-v6](../../public/images/centauri-taras-v1-2e-v6-live.svg) | centauri taras strike destroyer, p. 1 | 5 | Original |
| `weapon:medium-pulse-cannon` | 75 | [earth-hyperion-pulse-cruiser](../../public/images/earth-hyperion-pulse-cruiser-live.svg) | earth hyperion pulse cruiser, p. 1 | 6 | Original |
| `weapon:molecular-disruptor` | 20 | [sharaal](../../public/images/sharaal-live.svg) | minbari sharaal war cruiser, p. 1 | 8 | Original |
| `weapon:molecular-pulsar` | 32 | [minbari-black-star-ii-v1-2e-g](../../public/images/minbari-black-star-ii-v1-2e-g-live.svg) | Bstar, p. 1 | 8 | Original |
| `weapon:molecular-slicer-beam` | 9 | [shadow-carrier-v2-2e-sf](../../public/images/shadow-carrier-v2-2e-sf-live.svg) | shadow carrier, p. 1 | 15 | Original |
| `weapon:multiphased-cutter` | 2 | [shadow-destroyer-v2-2e-sf](../../public/images/shadow-destroyer-v2-2e-sf-live.svg) | shadow destroyer, p. 1 | 10 | Original |
| `weapon:neutron-laser` | 55 | [minbari-drala-fi-v1-r1](../../public/images/minbari-drala-fi-v1-r1-live.svg) | drala fi black star flagship, p. 1 | 10 | Original |
| `weapon:particle-cannon` | 34 | [civilian-freedom-station](../../public/images/civilian-freedom-station-live.svg) | Freedom Station, p. 1 | 8 | Original |
| `weapon:particle-hammer` | 1 | [drazi-dudroma-c-v1-2e-s8](../../public/images/drazi-dudroma-c-v1-2e-s8-live.svg) | Dudroma-C, p. 1 | 12 | Original |
| `weapon:particle-projector` | 118 | [centauri-privateer-pillum-v1-2e-v6](../../public/images/centauri-privateer-pillum-v1-2e-v6-live.svg) | centauri privateer pillum command ship, p. 1 | 6 | Original |
| `weapon:planet-cracker-beam` | 1 | [vorlon-planet-killer](../../public/images/vorlon-planet-killer-live.svg) | vorlon planet-killer, p. 1 | 110 | Original |
| `weapon:plasma-accelerator` | 17 | [centauri-marcanos-v2-2e-sf](../../public/images/centauri-marcanos-v2-2e-sf-live.svg) | centauri marcanos civilian base, p. 1 | 10 | Original |
| `weapon:plasma-stream` | 2 | [mograth-churio](../../public/images/mograth-churio-live.svg) | centauri mograth frigate, p. 1 | 9 | Original |
| `weapon:pulsar-mine` | 4 | [narn-gkarith](../../public/images/narn-gkarith-live.svg) | narn g'karith patrol cruiser, p. 1 | 6 | Original |
| `weapon:railgun` | 32 | [earth-orion](../../public/images/earth-orion-live.svg) | earth orion, p. 1 | 9 | Original |
| `weapon:sentinel-point-defence` | 20 | [centauri-tatros-v3-2e-wcr](../../public/images/centauri-tatros-v3-2e-wcr-live.svg) | centauri tatros escort frigate, p. 1 | 4 | Original |
| `weapon:shock-cannon` | 6 | [shaveen-police-leader](../../public/images/shaveen-police-leader-live.svg) | minbari shaveen police leader, p. 1 | 6 | Original |
| `weapon:standard-particle-beam` | 222 | [civilian-freedom-station](../../public/images/civilian-freedom-station-live.svg) | Freedom Station, p. 1 | 4 | Original |
| `weapon:tactical-laser` | 83 | [centauri-equata-v1-2e-v6](../../public/images/centauri-equata-v1-2e-v6-live.svg) | centauri equata intruder, p. 1 | 5 | Original |
| `weapon:twin-array` | 330 | [narn-jastat](../../public/images/narn-jastat-live.svg) | narn ja'stat starbase, p. 1 | 6 | Original |
| `weapon:vortex-disruptor` | 8 | [shadow-cruiser-v2-2e-sf-primordial](../../public/images/shadow-cruiser-v2-2e-sf-primordial-live.svg) | shadow cruiser, p. 1 | 4 | Original |
| `kind:em-shield` | 61 | [vorlon-destroyer-escort](../../public/images/vorlon-destroyer-escort-live.svg) | vorlon destroyer escort, p. 1 | 6 | — |
