#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS
python3 ../scripts/foundation.py
if [ "$#" -eq 1 ]; then
    python3 ../scripts/check-originals.py "$1"
fi
python3 assure.py
sha256sum -c SHA256SUMS
