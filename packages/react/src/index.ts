import type { I18n, ParamDefs, PickedLang, TranslationTree } from '@falcondev-oss/lang-core'
import type { ReactNode } from 'react'
import { createContext, createElement, useContext } from 'react'

export type LangProviderProps<L extends string> = {
  /** The current language. Change it to re-render every `useLang()` consumer. */
  lang: L
  children?: ReactNode
}

/**
 * Binds a translation tree to a React context. Works in React DOM and React Native.
 *
 * @param i18n - The instance returned by `createI18n()` from `@falcondev-oss/lang-core`.
 * @param translations - The translation tree.
 * @returns `LangProvider`, which sets the current language, and the `useLang()` hook.
 *
 * @example
 * export const { LangProvider, useLang } = createLangContext(i18n, TRANSLATIONS)
 *
 * <LangProvider lang={locale}><App /></LangProvider>
 *
 * // in a component
 * const text = useLang((l) => l.common)
 * text.Save
 */
export function createLangContext<
  L extends string,
  B extends L,
  D extends ParamDefs,
  const T extends TranslationTree,
>(i18n: I18n<L, B, D>, translations: T) {
  const LangContext = createContext<L | undefined>(undefined)

  function LangProvider({ lang: current, children }: LangProviderProps<L>) {
    return createElement(LangContext.Provider, { value: current }, children)
  }

  const useLang = ((scope?: (translations: T) => TranslationTree) => {
    const current = useContext(LangContext)
    if (current === undefined) throw new Error('useLang() must be used inside <LangProvider>')

    const lang = i18n.pickLang(translations, current)
    return scope ? lang(scope) : lang()
  }) as PickedLang<T, L, B, D>

  return { LangProvider, useLang }
}
