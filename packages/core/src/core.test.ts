import { describe, expect, test } from 'vitest'

import { createI18n } from './core'

const { t, p, group, pickLang } = createI18n({
  languages: ['en', 'de'],
  base: 'en',
  parameter: (defineParam) => ({
    date: defineParam<Date, 'short' | 'long'>((lang, value, style) =>
      new Intl.DateTimeFormat(lang, { dateStyle: style, timeZone: 'UTC' }).format(value),
    ),
    upper: defineParam<string>((lang, value) => value.toLocaleUpperCase(lang)),
  }),
})

const TRANSLATIONS = {
  form: group(
    t('Save', { de: 'Speichern' }),
    t('Discard {{amount}} items', { de: '{{amount}} Elemente verwerfen' }),
    t(`Created on ${p('createdAt').date('short')}`, {
      de: `Am ${p('createdAt').date('long')} erstellt`,
    }),
    t({ cancel: 'Cancel' }, { de: 'Abbrechen' }),
    { other: t('Other', { de: 'Andere' }) },
    { nested: group(t('Delete', { de: 'Löschen' })) },
  ),
  page: {
    title: t('Welcome', { de: 'Willkommen' }),
  },
}

const date = new Date('2026-10-22T12:00:00Z')

test('translation files are plain JSON', () => {
  expect(JSON.parse(JSON.stringify(TRANSLATIONS))).toEqual(TRANSLATIONS)
  expect(TRANSLATIONS).toEqual({
    form: {
      'Save': { $$t: 1, de: 'Speichern' },
      'Discard {{amount}} items': { $$t: 1, de: '{{amount}} Elemente verwerfen' },
      'Created on {{createdAt:date:"short"}}': {
        $$t: 1,
        de: 'Am {{createdAt:date:"long"}} erstellt',
      },
      'cancel': { $$t: 1, en: 'Cancel', de: 'Abbrechen' },
      'other': { $$t: 1, en: 'Other', de: 'Andere' },
      'nested': { Delete: { $$t: 1, de: 'Löschen' } },
    },
    page: { title: { $$t: 1, en: 'Welcome', de: 'Willkommen' } },
  })
})

test('a translation tree read back from JSON works the same', () => {
  const fromJson = JSON.parse(JSON.stringify(TRANSLATIONS)) as typeof TRANSLATIONS
  expect(pickLang(fromJson, 'de')((l) => l.form).Save).toBe('Speichern')
})

test('p() writes placeholders', () => {
  expect(p('createdAt').date('short')).toBe('{{createdAt:date:"short"}}')
  expect(p('name').upper()).toBe('{{name:upper}}')
})

test('string arguments survive quotes and closing braces', () => {
  const { t, p, group, pickLang } = createI18n({
    languages: ['en', 'de'],
    base: 'en',
    parameter: (defineParam) => ({
      wrap: defineParam<string, string>((_, value, around) => `${around}${value}${around}`),
    }),
  })
  const arg = 'a"}}\\b\n'
  expect(p('x').wrap(arg)).toBe(String.raw`{{x:wrap:"a\"\u007d\u007d\\b\n"}}`)

  const tree = { g: group(t(`Hi ${p('x').wrap(arg)}`, { de: `Hallo ${p('x').wrap(arg)}` })) }
  expect(pickLang(tree, 'de')((l) => l.g)['Hi {{x}}']({ x: 'Ada' })).toBe(`Hallo ${arg}Ada${arg}`)
})

test('parameter texts carry the text of every language, with parameter names only', () => {
  const fn = pickLang(TRANSLATIONS, 'de')((l) => l.form)['Discard {{amount}} items']
  expect(fn.en).toBe('Discard {{amount}} items')
  expect(fn.de).toBe('{{amount}} Elemente verwerfen')
  expect(Object.keys(fn)).toEqual(['de', 'en'])
  const created = pickLang(TRANSLATIONS, 'de')((l) => l.form)['Created on {{createdAt}}']
  expect(created.de).toBe('Am {{createdAt}} erstellt')
})

test('picks texts with or without a scope', () => {
  const lang = pickLang(TRANSLATIONS, 'de')
  const form = lang((l) => l.form)

  expect(form.Save).toBe('Speichern')
  expect(form.cancel).toBe('Abbrechen')
  expect(form.nested).toEqual({ Delete: 'Löschen' })
  expect(lang().page).toEqual({ title: 'Willkommen' })
})

