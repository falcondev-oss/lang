import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createI18n } from '@falcondev-oss/lang-core'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'

import { androidFiles } from './android'
import { iosFiles } from './ios'
import { generateNativeTexts } from './index'

const i18n = createI18n({
  languages: ['en', 'de', 'uk'],
  base: 'en',
  parameter: (defineParam) => ({
    date: defineParam<Date, 'short'>((lang, value) => value.toLocaleDateString(lang)),
    number: defineParam<number>((lang, value) => value.toLocaleString(lang)),
    plural: defineParam<number, string>((_, value, forms) => `${value} ${forms}`),
  }),
})
const { t, p, group } = i18n

/** `'one:# day|other:# days'` */
const plural = (forms: string) =>
  Object.fromEntries(forms.split('|').map((form) => form.split(':'))) as { other: string }
const params = { date: 'string', number: 'integer', plural: { plural } } as const

const same = <const T extends string>(text: T) => ({ de: text, uk: text })
const IOS = { resources: 'res', swift: 'Texts.swift' }

function ios(translations: Record<string, object>, options = {}) {
  const files = iosFiles({ i18n, translations, params }, { ...IOS, ...options })
  return {
    swift: files.get('Texts.swift')!,
    strings: (lang: string) => files.get(`res/${lang}.lproj/Localizable.strings`)!,
    dict: (lang: string) => files.get(`res/${lang}.lproj/Localizable.stringsdict`)!,
  }
}
function android(translations: Record<string, object>, folder = 'values') {
  return androidFiles({ i18n, translations, params }, { res: 'res' }).get(
    `res/${folder}/texts.xml`,
  )!
}

describe('plain texts', () => {
  const tree = {
    common: group(
      t('Save', { de: 'Speichern', uk: 'Зберегти' }),
      t({ confirmDelete: 'Delete it?' }, { de: 'Löschen?', uk: 'Видалити?' }),
    ),
  }

  test('ios', () => {
    const { swift, strings } = ios(tree)
    expect(strings('en')).toBe('"common.save" = "Save";\n"common.confirmDelete" = "Delete it?";\n')
    expect(strings('uk')).toContain('"common.save" = "Зберегти";')
    expect(swift).toContain('enum L {\n    enum common {\n        /// Save\n')
    expect(swift).toContain(
      'static var confirmDelete: String { localized("common.confirmDelete") }',
    )
  })

  test('android', () => {
    expect(android(tree)).toContain('<string name="common_save" formatted="false">"Save"</string>')
    expect(android(tree, 'values-de')).toContain(
      'name="common_confirm_delete" formatted="false">"Löschen?"',
    )
  })
})

describe('parameters', () => {
  test('keep the position of the base text in every language', () => {
    const tree = {
      a: t('{{from}} to {{to}}, 100%', {
        de: 'nach {{to}} von {{from}}, 100%',
        uk: '{{from}}{{to}}',
      }),
    }
    expect(ios(tree).strings('de')).toBe('"a" = "nach %2$@ von %1$@, 100%%";\n')
    expect(ios(tree).swift).toContain(
      'static func a(from: String, to: String) -> String { localizedFormat("a", [from, to]) }',
    )
    expect(android(tree, 'values-de')).toContain(
      '<string name="a">"nach %2$s von %1$s, 100%%"</string>',
    )
  })

  test('types', () => {
    const text = `${p('n').number()} on ${p('day').date('short')}` as const
    const tree = { a: t(text, same(text)) }
    expect(ios(tree).swift).toContain('a(n: Int, day: String)')
    expect(ios(tree).strings('en')).toBe('"a" = "%1$ld on %2$@";\n')
    expect(android(tree)).toContain('"%1$,d on %2$s"')
  })

  test('a type without native counterpart', () => {
    const tree = { a: t(p('day').date('short'), same(p('day').date('short'))) }
    expect(() => iosFiles({ i18n, translations: tree, params: {} }, IOS)).toThrow(
      "Parameter type 'date' at a is missing in `params`",
    )
  })
})

