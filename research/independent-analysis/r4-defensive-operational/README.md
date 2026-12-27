# R4 — Defensive and Operational Systems Research

Started 27 December 2026 from R3 acceptance at 843bfde. Research only. R1 restrictions and R2 claim-specific evidence controls remain in force.

## Scope and progress

| Topic | Status |
|---|---|
| Armour and structure | Initial rules review and exact reference cases implemented |
| EW and sensors | Open |
| Interceptors and defensive technologies | Open |
| Movement and operational constraints | Open |
| Reactors and power | Open |
| Criticals and redundancy | Open |
| Special technologies | Open |
| Integrated comparisons and acceptance | Open |

## Source review

Second Edition Rules Compendium, PDF pp39–41, SHA-256 3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3. Capital ships have forward, port, starboard, aft and primary structure. Heavy combat vessels use forward, aft and primary. Medium and light combat vessels use primary structure. Small craft use a single damage track and require separate treatment.

For a volley, a qualifying shield is applied before armour. Only one shield protects an individual volley. Ordinary armour reduces damage to the struck system. Overkill passes to the applicable structure and pays that structure's armour. A destroyed or inapplicable section redirects to primary. Systems with damage marked during a turn become eligible for criticals. Loss of a section affects its associated systems after weapons fire. Detailed timing and special exceptions require separate review.

## Reference study

The reference functions take a preselected legal location and effective armour as inputs. They exclude hit-location selection, special damage modes and critical resolution. Missing values are not treated as zero. Inputs are synthetic except the published p40 shield example and p41 overkill example. No hull valuation or production changes are made.

Run from this directory with python3 -B -m unittest discover -s . -v.

The reference cases establish arithmetic only. They do not establish the relative value of a shield, armour or structure in combat. Future studies must retain location probabilities, destruction timing and state across volleys.
