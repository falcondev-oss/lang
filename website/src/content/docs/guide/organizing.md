---
title: Organizing translations
description: 'A folder layout for lang that scales: one setup file, translations grouped by feature, shared texts in common groups, and feature trees that keep type checks fast.'
---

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

- Import `t`, `p` and `group` from your `setup.ts`. Never call `createI18n` twice.
- Put texts used in many places (`Save`, `Cancel`) in shared groups like `common.actions`.
- Group texts by screen or feature. A component reads its scope: `lang((l) => l.pages.login)`.
- If two texts in one group have the same base text, `group()` reports a duplicate key. Give one a [custom key](/guide/texts#custom-keys).

## Large projects

To know the type of a tree, TypeScript checks every `t()` call in it. When a component reads the root tree, that is every text of the app. With tens of thousands of texts the editor gets slow, because it checks the whole tree again after each edit. A type checker that runs in parallel (`tsgo`) checks the whole tree in each worker that needs it.

Let components import only the tree of their feature, and bind it there. `pickLang` and the adapters take any subtree:

```ts title="pages/login/lang.ts"
import { pickLang, type Language } from '~/lang/setup'
import { login } from '~/lang/translations/pages/login'

export const loginLang = (locale: Language) => pickLang(login, locale)
```

```ts title="pages/login/lang.ts (Vue)"
import { createUseLang } from '@falcondev-oss/lang-vue'
import { i18n } from '~/lang/setup'
import { locale } from '~/lang/locale'
import { login } from '~/lang/translations/pages/login'

export const useLoginLang = createUseLang(i18n, locale, login)
```

With React, each `createLangContext()` has its own `LangProvider`, so a context per feature needs its own provider too.

The editor then checks only the texts of the open component. The full type check gets faster when no file builds the root tree at all: with 20,000 texts in 100 features, 1.7 s with a root tree and 0.5 s without one.
