# Heavy Gunboat Stage 7

Gameplay acceptance was exercised locally against the registered standard Version 2 2E/SF2 hull. The prototype remains excluded from activation.

## Results

- Checked all 60 forward, aft and primary chart rolls, candidate systems, armour thresholds and damage markers.
- Checked thrust grouping, engine and thruster damage effects, and movement across turn boundaries.
- Exercised actual battle commands for basic, penetrating and cluster Heavy Blast Cannon ammunition, expenditure and damage resolution.
- Checked independent interceptor mode switching and the absence of Earth Alliance web protection.
- Checked both shuttle records, independent damage marks, launch limits and deployment across turns.
- Verified ship activation with 278 imported records and no reported issues.

The gameplay run exposed a shared guided-combat defect. Guided pulse damage omitted the selected blast ammunition type, while the authoritative replay used it. The guided calculation now receives the selected type, so damage and system choices agree with replay.

## Verification

The focused Stage 7, blast-cannon, guided-combat and CI-routing suites passed 59 tests. The activation verifier passed. The battle checks use deterministic local dice and the game command reducer. No deployed browser battle, full regression suite, remote checks, merge or deployment was performed.

The Stage 5 historical interceptor-date and overlapping chart interpretations remain unchanged. Stage 8 should complete the final integration and merge-readiness review before any merge.
