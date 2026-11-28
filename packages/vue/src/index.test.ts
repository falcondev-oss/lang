import { createI18n } from '@falcondev-oss/lang-core'
import { expect, expectTypeOf, test } from 'vitest'
import { ref } from 'vue'

import { createUseLang } from './index'

const i18n = createI18n({ languages: ['en', 'de'], base: 'en' })
const { t, group } = i18n

const translations = {
  common: group(t('Save', { de: 'Speichern' })),
}

test('follows the current language', () => {
  const locale = ref<'en' | 'de'>('en')
  const useLang = createUseLang(i18n, locale, translations)

  const all = useLang()
  const common = useLang((tree) => tree.common)
  expect(all.value.common.Save).toBe('Save')
  expect(common.value.Save).toBe('Save')

  locale.value = 'de'
  expect(all.value.common.Save).toBe('Speichern')
  expect(common.value.Save).toBe('Speichern')
})

test('accepts a getter', () => {
  const locale = ref<'en' | 'de'>('de')
  const useLang = createUseLang(i18n, () => locale.value, translations)
  expect(useLang().value.common.Save).toBe('Speichern')
})

test('types', () => {
  const useLang = createUseLang(i18n, ref<'en' | 'de'>('en'), translations)
  expectTypeOf(useLang((tree) => tree.common).value.Save).toEqualTypeOf<
    '[en]: Save' | '[de]: Speichern'
  >()

  // @ts-expect-error a single text is not a subtree
  useLang((tree) => tree.common.Save)

  // @ts-expect-error fr is not a configured language
  createUseLang(i18n, ref<'en' | 'fr'>('fr'), translations)
})
