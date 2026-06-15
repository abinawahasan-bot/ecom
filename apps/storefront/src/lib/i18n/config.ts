export const supportedLocales = ['en-US', 'en-GB', 'en-AU', 'id-ID', 'ja-JP', 'zh-CN', 'zh-TW', 'de-DE', 'fr-FR', 'es-ES', 'it-IT'] as const;
export type Locale = (typeof supportedLocales)[number];

export const defaultLocale: Locale = 'en-US';

export const localePrefix = '/' as const;

export function isLocale(value: string): value is Locale {
  return (supportedLocales as ReadonlyArray<string>).includes(value);
}

export const localeToHtmlLang: Record<Locale, string> = {
  'en-US': 'en',
  'en-GB': 'en',
  'en-AU': 'en',
  'id-ID': 'id',
  'ja-JP': 'ja',
  'zh-CN': 'zh-Hans',
  'zh-TW': 'zh-Hant',
  'de-DE': 'de',
  'fr-FR': 'fr',
  'es-ES': 'es',
  'it-IT': 'it',
};
