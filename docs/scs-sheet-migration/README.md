# SCS sheet migration

Stage 1 inventories existing indexed artwork and registered ship data. It leaves the
SVGs, catalogue approvals, ship records and game behaviour unchanged. Later stages
can use the inventory to review individual sheets and replace rejected geometry with
reviewed AOG vectors.

## Baseline

The [stage 1 summary](stage-1/summary.json) records the input hashes and the commit
used for the audit. The [component inventory](stage-1/components.jsonl.gz) contains
one JSON object per indexed or curated ship component. The [source digest
list](stage-1/source-digests.json) records SHA-256 values calculated from the SVG
bytes retrieved at the baseline commit. All 316 indexed source hashes matched.
The audit validates this supplied list against the index. Its
`sourceBytesVerified` field only becomes true when the audit itself reads and hashes
the local SVG files.

| Classification | Components | Meaning |
| --- | ---: | --- |
| Original | 103 | The exact indexed component has a verified catalogue source review on the same sheet. |
| Reconstructed | 8 | An explicit rejected-grid record identifies this component. |
| Unverified | 7,453 | There is no verified review of this exact indexed grid. |

An original classification identifies the reviewed source selection. All 103
indexed selections differ from the reviewed crop and are flagged for replacement
or inspection. A shared reference linked to another component does not approve
the target grid. The 3,953 capacity flags compare registered box counts with the
linked verified reference. They indicate a review need and can include cases
where a different reviewed vector is required. Flags may overlap.

Each inventory row records source and component identity, classification, review
evidence, shared reference, and available registered damage IDs and geometry,
armour, weapon mount and arc data. Registered values come from the game registry.
They do not establish that the source drawing has the same geometry. Missing hulls,
damage IDs and unverified arcs are flagged for review. Unindexed sheets and
unannotated artwork require separate visual inspection.

## Reproduce

Run from the repository root at the baseline commit, or use the current commit
to audit the current catalogue and registry.

```sh
python3 scripts/scs-catalogue/audit-sheet-migration.py \
  --revision "$(git rev-parse HEAD)" \
  --verify-sources \
  --output-dir /tmp/scs-migration-audit
```

To reproduce the recorded baseline summary without rereading all SVG bytes, use
`--source-digests docs/scs-sheet-migration/stage-1/source-digests.json` in place of
`--verify-sources` and specify the baseline revision shown in the summary. The
supplied digest list must match the indexed source set exactly. The registry is
read through the same hull registry used by the game. An optional `--registry`
accepts a saved output of `node scripts/scs-catalogue/export-migration-registry.mjs`.

Use `--sheet path/to/sheet.svg` to include an additional annotated SVG in the
summary. Repeat the option for multiple sheets. Explicit generated-geometry
annotations are reported as reconstructed. Other annotated components remain
unverified until their source vectors have been reviewed. The tool does not
infer cells from arbitrary paths or modify the SVG.

Inspect the inventory with `gzip -cd docs/scs-sheet-migration/stage-1/components.jsonl.gz`.
Use the per-sheet counts in the summary to choose the next migration batch.


## Stage 5 bulk review

[Stage 5](stage-5/README.md) converts standalone system records and builds
source-preserving template candidates. The review archive and exception lists
record the remaining visual and source-data work. Candidate sheets are not
activated automatically.

## Stage 6 battle state

[Stage 6](stage-6/README.md) shares type definitions, defers compact sheet
geometry and allocates independent mutable damage tracks for deployed ships.

## Stage 7 presentation release

[Stage 7](stage-7/README.md) releases the presentations that pass the rendered
grid and source checks, retaining original records and documenting held sheets.

## Explicitly indexed legacy sheets

For a sheet outside the bulk migration, use the
[existing-sheet migration guide](../scs-sheet-migration.md). It describes how
to retain an explicitly indexed source diagram, validate its component IDs and
apply the standard template. The Stage 5 and Stage 7 workflows cover the
automated batch and its release checks.
