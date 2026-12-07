---
title: Texts
description: 'Write a text with t(): the English source text, every other language, custom keys for long texts, and the types that show all translations on hover.'
---

## `t(baseText, otherLanguages)`

```ts
t('Save', { de: 'Speichern' })
// { $$t: 1, en: 'Save', de: 'Speichern' }
```

- The first argument is the text in the base language.
- The second argument must contain **every other language, and nothing else**. A missing or unknown language is a type error. With a single language, pass `{}`.
- Every text is a string, so the result stays serializable. Values go in as [parameters](/guide/parameters).
- Texts keep their literal types, so the editor shows every translation on hover.

## Custom keys

To use a key that differs from the base text, pass a single-key object:

```ts
t({ cancel: 'Cancel' }, { de: 'Abbrechen' })
// { cancel: { $$t: 1, en: 'Cancel', de: 'Abbrechen' } }
```

Use a custom key for long texts, or when the key must stay stable while the English text changes. [`group()`](/guide/groups) puts the text under its key:

```ts
group(
  t('Save', { de: 'Speichern' }),
  t(
    { confirmDelete: 'Do you really want to delete this entry?' },
    { de: 'Möchten Sie diesen Eintrag wirklich löschen?' },
  ),
)
```

A plain object around `t()` gives the same tree: `{ cancel: t('Cancel', { de: 'Abbrechen' }) }`. The type check of the keyed form costs about twice that of a plain `t()` call, so in very large projects prefer the plain object.

## Types

The string type of a text lists all languages:

```ts
const text = lang((l) => l.common).Save
//    ^? '[en]: Save' | '[de]: Speichern'
```

This is a display aid. At runtime the value is the plain text of the current language, and it is assignable to `string`. Texts with [parameters](/guide/parameters) are functions.

To type a value as "some text of this app", use `string`.
