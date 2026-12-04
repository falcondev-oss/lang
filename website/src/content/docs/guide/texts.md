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

To use a key that differs from the base text, put the text in a plain object:

```ts
{
  cancel: t('Cancel', { de: 'Abbrechen' })
}
// key `cancel`, text 'Cancel' / 'Abbrechen'
```

Use a custom key for long texts, or when the key must stay stable while the English text changes. Inside [`group()`](/guide/groups), pass the object as one item:

```ts
group(t('Save', { de: 'Speichern' }), {
  confirmDelete: t('Do you really want to delete this entry?', {
    de: 'Möchten Sie diesen Eintrag wirklich löschen?',
  }),
})
```

## Types

The string type of a text lists all languages:

```ts
const text = lang((l) => l.common).Save
//    ^? '[en]: Save' | '[de]: Speichern'
```

This is a display aid. At runtime the value is the plain text of the current language, and it is assignable to `string`. Texts with [parameters](/guide/parameters) are functions.

To type a value as "some text of this app", use `string`.
