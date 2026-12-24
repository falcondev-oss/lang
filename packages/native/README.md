# @falcondev-oss/lang-native

Native iOS (Swift) and Android (Kotlin) output for
[`@falcondev-oss/lang-core`](https://github.com/falcondev-oss/lang/tree/main/packages/core).
Web, API and native apps share one translation tree; a script writes it as platform resources:

- **iOS**: `Localizable.strings`, `Localizable.stringsdict` and a Swift enum with typed accessors
- **Android**: string and plural resources (`values/texts.xml`, `values-de/texts.xml`, …)

Read the core README first (`node_modules/@falcondev-oss/lang-core/README.md`). It explains
`t()`, `p()`, `group()` and the types.

## Installation

```bash
npm add @falcondev-oss/lang-core
npm add -D @falcondev-oss/lang-native
```

## Usage

```ts
// lang/index.ts
import { createI18n } from '@falcondev-oss/lang-core'

/** `'one:# day|other:# days'` => `{ one: '# day', other: '# days' }` */
export const pluralForms = (forms: string) =>
  Object.fromEntries(forms.split('|').map((form) => form.split(':'))) as {
    [Category in Intl.LDMLPluralRule]?: string
  } & { other: string }

export const i18n = createI18n({
  languages: ['en', 'de'],
  base: 'en',
  parameter: (defineParam) => ({
    plural: defineParam<number, string>((lang, count, arg) => {
      const forms = pluralForms(arg)
      const form = forms[new Intl.PluralRules(lang).select(count)] ?? forms.other
      return form.replaceAll('#', new Intl.NumberFormat(lang).format(count))
    }),
  }),
})
const { t, p, group } = i18n

export const TRANSLATIONS = {
  common: group(
    t('Save', { de: 'Speichern' }),
    t('Hello {{name}}', { de: 'Hallo {{name}}' }),
    t(
      { streak: `${p('days').plural('one:# day|other:# days')} in a row` },
      { de: `${p('days').plural('one:# Tag|other:# Tage')} in Folge` },
    ),
  ),
}
```

```ts
// scripts/native-texts.ts
import { generateNativeTexts } from '@falcondev-oss/lang-native'
import { i18n, pluralForms, TRANSLATIONS } from '../lang/index.ts'

await generateNativeTexts({
  i18n,
  translations: TRANSLATIONS,
  params: { plural: { plural: pluralForms } },
  ios: { resources: 'ios/Resources', swift: 'ios/Sources/Generated/Texts.swift' },
  android: { res: 'android/app/src/main/res' },
})
```

Run `node scripts/native-texts.ts` before each app build. The output can be regenerated at any
time, so it does not need to be in git. Files that did not change are not written again.

```swift
Text(L.common.save)
Text(L.common.hello(name: "Mia"))
Text(L.common.streak(days: 3))
```

```kotlin
Text(stringResource(R.string.common_save))
Text(stringResource(R.string.common_hello, "Mia"))
Text(pluralStringResource(R.plurals.common_streak, 3, 3))
```

The phone picks the language. On iOS, list every language in `CFBundleLocalizations`.

## Parameters

TypeScript formatters do not run in a native app. `params` says what each parameter type of
`createI18n({ parameter })` is instead:

| Value        | In the app                                                                                                           |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| `'string'`   | The app passes finished text. Use it for dates and format them with the platform.                                    |
| `'integer'`  | The app passes a whole number, shown with the digit grouping of the language.                                        |
| `{ plural }` | The app passes a count. The function turns the placeholder's argument into plural forms; `#` in a form is the count. |

A plain `{{name}}` is always a string. Parameters keep the order of the base text in every language.

## Names

The names come from the path in the tree: the keys of the parents plus the first eight words of the
text, without placeholders. `common.Save` becomes `L.common.save` and `R.string.common_save`.

Editing a base text therefore renames it in the apps, unless it has its own key:
`t({ streak: '…' }, …)`.

The script stops with an error, before writing anything, if

- two texts get the same name, e.g. `Sign out` and `Sign out?` (give one its own key)
- a text has two plurals (split it)
- a plural has no `other` form
- a parameter type is missing in `params`

## Options

| Option          | Default     |                                                     |
| --------------- | ----------- | --------------------------------------------------- |
| `ios.resources` |             | Folder for the `<language>.lproj` folders           |
| `ios.swift`     |             | Path of the generated Swift file                    |
| `ios.name`      | `L`         | Name of the generated enum                          |
| `ios.bundle`    | `.main`     | Bundle with the texts; `.module` in a Swift package |
| `android.res`   |             | The `res` folder of the module                      |
| `android.file`  | `texts.xml` | File name in each `values` folder                   |

`ios` and `android` are both optional; leave one out to generate only the other.
