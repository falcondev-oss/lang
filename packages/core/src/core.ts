import type { Simplify } from 'type-fest'

/** Marks an object as one translation. A plain value, so translation files stay serializable. */
const MARK = '$$t'

// [\s\S] so placeholders may span lines, like the type-level parsing
const PLACEHOLDER = /\{\{([\s\S]*?)\}\}/g

/** A value that `p(name).type(arg)` can write into a text. Serialized with `JSON.stringify`. */
export type ParamArg = string | number | boolean | null | undefined

/** Formats one parameter value for a language. Defined with `defineParam` in `createI18n()`. */
// oxlint-disable-next-line typescript/no-explicit-any -- any value and argument type is allowed
export type ParamFormatter<Value = any, Arg extends ParamArg = any> = (
  lang: string,
  value: Value,
  arg: Arg,
) => string

/** All parameter types of an instance, by name. */
export type ParamDefs = Record<string, ParamFormatter>

/** The value type of a placeholder without a parameter type, like `{{amount}}`. */
export type PlainParamValue = string | number | bigint

/** Any (nested) object of translations, as built with `t()`, `group()` and plain object literals. */
export type TranslationTree = Record<string, object>

/** One translation, as returned by `t()` and stored in a translation tree. */
export type TranslationEntry = { [MARK]: 1 }

type Replace<
  S extends string,
  From extends string,
  To extends string,
> = S extends `${infer Head}${From}${infer Rest}` ? `${Head}${To}${Replace<Rest, From, To>}` : S

// Mirrors `jsonArg()`. `}` is escaped so an argument cannot end its placeholder early.
type JsonString<S extends string> = Replace<
  Replace<
    Replace<
      Replace<
        Replace<Replace<Replace<Replace<S, '\\', '\\\\'>, '"', '\\"'>, '\n', '\\n'>, '\r', '\\r'>,
        '\t',
        '\\t'
      >,
      '\b',
      '\\b'
    >,
    '\f',
    '\\f'
  >,
  '}',
  '\\u007d'
>

type ArgLiteral<A> = A extends string
  ? `"${JsonString<A>}"`
  : A extends number | boolean | null
    ? `${A}`
    : never

/** `p(name)`: one method per parameter type. Each returns the placeholder as a literal type. */
export type ParamBuilder<Name extends string, D extends ParamDefs> = {
  [F in keyof D & string]: D[F] extends ParamFormatter<never, infer A>
    ? [A] extends [undefined]
      ? () => `{{${Name}:${F}}}`
      : <const Arg extends A>(arg: Arg) => `{{${Name}:${F}:${ArgLiteral<Arg>}}}`
    : never
}

/** The inner parts of all `{{...}}` placeholders in a text. */
type Placeholders<S extends string> = S extends `${string}{{${infer Inner}}}${infer Rest}`
  ? Inner | Placeholders<Rest>
  : never

type ParamName<Inner extends string> = Inner extends `${infer Name}:${string}` ? Name : Inner

type ParamType<Inner extends string> = Inner extends `${string}:${infer F}:${string}`
  ? F
  : Inner extends `${string}:${infer F}`
    ? F
    : ''

/** The text with every placeholder reduced to its name: `{{createdAt:date:"short"}}` → `{{createdAt}}`. */
// Texts without a typed placeholder like `{{d:date}}` are returned as they are, without parsing
export type StripParams<S extends string> = S extends `${string}{{${string}:${string}`
  ? StripTyped<S>
  : S

type StripTyped<S extends string> = S extends `${infer Head}{{${infer Inner}}}${infer Rest}`
  ? `${Head}{{${ParamName<Inner>}}}${StripTyped<Rest>}`
  : S

type ParamSignature<S extends string> = {
  [Inner in Placeholders<S> as ParamName<Inner>]: ParamType<Inner>
}

type ParamValue<F> = F extends ParamFormatter<infer Value> ? Value : never

/** The parameters object of a text with placeholders. */
export type Params<S extends string, D extends ParamDefs> = Simplify<{
  [Inner in Placeholders<S> as ParamName<Inner>]: ParamType<Inner> extends keyof D
    ? ParamValue<D[ParamType<Inner>]>
    : PlainParamValue
}>

// The checks below are generic constraints, not intersections: a string literal intersected with an
// error string becomes `never`, which hides the message. A valid value resolves to `string`.

