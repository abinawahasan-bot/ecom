export interface MessageCatalog {
  readonly [key: string]: string;
}

const catalogs = new Map<string, MessageCatalog>();

export function registerMessages(locale: string, catalog: MessageCatalog): void {
  catalogs.set(locale, { ...(catalogs.get(locale) ?? {}), ...catalog });
}

export function getCatalog(locale: string): MessageCatalog {
  return catalogs.get(locale) ?? {};
}

export type Translator = {
  t: (key: string, params?: Record<string, string | number>) => string;
  locale: string;
};

export function createTranslator(locale: string): Translator {
  const catalog = getCatalog(locale);
  return {
    t: (key: string, params?: Record<string, string | number>) => {
      let message = catalog[key] ?? key;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          message = message.replace(`{${k}}`, String(v));
        }
      }
      return message;
    },
    locale,
  };
}
