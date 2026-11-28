export { createI18n } from './core'
export type {
  DefineParam,
  I18n,
  ParamArg,
  ParamDefs,
  ParamFormatter,
  Params,
  PickedLang,
  PlainParamValue,
  StripParams,
  Subtree,
  Translated,
  TranslationEntry,
  TranslationTree,
} from './core'
/** @internal Exported so consumers can emit declaration files for `t()`, `p()` and `group()`. */
export type {
  CheckedBase,
  CheckedName,
  CheckedOthers,
  GroupCheck,
  GroupType,
  ParamBuilder,
  TextResult,
} from './core'
