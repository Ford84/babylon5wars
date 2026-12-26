#!/bin/sh
set -eu
cd "$(dirname "$0")"
: "${PDF:?Absolute path to original Drive files named by ID and Federation parent by digest.pdf}"
: "${CUSTOM:?Absolute path to Stage 2 ZIP and interim reviewed PDF}"
sha256sum -c SHA256SUMS
(cd ../baseline-v1 && sha256sum -c SHA256SUMS)
(cd ../authority-review && sha256sum -c SHA256SUMS)
cache=$(mktemp)
trap 'rm -f "$cache"' EXIT
python3 extract.py "$PDF" "$cache"
python3 reconcile.py "$PDF" "$cache" "$CUSTOM"
python3 audit.py
sha256sum -c SHA256SUMS
