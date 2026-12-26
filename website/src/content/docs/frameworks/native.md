---
title: Swift and Kotlin
description: 'Use the same translations in native iOS and Android apps: a script writes them as Localizable.strings with typed Swift accessors, and as Android string and plural resources.'
---

```sh
npm add @falcondev-oss/lang-core
npm add -D @falcondev-oss/lang-native
```

Web, server and native apps share one translation tree. TypeScript does not run in a native app, so a script writes the tree as platform resources:

- **iOS**: `Localizable.strings`, `Localizable.stringsdict` and a Swift enum with typed accessors
- **Android**: string and plural resources (`values/texts.xml`, `values-de/texts.xml`, …)

For React Native you do not need this package, use the [React adapter](/frameworks/react).

## Usage

```ts title="scripts/native-texts.ts"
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

`pluralForms` is the helper from [Plurals](/guide/parameters#plurals). Run `node scripts/native-texts.ts` before each app build. The output can be regenerated at any time, so it does not need to be in git. Files that did not change are not written again.

### Swift

```swift
Text(L.common.save)
Text(L.common.hello(name: "Mia"))
Text(L.common.streak(days: 3))
```

List every language in `CFBundleLocalizations`. The phone picks the language.

### Kotlin

```kotlin
Text(stringResource(R.string.common_save))
Text(stringResource(R.string.common_hello, "Mia"))
Text(pluralStringResource(R.plurals.common_streak, 3, 3))
```

A plural takes the count twice: once to choose the form, once to print it.

## Parameters

TypeScript formatters do not run in a native app. `params` says what each parameter type of `createI18n({ parameter })` is instead:

| Value        | In the app                                                                                                           |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| `'string'`   | The app passes finished text. Use it for dates and format them with the platform.                                    |
| `'integer'`  | The app passes a whole number, shown with the digit grouping of the language.                                        |
| `{ plural }` | The app passes a count. The function turns the placeholder's argument into plural forms; `#` in a form is the count. |

A plain `{{name}}` is always a string. Parameters keep the order of the base text in every language.

## Names

The names come from the path in the tree: the keys of the parents plus the first eight words of the text, without placeholders. `common.Save` becomes `L.common.save` and `R.string.common_save`.

Editing a base text therefore renames it in the apps, unless it has a [custom key](/guide/texts#custom-keys): `t({ streak: '…' }, …)`.

The script stops with an error, before writing anything, if

- two texts get the same name, e.g. `Sign out` and `Sign out?` (give one its own key)
- a text has two plurals (split it)
- a plural has no `other` form
- a parameter type is missing in `params`

## Options

| Option          | Default     | Meaning                                             |
| --------------- | ----------- | --------------------------------------------------- |
| `ios.resources` |             | Folder for the `<language>.lproj` folders           |
| `ios.swift`     |             | Path of the generated Swift file                    |
| `ios.name`      | `L`         | Name of the generated enum                          |
| `ios.bundle`    | `.main`     | Bundle with the texts; `.module` in a Swift package |
| `android.res`   |             | The `res` folder of the module                      |
| `android.file`  | `texts.xml` | File name in each `values` folder                   |

`ios` and `android` are both optional. Leave one out to generate only the other.