test('base language uses the key or the stored base text', () => {
  const lang = pickLang(TRANSLATIONS, 'en')
  expect(lang((l) => l.form).Save).toBe('Save')
  expect(lang((l) => l.form).cancel).toBe('Cancel')
  expect(lang().page.title).toBe('Welcome')
})

test('texts with parameters become functions keyed by the parameter names', () => {
  const de = pickLang(TRANSLATIONS, 'de')((l) => l.form)
  const en = pickLang(TRANSLATIONS, 'en')((l) => l.form)

  expect(de['Discard {{amount}} items']({ amount: 3 })).toBe('3 Elemente verwerfen')
  expect(en['Discard {{amount}} items']({ amount: 3 })).toBe('Discard 3 items')
  expect(en['Created on {{createdAt}}']({ createdAt: date })).toBe('Created on 10/22/26')
  expect(de['Created on {{createdAt}}']({ createdAt: date })).toBe('Am 22. Oktober 2026 erstellt')
})

test('parameter types without argument', () => {
  const lang = pickLang(
    { x: group(t(`Hi ${p('name').upper()}`, { de: `Hallo ${p('name').upper()}` })) },
    'de',
  )
  expect(lang((l) => l.x)['Hi {{name}}']({ name: 'Ada' })).toBe('Hallo ADA')
})

test('returns the same frozen object for repeated calls', () => {
  const lang = pickLang(TRANSLATIONS, 'de')
  const form = lang((l) => l.form)

  expect(lang((l) => l.form)).toBe(form)
  expect(lang().form).toBe(form)
  expect(pickLang(TRANSLATIONS, 'de')((l) => l.form)).toBe(form)
  expect(Object.isFrozen(form)).toBe(true)
  expect(pickLang(TRANSLATIONS, 'en')((l) => l.form)).not.toBe(form)
})

describe('errors', () => {
  test('unsupported language', () => {
    // @ts-expect-error not a configured language
    expect(() => pickLang(TRANSLATIONS, 'fr')).toThrow("Unsupported language: 'fr'")
  })

  test('keyed t() with more than one key', () => {
    // @ts-expect-error also a type error
    expect(() => t({ a: 'A', b: 'B' }, { de: 'A' })).toThrow(
      'The key object of t() must have exactly one key',
    )
  })

  test('parameter name that breaks the placeholder', () => {
    // @ts-expect-error also a type error
    expect(() => p('a:b')).toThrow('Parameter names must not contain : { }')
  })

  test('nested group object with more than one key', () => {
    // @ts-expect-error also a type error
    expect(() => group({ a: {}, b: {} })).toThrow(
      'Nested object in group() must have exactly one key',
    )
  })

  test('duplicate key in group', () => {
    const save = t('Save', { de: 'Speichern' })
    // @ts-expect-error also a type error
    expect(() => group(save, save)).toThrow('Duplicate key in group(): Save')
  })

  test('keys that only differ in parameter types are duplicates', () => {
    expect(() =>
      group(
        // @ts-expect-error also a type error
        t(`On ${p('d').date('short')}`, { de: `Am ${p('d').date('short')}` }),
        t(`On ${p('d').date('long')}`, { de: `Am ${p('d').date('long')}` }),
      ),
    ).toThrow('Duplicate key in group(): On {{d}}')
  })

  test('missing translation at runtime', () => {
    const broken = { x: t('Hi', {} as { de: string }) }
    expect(() => pickLang(broken, 'de')()).toThrow("Missing translation for lang 'de'")
  })

  test('non-object leaf', () => {
    const broken = { x: 'plain string' } as unknown as Record<string, object>
    expect(() => pickLang(broken, 'de')()).toThrow("Invalid translation object at key 'x'")
  })

  test('unknown parameter type at runtime', () => {
    const broken = JSON.parse('{"x":{"On {{d:time}}":{"$$t":1,"de":"Am {{d:time}}"}}}') as Record<
      string,
      object
    >
    expect(() => pickLang(broken, 'de')()).toThrow("Unknown parameter type 'time' in '{{d:time}}'")
  })

  test('missing parameter at runtime', () => {
    const fn = pickLang(TRANSLATIONS, 'en')((l) => l.form)['Discard {{amount}} items']
    expect(() => fn({} as { amount: number })).toThrow("Missing parameter 'amount'")
  })
})

test('a single language needs no second argument entries', () => {
  const single = createI18n({ languages: ['en'], base: 'en' })
  const lang = single.pickLang({ g: single.group(single.t('Hello', {})) }, 'en')
  expect(lang((l) => l.g)).toEqual({ Hello: 'Hello' })
})
