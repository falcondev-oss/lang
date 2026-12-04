# Type-check benchmark

Measures how fast TypeScript checks a large translation project. `generate.ts` writes it to
`bench/.generated` (git-ignored): 20,000 texts in 10 languages, in 100 feature files with groups
of 40 texts. About 60% of the texts have 1 to 3 parameters (plain and typed), placed between
words. `usage.ts` reads every 10th text through `pickLang`.

```bash
pnpm bench                        # tsrs, median of 5 runs
node bench/run.ts --strings 50000 # generator options: --strings --langs --files --group, plus --runs
bench/micro.sh                    # one file, 2,000 t() calls, single-checker tsc, median of 5
bench/split.sh                    # cost of definitions, + pickLang over the whole tree, + usage
```

Compare two versions in alternating runs: the noise is about ±0.05 s on `micro.sh` and ±0.1 s on
the full run. Instantiation counts are exact and a good second signal.

## Results

Full run with tsrs on the default project. The first rows used an earlier generator that put all
placeholders at the end of each text, which is cheaper to check.

| Version                                  | Check time | Instantiations | Memory  |
| ---------------------------------------- | ---------- | -------------- | ------- |
| v0.2.0 (end-of-text placeholders)        | 109.3 s    | 131.4M         | 4.9 GB  |
| This branch (end-of-text placeholders)   | 1.89 s     | 16.4M          | 0.72 GB |
| This branch (placeholders between words) | 1.95 s     | 14.7M          | 0.73 GB |
