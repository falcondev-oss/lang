---
title: Vue
description: 'The Vue adapter for lang: createUseLang takes a ref or getter for the current language and useLang() returns a ComputedRef that updates when it changes.'
---

```sh
npm add @falcondev-oss/lang-core @falcondev-oss/lang-vue
```

## Usage

```ts title="lang/index.ts"
import { createI18n } from '@falcondev-oss/lang-core'
import { createUseLang } from '@falcondev-oss/lang-vue'
import { ref } from 'vue'

export const i18n = createI18n({ languages: ['en', 'de'], base: 'en' })
export const { t, group } = i18n
export type Language = (typeof i18n.languages)[number]

export const TRANSLATIONS = {
  common: group(t('Save', { de: 'Speichern' })),
}

export const locale = ref<Language>('en')
export const useLang = createUseLang(i18n, locale, TRANSLATIONS)
```

```vue title="SaveButton.vue"
<script setup lang="ts">
import { locale, useLang } from '~/lang'

const text = useLang((l) => l.common)

function toggleLanguage() {
  locale.value = locale.value === 'en' ? 'de' : 'en'
}
</script>

<template>
  <button>{{ text.Save }}</button>
  <button @click="toggleLanguage">Switch language</button>
</template>
```

## `createUseLang(i18n, currentLang, translations)`

- `i18n`: the result of `createI18n()`.
- `currentLang`: a ref or getter (`MaybeRefOrGetter`) with the current language. Must be typed as one of the configured languages. Use any source: a `ref`, a Pinia store getter, `useStorage`, ...
- `translations`: the translation tree, or any subtree of it.

Returns `useLang`:

```ts
useLang() // ComputedRef of the whole tree
useLang((l) => l.common) // ComputedRef of one subtree
```

The scope function runs inside the computed, so it may depend on reactive state. The computed recalculates only when `currentLang` (or state read in the scope) changes, and the picked objects are cached per language.

`useLang` does not need a component instance. You can call it in stores and plain modules.

## Server-side rendering

A module-level `ref` is shared between all requests on the server. In SSR apps keep the language in per-request state and pass that ref, or a getter for it, as `currentLang`.