type UnknownParamTypes<S extends string, D extends ParamDefs> = Exclude<
  ParamType<Placeholders<S>>,
  keyof D | ''
>

/**
 * Type of the base text of `t()`: the text itself, or an error message if it is invalid. Only typed
 * placeholders like `{{d:date}}` can name an unknown type, so other texts skip the check.
 */
export type CheckedBase<
  Base extends string,
  D extends ParamDefs,
> = Base extends `${string}{{${string}:${string}`
  ? [UnknownParamTypes<Base, D>] extends [never]
    ? Base
    : `Unknown parameter type '${UnknownParamTypes<Base, D>}'. Define it in createI18n({ parameter })`
  : Base

type KeyObjectMessage = 'The key object of t() must have exactly one key'

/** A key object passes when it has one key and its text names no unknown parameter type. */
type KeyObjectCheck<Base, D extends ParamDefs> = [keyof Base] extends [never]
  ? KeyObjectMessage
  : [Several<keyof Base>] extends [never]
    ? Base[keyof Base] extends `${string}{{${string}:${string}`
      ? { [K in keyof Base]: CheckedBase<Base[K] & string, D> }
      : unknown
    : KeyObjectMessage

/**
 * First argument of the full `t()` signature: a text or a `{ key: text }` object. A key object is
 * intersected with its check; `Base` must stay at the top level of this type, or TypeScript does
 * not infer the object with literal types.
 */
type CheckedSource<Base, D extends ParamDefs> =
  | (Base extends string ? CheckedBase<Base, D> : never)
  | (Base & (Base extends string ? never : KeyObjectCheck<Base, D>))

/** The base text of a `t()` call: the text itself, or the value of a `{ key: text }` object. */
type SourceText<Base> = Base extends string ? Base : Base[keyof Base] & string

type ParamTypeMessage<Name extends PropertyKey, F> = F extends ''
  ? `Parameter {{${Name & string}}} must have no type, like in the base text`
  : `Parameter {{${Name & string}}} must have the type '${F & string}', like in the base text`

type ParamIssues<
  S extends string,
  Text extends string,
  Base = ParamSignature<S>,
  Own = ParamSignature<Text>,
> =
  | {
      [Name in keyof Base]: Name extends keyof Own
        ? Own[Name] extends Base[Name]
          ? never
          : ParamTypeMessage<Name, Base[Name]>
        : `Missing parameter {{${Name & string}}} from the base text`
    }[keyof Base]
  | {
      [
        Name in Exclude<keyof Own, keyof Base>
      ]: `Unknown parameter {{${Name & string}}}: the base text has no such parameter`
    }[Exclude<keyof Own, keyof Base>]

/**
 * Every placeholder of a text as `name` or `name:type`, without arguments: a union that is cheap
 * to compare. Parsed in one pass.
 */
type Signature<S extends string> = S extends `${string}{{${infer Inner}}}${infer Rest}`
  ? (Inner extends `${infer Name}:${infer F}:${string}` ? `${Name}:${F}` : Inner) | Signature<Rest>
  : never

// The messages of `ParamIssues` are only computed when the signatures differ. Distributes over a
// union text, so every member is checked; a non-string text fails against `string` instead.
type LangIssues<S extends string, Text> = Text extends string
  ? [Signature<S>, Signature<Text>] extends [Signature<Text>, Signature<S>]
    ? never
    : `${ParamIssues<S, Text>}`
  : never

type LangCheck<S extends string, Text> = [LangIssues<S, Text>] extends [never]
  ? string
  : LangIssues<S, Text>

/** `true` if some text does not match the pattern. Distributes: faster than relating the union. */
type Misses<Texts, Pattern> = Texts extends Pattern ? never : true

/** `true` if some text matches the pattern. Distributes over the texts. */
type Matches<Texts, Pattern> = Texts extends Pattern ? true : never

/**
 * `never` if every text contains each placeholder of the base text `S` and has no other `{`. Then
 * the placeholders of each text are exactly the ones of the base text. Walks the base text once:
 * checks each distinct placeholder, and builds a pattern for texts with more `{` than these
 * placeholders have (two per placeholder). `true` if a check fails, or if a base placeholder
 * contains `{`.
 */
