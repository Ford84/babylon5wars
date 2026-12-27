# Stage 10.3G visual completion

The review sheet is `confederation-master-stage10-3g-complete.svg`. It retains
the 612 × 792 page, original silhouette and portrait. The four paired shield
tracks replace the donor's shared deflector symbols. Each pair has separate
regenerative and hybrid damage cells and armour ratings. The centre-aft jump
engine has its own 28-cell track.

The approved `confederation-variant-spec.json` supplies the counts and armour
ratings. The earlier component map associates the four pairs with the donor
deflector positions. The new sheet carries 725 unique `data-variant-cell`
identifiers across 49 systems. The donor's 40-point shield labels are replaced
with 36, and the header and turn chart use the approved variant values.

Rebuild with Python and lxml.

```sh
python3 scripts/scs-vectors/complete-confederation-stage10g.py \
  docs/historical-scs/constellation/confederation-master-stage10-3g-aligned.svg \
  docs/historical-scs/constellation/confederation-variant-spec.json \
  /tmp/confederation-master-stage10-3g-complete.svg
```

The visual acceptance workflow renders the sheet and checks the cell count
and overlaps. The PDF recognition guide informs the presentation conventions;
it is not an independent source for this variant's statistics. The live source sheet uses the reviewed Stage 10.3G artwork. Its display adapter
maps the existing damage tracks, shield indicators and mount selection to the
reviewed geometry without changing gameplay data. The visual workflow exercises
both the intact master and the live damage display.
