'use client'

import { useSeoStore } from './seo-store'
import { toAuditView, statusBadgeTone } from './seo-helpers'

export function SeoAuditPanel(): React.ReactElement {
  const { audits, state, setState } = useSeoStore()

  const selected = state.selectedAuditUrl ? audits.find(a => a.url === state.selectedAuditUrl) : null

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <input
          type="text"
          placeholder="Enter URL to audit..."
          className="border rounded px-3 py-2 w-96 text-sm"
          aria-label="URL to audit"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              const url = (e.target as HTMLInputElement).value.trim()
              if (url) {
                fetch(`/api/v1/seo/audit?url=${encodeURIComponent(url)}`)
                  .then(r => r.json())
                  .then((result) => {
                    useSeoStore.getState().addAudit(result.data)
                  })
              }
            }
          }}
        />
        <span className="text-sm text-gray-500">{audits.length} audits</span>
      </div>

      {selected ? (
        <div className="border rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">{selected.url}</h3>
            <button onClick={() => setState({ selectedAuditUrl: null })} className="text-sm text-gray-500 hover:text-gray-700" aria-label="Back to list">Back</button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold">{selected.score}</span>
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusBadgeTone(selected.score >= 90 ? 'pass' : selected.score >= 50 ? 'warn' : 'fail')}`}>
              {toAuditView(selected).grade}
            </span>
          </div>
          <div className="space-y-2">
            {selected.checks.map((check) => (
              <div key={check.name} className="flex items-start gap-3 text-sm">
                <span className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${
                  check.status === 'pass' ? 'bg-emerald-500' : check.status === 'warn' ? 'bg-amber-500' : 'bg-rose-500'
                }`} />
                <div>
                  <p className="font-medium">{check.message}</p>
                  {check.suggestion && <p className="text-gray-500 text-xs mt-0.5">{check.suggestion}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {audits.length === 0 ? (
            <p className="text-gray-500 text-sm">No audits yet. Enter a URL above to run an SEO audit.</p>
          ) : (
            audits.map((a) => (
              <button
                key={a.url}
                onClick={() => setState({ selectedAuditUrl: a.url })}
                className="w-full text-left border rounded-lg p-3 hover:bg-gray-50 transition-colors"
                aria-label={`View audit for ${a.url}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-mono">{a.url}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-500">{a.errors} errors, {a.warnings} warnings</span>
                    <span className={`text-sm font-bold ${a.score >= 90 ? 'text-emerald-600' : a.score >= 50 ? 'text-amber-600' : 'text-rose-600'}`}>
                      {a.score}
                    </span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
