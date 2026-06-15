import Link from 'next/link';

import { useTranslator } from '@/lib/i18n/context';

const FOOTER_SECTIONS = [
  {
    title: 'Shop',
    links: [
      { label: 'New Arrivals', href: '/collections/new' },
      { label: 'Best Sellers', href: '/collections/best' },
      { label: 'Sale', href: '/collections/sale' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Contact', href: '/help/contact' },
      { label: 'Shipping', href: '/help/shipping' },
      { label: 'Returns', href: '/help/returns' },
      { label: 'FAQ', href: '/help' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Sustainability', href: '/sustainability' },
      { label: 'Careers', href: '/careers' },
      { label: 'Press', href: '/press' },
    ],
  },
] as const;

export function SiteFooter(): React.ReactElement {
  const t = useTranslator();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border-subtle bg-bg-canvas mt-24">
      <div className="container-page py-16">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          <div className="col-span-2">
            <Link href="/" className="text-xl font-display font-medium tracking-tight">
              ECOM
            </Link>
            <p className="prose mt-4 text-sm">
              Refined essentials, considered design, made to last. Quality over quantity, always.
            </p>
            <form
              className="mt-8 flex gap-2 max-w-sm"
              onSubmit={(e) => e.preventDefault()}
              aria-label="Newsletter signup"
            >
              <label className="sr-only" htmlFor="footer-email">
                {t.t('account.email')}
              </label>
              <input
                id="footer-email"
                type="email"
                required
                placeholder={t.t('account.email')}
                className="input flex-1"
                autoComplete="email"
              />
              <button type="submit" className="btn-primary">
                Subscribe
              </button>
            </form>
          </div>

          {FOOTER_SECTIONS.map((section) => (
            <div key={section.title}>
              <h2 className="eyebrow mb-4">{section.title}</h2>
              <ul className="space-y-2 text-sm">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-fg-secondary hover:text-fg-primary transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-fg-tertiary">
          <p>© {year} ECOM. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/legal/privacy" className="hover:text-fg-primary">
              Privacy
            </Link>
            <Link href="/legal/terms" className="hover:text-fg-primary">
              Terms
            </Link>
            <Link href="/legal/cookies" className="hover:text-fg-primary">
              Cookies
            </Link>
            <Link href="/legal/accessibility" className="hover:text-fg-primary">
              Accessibility
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
