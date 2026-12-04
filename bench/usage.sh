#!/usr/bin/env bash
# Cost of usage.ts (pickLang scopes, key access, calls) on the full project: single-checker tsrs,
# median of 3, with and without usage.ts.
set -e
cd "$(dirname "$0")/.."
node bench/generate.ts --strings 20000 --files 100 --group 40 >/dev/null
G=bench/.generated
m() { for i in 1 2 3; do node_modules/.bin/tsrs -p $G --extendedDiagnostics --checkers 1 | grep -E '^(Instantiations|Check time)|error TS' | head -3 | tr -s ' ' | tr '\n' ' '; echo; done | sort -t: -k3 -n | sed -n 2p; }
cp $G/usage.ts /tmp/bench-usage.ts
echo "with usage:    $(m)"
echo > $G/usage.ts
echo "without usage: $(m)"