describe('plurals', () => {
  const tree = {
    left: t(`${p('days').plural('one:# day|other:# days')} left for {{name}}`, {
      de: `${p('days').plural('one:Ein Tag|other:# Tage')} für {{name}}`,
      uk: `${p('days').plural('one:# день|few:# дні|many:# днів|other:# дня')} для {{name}}`,
    }),
  }

  test('ios', () => {
    const { swift, strings, dict } = ios(tree)
    expect(strings('en')).toBe('')
    expect(dict('de')).toContain('<string>%1$#@n@</string>')
    expect(dict('de')).toContain('<key>one</key><string>Ein Tag für %2$@</string>')
    expect(dict('uk')).toContain('<key>many</key><string>%1$ld днів для %2$@</string>')
    expect(swift).toContain('static func left(days: Int, name: String)')
  })

  test('android', () => {
    expect(android(tree, 'values-uk')).toContain(
      '<plurals name="left"><item quantity="one">"%1$,d день для %2$s"</item><item quantity="few">',
    )
  })

  test('a count that is also a plain parameter stays a number', () => {
    const text = `{{n}}: ${p('n').plural('one:day|other:days')}` as const
    expect(ios({ a: t(text, same(text)) }).dict('en')).toContain('<string>%1$ld: days</string>')
  })

  test('two counts', () => {
    const text = `${p('a').plural('other:#')} ${p('b').plural('other:#')}` as const
    expect(() => android({ x: t(text, same(text)) })).toThrow('Two plurals at x')
  })

  test('without other', () => {
    const text = p('a').plural('one:#')
    expect(() => android({ x: t(text, same(text)) })).toThrow("has no form 'other'")
  })
})

test('escapes', () => {
  const text = ' "a" \\ it\'s\n<b> & 5%  @x '
  const tree = { a: t(text, same(text)) }
  expect(ios(tree).strings('en')).toBe(String.raw`"a" = " \"a\" \\ it's\n<b> & 5%  @x ";` + '\n')
  expect(android(tree)).toContain(String.raw`>" \"a\" \\ it's\n&lt;b&gt; &amp; 5%  @x "</string>`)
})

describe('names', () => {
  const text = (value: string) => t(value, same(value))

  test('keywords and digits', () => {
    const tree = { 'continue': text('a'), 'self': text('b'), '3 days': text('c') }
    const { swift } = ios(tree)
    expect(swift).toContain('static var `continue`: String')
    expect(swift).toContain('static var _self: String')
    expect(swift).toContain('static var _3Days: String')
    expect(android(tree)).toContain('name="_continue"')
    expect(android(tree)).toContain('name="_3_days"')
  })

  test('accents, apostrophes and parameters', () => {
    expect(android(group(text("Don't añadir {{n}} Äpfel")))).toContain('name="dont_anadir_apfel"')
  })

  test('two texts with the same name', () => {
    expect(() => ios({ Live: text('a'), LIVE: text('b') })).toThrow(
      "'Live' and 'LIVE' both get the name 'live'",
    )
    expect(() => android({ 'a b': text('a'), 'a': { b: text('b') } })).toThrow(
      "both get the name 'a_b'",
    )
  })

  test('a text and a group with the same name', () => {
    expect(() => ios({ save: text('a'), Save: { now: text('b') } })).toThrow(
      "'Save' is a text and a group",
    )
  })

  test('no letters', () => {
    expect(() => ios(group(text('…')))).toThrow("'…' at … has no letters for a name")
  })
})

test('language folders on Android', () => {
  const lang = createI18n({ languages: ['de', 'pt-BR', 'zh-Hans'], base: 'de' })
  const translations = { a: lang.t('Hallo', { 'pt-BR': 'Olá', 'zh-Hans': '你好' }) }
  expect([...androidFiles({ i18n: lang, translations }, { res: 'res' }).keys()]).toEqual([
    'res/values/texts.xml',
    'res/values-de/texts.xml',
    'res/values-pt-rBR/texts.xml',
    'res/values-b+zh+Hans/texts.xml',
  ])
})

describe('generateNativeTexts()', () => {
  let dir: string
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'lang-native-'))
  })
  afterEach(() => rm(dir, { recursive: true }))

  test('writes only what changed', async () => {
    const run = (de: string) =>
      generateNativeTexts({
        i18n,
        translations: { a: t('Hi', { de, uk: 'Привіт' }) },
        params,
        ios: { resources: join(dir, 'ios'), swift: join(dir, 'ios/Texts.swift') },
        android: { res: join(dir, 'res') },
      })

    expect(await run('Hallo')).toHaveLength(10)
    expect(await run('Hallo')).toEqual([])
    expect(await run('Moin')).toEqual([
      join(dir, 'ios/de.lproj/Localizable.strings'),
      join(dir, 'res/values-de/texts.xml'),
    ])
    expect(await readFile(join(dir, 'res/values-de/texts.xml'), 'utf8')).toContain('"Moin"')
  })

  test('types', () => {
    const android = { res: dir }
    const plain = createI18n({ languages: ['en'], base: 'en' })
    const check = () => [
      generateNativeTexts({ i18n: plain, translations: {}, android }),
      // @ts-expect-error `params` is required when the instance has parameter types
      generateNativeTexts({ i18n, translations: {}, android }),
      // @ts-expect-error every parameter type needs a native counterpart
      generateNativeTexts({ i18n, translations: {}, params: { date: 'string' }, android }),
    ]
    expect(check).toBeTypeOf('function')
  })
})
