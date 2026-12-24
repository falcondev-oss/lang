# @falcondev-oss/lang

<a href="https://npmjs.org/package/@falcondev-oss/lang-core" title="View this project on NPM"><img src="https://img.shields.io/npm/v/@falcondev-oss/lang-core.svg?label=lang-core" alt="NPM version" /></a>
<a href="https://npmjs.org/package/@falcondev-oss/lang-vue" title="View this project on NPM"><img src="https://img.shields.io/npm/v/@falcondev-oss/lang-vue.svg?label=lang-vue" alt="NPM version" /></a>
<a href="https://npmjs.org/package/@falcondev-oss/lang-react" title="View this project on NPM"><img src="https://img.shields.io/npm/v/@falcondev-oss/lang-react.svg?label=lang-react" alt="NPM version" /></a>

Type-safe, framework-agnostic i18n where you see what the user sees, right in your code.

No string paths. No compiler. Hover any text to see its translations.

A missing translation is a type error.

```ts
// lang/index.ts
import { createI18n } from '@falcondev-oss/lang-core'

const { t, p, group, pickLang } = createI18n({
  languages: ['en', 'de'],
  base: 'en',
  parameter: (defineParam) => ({
    date: defineParam<Date, 'short' | 'medium' | 'long'>((currentLang, value, arg) =>
      new Intl.DateTimeFormat(currentLang, { dateStyle: arg }).format(value),
    ),
  }),
})

const TRANSLATIONS = {
  form: group(
    t('Save', { de: 'Speichern' }),
    t('Cancel', { de: 'Abbrechen' }),
    t('Invalid date', { de: 'Ungültiges Datum' }),
    t('Discard {{amount}} items', { de: '{{amount}} Elemente verwerfen' }),
    t(`Created on ${p('createdAt').date('short')}`, {
      de: `Am ${p('createdAt').date('short')} erstellt`,
    }),
    { nested: group(t('Delete', { de: 'Löschen' })) },
    // ...
  ),
}

// Provider/Plugin
export const lang = pickLang(TRANSLATIONS, 'de')

// Component
import { lang } from './lang'
const formLang = lang((l) => l.form)

console.log(formLang['Invalid date'])
// 'Ungültiges Datum'
console.log(formLang['Created on {{createdAt}}']({ createdAt: new Date() }))
// Am 22.10.26 erstellt
```

## Packages

| Package                                         | For                                                                    |
| ----------------------------------------------- | ---------------------------------------------------------------------- |
| [`@falcondev-oss/lang-core`](packages/core)     | Defining translations; framework-agnostic usage                        |
| [`@falcondev-oss/lang-vue`](packages/vue)       | Vue: `useLang()` returns a `ComputedRef`                               |
| [`@falcondev-oss/lang-react`](packages/react)   | React and React Native: provider and hook                              |
| [`@falcondev-oss/lang-native`](packages/native) | Native iOS (Swift) and Android (Kotlin) apps: generates the text files |

Start with the [core README](packages/core/README.md).

## Development

```bash
pnpm install
pnpm test        # Vitest, including type tests (*.test-d.ts)
pnpm type-check  # tsc --build over all packages and tests
pnpm lint
pnpm build
```

## Credits

The API is based on the design by [DrJume](https://github.com/DrJume).
