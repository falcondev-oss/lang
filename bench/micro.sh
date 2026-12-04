#!/usr/bin/env bash
# Single-checker tsc cost of one file with 2000 t() calls in groups of $1 (no pickLang, no usage).
# Prints instantiations and the median check time of 5 runs.
set -e
cd "$(dirname "$0")/.."
node bench/generate.ts --strings 2000 --files 1 --group "${1:-40}" >/dev/null
G=bench/.generated
echo > $G/usage.ts; echo > $G/index.ts
for i in 1 2 3 4 5; do node_modules/.bin/tsc -p $G --extendedDiagnostics --checkers 1 | grep -E '^(Instantiations|Check time)|error' | head -3 | tr -s ' ' | tr '\n' ' '; echo; done |
  sort -t: -k3 -n | sed -n 3p
