import { registerMessages } from '@ecom/i18n';

import { deDE, enGB, enUS, idID, jaJP, zhCN } from '@ecom/i18n/messages';

import { defaultLocale, type Locale } from './config.js';

const CATALOGS: Readonly<Record<Locale, Parameters<typeof registerMessages>[1]>> = {
  'en-US': enUS,
  'en-GB': enGB,
  'en-AU': enUS,
  'id-ID': idID,
  'ja-JP': jaJP,
  'zh-CN': zhCN,
  'zh-TW': zhCN,
  'de-DE': deDE,
  'fr-FR': enUS,
  'es-ES': enUS,
  'it-IT': enUS,
};

let registered = false;

export function registerMessageCatalogs(): void {
  if (registered) return;
  for (const [locale, catalog] of Object.entries(CATALOGS)) {
    registerMessages(locale as Locale, catalog);
  }
  registered = true;
}

export function getInitialLocale(): Locale {
  return defaultLocale;
}
