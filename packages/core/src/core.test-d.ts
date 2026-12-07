import type { CheckedBase, CheckedName, CheckedOthers, GroupCheck, I18n, PickedLang } from './core'
import { describe, expectTypeOf, test } from 'vitest'

import { createI18n } from './core'

const i18n = createI18n({
  languages: ['en', 'de', 'fr'],
  base: 'en',
  parameter: (defineParam) => ({
    date: defineParam<Date, 'short' | 'long'>((lang, value, style) => {
      expectTypeOf(lang).toEqualTypeOf<'en' | 'de' | 'fr'>()
      return new Intl.DateTimeFormat(lang, { dateStyle: style }).format(value)
    }),
    count: defineParam<number>((lang, value) => new Intl.NumberFormat(lang).format(value)),
    wrap: defineParam<string, string>((_, value, around) => `${around}${value}${around}`),
  }),
})
const { t, p, group, pickLang } = i18n

describe('t()', () => {
  test('requires every non-base language', () => {
    t('Save', { de: 'Speichern', fr: 'Enregistrer' })
    // @ts-expect-error fr missing
    t('Save', { de: 'Speichern' })
    // @ts-expect-error base language must not be repeated
    t('Save', { en: 'Save', de: 'Speichern', fr: 'Enregistrer' })
    // @ts-expect-error unknown language
    t('Save', { de: 'Speichern', fr: 'Enregistrer', es: 'Guardar' })
  })

  test('keeps literal texts', () => {
    expectTypeOf(t('Save', { de: 'Speichern', fr: 'Enregistrer' })).toEqualTypeOf<{
      $$t: 1
      en: 'Save'
      de: 'Speichern'
      fr: 'Enregistrer'
    }>()
  })

  test('keyed form puts the text under its key', () => {
    expectTypeOf(t({ cancel: 'Cancel' }, { de: 'Abbrechen', fr: 'Annuler' })).toEqualTypeOf<{
      cancel: {
        $$t: 1
        en: 'Cancel'
        de: 'Abbrechen'
        fr: 'Annuler'
      }
    }>()
    // @ts-expect-error two keys
    t({ save: 'Save', other: 'Other' }, { de: 'Speichern', fr: 'Enregistrer' })
    // @ts-expect-error no key
    t({}, { de: 'Speichern', fr: 'Enregistrer' })
    // @ts-expect-error parameters must match in the keyed form too
    t({ discard: 'Discard {{n}}' }, { de: 'Verwerfen', fr: '{{n}}' })
    // @ts-expect-error fr missing
    t({ cancel: 'Cancel' }, { de: 'Abbrechen' })
  })

  test('rejects functions', () => {
    // @ts-expect-error texts are strings, not callbacks
    t((p: { max: number }) => `Max ${p.max}`, { de: 'Max', fr: 'Max' })
  })
})

