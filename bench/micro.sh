#!/usr/bin/env bash
# Single-checker tsc cost of one file with 2000 t() calls in groups of 40 (no pickLang, no usage).
set -e
cd "$(dirname "$0")/.."
node bench/generate.ts --strings 2000 --files 1 --group "${1:-40}" >/dev/null
G=bench/.generated
echo > $G/usage.ts; echo > $G/index.ts
node_modules/.bin/tsc -p $G --extendedDiagnostics --checkers 1 | grep -E '^(Instantiations|Check time)|error' | head -5 | tr -s ' ' | tr '\n' ' '; echo