type PlaceholderMismatch<
  S extends string,
  Texts,
  Seen = never,
  More extends string = '',
> = S extends `${string}{{${infer Inner}}}${infer Rest}`
  ? Inner extends Seen
    ? PlaceholderMismatch<Rest, Texts, Seen, More>
    : Inner extends `${string}{${string}`
      ? true
      : Misses<Texts, `${string}{{${Inner}}}${string}`> extends never
        ? PlaceholderMismatch<Rest, Texts, Seen | Inner, `${More}${string}{${string}{`>
        : true
  : Matches<Texts, `${More}${string}{${string}`>

/**
 * Checks all languages at once, on the union of their texts, without parsing them. Translations that
 * fail this (also valid ones, like placeholders with other arguments) take the slow path, which
 * compares parameter signatures per language. A text typed `string` would absorb the other texts
 * into the union, so it takes the slow path too.
 */
type AllValid<S extends string, Others, Langs extends string> = keyof Others extends Langs
  ? [Langs] extends [keyof Others]
    ? string extends Others[keyof Others]
      ? false
      : PlaceholderMismatch<S, Others[keyof Others]> extends never
        ? true
        : false
    : false
  : false

/**
 * Constraint of the other languages of `t()`. A text with wrong parameters resolves to messages.
 * A key that is not one of `Langs` resolves to `never`. Valid translations take a fast path that
 * skips the check per language.
 */
export type CheckedOthers<S extends string, Others, Langs extends string> =
  AllValid<S, Others, Langs> extends true
    ? Record<Langs, string>
    : {
        [Lang in Langs | keyof Others]: Lang extends Langs
          ? Lang extends keyof Others
            ? LangCheck<S, Others[Lang]>
            : string
          : never
      }

type ItemKey<Item, B extends string> = Item extends TranslationEntry
  ? Item extends Record<B, infer Key extends string>
    ? Key
    : never
  : keyof Item & string

type NestedKeyMessage = 'Nested object in group() must have exactly one key'

/** The key of an item, or the error message if it has not exactly one key. */
type ValidKey<Key extends string> = [Key] extends [never]
  ? NestedKeyMessage
  : [Several<Key>] extends [never]
    ? StripParams<Key>
    : NestedKeyMessage

/** `T` if it is a union of several members, else `never`. */
type Several<T, All = T> = T extends unknown ? ([All] extends [T] ? never : T) : never

/** The key of each item, as a tuple of strings. */
type ItemKeys<Items extends readonly unknown[], B extends string> = {
  [I in keyof Items]: Items[I] extends TranslationEntry
    ? ValidKey<Items[I][B & keyof Items[I]] & string>
    : ValidKey<keyof Items[I] & string>
}

// Key → index of every item with that key. Items with the same key merge into a union of indices.
// Built from plain key strings: an `as` clause over the items themselves makes each lookup O(n).
type KeyIndices<Keys extends readonly unknown[]> = {
  [I in keyof Keys & `${number}` as Keys[I] & string]: I
}

/** Indices of the items whose key is used more than once. */
type DuplicateIndices<Indices> = { [K in keyof Indices]: Several<Indices[K]> }[keyof Indices]

type GroupErrors<Keys extends readonly unknown[], Duplicates> = {
  [I in keyof Keys]: Keys[I] extends NestedKeyMessage
    ? NestedKeyMessage
    : I extends Duplicates
      ? `Duplicate key in group(): ${Keys[I] & string}`
      : unknown
}

// Maps each `group()` argument to an error string if it is invalid. Intersected with the arguments,
// so the error shows up at the offending argument. Valid arguments resolve to `unknown`, so the
// common case costs no tuple comparison.
export type GroupCheck<Items extends readonly unknown[], B extends string> =
  ItemKeys<Items, B> extends infer Keys extends readonly unknown[]
    ? DuplicateIndices<KeyIndices<Keys>> extends infer Duplicates
      ? [Duplicates] extends [never]
        ? NestedKeyMessage extends Keys[number]
          ? GroupErrors<Keys, Duplicates>
          : unknown
        : GroupErrors<Keys, Duplicates>
      : never
    : never

// A text in a group drops its base text: the key already is the base text
export type GroupType<Items extends readonly object[], B extends string> = Simplify<{
  [Item in Items[number] as ItemKey<Item, B>]: Item extends TranslationEntry
    ? { [K in Exclude<keyof Item, B>]: Item[K] }
    : Item[keyof Item]
}>