describe('parameters', () => {
  test('p() gives the placeholder as a literal type', () => {
    expectTypeOf(p('createdAt').date('short')).toEqualTypeOf<'{{createdAt:date:"short"}}'>()
    expectTypeOf(p('n').count()).toEqualTypeOf<'{{n:count}}'>()
    // @ts-expect-error argument not allowed by defineParam
    p('createdAt').date('full')
    // @ts-expect-error count takes no argument
    p('n').count('x')
    // @ts-expect-error unknown parameter type
    p('n').time()
  })

  test('string arguments are escaped like JSON.stringify, plus }', () => {
    expectTypeOf(p('x').wrap('a"b\\c}}')).toEqualTypeOf<'{{x:wrap:"a\\"b\\\\c\\u007d\\u007d"}}'>()
    expectTypeOf(p('x').wrap('line\nbreak')).toEqualTypeOf<'{{x:wrap:"line\\nbreak"}}'>()
  })

  test('parameter names must not break the placeholder', () => {
    // @ts-expect-error colon in name
    p('a:b')
    // @ts-expect-error brace in name
    p('a}')
  })

  test('template literals keep the placeholder in the key', () => {
    expectTypeOf(
      t(`Created on ${p('createdAt').date('short')}`, {
        de: `Am ${p('createdAt').date('long')} erstellt`,
        fr: `Créé le ${p('createdAt').date('short')}`,
      }).en,
    ).toEqualTypeOf<'Created on {{createdAt:date:"short"}}'>()
  })

  test('every language needs the same parameters with the same types', () => {
    t('{{a}} and {{b:count}}', { de: '{{b:count}} und {{a}}', fr: '{{a}} et {{b:count}}' })
    // @ts-expect-error parameter missing
    t('{{a}} and {{b}}', { de: '{{a}}', fr: '{{a}} et {{b}}' })
    // @ts-expect-error unknown parameter
    t('{{a}}', { de: '{{a}} {{c}}', fr: '{{a}}' })
    // @ts-expect-error parameter type differs
    t('{{n:count}}', { de: '{{n}}', fr: '{{n:count}}' })
    // @ts-expect-error no parameters in the base text
    t('Save', { de: '{{x}}', fr: 'Enregistrer' })
  })

  test('placeholders that only look like the base placeholders are an error', () => {
    t('{{a}} or {{a}}', { de: '{{a}}', fr: '{{a}} ou {{a}}' })
    t('{{a}} {b}', { de: '{b} {{a}}', fr: '{{a}}' })
    // @ts-expect-error parses as {{{a}}
    t('{{a}}', { de: '{{{a}}', fr: '{{a}}' })
    // @ts-expect-error unknown parameter next to a repeated one
    t('{{a}} or {{a}}', { de: '{{a}} {{b}}', fr: '{{a}}' })
    // @ts-expect-error parameter {{b}} missing
    t('{{a{{b}} {{b}}', { de: '{{a{{b}}', fr: '{{a{{b}}' })
  })

  test('mistakes resolve to readable messages instead of never', () => {
    type Defs = typeof i18n.params
    expectTypeOf<CheckedOthers<'Discard {{amount}}', { de: '{{amout}}' }, 'de'>>().toEqualTypeOf<{
      de:
        | 'Missing parameter {{amount}} from the base text'
        | 'Unknown parameter {{amout}}: the base text has no such parameter'
    }>()
    expectTypeOf<CheckedOthers<'On {{d:date:"short"}}', { de: 'Am {{d}}' }, 'de'>>().toEqualTypeOf<{
      de: "Parameter {{d}} must have the type 'date', like in the base text"
    }>()
    expectTypeOf<CheckedOthers<'{{a}}', { de: '{{a}}' }, 'de'>>().toEqualTypeOf<{ de: string }>()
    expectTypeOf<
      CheckedBase<'On {{d:dte}}', Defs>
    >().toEqualTypeOf<"Unknown parameter type 'dte'. Define it in createI18n({ parameter })">()
    expectTypeOf<CheckedName<'a:b'>>().toEqualTypeOf<'Parameter names must not contain : { }'>()
  })

  test('wide and union texts are checked per language', () => {
    const wide: string = 'Hallo'
    const either = Math.random() > 0.5 ? 'Hallo {{a}} {{b}}' : 'Hallo {{a}}'
    // @ts-expect-error fr has a parameter, although de is a plain string
    t('Hi', { de: wide, fr: '{{x}}' })
    // @ts-expect-error one member of the union has an unknown parameter
    t('Hi {{a}}', { de: either, fr: 'Salut {{a}}' })
  })

  test('unknown parameter types are an error', () => {
    // @ts-expect-error time is not defined
    t('At {{d:time}}', { de: 'Um {{d:time}}', fr: 'À {{d:time}}' })
    // @ts-expect-error time is not defined, in the keyed form too
    t({ at: 'At {{d:time}}' }, { de: 'Um {{d:time}}', fr: 'À {{d:time}}' })
  })
})

describe('group()', () => {
  test('keys by base text or nested key', () => {
    const g = group(
      t('Save', { de: 'Speichern', fr: 'Enregistrer' }),
      t({ cancel: 'Cancel' }, { de: 'Abbrechen', fr: 'Annuler' }),
      { other: t('Other', { de: 'Andere', fr: 'Autre' }) },
      { nested: group(t('Delete', { de: 'Löschen', fr: 'Supprimer' })) },
    )
    expectTypeOf<keyof typeof g>().toEqualTypeOf<'Save' | 'cancel' | 'other' | 'nested'>()
    expectTypeOf(g.Save).toEqualTypeOf<{
      $$t: 1
      de: 'Speichern'
      fr: 'Enregistrer'
    }>()
    expectTypeOf<keyof typeof g.nested>().toEqualTypeOf<'Delete'>()
  })

  test('reports invalid arguments', () => {
    const save = t('Save', { de: 'Speichern', fr: 'Enregistrer' })
    group(save, { nested: {} })

    // @ts-expect-error nested object with two keys
    group(save, { a: {}, b: {} })
    // @ts-expect-error empty nested object
    group(save, {})
    // @ts-expect-error duplicate text
    group(save, save)
    // @ts-expect-error nested key collides with text
    group(save, { Save: {} })
  })

  test('rejects a text whose base text is a union', () => {
    const base = Math.random() > 0.5 ? 'A' : 'B'
    // @ts-expect-error the key would be one of two texts
    group(t(base, { de: 'a', fr: 'a' }))
  })

  test('rejects strings', () => {
    // @ts-expect-error raw strings are not translations
    group('Save')
  })

  test('checks large groups', () => {
    type Texts<N, Acc extends unknown[] = []> = Acc['length'] extends N
      ? Acc
      : Texts<N, [...Acc, { $$t: 1; en: `Text ${Acc['length']}`; de: 'Text' }]>
    expectTypeOf<GroupCheck<Texts<500>, 'en'>>().toEqualTypeOf<unknown>()
    expectTypeOf<
      GroupCheck<[...Texts<500>, Texts<1>[0]], 'en'>[0]
    >().toEqualTypeOf<'Duplicate key in group(): Text 0'>()
  })
})

