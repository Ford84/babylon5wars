# SCS source artwork audit

Stage 1 reviewed the catalogue at commit
`c17a4a509f29cd4cd27d14f0a2de0363c65bbf49`. The audit covers source
provenance and selection references. It does not approve the visual shape or
mechanical identity of every selection.

## Findings

| Catalogue item | Count | Status |
|---|---:|---|
| Live source sheets | 316 | Source SHA-256 values matched |
| Component selections | 7,546 | 6,089 outline selections, 1,457 need outline review |
| Weapon-card regions | 961 | 808 source selections, 153 shared-frame review |
| Name-only card matches | 788 | Require mechanical identity review |
| Unlinked card regions | 173 | No weapon ID assigned |
| Curated standalone fragments | 26 | 8 cards and 18 components |
| Generated data cards | 99 | Exclude from original-artwork selection in a later stage |
| Dedicated key icons | 12 | Does not cover all component kinds |

The 7,546 selections include 2,858 weapon placements across sheets. Repeated
placements are separate artwork selections. They do not represent separate
mechanical weapons. The component index contains 27 system kinds.

The source-file hashes and indexed element references were checked against all
316 source SVGs. The scanner assigns deterministic `scscan` IDs to elements
that originally lack IDs. The audit reproduces that assignment when checking
references. Matching hashes and references establish provenance, including
for clipped regions. They do not establish that a crop contains the complete
icon or that a printed title identifies the correct weapon variant.

## Reproduce

From the repository root, run

```sh
python3 scripts/scs-catalogue/audit-source-artwork.py --verify-sources --output /tmp/scs-source-audit.json
```

The JSON includes per-sheet hashes and counts, selection IDs in the review
queues, and any missing references or changed source files. Without
`--verify-sources` the command checks catalogue metadata only. A nonzero exit
indicates a metadata or source integrity error. Review queues are findings
requiring visual or mechanical review and do not fail the integrity audit.

## Next stages

Build the component library from verified original vectors, retaining
source-specific variants. Review the 1,457 incomplete outlines and shared card
frames before approving them. Resolve name-only card identities against
mechanical records and source context. Keep missing cards unresolved. The
placement engine, key and card links remain future stages.
