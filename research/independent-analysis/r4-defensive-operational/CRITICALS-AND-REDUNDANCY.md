# R4 — Criticals and redundancy

## Source and scope

Second Edition Rules Compendium PDF pp61–65, SHA-256 3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3. This review covers general critical timing and the sensor and reactor resource tables. Individual system tables and exceptions require their own adjudication.

## Findings

- A non-structure system with boxes marked during a turn normally checks once after fire resolution, regardless of the number of hits. Destroyed systems normally skip the check. Overthrusting can require an additional separate check.
- Roll d20 plus the system's marked damage at resolution. Persistent effects normally accumulate unless the relevant rule specifies otherwise.
- Sensor criticals reduce output by one through four according to the printed bands. Reactor criticals produce power losses of two, four, eight or ten. The most severe result also creates a recurring detonation risk while operating.
- The reactor risk is based on the number of destroyed reactor boxes as a percentage. Shutdown avoids that turn's roll and removes powered capability for the turn. Restarting does not erase the risk.
- Multiple sensor arrays contribute separately to the pool. Redundancy does not override the default ship reactor destruction rule. Bases have section-specific outcomes and may have additional exceptions.
- Optional command recovery on p65 is a separate scenario rule with substantial cumulative penalties. It cannot be assumed for the default baseline.

## Validation

The reference enumerates exact critical probabilities for sensor and reactor tables and checks conservation, damage timing and pooled output. Tables use cumulative marked damage for the roll modifier. The helper takes the current table and damage as inputs. It does not resolve special criticals, execute recovery rules or validate a specific hull.

Run python3 -B -m unittest discover -s . -v from this directory.

## Valuation boundary

The marginal value of redundancy depends on common dependencies, surviving output and the timing of losses. Independent failures cannot be assumed. Integrated hull studies must retain per-system damage, ongoing penalties, power state and applicable exceptions. No CP coefficients are assigned.
