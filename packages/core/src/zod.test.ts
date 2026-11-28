import { expect, test } from 'vitest'
import { z } from 'zod'

import { createI18n } from './core'

const { t, group, pickLang } = createI18n({ languages: ['en', 'de'], base: 'en' })

const TRANSLATIONS = {
  validation: group(
    t('At most {{maximum}} characters', { de: 'Höchstens {{maximum}} Zeichen' }),
    t('Invalid email address', { de: 'Ungültige E-Mail-Adresse' }),
  ),
}

let locale: 'en' | 'de' = 'en'
const validation = () => pickLang(TRANSLATIONS, locale)((l) => l.validation)

const schema = z.object({
  name: z
    .string()
    .max(3, { error: (issue) => validation()['At most {{maximum}} characters'](issue) }),
  email: z.email({ error: () => validation()['Invalid email address'] }),
})
const messages = () =>
  schema.safeParse({ name: 'Johnny', email: 'nope' }).error?.issues.map((issue) => issue.message)

test('Zod issues fill the parameters, the language is read at parse time', () => {
  locale = 'en'
  expect(messages()).toEqual(['At most 3 characters', 'Invalid email address'])

  locale = 'de'
  expect(messages()).toEqual(['Höchstens 3 Zeichen', 'Ungültige E-Mail-Adresse'])
})