type BaseText<Key extends string, E, B extends string> = B extends keyof E ? E[B] & string : Key

/** `"[en]: Save" | "[de]: Speichern"`: distributes over the languages. */
type LangTexts<S extends string, E, L extends string, B extends string> = L extends B
  ? `[${L}]: ${S}`
  : `[${L}]: ${E[L & keyof E] & string}`

type TranslatedText<
  S extends string,
  E,
  L extends string,
  B extends L,
  D extends ParamDefs,
> = S extends `${string}{{${string}}}${string}`
  ? ((params: Params<S, D>) => string) & {
      [Lang in L]: StripParams<Lang extends B ? S : E[Lang & keyof E] & string>
    }
  : LangTexts<S, E, L, B>

/**
 * Result type of `pickLang()`: every translation becomes a string, or a function for texts with
 * parameters. Keys keep only the parameter names: `'Created on {{createdAt}}'`.
 *
 * The string type lists all languages (`"[en]: Save" | "[de]: Speichern"`) so you can read the
 * translations when hovering in your editor. At runtime it is just the text of the picked language.
 */
export type Translated<T, L extends string, B extends L, D extends ParamDefs> = {
  [K in keyof T & string as StripParams<K>]: T[K] extends TranslationEntry
    ? TranslatedText<BaseText<K, T[K], B>, T[K], L, B, D>
    : T[K] extends TranslationTree
      ? Translated<T[K], L, B, D>
      : never
}

/** A subtree of translations. A single translation is not allowed. */
export type Subtree = TranslationTree & { readonly [MARK]?: never }

export interface PickedLang<T, L extends string, B extends L, D extends ParamDefs> {
  /** All translations in the picked language. */
  (): Translated<T, L, B, D>
  /** The subtree returned by `scope`, in the picked language. */
  // NoInfer: else every call walks the whole tree to infer from the parameter type
  <Scoped extends Subtree>(scope: (translations: NoInfer<T>) => Scoped): Translated<Scoped, L, B, D>
}

/** The part of a `createI18n()` instance that framework adapters need. */
export type I18n<L extends string, B extends L, D extends ParamDefs> = {
  readonly languages: readonly L[]
  readonly base: B
  readonly params: D
  pickLang: <T extends TranslationTree>(translations: T, lang: L) => PickedLang<T, L, B, D>
}

/** Type of the name passed to `p()`: a name that would break the placeholder is an error. */
export type CheckedName<Name extends string> = Name extends `${string}${':' | '{' | '}'}${string}`
  ? 'Parameter names must not contain : { }'
  : Name

/**
 * The result of `t()`. `const` type parameters infer readonly properties; hovers read better
 * without them. One mapped type with a conditional is cheaper to resolve than an intersection.
 */
export type TextResult<Text, Others, B extends string> = {
  -readonly [K in typeof MARK | B | keyof Others]: K extends B
    ? Text
    : K extends keyof Others
      ? Others[K]
      : 1
}

/** The result of the full `t()` signature: one text, or a `{ key: text }` object. */
type SourceResult<Base, Others, B extends string> = Base extends string
  ? TextResult<Base, Others, B>
  : { -readonly [K in keyof Base]: TextResult<Base[K], Others, B> }

/** Defines a parameter type: how a value is formatted, and which argument it takes. */
export type DefineParam<L extends string> = <Value, Arg extends ParamArg = undefined>(
  format: (lang: L, value: Value, arg: Arg) => string,
) => ParamFormatter<Value, Arg>

function stripParams(text: string) {
  return text.replace(PLACEHOLDER, (_, inner: string) => `{{${inner.split(':')[0]}}}`)
}

function jsonArg(arg: Exclude<ParamArg, undefined>) {
  return JSON.stringify(arg).replaceAll('}', String.raw`\u007d`)
}

function hasParams(text: string) {
  PLACEHOLDER.lastIndex = 0
  return PLACEHOLDER.test(text)
}

function isEntry(value: object): value is TranslationEntry {
  return MARK in value
}

