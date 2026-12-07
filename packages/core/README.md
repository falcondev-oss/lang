# @falcondev-oss/lang-core

Type-safe i18n where the source text is the key. You write every text once, next to its
translations, and read it back fully typed. No codegen, no string paths. The translation tree is
plain JSON, so you can serialize it, send it over the network or store it.

```ts
t('Invalid date', { de: 'Ungültiges Datum' })
```

This package is framework-agnostic. For reactive language switching use an adapter:

- Vue: [`@falcondev-oss/lang-vue`](https://github.com/falcondev-oss/lang/tree/main/packages/vue)
- React and React Native:
  [`@falcondev-oss/lang-react`](https://github.com/falcondev-oss/lang/tree/main/packages/react)

## Installation

```bash
npm add @falcondev-oss/lang-core
```

## Quick start

```ts
// lang/setup.ts
import { createI18n } from '@falcondev-oss/lang-core'

export const i18n = createI18n({
  languages: ['en', 'de'],
  base: 'en',
  parameter: (defineParam) => ({
    date: defineParam<Date, 'short' | 'medium' | 'long'>((lang, value, style) =>
      new Intl.DateTimeFormat(lang, { dateStyle: style }).format(value),
    ),
  }),
})
export const { t, p, group, pickLang } = i18n
export type Language = (typeof i18n.languages)[number] // 'en' | 'de'
```

```ts
// lang/translations.ts
import { group, p, t } from './setup'

export const TRANSLATIONS = {
  common: group(
    t('Save', { de: 'Speichern' }),
    t('Discard {{amount}} items', { de: '{{amount}} Elemente verwerfen' }),
    t(`Created on ${p('createdAt').date('short')}`, {
      de: `Am ${p('createdAt').date('short')} erstellt`,
    }),
    t(
      { confirmDelete: 'Do you really want to delete this entry?' },
      { de: 'Möchten Sie diesen Eintrag wirklich löschen?' },
    ),
  ),
  login: {
    title: t('Sign in', { de: 'Anmelden' }),
    errors: group(t('Invalid email address', { de: 'Ungültige E-Mail-Adresse' })),
  },
}
```

```ts
import { pickLang } from './setup'
import { TRANSLATIONS } from './translations'

const lang = pickLang(TRANSLATIONS, 'de')
const common = lang((l) => l.common)

common.Save // 'Speichern'
common['Discard {{amount}} items']({ amount: 3 }) // '3 Elemente verwerfen'
common['Created on {{createdAt}}']({ createdAt: new Date() }) // 'Am 22.10.26 erstellt'
common.confirmDelete // 'Möchten Sie diesen Eintrag wirklich löschen?'
lang((l) => l.login).errors['Invalid email address'] // 'Ungültige E-Mail-Adresse'
```

## Concepts

### `createI18n({ languages, base, parameter? })`

Call it once per app or shared package and export the result.

- `languages`: every supported language code, as a non-empty array literal.
- `base`: the language the source texts are written in (usually `'en'`). Must be in `languages`.
- `parameter` (optional): defines the parameter types that `p()` offers. See
  [Parameter types](#parameter-types).

Returns `{ t, p, group, pickLang, languages, base, params }`. Pass the whole object to an adapter.

### `t(baseText, otherLanguages)`: one text

```ts
t('Save', { de: 'Speichern' })
// { $$t: 1, en: 'Save', de: 'Speichern' }
```

- The first argument is the text in the base language.
- The second argument must contain **every other language, and nothing else**. A missing or
  unknown language is a type error. With a single language, pass `{}`.
- Every text is a string. Functions are not allowed, so the result stays serializable.
- Texts keep their literal types, so the editor shows every translation on hover.

To use a key that differs from the base text, pass a single-key object:

```ts
t({ cancel: 'Cancel' }, { de: 'Abbrechen' })
// { cancel: { $$t: 1, en: 'Cancel', de: 'Abbrechen' } }
```

Use a custom key for long texts, or when the key must stay the same while the English text changes.
The result is an object with this one key, so `group()` puts the text under `cancel`.
A plain object around `t()` gives the same tree: `{ cancel: t('Cancel', { de: 'Abbrechen' }) }`.
The type check of the keyed form costs about twice that of a plain `t()` call, so in very
large projects prefer the plain object.

### Parameters

Write `{{name}}` into a text for a value that is filled in later:

```ts
t('Discard {{amount}} items', { de: '{{amount}} Elemente verwerfen' })
```

- Every language must use the same parameter names. A missing or unknown name is a type error.
- The order of the parameters can differ between languages.
- A plain parameter accepts `string | number | bigint` and is written with `String(value)`.

`pickLang()` returns texts with parameters as functions:

```ts
const common = pickLang(TRANSLATIONS, 'de')((l) => l.common)
common['Discard {{amount}} items']({ amount: 3 }) // '3 Elemente verwerfen'
common['Discard {{amount}} items']({}) // type error: amount is missing
```

### Parameter types

For values that need formatting (dates, numbers, currencies), define a parameter type in
`createI18n()` and write its placeholder with `p()`:

```ts
const { t, p } = createI18n({
  languages: ['en', 'de'],
  base: 'en',
  parameter: (defineParam) => ({
    // value type Date, argument 'short' | 'medium' | 'long'
    date: defineParam<Date, 'short' | 'medium' | 'long'>((lang, value, style) =>
      new Intl.DateTimeFormat(lang, { dateStyle: style }).format(value),
    ),
    // value type number, no argument
    count: defineParam<number>((lang, value) => new Intl.NumberFormat(lang).format(value)),
  }),
})

p('createdAt').date('short') // '{{createdAt:date:"short"}}'
p('total').count() // '{{total:count}}'
```

- `defineParam<Value, Arg>(format)`: `format` gets the language, the value and the argument.
- `Arg` must be JSON: a string, number, boolean or `null`. Leave it out for no argument. `p()`
  writes it with `JSON.stringify` and escapes `}` as `\u007d`, so any string is safe.
- `p(name)` has one method per parameter type. It returns the placeholder text, typed as a literal,
  so a template literal keeps the full key type.
- You can also write the placeholder by hand: `'{{createdAt:date:"short"}}'`.
- Each language can use a different argument (`'short'` in English, `'long'` in German), but the
  parameter type must be the same in all languages.
- A placeholder with an unknown parameter type is a type error.
- A parameter name must not contain `:`, `{` or `}`.

```ts
t(`Created on ${p('createdAt').date('short')}`, {
  de: `Am ${p('createdAt').date('long')} erstellt`,
})
```

The key in the translation tree keeps the full placeholder (`'Created on {{createdAt:date:"short"}}'`).
`pickLang()` reduces it to the names: `'Created on {{createdAt}}'`. The value type comes from
`defineParam`: `{ createdAt: Date }`.

### `group(...items)`: many texts under their own keys

`group()` turns a list of texts into an object. Each text's key is its base text, or its custom
key. When the key is the base text, the base text is only stored as the key:

```ts
const actions = group(
  t('Save', { de: 'Speichern' }), // key 'Save'
  t({ cancel: 'Cancel' }, { de: 'Abbrechen' }), // key 'cancel'
)
// { Save: { $$t: 1, de: 'Speichern' }, cancel: { $$t: 1, en: 'Cancel', de: 'Abbrechen' } }
```

To nest a subtree inside a group, pass an object with **exactly one key**:

```ts
const errors = group(
  t('Permission missing', { de: 'Fehlende Berechtigung' }),
  { simple: group(t('Retry', { de: 'Erneut versuchen' })) }, // key 'simple'
  { toasts: { title: t('An error occurred', { de: 'Ein Fehler ist aufgetreten' }) } }, // key 'toasts'
)
```

Invalid arguments are a type error at the argument, and throw at runtime:

- an object with zero or several keys: `Nested object in group() must have exactly one key`
- two items with the same key: `Duplicate key in group(): Save`. Keys that only differ in their
  parameter types (`{{d:date:"short"}}` and `{{d:date:"long"}}`) are duplicates too.

### Plain objects

Outside of `group()` you can use any plain object to structure texts. Mix freely:

```ts
export const TRANSLATIONS = {
  common: { actions, errors }, // plain object
  modules: {
    Base: { name: t('Base', { de: 'Basis' }) },
  } satisfies Record<ModuleSlug, { name: object }>, // e.g. force a key per enum value
}
```

Every leaf must be a `t()` result. A plain string as a leaf throws when it is read, and its type
becomes `never`.

### Serialized format

A translation tree is plain JSON. A text is an object with the marker `$$t: 1` and one property per
language. When the base text is not stored, the key is the base text.

```ts
{
  common: {
    'Save': { $$t: 1, de: 'Speichern' },
    'Created on {{createdAt:date:"short"}}': { $$t: 1, de: 'Am {{createdAt:date:"short"}} erstellt' },
    'confirmDelete': { $$t: 1, en: 'Do you really want to delete this entry?', de: '...' },
  },
}
```

`JSON.parse(JSON.stringify(TRANSLATIONS))` gives a tree that works the same with `pickLang()`.

### `pickLang(translations, language)`

Picks the texts of one language and returns a function to read them:

```ts
const lang = pickLang(TRANSLATIONS, 'de')
lang() // the whole tree in German
lang((l) => l.login) // only the `login` subtree
```

- `language` must be one of `languages` (type error, and a runtime error for unknown values).
- The scope function must return a subtree (an object), not a single text. Read single texts
  from the result: `lang((l) => l.login).title`.
- Results are cached per subtree and language and frozen. Calling `lang` again, or `pickLang` with
  the same tree and language, returns the same object. So it is cheap to call often and safe as a
  React dependency.

`pickLang` has a fixed language. To switch languages at runtime, call it again with the new
language, or use an adapter.

## Zod error messages

A Zod error callback gets the issue, which contains the check values (`maximum`, `minimum`, ...).
Use the names of these values as parameters, and pass the issue as parameters object:

```ts
export const TRANSLATIONS = {
  validation: group(
    t('At most {{maximum}} characters', { de: 'Höchstens {{maximum}} Zeichen' }),
    t('Invalid email address', { de: 'Ungültige E-Mail-Adresse' }),
  ),
}

const validation = () => pickLang(TRANSLATIONS, getLocale())((l) => l.validation)

export const signupSchema = z.object({
  name: z.string().max(50, {
    error: (issue) => validation()['At most {{maximum}} characters'](issue),
  }),
  email: z.email({ error: () => validation()['Invalid email address'] }),
})
```

- The message is created in the language that is current at parse time. A shown error does not
  switch language until the field is validated again.
- Zod's own default messages ("Expected string") are translated by Zod: `z.config(z.locales.de())`.

## Backend and emails

A server handles many users at once, so there is no global language. Pass the recipient's language
explicitly:

```ts
const mail = pickLang(TRANSLATIONS, user.locale)((l) => l.mails.welcome)
await sendMail({
  to: user.email,
  subject: mail.subject,
  text: mail['Hello {{name}}']({ name: user.name }),
})
```

## Types

The string type of a text lists all languages, so hovering shows every translation:

```ts
const text = pickLang(TRANSLATIONS, 'de')().common.Save
//    ^? '[en]: Save' | '[de]: Speichern'
```

This is a display aid. At runtime the value is the plain text of the picked language
(`'Speichern'`). It is assignable to `string`.

A text with parameters is a function. It also has one property per language with its text, reduced to the parameter names, so
hovering shows every translation here too:

```ts
const created = pickLang(TRANSLATIONS, 'de')().common['Created on {{createdAt}}']
//    ^? ((params: { createdAt: Date }) => string) & {
//         en: 'Created on {{createdAt}}'
//         de: 'Am {{createdAt}} erstellt'
//       }
created({ createdAt: new Date() }) // 'Am 22.10.26 erstellt'
created.de // 'Am {{createdAt}} erstellt'
```

These properties exist at runtime too.

Exported types:

| Type                     | Meaning                                                      |
| ------------------------ | ------------------------------------------------------------ |
| `TranslationTree`        | Any object of texts, groups and nested objects.              |
| `TranslationEntry`       | One text, as returned by `t()`.                              |
| `Translated<T, L, B, D>` | `T` with every text turned into its string or function type. |
| `PickedLang<T, L, B, D>` | Type of the function returned by `pickLang`.                 |
| `I18n<L, B, D>`          | What adapters need from a `createI18n()` result.             |
| `ParamFormatter<V, A>`   | A parameter type, as returned by `defineParam`.              |
| `Params<S, D>`           | The parameters object of the text `S`.                       |

`L` is the union of languages, `B` the base language and `D` the parameter types
(`typeof i18n.params`). To type a value as "some text of this app", use `string`.

## Organizing translations

A layout that scales:

```
lang/
  setup.ts            createI18n(), exports t, p, group, pickLang, Language
  translations/
    index.ts          export const TRANSLATIONS = { common, pages, ... }
    common/
      index.ts        export const common = { actions, errors, ... }
      actions.ts      export const actions = group(t(...), ...)
    pages/
      login.ts
```

- Import `t`, `p` and `group` from your `setup.ts`, never call `createI18n` twice.
- Put texts used in many places (`Save`, `Cancel`) in shared groups like `common.actions`.
- Group texts by screen or feature. A component reads its scope: `lang((l) => l.pages.login)`.
- If two texts in one group have the same base text, `group()` reports a duplicate key. Give one a
  custom key.

### Large projects

To know the type of a tree, TypeScript checks every `t()` call in it. When a component reads the root tree, that is every text of the app. With tens of thousands of texts the editor gets slow, because it checks the whole tree again after each edit. A type checker that runs in parallel (`tsgo`) checks the whole tree in each worker that needs it.

Let components import only the tree of their feature, and bind it there. `pickLang` and the
adapters take any subtree:

```ts
import { login } from './translations/pages/login'

const loginLang = pickLang(login, 'de')
loginLang((l) => l.form).title
```

The editor then checks only the texts of the open component. The full type check gets faster when no file builds the root tree at all: with 20,000 texts in 100 features, 1.7 s with a root tree and 0.5 s without one.

## Errors

| Message                                              | Cause                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------ |
| `Unsupported language: 'fr'`                         | `pickLang` got a language not in `languages`.                |
| `Nested object in group() must have exactly one key` | An object passed to `group()` has zero or several keys.      |
| `Duplicate key in group(): Save`                     | Two items in one `group()` have the same key.                |
| `The key object of t() must have exactly one key`    | `t({ a: '…', b: '…' }, …)`: the key object has several keys. |
| `Parameter names must not contain : { }`             | `p('a:b')`: the name would break the placeholder.            |
| `Missing translation for lang 'de' at 'key'`         | A text lacks a language (only possible by bypassing types).  |
| `Invalid translation object at key 'x'`              | A leaf in the tree is not a `t()` result.                    |
| `Unknown parameter type 'time' in '{{d:time}}'`      | A placeholder uses a type that `parameter` does not define.  |
| `Missing parameter 'amount' for '...'`               | A text function was called without one of its parameters.    |
