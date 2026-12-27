#!/bin/sh
set -eu
: "${STAGE3_SOURCES:?Set STAGE3_SOURCES to the private folder of Drive-ID.pdf originals}"
: "${STAGE3_WORK:?Set STAGE3_WORK to an empty private working directory}"
export STAGE3_SOURCES STAGE3_WORK PYTHONDONTWRITEBYTECODE=1
cd "$(dirname "$0")/../../../.."
mkdir -p "$STAGE3_WORK"
node research/independent-analysis/scripts/stage3c/export.mjs
python3 research/independent-analysis/scripts/stage3c/verify.py
python3 research/independent-analysis/scripts/stage3c/geometry.py
python3 research/independent-analysis/scripts/stage3c/adjudicate.py
python3 research/independent-analysis/scripts/stage3c/finalise.py