/**
 * Creates the translation helpers for a fixed set of languages.
 *
 * @param options.languages - All supported languages.
 * @param options.base - The language the source texts are written in.
 * @param options.parameter - Defines the parameter types that `p(name)` offers, e.g. `date`.
 *
 * @example
 * export const { t, p, group, pickLang } = createI18n({
 *   languages: ['en', 'de'],
 *   base: 'en',
 *   parameter: (defineParam) => ({
 *     date: defineParam<Date, 'short' | 'long'>((lang, value, style) =>
 *       new Intl.DateTimeFormat(lang, { dateStyle: style }).format(value),
 *     ),
 *   }),
 * })
 */
export function createI18n<
  const LanguageList extends readonly [string, ...string[]],
  const BaseLanguage extends LanguageList[number],
  const Defs extends ParamDefs = Record<never, never>,
>({
  languages,
  base: baseLanguage,
  parameter,
}: {
  languages: LanguageList
  base: BaseLanguage
  parameter?: (defineParam: DefineParam<LanguageList[number]>) => Defs
}) {
  type Languages = LanguageList[number]

  const defineParam: DefineParam<Languages> = (format) => format as never
  const params = (parameter?.(defineParam) ?? {}) as Defs

  function assertLanguage(lang: string): asserts lang is Languages {
    if (!languages.includes(lang)) throw new Error(`Unsupported language: '${lang}'`)
  }

  /**
   * Writes a placeholder for a parameter with a type defined in `parameter`.
   * For a plain value, write `{{name}}` directly into the text.
   *
   * @example
   * t(`Created on ${p('createdAt').date('short')}`, { de: `Am ${p('createdAt').date('short')} erstellt` })
   * // key: 'Created on {{createdAt:date:"short"}}'
   */
  function p<const Name extends string>(name: CheckedName<Name>): ParamBuilder<Name, Defs> {
    if (/[:{}]/.test(name)) throw new Error(`Parameter names must not contain : { } ('${name}')`)
    return Object.fromEntries(
      Object.keys(params).map((type) => [
        type,
        (arg?: ParamArg) =>
          arg === undefined ? `{{${name}:${type}}}` : `{{${name}:${type}:${jsonArg(arg)}}}`,
      ]),
    ) as ParamBuilder<Name, Defs>
  }

  // Plain texts resolve on the first signature, so they skip the checks of the keyed form. The second
  // signature takes both forms, so its errors also describe a wrong plain text.
  /**
   * Defines one text. The first argument is the base-language text, the second the other languages.
   * Every language must use the same parameters with the same types.
   * Pass `{ key: text }` as the first argument to put the text under a key of your choice.
   *
   * @example
   * t('Save', { de: 'Speichern' })
   * t('Discard {{amount}} items', { de: '{{amount}} Elemente verwerfen' })
   * t({ cancel: 'Cancel' }, { de: 'Abbrechen' }) // { cancel: { $$t: 1, en: 'Cancel', de: 'Abbrechen' } }
   */
  function t<
    const Base extends string,
    const Others extends CheckedOthers<Base, Others, Exclude<Languages, BaseLanguage>>,
  >(base: CheckedBase<Base, Defs>, translations: Others): TextResult<Base, Others, BaseLanguage>
  function t<
    const Base extends string | Record<string, string>,
    const Others extends CheckedOthers<SourceText<Base>, Others, Exclude<Languages, BaseLanguage>>,
  >(base: CheckedSource<Base, Defs>, translations: Others): SourceResult<Base, Others, BaseLanguage>
  function t(base: string | Record<string, string>, translations: object): object {
    if (typeof base === 'string') return { [MARK]: 1, [baseLanguage]: base, ...translations }
    const [key, ...more] = Object.keys(base)
    if (key === undefined || more.length > 0)
      throw new Error('The key object of t() must have exactly one key')
    return { [key]: { [MARK]: 1, [baseLanguage]: base[key], ...translations } }
  }

  type GroupItem = TranslationEntry | TranslationTree

  /**
   * Collects texts into an object keyed by their base-language text (or custom key).
   * A single-key object puts a subtree or a text under that key. Duplicate keys are a type error.
   *
   * @example
   * group(
   *   t('Save', { de: 'Speichern' }), // key `Save`
   *   t({ cancel: 'Cancel' }, { de: 'Abbrechen' }), // key `cancel`
   *   { confirm: group(t('Delete', { de: 'Löschen' })) }, // key `confirm`
   * )
   */
  function group<const Items extends readonly GroupItem[]>(
    ...items: Items & GroupCheck<Items, BaseLanguage>
  ) {
    const entries = items.map((item): [string, object] => {
      if (isEntry(item)) {
        const { [baseLanguage]: key, ...rest } = item as unknown as Record<string, string>
        return [key!, rest]
      }

      const keys = Object.keys(item)
      if (keys.length !== 1) throw new Error('Nested object in group() must have exactly one key')
      const key = keys[0]!
      return [key, (item as TranslationTree)[key]!]
    })

    const seen = new Set<string>()
    for (const [key] of entries) {
      const stripped = stripParams(key)
      if (seen.has(stripped)) throw new Error(`Duplicate key in group(): ${stripped}`)
      seen.add(stripped)
    }
    return Object.fromEntries(entries) as GroupType<Items, BaseLanguage>
  }

  /** Turns a text with placeholders into a function that fills them in. */
  function compile(text: string, lang: Languages) {
    const parts = text.split(PLACEHOLDER).map((part, i) => {
      if (i % 2 === 0) return part

      const [name, type, ...arg] = part.split(':') as [string, string?, ...string[]]
      const format = type === undefined ? undefined : params[type]
      if (type !== undefined && !format)
        throw new Error(`Unknown parameter type '${type}' in '{{${part}}}'`)
      const parsedArg: unknown = arg.length > 0 ? JSON.parse(arg.join(':')) : undefined

      return (values: Record<string, unknown>) => {
        if (!(name in values)) throw new Error(`Missing parameter '${name}' for '${text}'`)
        return format ? format(lang, values[name], parsedArg) : String(values[name])
      }
    })
    return (values: Record<string, unknown>) =>
      parts.map((part) => (typeof part === 'string' ? part : part(values))).join('')
  }

  // Picked subtrees are cached per tree object and language, so repeated calls are cheap and return
  // the same (frozen) object. That keeps references stable for React and Vue.
  const pickCache = new WeakMap<object, Map<string, object>>()

  function pick(tree: object, lang: Languages): object {
    let byLang = pickCache.get(tree)
    if (!byLang) pickCache.set(tree, (byLang = new Map()))

    const cached = byLang.get(lang)
    if (cached) return cached

    const picked = Object.freeze(
      Object.fromEntries(
        Object.entries(tree).map(([key, value]: [string, unknown]) => {
          if (typeof value !== 'object' || value === null)
            throw new Error(`Invalid translation object at key '${key}'`)
          if (!isEntry(value)) return [stripParams(key), pick(value, lang)]

          const { [MARK]: _, ...texts } = value as unknown as Record<string, string | undefined>
          const baseText = texts[baseLanguage] ?? key
          const text = lang === baseLanguage ? baseText : texts[lang]
          if (typeof text !== 'string')
            throw new Error(`Missing translation for lang '${lang}' at '${key}'`)
          if (!hasParams(baseText)) return [stripParams(key), text]

          // The texts of all languages, so they can be read like the hover type shows them
          const raw = Object.entries({ ...texts, [baseLanguage]: baseText })
          const fn = Object.assign(
            compile(text, lang),
            Object.fromEntries(raw.map(([l, rawText]) => [l, stripParams(rawText!)])),
          )
          return [stripParams(key), Object.freeze(fn)]
        }),
      ),
    )
    byLang.set(lang, picked)
    return picked
  }

  /**
   * Picks the texts of one language from a translation tree. Returns a function that gives the
   * whole tree, or the subtree returned by `scope`.
   *
   * @example
   * const lang = pickLang(TRANSLATIONS, 'de')
   * lang((l) => l.form).Save // 'Speichern'
   * lang((l) => l.form)['Created on {{createdAt}}']({ createdAt: new Date() })
   */
  function pickLang<const T extends TranslationTree>(
    translations: T,
    currentLang: Languages,
  ): PickedLang<T, Languages, BaseLanguage, Defs> {
    assertLanguage(currentLang)

    return ((scope?: (translations: T) => TranslationTree) =>
      pick(scope ? scope(translations) : translations, currentLang)) as PickedLang<
      T,
      Languages,
      BaseLanguage,
      Defs
    >
  }

  return { t, p, group, pickLang, languages, base: baseLanguage, params }
}
