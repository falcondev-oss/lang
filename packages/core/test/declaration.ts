// Compiled with declaration emit by `tsc --build`: exporting the helpers must work (TS5088 regression).
import { createI18n } from '../src/index'

export const i18n = createI18n({
  languages: ['en', 'de'],
  base: 'en',
  parameter: (defineParam) => ({
    date: defineParam<Date, 'short' | 'long'>((lang, value, style) =>
      new Intl.DateTimeFormat(lang, { dateStyle: style }).format(value),
    ),
  }),
})
export const { t, p, group, pickLang } = i18n
export const common = group(
  t('Save', { de: 'Speichern' }),
  t(`Created on ${p('createdAt').date('short')}`, {
    de: `Am ${p('createdAt').date('short')} erstellt`,
  }),
)
export const lang = pickLang({ common }, 'de')
