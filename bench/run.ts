// Type-checks bench/.generated with tsrs and prints the median of several runs.
import { execFileSync, spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

const { values, positionals } = parseArgs({
  options: { runs: { type: 'string', default: '5' } },
  allowPositionals: true,
  strict: false,
})
const root = join(import.meta.dirname, '..')
const project = join(import.meta.dirname, '.generated')

// Remaining arguments go to the generator, e.g. `--strings 20000 --langs 10`
execFileSync(
  'node',
  [
    join(import.meta.dirname, 'generate.ts'),
    ...process.argv.slice(2).filter((a, i, all) => a !== '--runs' && all[i - 1] !== '--runs'),
  ],
  {
    stdio: 'inherit',
  },
)
void positionals

const METRICS = ['Types', 'Instantiations', 'Memory used', 'Check time', 'Total time'] as const
const runs: Record<string, number>[] = []
for (let i = 0; i < Number(values.runs); i++) {
  const result = spawnSync(
    join(root, 'node_modules/.bin/tsrs'),
    ['-p', project, '--extendedDiagnostics'],
    {
      encoding: 'utf8',
    },
  )
  const errors = result.stdout.split('\n').filter((line) => line.includes('error TS'))
  if (errors.length > 0) {
    console.error(errors.slice(0, 10).join('\n'))
    throw new Error(`${errors.length} type errors`)
  }
  runs.push(
    Object.fromEntries(
      METRICS.map((m) => [
        m,
        Number.parseFloat(new RegExp(`^${m}:\\s+([\\d.]+)`, 'm').exec(result.stdout)![1]!),
      ]),
    ),
  )
}

const median = (list: number[]) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)]!
for (const m of METRICS) console.log(`${`${m}:`.padEnd(16)}${median(runs.map((r) => r[m]!))}`)
