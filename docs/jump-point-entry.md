# Jump-point placement and voluntary transit
## Sources
Second Edition Rules Compendium PDF pp. 141–142 and 178; original 2E printed pp. 61–62; Kitchen Sink §§10.3.6–8, 12.5.4. Ordinary formation within four hexes, one fixed entry side, no initial power charge, active next turn. Ordinary occupied hexes are legal. Entry is optional, using actual previous hex not hull facing; valid occupants at activation may enter. Entry ends movement; creator entering forces closure at end of turn, not immediate destruction of the point.
## Initial tranche
Explicit local range preview, choice of hex and facing, shared physical terrain/enormous-unit checks, preserve advanced and dimensional paths. Ordinary ship multi-hex movement stops on a legal active point and retains remaining movement for decline. Gravity records each actual displaced approach, but full gravity transit is not implemented. Focused tests added to existing suite; no local test execution.
## Required before merge
- Stage 1: shared map selection wired into ordinary battle 2D and 3D maps, explicit choice, six facing markers, coordinate/facing keyboard controls; server checks physical objects/enormous units, visible contacts only in client preview. Gate mechanics excluded by user. Browser and CI verification outstanding. Verify same-hex occupants and actual approach retention in Stage 2.
- Extend voluntary pause to small craft and staged/specialist interruption/resumption, preserve dice/remaining movement; verify all six approaches, wrong side, forming point, activation, multiple ships including enemies, creator entry, range, save/load, maximum duration and advanced exceptions.
- Gravity currently resolves after vortex closure. Add saved, owner-authorised resumable per-hex displacement cursor (field, unit, step, point, remaining pull, previous hex). At a valid open point pause before further drift or closure; accept uses canonical enterJump, decline resumes without rerolling. Integrate before closure in correct sequence, including hazard precedence, damage, victory, other forced movement, vortex disruptor transit and First One resistance. Do not enter automatically, bypass facing or shift global terrain timing without integration tests. Add reducer, authenticated and browser acceptance.

Do not merge or deploy until mandatory integration and consolidated checks pass.

Stage 1 source: original Compendium PDF p141, ordinary range and fixed access side; existing advanced range preserved. No movement or closure timing changes in this commit. Selected map plane is presentation only. User excludes fixed jump gates. Tests: jump-power and jump-point browser fixture.

Stage 1 verification coverage: full legal range, boundary clipping, physical object exclusion, all six world-plane handle picks, disabled input, and the existing tactical browser fixture now tests 2D/3D selection continuity, actual projected 3D clicks and final command payload. These are committed tests, not yet verified results.

The 2D and 3D selected access-side markers point into the selected vortex hex. Placement state clears outside formation; a new acting ship receives a fresh selection.
