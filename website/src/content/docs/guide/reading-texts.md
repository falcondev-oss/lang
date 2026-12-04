---
title: Reading texts
description: 'pickLang binds a translation tree to a language. Pick a subtree with a scope function; results are cached, frozen and keep their identity.'
---

## `pickLang(translations, language)`

Picks the texts of one language and returns a function to read them:

```ts
const lang = pickLang(TRANSLATIONS, 'de')
lang() // the whole tree in German
lang((l) => l.login) // only the `login` subtree
```

- `language` must be one of `languages` (a type error, and a runtime error for unknown values).
- The scope function must return a subtree (an object), not a single text. Read single texts from the result: `lang((l) => l.login).title`.
- Results are cached per subtree and language and frozen. Calling `lang` again, or `pickLang` with the same tree and language, returns the same object. So it is cheap to call often and safe as a React dependency.

`pickLang` has a fixed language. To switch languages at runtime, call it again with the new language, or use an adapter:

- [Vue](/frameworks/vue): `useLang()` returns a `ComputedRef` that follows a ref or getter.
- [React](/frameworks/react): `useLang()` reads the language from `LangProvider`.