describe('pickLang()', () => {
  const TRANSLATIONS = {
    common: group(
      t('Save', { de: 'Speichern', fr: 'Enregistrer' }),
      t(`Created on ${p('createdAt').date('short')}`, {
        de: `Am ${p('createdAt').date('short')} erstellt`,
        fr: `Créé le ${p('createdAt').date('short')}`,
      }),
      t('Discard {{amount}} items', {
        de: '{{amount}} Elemente verwerfen',
        fr: 'Supprimer {{amount}} éléments',
      }),
    ),
    page: { title: t('Welcome', { de: 'Willkommen', fr: 'Bienvenue' }) },
    keyed: group(t({ cancel: 'Cancel' }, { de: 'Abbrechen', fr: 'Annuler' })),
  }
  const lang = pickLang(TRANSLATIONS, 'de')

  test('keyed texts show the base text, not the key', () => {
    expectTypeOf(lang((l) => l.keyed).cancel).toEqualTypeOf<
      '[en]: Cancel' | '[de]: Abbrechen' | '[fr]: Annuler'
    >()
  })

  test('only accepts configured languages', () => {
    // @ts-expect-error es not configured
    pickLang(TRANSLATIONS, 'es')
  })

  test('strings show all languages', () => {
    expectTypeOf(lang().common.Save).toEqualTypeOf<
      '[en]: Save' | '[de]: Speichern' | '[fr]: Enregistrer'
    >()
    expectTypeOf(lang().common.Save).toExtend<string>()
  })

  test('texts with parameters are typed functions under the stripped key', () => {
    const common = lang((l) => l.common)
    expectTypeOf(common['Created on {{createdAt}}']).toEqualTypeOf<
      ((params: { createdAt: Date }) => string) & {
        en: 'Created on {{createdAt}}'
        de: 'Am {{createdAt}} erstellt'
        fr: 'Créé le {{createdAt}}'
      }
    >()
    expectTypeOf(common['Discard {{amount}} items']).parameters.toEqualTypeOf<
      [{ amount: string | number | bigint }]
    >()
    expectTypeOf(common['Discard {{amount}} items']).returns.toEqualTypeOf<string>()
    // @ts-expect-error wrong value type
    common['Created on {{createdAt}}']({ createdAt: 'today' })
    // @ts-expect-error the serialized key is not a key of the picked texts
    void common['Created on {{createdAt:date:"short"}}']
  })

  test('scope narrows the result', () => {
    expectTypeOf(lang((l) => l.page)).toEqualTypeOf<{
      title: '[en]: Welcome' | '[de]: Willkommen' | '[fr]: Bienvenue'
    }>()
  })

  test('scope must return a subtree, not a single text', () => {
    // @ts-expect-error a single translation is not a tree
    lang((l) => l.page.title)
  })

  test('instance is assignable to I18n', () => {
    type Defs = typeof i18n.params
    expectTypeOf(i18n).toExtend<I18n<'en' | 'de' | 'fr', 'en', Defs>>()
    expectTypeOf(lang).toEqualTypeOf<
      PickedLang<typeof TRANSLATIONS, 'en' | 'de' | 'fr', 'en', Defs>
    >()
  })
})

test('plain objects mix with groups', () => {
  const errors = group(
    t('Permission missing', { de: 'Fehlende Berechtigung', fr: 'Permission manquante' }),
    {
      toasts: {
        unexpected_error: {
          title: t('An unexpected error has occurred', {
            de: 'Ein unerwarteter Fehler ist aufgetreten',
            fr: 'Une erreur inattendue est survenue',
          }),
        },
      },
    },
  )
  const lang = pickLang({ common: { errors } }, 'de')

  expectTypeOf(lang((l) => l.common.errors.toasts.unexpected_error).title).toEqualTypeOf<
    | '[en]: An unexpected error has occurred'
    | '[de]: Ein unerwarteter Fehler ist aufgetreten'
    | '[fr]: Une erreur inattendue est survenue'
  >()
  expectTypeOf(lang().common.errors['Permission missing']).toExtend<string>()
})
