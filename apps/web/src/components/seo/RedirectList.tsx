'use client'

import { useSeoStore } from './seo-store'
import { toRedirectView, searchFilter } from './seo-helpers'

export function RedirectList(): React.ReactElement {
  const { redirects, state, setState, removeRedirect } = useSeoStore()
  const filtered = state.searchTerm ? searchFilter(redirects, state.searchTerm) : redirects

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <input
          type="text"
          placeholder="Search redirects..."
          value={state.searchTerm}
          onChange={(e) => setState({ searchTerm: e.target.value })}
          className="border rounded px-3 py-2 w-64 text-sm"
          aria-label="Search redirects"
        />
        <span className="text-sm text-gray-500">{filtered.length} redirects</span>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-2 font-medium">Source</th>
              <th className="text-left px-4 py-2 font-medium">Target</th>
              <th className="text-center px-4 py-2 font-medium">Type</th>
              <th className="text-center px-4 py-2 font-medium">Hits</th>
              <th className="text-center px-4 py-2 font-medium">Status</th>
              <th className="text-right px-4 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-500">No redirects found</td></tr>
            ) : (
              filtered.map((r) => {
                const view = toRedirectView(r)
                return (
                  <tr key={r.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => setState({ selectedRedirectId: r.id })}>
                    <td className="px-4 py-3 font-mono text-sm">{r.source}</td>
                    <td className="px-4 py-3 font-mono text-sm">→ {r.target}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.type === 301 ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                        {r.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">{r.count}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block w-2 h-2 rounded-full ${r.active ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={(e) => { e.stopPropagation(); removeRedirect(r.id) }}
                        className="text-rose-600 hover:text-rose-800 text-xs font-medium"
                        aria-label="Delete redirect"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
