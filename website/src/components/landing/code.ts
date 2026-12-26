/** Syntax highlighting for the code on the landing page. Runs at build time. */

export const LANGS = ['en', 'de', 'es', 'ja', 'pl'] as const
export type Language = (typeof LANGS)[number]

export const esc = (s: unknown) =>
  String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] ?? c)

// ---------- highlighter ----------
type Token = { s: number; e: number; c: string }
const RULES: [string, RegExp][] = [
  ['com', /\/\/.*/y],
  ['str', /'(?:[^'\\\n]|\\.)*'?|"[^"\n]*"?/y],
  ['tpl', /`[^`]*`?/y],
  ['tag', /<\/?[A-Za-z][\w-]*|\/?>/y],
  ['pun', /\{\{|\}\}/y],
  [
    'kw',
    /\b(?:import|from|export|const|function|return|type|await|static|enum|func|var)\b(?![:])/y,
  ],
  ['lng', /\b(?:de|es|ja|pl|en)(?=:)/y],
  ['type', /\b(?:string|number|bigint|boolean|Date)\b/y],
  ['fn', /[A-Za-z_$][\w$]*(?=\()/y],
  ['num', /\b\d+(?:\.\d+)?\b/y],
  ['id', /[A-Za-z_$][\w$]*/y],
  ['ws', /\s+/y],
  ['pun', /[^\sA-Za-z_$]/y],
]

export function tokenize(text: string): Token[] {
  const lang = /^\s*(de|es|ja|pl)\s*:/.exec(text)?.[1]
  const attr = /^\s*<script/.test(text)
  const out: Token[] = []
  let i = 0
  while (i < text.length) {
    let hit = false
    for (const [cls, re] of RULES) {
      re.lastIndex = i
      const m = re.exec(text)
      if (!m || !m[0].length) continue
      let c = cls
      if (cls === 'str') c = lang ? `str ${lang}` : attr ? 'str attr' : 'str'
      else if (cls === 'lng') c = `lng ${m[0]}`
      if (cls === 'tpl') {
        const stringClass = lang ? `str ${lang}` : 'str'
        let o = i
        for (const part of m[0].split(/(\$\{[^}]*\}?)/)) {
          if (!part) continue
          if (part.startsWith('${')) {
            out.push({ s: o, e: o + 2, c: 'interp' })
            for (const t of tokenize(part.slice(2).replace(/\}$/, '')))
              out.push({ s: o + 2 + t.s, e: o + 2 + t.e, c: t.c })
            if (part.endsWith('}'))
              out.push({ s: o + part.length - 1, e: o + part.length, c: 'interp' })
          } else out.push({ s: o, e: o + part.length, c: stringClass })
          o += part.length
        }
      } else out.push({ s: i, e: i + m[0].length, c })
      i += m[0].length
      hit = true
      break
    }
    if (!hit) {
      out.push({ s: i, e: i + 1, c: 'pun' })
      i++
    }
  }
  return out
}

/** One line as highlighted HTML, with an optional caret and an error range. */
export function paint(text: string, caret = -1, sq: [number, number] | null = null) {
  let html = ''
  for (const t of tokenize(text)) {
    const cuts = [t.s, t.e]
    if (caret > t.s && caret < t.e) cuts.push(caret)
    if (sq) for (const b of sq) if (b > t.s && b < t.e) cuts.push(b)
    cuts.sort((a, b) => a - b)
    for (let k = 0; k < cuts.length - 1; k++) {
      const a = cuts[k]!
      const b = cuts[k + 1]!
      if (a === b) continue
      if (a === caret) html += '<i class="caret"></i>'
      const cls = (
        (t.c === 'ws' ? '' : `t-${t.c}`) + (sq && a >= sq[0] && b <= sq[1] ? ' sq' : '')
      ).trim()
      html += cls ? `<span class="${cls}">${esc(text.slice(a, b))}</span>` : esc(text.slice(a, b))
    }
  }
  if (caret === text.length) html += '<i class="caret"></i>'
  // an error at the very end of a line still gets a visible mark
  if (sq && sq[0] >= text.length) html += '<span class="sq">  </span>'
  return html || ' '
}

export const ICON = {
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6"/></svg>',
  alert:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
  inbox:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6Z"/></svg>',
  wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M19 13a10 10 0 0 0-2.2-1.6M12 20h.01"/></svg>',
}
