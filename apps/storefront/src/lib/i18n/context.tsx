'use client';

import { type Translator, createTranslator } from '@ecom/i18n';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

type Ctx = { readonly t: Translator };

const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({
  initialLocale,
  children,
}: {
  readonly initialLocale: string;
  readonly children: ReactNode;
}) {
  const value = useMemo(() => ({ t: createTranslator(initialLocale) }), [initialLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslator(): Translator {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useTranslator must be used within an I18nProvider');
  }
  return ctx.t;
}
