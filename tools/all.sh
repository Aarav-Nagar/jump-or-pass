#!/bin/sh
# Rebuilds every number from data/raw/pages.json. About 4 minutes.
set -e
cd "$(dirname "$0")/.."
python -X utf8 tools/parse.py; python -X utf8 tools/fit.py; python -X utf8 tools/parity.py
node --test test/model.test.mjs
for k in HJM HJW PVM PVW; do node tools/findings.mjs $k & done; wait
python -X utf8 tools/summary.py
python -X utf8 tools/adjust.py; python -X utf8 tools/findings.py; node tools/build_site.mjs
