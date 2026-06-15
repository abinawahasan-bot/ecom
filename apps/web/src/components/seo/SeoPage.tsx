'use client'

import { useSeoStore } from './seo-store'
import { SEO_TABS, summarizeTab } from './seo-types'
import { RedirectList } from './RedirectList'
import { SeoAuditPanel } from './SeoAuditPanel'

export function SeoPage(): React.ReactElement {
  const { state, setState, audits } = useSeoStore()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">SEO Dashboard</h1>
        <span className="text-sm text-gray-500">{summarizeTab(state)}</span>
      </div>

      <div className="border-b">
        <nav className="flex gap-6">
          {SEO_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setState({ activeTab: tab.key })}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                state.activeTab === tab.key
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
              aria-label={tab.label}
              data-testid={`seo-tab-${tab.key}`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {state.activeTab === 'overview' && (
        <div className="grid grid-cols-3 gap-4">
          <div className="border rounded-lg p-4">
            <p className="text-2xl font-bold">{useSeoStore.getState().redirects.length}</p>
            <p className="text-sm text-gray-500">Total Redirects</p>
          </div>
          <div className="border rounded-lg p-4">
            <p className="text-2xl font-bold">{audits.length}</p>
            <p className="text-sm text-gray-500">Pages Audited</p>
          </div>
          <div className="border rounded-lg p-4">
            <p className="text-2xl font-bold">{audits.filter(a => a.score >= 90).length}</p>
            <p className="text-sm text-gray-500">Optimal Pages</p>
          </div>
        </div>
      )}

      {state.activeTab === 'redirects' && <RedirectList />}
      {state.activeTab === 'audit' && <SeoAuditPanel />}
      {state.activeTab === 'structured' && <StructuredDataGuide />}
    </div>
  )
}

function StructuredDataGuide(): React.ReactElement {
  const types = [
    { name: 'Product', schema: 'Product', usage: 'Product detail pages' },
    { name: 'Article', schema: 'Article', usage: 'Blog posts and news' },
    { name: 'BreadcrumbList', schema: 'BreadcrumbList', usage: 'Navigation paths' },
    { name: 'Organization', schema: 'Organization', usage: 'About page, footer' },
    { name: 'WebSite', schema: 'WebSite', usage: 'Homepage' },
    { name: 'FAQPage', schema: 'FAQPage', usage: 'FAQ pages' },
    { name: 'Review', schema: 'Review', usage: 'Product reviews' },
  ]

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">Structured data helps search engines understand your content and enables rich results.</p>
      <div className="border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-2 font-medium">Type</th>
              <th className="text-left px-4 py-2 font-medium">Schema.org</th>
              <th className="text-left px-4 py-2 font-medium">Usage</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {types.map((t) => (
              <tr key={t.name}>
                <td className="px-4 py-3 font-medium">{t.name}</td>
                <td className="px-4 py-3 font-mono text-blue-600">{t.schema}</td>
                <td className="px-4 py-3 text-gray-600">{t.usage}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border rounded-lg p-4 bg-gray-50">
        <p className="text-sm font-medium mb-2">Example: Product JSON-LD</p>
        <pre className="text-xs text-gray-700 overflow-x-auto">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: 'Product Name',
          description: 'Product description',
          offers: { '@type': 'Offer', price: 29.99, priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
        }, null, 2)}</pre>
      </div>
    </div>
  )
}
