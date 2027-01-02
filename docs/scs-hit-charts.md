# SCS hit charts

The standard sheet can render hit charts from the same ranges used in a ship's
`hitCharts` data. It uses the master SVG's City typography, row pitch, heading
positions and border. Additional rows extend the border and move the headings
below them. Identical port and starboard charts share a SIDE HITS heading.
Different charts get separate PORT HITS and STARBOARD HITS headings.

## Try it

```sh
python3 scripts/scs-catalogue/compose.py hit-charts assets/scs-catalogue/templates/examples/battlewagon-hit-charts.json
python3 scripts/scs-catalogue/compose.py hit-charts assets/scs-catalogue/templates/examples/custom-hit-charts.json
python3 scripts/scs-catalogue/compose.py compose assets/scs-catalogue/templates/examples/custom-hit-charts.json custom-draft.svg
python3 scripts/scs-catalogue/compose.py validate-sheet custom-draft.svg
```

The Battlewagon example uses registered ranges with shortened display labels.
The custom cruiser is an illustrative allocation. Its weights have no
published rules authority. Both outputs require source review.

## Exact source ranges

Add `hitChartPlan` to a sheet plan. Its `labels` map translates system IDs to
printed labels. Under `charts`, specify each section as
`{"rows": [[1, 4, "retro_thrust"], ...]}`. Every chart must cover 1–20 once,
in order. Specify `forward`, `aft`, `primary` and either `side` or both
`port` and `starboard`. The optional `source` string records the reference.

The `hit-charts` command accepts a standalone plan or a sheet plan and emits
`hitCharts`, labels, allocation basis and a verification flag. Copy the
`hitCharts` member into a reviewed ship import. It is not automatically
registered in the game.

## Custom systems

Define systems with an ID, printed label, eligible sections and an optional
positive weight. A section with `"fromSystems": true` includes the systems
assigned to it. `side` expands to port and starboard. A weight can also be an
object keyed by section. The default weight is one per system type.

For a section chart, `"preset": "section"` reserves 19–20 for PRIMARY Hit.
Override this with `fixed`, for example `[[19,19,"reactor"],[20,20,"command"]]`,
or use `"fixed": []` to reserve nothing. The primary chart has no default
reserved rolls. Alternatively, supply an ordered `allocate` list of
`{"id":"system_id","weight":2}` entries for a particular chart.

The generator divides free rolls by weight using largest remainders and gives
each listed system at least one roll. Fixed ranges are preserved. Adding or
removing a system recalculates the proposal. Weights are an explicit design
choice and do not establish published probabilities or infer them from
damage-box counts.

## Placement and review

Do not also enter manual `forwardHits1` and similar template fields when using
`hitChartPlan`. The composer checks the printed column width and rejects charts
that would reach the icon legend. It reserves the expanded chart area during
component placement. The SVG contains the generated ranges and labels in
metadata, and validation checks that the rendered chart matches them.

Check the actual component sections, system IDs, weights, labels and any
special hit-location rules against the source. A generated proposal remains
unverified until that review is complete. The template does not alter hull
artwork, game records or published ranges.

## Ship inventory integration

A full `shipData` record supplies its published `hitCharts` automatically.
Section-specific `hitLocationOverrides` connect printed tokens to system
IDs. Review `inventoryWarnings` or set `inventoryLayout.requireRouting`
to true to reject incomplete routing. The optional `targetMap` maps additional
tokens to system IDs, and `hitLabels` overrides printed labels.

For a custom design without published charts, provide a `hitChartPlan` or
explicitly request `inventoryLayout.proposeCharts` with the same section
specifications used by `hitChartPlan.charts`. With `fromSystems`, inventory
systems must supply `hitSections`; optional `hitWeight` controls allocation.
These are proposals and require source review. The generated data and its
basis are embedded in the SVG and checked during validation.
