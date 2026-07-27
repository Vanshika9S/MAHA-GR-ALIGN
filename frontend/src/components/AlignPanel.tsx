import type { AlignResponse } from '../api'

interface Props {
  result: AlignResponse
  loading: boolean
}

const CONFLICT_SEVERITY_STYLES: Record<string, string> = {
  high: 'border-red-400 bg-red-50',
  medium: 'border-yellow-400 bg-yellow-50',
  low: 'border-blue-300 bg-blue-50',
}

const CONFLICT_BADGE: Record<string, string> = {
  high: 'bg-red-100 text-red-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-blue-100 text-blue-700',
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-gray-200 rounded-lg bg-white">
      <div className="px-4 py-3 border-b bg-gray-50 rounded-t-lg">
        <h3 className="font-semibold text-sm text-gray-800">{title}</h3>
      </div>
      <div className="p-4 text-sm">{children}</div>
    </div>
  )
}

export default function AlignPanel({ result, loading }: Props) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-gray-500">
        <svg className="animate-spin h-6 w-6 mr-3 text-ashoka" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
        Running alignment checks…
      </div>
    )
  }

  const { references, conflicts, glossary } = result

  return (
    <div className="space-y-5">
      {/* References */}
      <Card title={`Reference Tracking — ${references.total_gr_citations} GR citation(s) found`}>
        {references.gr_references.length === 0 && references.act_references.length === 0 ? (
          <p className="text-gray-500">No GR or Act citations found in draft text.</p>
        ) : (
          <div className="space-y-3">
            {references.gr_references.map((ref, i) => (
              <div key={i} className={`flex items-start gap-2 p-2 rounded border ${ref.found ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                <span className="text-lg">{ref.found ? '✓' : '✗'}</span>
                <div>
                  <span className="font-mono font-semibold">{ref.gr_number}</span>
                  {ref.found ? (
                    <p className="text-xs text-gray-600 mt-0.5">{ref.department} — {ref.subject}</p>
                  ) : (
                    <p className="text-xs text-red-600 mt-0.5">{ref.warning}</p>
                  )}
                </div>
              </div>
            ))}
            {references.act_references.map((ref, i) => (
              <div key={i} className="flex items-start gap-2 p-2 rounded border border-gray-200 bg-gray-50">
                <span className="text-gray-400">📋</span>
                <div>
                  <span className="font-semibold">{ref.act}</span>
                  <p className="text-xs text-gray-500">{ref.note}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Conflicts */}
      <Card title={`Cross-Department Conflict Detection — ${conflicts.corpus_size} GRs checked`}>
        <p className="text-gray-500 mb-3 text-xs">{conflicts.summary}</p>
        {conflicts.conflicts.length === 0 ? (
          <div className="flex items-center gap-2 text-green-700 bg-green-50 border border-green-300 rounded p-3">
            <span className="text-xl">✓</span>
            <span>No conflicts detected with existing GRs.</span>
          </div>
        ) : (
          <div className="space-y-3">
            {conflicts.conflicts.map((c, i) => (
              <div key={i} className={`border rounded-lg p-3 ${CONFLICT_SEVERITY_STYLES[c.severity] ?? 'border-gray-300 bg-gray-50'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${CONFLICT_BADGE[c.severity]}`}>
                    {c.severity.toUpperCase()}
                  </span>
                  <span className="font-mono text-sm font-semibold">{c.conflicting_gr}</span>
                  <span className="text-xs text-gray-500">({c.department})</span>
                  <span className="text-xs italic text-gray-500 ml-auto">{c.conflict_type}</span>
                </div>
                <p className="text-sm text-gray-800">{c.explanation}</p>
                <p className="text-xs text-gray-600 mt-1"><span className="font-semibold">Recommendation:</span> {c.recommendation}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Glossary */}
      <Card title={`Bilingual Terminology — ${glossary.terms_found} term(s) matched`}>
        <p className="text-gray-500 text-xs mb-3">{glossary.note}</p>
        {glossary.findings.length === 0 ? (
          <p className="text-gray-500">No standard legal terms detected.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {glossary.findings.map((f, i) => (
              <div key={i} className="py-2 flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-gray-800">{f.english_term}</span>
                    {f.abbreviation && (
                      <span className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded font-mono">{f.abbreviation}</span>
                    )}
                    <span className="text-xs text-gray-400">[{f.domain}]</span>
                  </div>
                  <div className="text-sm text-blue-700 mt-0.5">मराठी: {f.marathi_equivalent}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
