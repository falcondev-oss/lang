---
title: API
description: 'Reference for @falcondev-oss/lang-core: createI18n, t, p, group, pickLang and the exported types.'
---

## `createI18n({ languages, base, parameter? })`

Call it once per app or shared package and export the result.

- `languages`: every supported language code, as a non-empty array literal.
- `base`: the language the source texts are written in (usually `'en'`). Must be in `languages`.
- `parameter` (optional): `(defineParam) => ({ ... })`, the parameter types that `p()` offers. See [Parameters](/guide/parameters#parameter-types).

Returns `{ t, p, group, pickLang, languages, base, params }`. Pass the whole object to an adapter.

## `t(baseText, otherLanguages)`

One text. The key is the base text. For a custom key, pass a single-key object: `t({ cancel: 'Cancel' }, { de: 'Abbrechen' })`. See [Texts](/guide/texts).

## `p(name)`

Writes a typed placeholder: `p('createdAt').date('short')` returns `'{{createdAt:date:"short"}}'`. One method per parameter type. See [Parameters](/guide/parameters).

## `group(...items)`

Turns texts into an object keyed by base text, or by custom key. A single-key object puts a subtree or a text under that key. See [Groups](/guide/groups).

## `pickLang(translations, language)`

Binds a tree or subtree to one language. See [Reading texts](/guide/reading-texts).

## Types

| Type                     | Meaning                                                      |
| ------------------------ | ------------------------------------------------------------ |
| `TranslationTree`        | Any object of texts, groups and nested objects.              |
| `TranslationEntry`       | One text, as returned by `t()`.                              |
| `Translated<T, L, B, D>` | `T` with every text turned into its string or function type. |
| `PickedLang<T, L, B, D>` | Type of the function returned by `pickLang`.                 |
| `I18n<L, B, D>`          | What adapters need from a `createI18n()` result.             |
| `ParamFormatter<V, A>`   | A parameter type, as returned by `defineParam`.              |
| `Params<S, D>`           | The parameters object of the text `S`.                       |

`L` is the union of languages, `B` the base language and `D` the parameter types (`typeof i18n.params`).
