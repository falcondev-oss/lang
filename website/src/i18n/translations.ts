import { t } from './lang'

/** Texts of the landing page. Code samples stay in English. */
const landing = {
  title: t('Write your text once, let type check find the gaps.', {
    de: 'Schreib deinen Text einmal, die Typprüfung findet die Lücken.',
    es: 'Escribe tu texto una vez y deja que la comprobación de tipos encuentre los huecos.',
    ja: 'テキストは一度書くだけ。抜けは型チェックが見つけます。',
    pl: 'Napisz tekst raz, a sprawdzanie typów znajdzie luki.',
  }),
  lede: t(
    'Type-safe, framework-agnostic i18n. Hover any text to see all its translations. A missing language or a wrong parameter is a type error. No string paths, no compiler.',
    {
      de: 'Typsichere, framework-unabhängige i18n. Fahr über einen Text, um alle seine Übersetzungen zu sehen. Eine fehlende Sprache oder ein falscher Parameter ist ein Typfehler. Keine String-Pfade, kein Compiler.',
      es: 'i18n con tipos e independiente del framework. Pasa el ratón sobre un texto para ver todas sus traducciones. Un idioma que falta o un parámetro incorrecto es un error de tipos. Sin rutas en cadenas, sin compilador.',
      ja: '型安全でフレームワークに依存しない i18n。テキストにホバーすると、すべての翻訳が表示されます。言語の抜けやパラメーターの誤りは型エラーになります。文字列パスもコンパイラーも不要です。',
      pl: 'Typowane i18n niezależne od frameworka. Najedź na tekst, by zobaczyć wszystkie jego tłumaczenia. Brakujący język albo zły parametr to błąd typu. Bez ścieżek w stringach, bez kompilatora.',
    },
  ),
  start: t('Get started', { de: 'Loslegen', es: 'Empezar', ja: 'はじめる', pl: 'Zacznij' }),
  copy: t('Copy', { de: 'Kopieren', es: 'Copiar', ja: 'コピー', pl: 'Kopiuj' }),
  live: t('Rendered in every language', {
    de: 'In jeder Sprache gerendert',
    es: 'Renderizado en cada idioma',
    ja: '全言語でレンダリング',
    pl: 'Wyrenderowane w każdym języku',
  }),
  errors: {
    title: t('A missing translation is a type error.', {
      de: 'Eine fehlende Übersetzung ist ein Typfehler.',
      es: 'Una traducción que falta es un error de tipos.',
      ja: '翻訳の抜けは型エラー。',
      pl: 'Brakujące tłumaczenie to błąd typu.',
    }),
    body: t(
      'A missing language, a misspelled parameter, a duplicate key or a typo when reading a text: each one is a type error that says what to fix.',
      {
        de: 'Eine fehlende Sprache, ein falsch geschriebener Parameter, ein doppelter Schlüssel oder ein Tippfehler beim Lesen: jedes davon ist ein Typfehler, der sagt, was zu korrigieren ist.',
        es: 'Un idioma que falta, un parámetro mal escrito, una clave duplicada o una errata al leer un texto: cada uno es un error de tipos que dice qué corregir.',
        ja: '言語の抜け、パラメーター名の誤り、キーの重複、読み出し時のタイプミス。どれも型エラーになり、何を直すべきかを示します。',
        pl: 'Brakujący język, literówka w parametrze, zduplikowany klucz albo literówka przy odczycie: każde z nich to błąd typu, który mówi, co poprawić.',
      },
    ),
    language: t('Missing language', {
      de: 'Fehlende Sprache',
      es: 'Idioma ausente',
      ja: '言語の抜け',
      pl: 'Brakujący język',
    }),
    parameter: t('Wrong parameter', {
      de: 'Falscher Parameter',
      es: 'Parámetro incorrecto',
      ja: 'パラメーターの誤り',
      pl: 'Zły parametr',
    }),
    duplicate: t('Duplicate key', {
      de: 'Doppelter Schlüssel',
      es: 'Clave duplicada',
      ja: 'キーの重複',
      pl: 'Zduplikowany klucz',
    }),
    typo: t('Typo', { de: 'Tippfehler', es: 'Errata', ja: 'タイプミス', pl: 'Literówka' }),
  },
  params: {
    title: t('Parameters with types and formats.', {
      de: 'Parameter mit Typen und Formaten.',
      es: 'Parámetros con tipos y formatos.',
      ja: '型とフォーマットを持つパラメーター。',
      pl: 'Parametry z typami i formatami.',
    }),
    body: t(
      'Define formatters once with Intl. p() writes typed placeholders, and every language must use the same ones. A text with parameters reads as a function that takes exactly these values.',
      {
        de: 'Definiere Formatierer einmal mit Intl. p() schreibt typisierte Platzhalter, und jede Sprache muss dieselben verwenden. Ein Text mit Parametern wird zur Funktion, die genau diese Werte nimmt.',
        es: 'Define los formateadores una vez con Intl. p() escribe marcadores con tipo, y cada idioma debe usar los mismos. Un texto con parámetros se lee como una función que recibe exactamente esos valores.',
        ja: 'フォーマッターは Intl で一度だけ定義します。p() は型付きのプレースホルダーを書き、すべての言語が同じものを使う必要があります。パラメーター付きのテキストは、ちょうどその値を受け取る関数になります。',
        pl: 'Formatery definiujesz raz, z Intl. p() zapisuje typowane placeholdery, a każdy język musi używać tych samych. Tekst z parametrami czytasz jako funkcję, która przyjmuje dokładnie te wartości.',
      },
    ),
  },
  hover: {
    title: t('Hover any text to see its translations.', {
      de: 'Fahr über einen Text und sieh seine Übersetzungen.',
      es: 'Pasa el ratón sobre un texto y ve sus traducciones.',
      ja: 'テキストにホバーすると翻訳が見える。',
      pl: 'Najedź na tekst, by zobaczyć jego tłumaczenia.',
    }),
    body: t(
      'Texts keep their literal types. The editor completes the keys and shows all languages of a text where you use it.',
      {
        de: 'Texte behalten ihre Literaltypen. Der Editor vervollständigt die Schlüssel und zeigt alle Sprachen eines Textes dort, wo du ihn verwendest.',
        es: 'Los textos conservan sus tipos literales. El editor completa las claves y muestra todos los idiomas de un texto donde lo usas.',
        ja: 'テキストはリテラル型を保ちます。エディターがキーを補完し、使う場所でそのテキストの全言語を表示します。',
        pl: 'Teksty zachowują typy literałów. Edytor podpowiada klucze i pokazuje wszystkie języki tekstu tam, gdzie go używasz.',
      },
    ),
  },
  frameworks: {
    title: t('Vue, React, Swift and Kotlin.', {
      de: 'Vue, React, Swift und Kotlin.',
      es: 'Vue, React, Swift y Kotlin.',
      ja: 'Vue、React、Swift、Kotlin。',
      pl: 'Vue, React, Swift i Kotlin.',
    }),
    body: t(
      'A core without dependencies and a small adapter for Vue, React and React Native. For native iOS and Android apps, a script writes the same texts as platform resources, with typed accessors in Swift.',
      {
        de: 'Ein Kern ohne Abhängigkeiten und ein kleiner Adapter für Vue, React und React Native. Für native iOS- und Android-Apps schreibt ein Skript dieselben Texte als Plattform-Ressourcen, in Swift mit typisiertem Zugriff.',
        es: 'Un núcleo sin dependencias y un adaptador pequeño para Vue, React y React Native. Para apps nativas de iOS y Android, un script escribe los mismos textos como recursos de la plataforma, con acceso tipado en Swift.',
        ja: '依存関係のないコアと、Vue、React、React Native 用の小さなアダプター。ネイティブの iOS / Android アプリには、スクリプトが同じテキストをプラットフォームのリソースとして書き出し、Swift では型付きでアクセスできます。',
        pl: 'Rdzeń bez zależności i mały adapter dla Vue, Reacta i React Native. Dla natywnych aplikacji iOS i Android skrypt zapisuje te same teksty jako zasoby platformy, w Swifcie z typowanym dostępem.',
      },
    ),
    generated: t('generated', {
      de: 'generiert',
      es: 'generado',
      ja: '自動生成',
      pl: 'wygenerowane',
    }),
  },
  facts: {
    json: t('Plain JSON', {
      de: 'Einfaches JSON',
      es: 'JSON simple',
      ja: 'ただの JSON',
      pl: 'Zwykły JSON',
    }),
    jsonBody: t(
      'The translation tree is plain JSON. Serialize it, send it over the network or store it.',
      {
        de: 'Der Übersetzungsbaum ist einfaches JSON. Serialisiere ihn, schick ihn übers Netzwerk oder speichere ihn.',
        es: 'El árbol de traducciones es JSON simple. Serialízalo, envíalo por la red o guárdalo.',
        ja: '翻訳ツリーはただの JSON。シリアライズも、ネットワーク送信も、保存もできます。',
        pl: 'Drzewo tłumaczeń to zwykły JSON. Serializuj je, wyślij przez sieć albo zapisz.',
      },
    ),
    zod: t('Zod errors', {
      de: 'Zod-Fehler',
      es: 'Errores de Zod',
      ja: 'Zod のエラー',
      pl: 'Błędy Zod',
    }),
    zodBody: t('Validation messages in the language that is current at parse time.', {
      de: 'Validierungsmeldungen in der Sprache, die beim Parsen aktiv ist.',
      es: 'Mensajes de validación en el idioma activo al validar.',
      ja: 'パース時の言語でバリデーションメッセージを表示。',
      pl: 'Komunikaty walidacji w języku aktywnym podczas parsowania.',
    }),
    server: t('Server and emails', {
      de: 'Server und E-Mails',
      es: 'Servidor y correos',
      ja: 'サーバーとメール',
      pl: 'Serwer i e-maile',
    }),
    serverBody: t("Pass the recipient's language. The same tree works in the backend.", {
      de: 'Übergib die Sprache des Empfängers. Derselbe Baum funktioniert im Backend.',
      es: 'Pasa el idioma del destinatario. El mismo árbol funciona en el backend.',
      ja: '受信者の言語を渡すだけ。同じツリーがバックエンドでも動きます。',
      pl: 'Przekaż język odbiorcy. To samo drzewo działa w backendzie.',
    }),
    scale: t('Fast at scale', {
      de: 'Schnell bei jeder Größe',
      es: 'Rápido a gran escala',
      ja: '大規模でも高速',
      pl: 'Szybko w dużej skali',
    }),
    scaleBody: t('20,000 texts in 10 languages type-check in about 2 seconds.', {
      de: '20.000 Texte in 10 Sprachen prüft TypeScript in etwa 2 Sekunden.',
      es: '20.000 textos en 10 idiomas pasan la comprobación de tipos en unos 2 segundos.',
      ja: '10 言語・20,000 テキストの型チェックが約 2 秒。',
      pl: '20 000 tekstów w 10 językach przechodzi sprawdzanie typów w około 2 sekundy.',
    }),
  },
  closing: t('No string paths. No compiler.', {
    de: 'Keine String-Pfade. Kein Compiler.',
    es: 'Sin rutas en cadenas. Sin compilador.',
    ja: '文字列パスなし。コンパイラーなし。',
    pl: 'Bez ścieżek w stringach. Bez kompilatora.',
  }),
  guide: t('Read the guide', {
    de: 'Zur Anleitung',
    es: 'Leer la guía',
    ja: 'ガイドを読む',
    pl: 'Przeczytaj przewodnik',
  }),
  foot: t('MIT licensed. Built by falconDev.', {
    de: 'MIT-Lizenz. Gebaut von falconDev.',
    es: 'Licencia MIT. Hecho por falconDev.',
    ja: 'MIT ライセンス。falconDev 製。',
    pl: 'Licencja MIT. Stworzone przez falconDev.',
  }),
}

const sidebar = {
  start: t('Start here', {
    de: 'Los geht’s',
    es: 'Empieza aquí',
    ja: 'はじめに',
    pl: 'Zacznij tutaj',
  }),
  guide: t('Guide', { de: 'Anleitung', es: 'Guía', ja: 'ガイド', pl: 'Przewodnik' }),
  frameworks: t('Frameworks', {
    de: 'Frameworks',
    es: 'Frameworks',
    ja: 'フレームワーク',
    pl: 'Frameworki',
  }),
  reference: t('Reference', {
    de: 'Referenz',
    es: 'Referencia',
    ja: 'リファレンス',
    pl: 'Referencja',
  }),
}

export const translations = { landing, sidebar }
