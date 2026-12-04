#!/usr/bin/env bash
# Prints the cost of each part: definitions only, + index (pickLang), + usage. Args go to generate.ts.
set -e
cd "$(dirname "$0")/.."
node bench/generate.ts "$@" >/dev/null
G=bench/.generated
m() { node_modules/.bin/tsrs -p $G --extendedDiagnostics | grep -E '^(Types|Instantiations|Memory used|Check time)|error TS' | head -5 | tr -s ' ' | tr '\n' ' '; echo; }
cp $G/usage.ts /tmp/usage.ts; cp $G/index.ts /tmp/index.ts
echo > $G/usage.ts; echo > $G/index.ts; echo "defs:  $(m)"
cp /tmp/index.ts $G/index.ts; echo "index: $(m)"
cp /tmp/usage.ts $G/usage.ts; echo "all:   $(m)"
