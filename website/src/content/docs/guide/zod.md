---
title: Zod error messages
description: 'Translated Zod error messages: a text with the names of the check values as parameters, read in the language that is current at parse time.'
---

A Zod error callback gets the issue, which contains the check values (`maximum`, `minimum`, ...). Use the names of these values as parameters, and pass the issue as the parameters object:

```ts title="lang/translations.ts"
export const TRANSLATIONS = {
  validation: group(
    t('At most {{maximum}} characters', { de: 'Höchstens {{maximum}} Zeichen' }),
    t('Invalid email address', { de: 'Ungültige E-Mail-Adresse' }),
  ),
}

// getLocale() reads your language state: a variable, Zustand, a Vue ref, ...
export const validation = () => pickLang(TRANSLATIONS, getLocale())((l) => l.validation)
```

```ts title="schemas.ts"
export const signupSchema = z.object({
  name: z.string().max(50, {
    error: (issue) => validation()['At most {{maximum}} characters'](issue), // 'Höchstens 50 Zeichen'
  }),
  email: z.email({ error: () => validation()['Invalid email address'] }),
})
```

- `validation()` runs when Zod creates the message, so the message is in the language that is current at parse time. A shown error does not switch language until the field is validated again.
- `pickLang` caches per tree and language, so calling it on every message is cheap.
- A parameter name that is not in the issue is a type error at the callback.
- Zod's own default messages ("Expected string") are translated by Zod: `z.config(z.locales.de())`.

## Outside of Zod

The same pattern works anywhere outside of components, for example in a toast from an event handler:

```ts
addEventListener('offline', () => toast(pickLang(TRANSLATIONS, getLocale())().errors.offline))
```
