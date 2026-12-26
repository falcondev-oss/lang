---
title: Parameters
description: 'Placeholders like {{amount}} for values, typed parameters for dates, numbers, currencies and plurals, and the checks that keep every language in sync.'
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

Languages have different plural forms: English has two, Japanese one, Polish three for whole numbers. Define a parameter type that gets the forms of a language as its argument and picks one with `Intl.PluralRules`:

```ts title="lang/setup.ts"
/** `'one:# day|other:# days'` => `{ one: '# day', other: '# days' }` */
export const pluralForms = (forms: string) =>
  Object.fromEntries(forms.split('|').map((form) => form.split(':'))) as {
    [Category in Intl.LDMLPluralRule]?: string
  } & { other: string }

export const i18n = createI18n({
  languages: ['en', 'de', 'pl'],
  base: 'en',
  parameter: (defineParam) => ({
    plural: defineParam<number, string>((lang, count, arg) => {
      const forms = pluralForms(arg)
      const form = forms[new Intl.PluralRules(lang).select(count)] ?? forms.other
      return form.replaceAll('#', new Intl.NumberFormat(lang).format(count))
    }),
  }),
})
```

Each language writes the forms it needs. A custom key keeps the forms out of the code that reads the text:

```ts
t(
  { stops: `${p('count').plural('one:# stop|other:# stops')} to go` },
  {
    de: `Noch ${p('count').plural('one:# Halt|other:# Halte')}`,
    pl: `Jeszcze ${p('count').plural('one:# przystanek|few:# przystanki|many:# przystanków|other:# przystanku')}`,
  },
)

lang((l) => l.trip).stops({ count: 5 }) // 'Jeszcze 5 przystanków'
```

The same argument becomes real plural resources in [Swift and Kotlin](/frameworks/native).
