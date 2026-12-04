---
title: Parameters
description: 'Placeholders like {{amount}} for values, typed parameters for dates, numbers and currencies, and the checks that keep every language in sync.'
---

## Plain parameters

Write `{{name}}` into a text for a value that is filled in later:

```ts
t('Discard {{amount}} items', { de: '{{amount}} Elemente verwerfen' })
```

- Every language must use the same parameter names. A missing or unknown name is a type error.
- The order of the parameters can differ between languages.
- A plain parameter accepts `string | number | bigint` and is written with `String(value)`.

## Reading

Texts with parameters are functions. Their key keeps only the parameter names:

```ts
const common = lang((l) => l.common)
common['Discard {{amount}} items']({ amount: 3 }) // '3 Elemente verwerfen'
common['Discard {{amount}} items']({}) // type error: amount is missing
```

## Parameter types

For values that need formatting (dates, numbers, currencies), define a parameter type in `createI18n()` and write its placeholder with `p()`:

```ts title="lang/setup.ts"
export const { t, p, group, pickLang } = createI18n({
  languages: ['en', 'de'],
  base: 'en',
  parameter: (defineParam) => ({
    // value type Date, argument 'short' | 'medium' | 'long'
    date: defineParam<Date, 'short' | 'medium' | 'long'>((lang, value, style) =>
      new Intl.DateTimeFormat(lang, { dateStyle: style }).format(value),
    ),
    // value type number, no argument
    count: defineParam<number>((lang, value) => new Intl.NumberFormat(lang).format(value)),
    // value type number, argument: the currency code
    money: defineParam<number, string>((lang, value, currency) =>
      new Intl.NumberFormat(lang, { style: 'currency', currency }).format(value),
    ),
  }),
})
```

```ts
t(`Created on ${p('createdAt').date('short')}`, {
  de: `Am ${p('createdAt').date('long')} erstellt`,
})
t(`Total: ${p('sum').money('EUR')}`, { de: `Gesamt: ${p('sum').money('EUR')}` })

lang((l) => l.orders)['Total: {{sum}}']({ sum: 1249.5 }) // 'Gesamt: 1.249,50 €'
```

- `defineParam<Value, Arg>(format)`: `format` gets the language, the value and the argument.
- `Arg` must be JSON: a string, number, boolean or `null`. Leave it out for no argument.
- `p(name)` has one method per parameter type. It returns the placeholder (`'{{createdAt:date:"short"}}'`), typed as a literal, so the template literal keeps the full key type. You can also write the placeholder by hand.
- Each language can use a different argument (`'short'` in English, `'long'` in German), but the parameter type must be the same in all languages.
- A placeholder with an unknown parameter type is a type error.
- A parameter name must not contain `:`, `{` or `}`.

The key in the tree keeps the full placeholder. `pickLang()` reduces it to the names: `'Created on {{createdAt}}'`. The value type comes from `defineParam`: `{ createdAt: Date }`.

## Plurals

A text cannot choose between forms. Write one text per form and pick it in code, for example with `Intl.PluralRules`:

```ts
const inbox = group(
  t('1 new message', { de: '1 neue Nachricht' }),
  t('{{count}} new messages', { de: '{{count}} neue Nachrichten' }),
)

const text = lang((l) => l.inbox)
const label = count === 1 ? text['1 new message'] : text['{{count}} new messages']({ count })
```
