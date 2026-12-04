import type {
  I18n,
  ParamDefs,
  Subtree,
  Translated,
  TranslationTree,
} from '@falcondev-oss/lang-core'
import type { ComputedRef, MaybeRefOrGetter } from 'vue'
import { computed, toValue } from 'vue'

export interface UseLang<
  T extends TranslationTree,
  L extends string,
  B extends L,
  D extends ParamDefs,
> {
  /** All translations in the current language. Updates when the language changes. */
  (): ComputedRef<Translated<T, L, B, D>>
  /** The subtree returned by `scope`, in the current language. Updates when the language changes. */
  <Scoped extends Subtree>(
    // NoInfer: else every call walks the whole tree to infer from the parameter type
    scope: (translations: NoInfer<T>) => Scoped,
  ): ComputedRef<Translated<Scoped, L, B, D>>
}

/**
 * Binds a translation tree to a reactive language. Returns `useLang()`, which gives a `ComputedRef`.
 *
 * @param i18n - The instance returned by `createI18n()` from `@falcondev-oss/lang-core`.
 * @param currentLang - A ref or getter with the current language.
 * @param translations - The translation tree.
 *
 * @example
 * const locale = ref<'en' | 'de'>('en')
 * export const useLang = createUseLang(i18n, locale, TRANSLATIONS)
 *
 * // in a component
 * const text = useLang((l) => l.common)
 * text.value.Save
 */
export function createUseLang<
  L extends string,
  B extends L,
  D extends ParamDefs,
  const T extends TranslationTree,
>(
  i18n: I18n<L, B, D>,
  currentLang: MaybeRefOrGetter<NoInfer<L>>,
  translations: T,
): UseLang<T, L, B, D> {
  return ((scope?: (translations: T) => TranslationTree) =>
    computed(() => {
      const lang = i18n.pickLang(translations, toValue(currentLang))
      return scope ? lang(scope) : lang()
    })) as UseLang<T, L, B, D>
}
