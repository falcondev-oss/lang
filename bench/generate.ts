// Generates a large translation project into bench/.generated for the type performance benchmark.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

const { values } = parseArgs({
  options: {
    strings: { type: 'string', default: '20000' },
    langs: { type: 'string', default: '10' },
    files: { type: 'string', default: '100' },
    group: { type: 'string', default: '50' },
    out: { type: 'string', default: join(import.meta.dirname, '.generated') },
  },
})
const STRINGS = Number(values.strings)
const FILES = Number(values.files)
const LANGS = [
  'en',
  'de',
  'fr',
  'es',
  'it',
  'nl',
  'pl',
  'pt',
  'sv',
  'da',
  'fi',
  'cs',
  'hu',
  'ro',
  'tr',
  'ja',
].slice(0, Number(values.langs))
const OUT = values.out
const PER_FILE = Math.ceil(STRINGS / FILES)
const GROUP_SIZE = Number(values.group)

// Deterministic, so every run checks the same code
let seed = 42
const rand = () => (seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648) / 2_147_483_648
const pick = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)]!

const WORDS =
  'account save cancel delete invoice order customer report export import user settings profile password email address payment shipping item cart price discount total review message notification team project task deadline file folder upload download share comment reply'.split(
    ' ',
  )
const PARAMS = ['count', 'name', 'amount', 'user', 'total', 'index']

function words(i: number, lang: string) {
  const list = Array.from({ length: 3 + Math.floor(rand() * 6) }, () => pick(WORDS))
  return [...(lang === 'en' ? [] : [lang]), ...list, String(i)]
}

// [placeholder kind, name]: plain `{{name}}` or typed `p(name).type(arg)`
type Param = { name: string; code: string }
function params(): Param[] {
  const r = rand()
  const count = r < 0.4 ? 0 : r < 0.75 ? 1 : r < 0.92 ? 2 : 3
  const names = [...new Set(Array.from({ length: count }, () => pick(PARAMS)))]
  return names.map((name) => {
    const k = rand()
    if (k < 0.5) return { name, code: `{{${name}}}` }
    if (k < 0.75) return { name, code: `\${p('${name}').date('${pick(['short', 'long'])}')}` }
    if (k < 0.9) return { name, code: `\${p('${name}').number()}` }
    return { name, code: `\${p('${name}').currency('${pick(['EUR', 'USD'])}')}` }
  })
}

// Placeholders sit between the words, like in real texts, so each language differs around them
function text(i: number, lang: string, ps: Param[]) {
  const parts = words(i, lang)
  const order = lang === 'en' ? ps : [...ps].reverse()
  const at = (n: number) => Math.round(((n + 1) * parts.length) / (order.length + 1))
  const join = (placeholder: (p: Param) => string) => {
    const out = [...parts]
    for (let n = order.length - 1; n >= 0; n--) out.splice(at(n), 0, placeholder(order[n]!))
    return out.join(' ')
  }
  return { code: `\`${join((p) => p.code)}\``, key: join((p) => `{{${p.name}}}`) }
}

function translation(i: number) {
  const ps = params()
  const others = LANGS.slice(1)
    .map((l) => `${l}: ${text(i, l, ps).code}`)
    .join(', ')
  const base = text(i, 'en', ps)
  return { code: `t(${base.code}, { ${others} })`, key: base.key, ps }
}

rmSync(OUT, { recursive: true, force: true })
mkdirSync(join(OUT, 'lang'), { recursive: true })

writeFileSync(
  join(OUT, 'i18n.ts'),
  `import { createI18n } from '../../packages/core/src/index'

export const { t, p, group, pickLang } = createI18n({
  languages: ${JSON.stringify(LANGS)},
  base: 'en',
  parameter: (defineParam) => ({
    date: defineParam<Date, 'short' | 'long'>((lang, value, style) =>
      new Intl.DateTimeFormat(lang, { dateStyle: style }).format(value),
    ),
    number: defineParam<number>((lang, value) => new Intl.NumberFormat(lang).format(value)),
    currency: defineParam<number, string>((lang, value, currency) =>
      new Intl.NumberFormat(lang, { style: 'currency', currency }).format(value),
    ),
  }),
})
`,
)

const usage: string[] = []
let n = 0
for (let f = 0; f < FILES && n < STRINGS; f++) {
  const groups: string[] = []
  const used: { section: number; key: string; ps: Param[] }[] = []
  for (let g = 0; g * GROUP_SIZE < PER_FILE && n < STRINGS; g++) {
    const items: string[] = []
    for (let i = 0; i < GROUP_SIZE && g * GROUP_SIZE + i < PER_FILE && n < STRINGS; i++, n++) {
      const tr = translation(n)
      items.push(`    ${tr.code},`)
      // Every 10th text is read by usage.ts
      if (i % 10 === 0) used.push({ section: g, key: tr.key, ps: tr.ps })
    }
    groups.push(`  section${g}: group(\n${items.join('\n')}\n  ),`)
  }
  writeFileSync(
    join(OUT, 'lang', `feature${f}.ts`),
    `import { group, p, t } from '../i18n'

export const feature${f} = {
${groups.join('\n')}
}
`,
  )
  for (const [u, { section, key, ps }] of used.entries()) {
    const access = `lang((l) => l.feature${f}.section${section})[${JSON.stringify(key)}]`
    const value = (p: Param) =>
      p.code.includes('.date(') ? 'new Date()' : p.code.startsWith('{{') ? "'x'" : '1'
    usage.push(
      ps.length === 0
        ? `export const u${f}_${u}: string = ${access}`
        : `export const u${f}_${u}: string = ${access}({ ${ps.map((p) => `${p.name}: ${value(p)}`).join(', ')} })`,
    )
  }
}

writeFileSync(
  join(OUT, 'index.ts'),
  `import { pickLang } from './i18n'
${Array.from({ length: FILES }, (_, f) => `import { feature${f} } from './lang/feature${f}'`).join('\n')}

export const TRANSLATIONS = { ${Array.from({ length: FILES }, (_, f) => `feature${f}`).join(', ')} }
export const lang = pickLang(TRANSLATIONS, 'de')
`,
)

writeFileSync(
  join(OUT, 'usage.ts'),
  `import { lang } from './index'

${usage.join('\n')}
`,
)

writeFileSync(
  join(OUT, 'tsconfig.json'),
  JSON.stringify(
    {
      compilerOptions: {
        target: 'es2024',
        lib: ['es2024', 'dom'],
        module: 'preserve',
        moduleResolution: 'bundler',
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        types: [],
      },
      include: ['**/*.ts'],
    },
    null,
    2,
  ),
)

console.log(`Generated ${n} strings × ${LANGS.length} languages in ${FILES} files → ${OUT}`)
