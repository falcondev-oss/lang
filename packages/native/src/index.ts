import type { ParamDefs } from '@falcondev-oss/lang-core'
import type { AndroidOptions } from './android'
import type { AnySource, Source } from './entries'
import type { IosOptions } from './ios'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { androidFiles } from './android'
import { iosFiles } from './ios'

export type { AndroidOptions } from './android'
export type { NativeParam, NativeParams, PluralCategory, PluralForms } from './entries'
export type { IosOptions } from './ios'

export type NativeTextsOptions<L extends string, B extends L, D extends ParamDefs> = Source<
  L,
  B,
  D
> & {
  ios?: IosOptions
  android?: AndroidOptions
}

/**
 * Writes the texts of a translation tree as files for native apps: `.strings`, `.stringsdict` and
 * typed Swift accessors for iOS, string resources for Android. Files that did not change are left
 * alone, so Xcode and Gradle do not rebuild. Relative paths start at the working directory.
 *
 * @returns The paths of the files that were written.
 *
 * @example
 * await generateNativeTexts({
 *   i18n,
 *   translations: TRANSLATIONS,
 *   params: { date: 'string' },
 *   ios: { resources: 'ios/Resources', swift: 'ios/Sources/Generated/Texts.swift' },
 *   android: { res: 'android/app/src/main/res' },
 * })
 */
export async function generateNativeTexts<
  const L extends string,
  const B extends L,
  D extends ParamDefs,
>({ ios, android, ...rest }: NativeTextsOptions<L, B, D>): Promise<string[]> {
  const source = rest as unknown as AnySource
  // both first, so an error leaves no half-written state
  const files = [
    ...(ios ? iosFiles(source, ios) : []),
    ...(android ? androidFiles(source, android) : []),
  ]

  const written: string[] = []
  for (const [path, content] of files) {
    const current = await readFile(path, 'utf8').catch(() => undefined)
    if (current === content) continue
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, content)
    written.push(path)
  }
  return written
}
