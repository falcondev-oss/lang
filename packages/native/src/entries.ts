import type { I18n, ParamDefs, TranslationTree } from '@falcondev-oss/lang-core'

const PLACEHOLDER = /\{\{([\s\S]*?)\}\}/g

/** The plural categories of Unicode (CLDR), as used by `Intl.PluralRules`, iOS and Android. */
export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other'

export type PluralForms = { other: string } & { [C in PluralCategory]?: string }

/**
 * What a parameter type is in the native apps. Its TypeScript formatter does not run there.
 *
 * - `'string'`: the app formats the value and passes the finished text, e.g. for dates.
 * - `'integer'`: a whole number, written with the digit grouping of the language.
 * - `{ plural }`: a count. The function returns the forms for the argument of the placeholder.
 *   `#` in a form is the count.
 */
export type NativeParam = 'string' | 'integer' | { plural: (arg: never) => PluralForms }

export type NativeParams<D extends ParamDefs> = { [Type in keyof D]: NativeParam }

export type Part = string | { param: number; forms?: PluralForms }

/** One text of the tree in all languages. */
export type Entry = {
  path: string[]
  /** The base text as written, for doc comments. */
  source: string
  /** In the order of the base text. */
  params: { name: string; kind: 'string' | 'integer' }[]
  /** Index of the count in `params`. */
  plural?: number
  texts: Map<string, Part[]>
}

export type Source<L extends string, B extends L, D extends ParamDefs> = {
  /** The instance returned by `createI18n()`. */
  i18n: I18n<L, B, D>
  /** The translation tree, or the subtree the native apps need. */
  translations: TranslationTree
} & (keyof D extends never
  ? { params?: undefined }
  : {
      /** What each parameter type of `createI18n({ parameter })` is in the native apps. */
      params: NativeParams<D>
    })

export type AnySource = {
  i18n: { languages: readonly string[]; base: string }
  translations: TranslationTree
  params?: Record<string, NativeParam>
}

/** Flattens the tree and parses the placeholders of every text. */
export function collectEntries({ i18n, translations, params: types = {} }: AnySource): Entry[] {
  function parse(text: string, where: string) {
    return text.split(PLACEHOLDER).map((part, i) => {
      if (i % 2 === 0) return part
      const [name, type, ...arg] = part.split(':') as [string, string?, ...string[]]
      const native = type === undefined ? 'string' : types[type]
      if (!native) throw new Error(`Parameter type '${type}' at ${where} is missing in \`params\``)
      if (typeof native === 'string') return { name, kind: native }

      const parsedArg = arg.length > 0 ? JSON.parse(arg.join(':')) : undefined
      const forms = native.plural(parsedArg as never)
      if (typeof forms.other !== 'string')
        throw new Error(`Plural {{${name}}} at ${where} has no form 'other'`)
      return { name, kind: 'integer' as const, forms }
    })
  }

  function entry(path: string[], key: string, texts: Record<string, string>): Entry {
    const where = path.join('.')
    const source = texts[i18n.base] ?? key
    const parsed = new Map(
      i18n.languages.map((lang) => {
        const text = lang === i18n.base ? source : texts[lang]
        if (typeof text !== 'string')
          throw new Error(`Missing translation for lang '${lang}' at ${where}`)
        return [lang, parse(text, where)]
      }),
    )

    const params: Entry['params'] = []
    const counts = new Set<string>()
    for (const part of parsed.get(i18n.base)!) {
      if (typeof part === 'string') continue
      if (part.forms) counts.add(part.name)
      const known = params.find((p) => p.name === part.name)
      if (!known) params.push({ name: part.name, kind: part.kind })
      // the same value may also appear as plain {{count}}: it stays a number
      else if (part.kind === 'integer') known.kind = 'integer'
    }
    if (counts.size > 1)
      throw new Error(
        `Two plurals at ${where}: Android supports one count per text. Split it into two texts`,
      )

    return {
      path,
      source,
      params,
      ...(counts.size > 0 && { plural: params.findIndex((p) => counts.has(p.name)) }),
      texts: new Map(
        [...parsed].map(([lang, parts]) => [
          lang,
          parts.map((part) => {
            if (typeof part === 'string') return part
            const param = params.findIndex((p) => p.name === part.name)
            if (param === -1)
              throw new Error(`Unknown parameter {{${part.name}}} for lang '${lang}' at ${where}`)
            return { param, ...(part.forms && { forms: part.forms }) }
          }),
        ]),
      ),
    }
  }

  function walk(tree: object, path: string[]): Entry[] {
    return Object.entries(tree).flatMap(([key, value]: [string, unknown]) => {
      if (typeof value !== 'object' || value === null)
        throw new Error(`Invalid translation object at key '${[...path, key].join('.')}'`)
      return '$$t' in value
        ? [entry([...path, key], key, value as unknown as Record<string, string>)]
        : walk(value, [...path, key])
    })
  }
  return walk(translations, [])
}

/** The plural categories a text uses, always with `other`. */
export function pluralCategories(parts: Part[]) {
  const used = new Set<string>(['other'])
  for (const part of parts)
    if (typeof part !== 'string') for (const c of Object.keys(part.forms ?? {})) used.add(c)
  return (['zero', 'one', 'two', 'few', 'many', 'other'] as const).filter((c) => used.has(c))
}

/** Writes a text as a printf format. Texts without parameters are not formats and stay as they are. */
export function toFormat(
  entry: Entry,
  parts: Part[],
  conversion: Record<'string' | 'integer', string>,
  category: PluralCategory = 'other',
) {
  if (entry.params.length === 0) return parts.filter((part) => typeof part === 'string').join('')
  const escape = (text: string) => text.replaceAll('%', '%%')
  const specifier = (param: number) => `%${param + 1}$${conversion[entry.params[param]!.kind]}`
  return parts
    .map((part) => {
      if (typeof part === 'string') return escape(part)
      if (!part.forms) return specifier(part.param)
      return escape(part.forms[category] ?? part.forms.other).replaceAll('#', () =>
        specifier(part.param),
      )
    })
    .join('')
}

const MAX_WORDS = 8

/** The words of a key without its parameters, for identifiers. Long base texts are cut. */
export function keyWords(key: string, where: string) {
  const words = key
    .replaceAll(PLACEHOLDER, ' ')
    .normalize('NFD')
    .replaceAll(/\p{Mn}/gu, '')
    .replaceAll(/([a-z\d])([A-Z])/g, '$1 $2')
    .replaceAll(/['’]/g, '')
    .split(/[^A-Za-z\d]+/)
    .filter(Boolean)
    .slice(0, MAX_WORDS)
    .map((word) => word.toLowerCase())
  if (words.length === 0)
    throw new Error(`'${key}' at ${where} has no letters for a name. Give it a key: t({ key: … })`)
  return words
}

/** Throws if two texts get the same name. Numbering them would swap texts when the order changes. */
export function assertUnique(entries: Entry[], name: (entry: Entry) => string) {
  const seen = new Map<string, Entry>()
  for (const entry of entries) {
    const other = seen.get(name(entry))
    if (other)
      throw new Error(
        `'${other.path.join('.')}' and '${entry.path.join('.')}' both get the name '${name(entry)}'. Give one a key: t({ key: … })`,
      )
    seen.set(name(entry), entry)
  }
}

export const escapeXml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
