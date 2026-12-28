# R4 — Special technologies and hull exceptions

## Decision

The documented movement and protection exceptions have been reviewed and their bounded permission and capacity checks pass. Hull-specific certification remains limited to the evidence below.

## Sources

Second Edition Rules Compendium PDF pp30, 51, 65, 232–233, SHA-256 3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3. The Sharlin v3 2E/SF sheet, SHA-256 706b3262da09bef3c4af114ccb7aaf8279db8c7388af50cfb39999d33572b452, explicitly lists a gravitic drive in Special Notes.

| Case | Evidence and decision |
|---|---|
| Ordinary ship | Apply ordinary movement restrictions unless an explicit exception is established. |
| Sharlin v3 | Gravitic permission applies to the movement study. Retain ordinary launch and landing restrictions during rolls and pivots. |
| Agile ship | Snap turns and immediate agile pivots require the applicable classification. Light combat vessels are agile unless noted otherwise. |
| Fighter and shuttle | Separate population. Fighters can snap turn. Shuttles do not inherit that permission. |
| First Ones | Advanced protection and terrain rules require explicit applicable classification. No blanket assignment to hybrids. |
| Adaptive armour | Separate permanent protection and allocated adaptive capacity. Qualifying events release capacity subject to the printed limit. |
| Bases | Reactor loss is section-specific under the default rule. The primary section remains a distinct case. |
| Optional command recovery | Scenario opt-in only. Cumulative consequences require separate state tracking. |

## Reference checks

The permission helper covers ordinary and gravitic rolling and pivoting, agile snap eligibility, and launch/landing restrictions. Terrain arithmetic covers atmosphere, gravity, asteroid speed and dust damage. Other terrain effects remain outside the helper. Adaptive capacity is bounded by supplied qualifying counts.

These checks establish permissions and arithmetic. They do not establish complete movement trajectories, special-system event histories or every hull's traits. The five R3 sheets retain their existing authority restrictions. No trait is inferred from a faction name alone.

Run python3 -B -m unittest discover -s . -v in this directory.

## Remaining evidence

Representative hull validation must reconcile each relevant sheet's notes and exceptions, preserve source revision, and check combined effects. Unreviewed special technologies and alternate editions remain on hold. No Combat Points or production changes are made.
