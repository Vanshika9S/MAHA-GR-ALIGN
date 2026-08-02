import { useState, useEffect } from 'react'
import type { AlignResponse, ValidationIssue, GlossaryTerm, AuditEntry } from '../api'
import { fetchAudit } from '../api'

type Tab = 'template' | 'references' | 'conflicts' | 'glossary' | 'audit'

interface TemplateData {
  valid: boolean
  score: number
  issues: ValidationIssue[]
}

interface Props {
  activeTab: Tab
  setActiveTab: (t: Tab) => void
  templateData: TemplateData | null
  alignData: AlignResponse | null
  analyzeLoading: boolean
  aiLoading: boolean
  deptGlossary: GlossaryTerm[]
  department: string
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'template', label: 'Template' },
  { id: 'references', label: 'References' },
  { id: 'conflicts', label: 'Conflicts' },
  { id: 'glossary', label: 'Glossary' },
  { id: 'audit', label: 'Audit' },
]

const MOP_SECTIONS = [
  { id: 'header', label: 'Header Block' },
  { id: 'preamble', label: 'Preamble / Background' },
  { id: 'references', label: 'References' },
  { id: 'resolution_text', label: 'Government Resolution' },
  { id: 'financial_implications', label: 'Financial Implications' },
  { id: 'distribution_list', label: 'Distribution List' },
  { id: 'signature_block', label: 'Signature Block' },
]

const CONFLICT_COLORS: Record<string, string> = {
  high: 'border-red-500 bg-red-950/40',
  medium: 'border-yellow-500 bg-yellow-950/40',
  low: 'border-blue-500 bg-blue-950/40',
}

const CONFLICT_BADGE: Record<string, string> = {
  high: 'bg-red-900 text-red-300',
  medium: 'bg-yellow-900 text-yellow-300',
  low: 'bg-blue-900 text-blue-300',
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-48 text-gray-500 text-sm text-center px-4">
      <span className="text-3xl mb-3">📄</span>
      {message}
    </div>
  )
}

function TemplateTab({ data, loading }: { data: TemplateData | null; loading: boolean }) {
  if (loading) return <EmptyState message="Generating draft…" />
  if (!data) return <EmptyState message={'Click "AI Draft Assist" to generate a draft and check MOP compliance.'} />

  const issueMap: Record<string, ValidationIssue[]> = {}
  data.issues.forEach(i => {
    if (!issueMap[i.section]) issueMap[i.section] = []
    issueMap[i.section].push(i)
  })
  const severityRank = { error: 0, warning: 1, info: 2 }
  Object.values(issueMap).forEach(list =>
    list.sort((a, b) => severityRank[a.severity] - severityRank[b.severity])
  )

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 p-3 rounded-lg bg-[#161b22] border border-[#30363d]">
        <div className={`text-2xl font-bold ${data.score >= 85 ? 'text-green-400' : data.score >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
          {data.score}
        </div>
        <div>
          <div className="text-xs text-gray-400 uppercase tracking-wide">MOP Score</div>
          <div className={`text-sm font-semibold ${data.valid ? 'text-green-400' : 'text-red-400'}`}>
            {data.valid ? 'Compliant' : 'Not Compliant'}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        {MOP_SECTIONS.map(sec => {
          const sectionIssues = (issueMap[sec.id] || []).filter(i => i.severity !== 'info')
          const worstSeverity = sectionIssues[0]?.severity
          const isError = worstSeverity === 'error'
          const isWarning = worstSeverity === 'warning'
          return (
            <div key={sec.id} className="flex items-start gap-2 p-2.5 rounded-lg bg-[#161b22] border border-[#30363d]">
              <span className={`mt-0.5 text-base ${isError ? 'text-red-400' : isWarning ? 'text-yellow-400' : 'text-green-400'}`}>
                {isError ? '✗' : isWarning ? '⚠' : '✓'}
              </span>
              <div className="min-w-0">
                <div className="text-sm text-gray-200">{sec.label}</div>
                {sectionIssues.map((issue, idx) => (
                  <div key={idx} className={`text-xs mt-0.5 ${issue.severity === 'error' ? 'text-red-400' : 'text-yellow-400'}`}>
                    {issue.message}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ReferencesTab({ data, loading }: { data: AlignResponse | null; loading: boolean }) {
  if (loading) return <EmptyState message="Analyzing references…" />
  if (!data) return <EmptyState message={'Click "Analyze Draft" to extract and validate references.'} />

  const { references } = data
  return (
    <div className="space-y-3">
      <div className="text-xs text-gray-400 border border-[#30363d] rounded px-3 py-2 bg-[#161b22]">
        {references.total_gr_citations} GR citation(s) found · {references.unverified_grs} unverified
      </div>

      {references.gr_references.length === 0 &&
       references.act_references.length === 0 &&
       (references.circular_references?.length ?? 0) === 0 &&
       (references.court_references?.length ?? 0) === 0 ? (
        <p className="text-sm text-gray-500">No GR, Act, circular, or court-order citations found in draft text.</p>
      ) : (
        <div className="space-y-2">
          {references.gr_references.map((ref, i) => (
            <div key={i} className={`p-2.5 rounded-lg border ${ref.found ? 'border-green-800 bg-green-950/30' : 'border-red-800 bg-red-950/30'}`}>
              <div className="flex items-center gap-2">
                <span className={ref.found ? 'text-green-400' : 'text-red-400'}>{ref.found ? '✓' : '✗'}</span>
                <span className="font-mono text-sm text-gray-200">{ref.gr_number}</span>
              </div>
              {ref.found
                ? <p className="text-xs text-gray-400 mt-1 ml-5">{ref.department} — {ref.subject}</p>
                : <p className="text-xs text-red-400 mt-1 ml-5">{ref.warning}</p>
              }
            </div>
          ))}
          {references.act_references.map((ref, i) => (
            <div key={i} className="p-2.5 rounded-lg border border-[#30363d] bg-[#161b22]">
              <div className="text-sm text-gray-200">📋 {ref.act}</div>
              <div className="text-xs text-gray-500 mt-0.5">{ref.note}</div>
            </div>
          ))}
          {(references.circular_references ?? []).map((ref, i) => (
            <div key={i} className="p-2.5 rounded-lg border border-[#30363d] bg-[#161b22]">
              <div className="text-sm text-gray-200">🗒️ {ref.circular}</div>
              <div className="text-xs text-gray-500 mt-0.5">{ref.note}</div>
            </div>
          ))}
          {(references.court_references ?? []).map((ref, i) => (
            <div key={i} className="p-2.5 rounded-lg border border-[#30363d] bg-[#161b22]">
              <div className="text-sm text-gray-200">⚖️ {ref.court_order}</div>
              <div className="text-xs text-gray-500 mt-0.5">{ref.note}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ConflictsTab({ data, loading }: { data: AlignResponse | null; loading: boolean }) {
  if (loading) return <EmptyState message="Detecting conflicts…" />
  if (!data) return <EmptyState message={'Click "Analyze Draft" to check for cross-department conflicts.'} />

  const { conflicts } = data
  return (
    <div className="space-y-3">
      <div className="text-xs text-gray-400 border border-[#30363d] rounded px-3 py-2 bg-[#161b22]">
        {conflicts.summary}
      </div>
      {conflicts.conflicts.length === 0 ? (
        <div className="flex items-center gap-2 p-3 rounded-lg border border-green-800 bg-green-950/30 text-green-400 text-sm">
          <span>✓</span> No conflicts detected with existing GRs.
        </div>
      ) : (
        <div className="space-y-2">
          {conflicts.conflicts.map((c, i) => (
            <div key={i} className={`p-3 rounded-lg border ${CONFLICT_COLORS[c.severity] ?? 'border-[#30363d] bg-[#161b22]'}`}>
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${CONFLICT_BADGE[c.severity]}`}>
                  {c.severity.toUpperCase()}
                </span>
                <span className="font-mono text-sm text-gray-200">{c.conflicting_gr}</span>
                <span className="text-xs text-gray-400">({c.department})</span>
                {c.similarity_score != null && (
                  <span className="ml-auto text-xs font-semibold text-gray-300">
                    {c.similarity_score}% match
                  </span>
                )}
              </div>
              {c.similarity_score != null && (
                <div className="mb-2">
                  <div className="h-1.5 rounded-full bg-[#30363d] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${c.severity === 'high' ? 'bg-red-500' : c.severity === 'medium' ? 'bg-yellow-500' : 'bg-blue-500'}`}
                      style={{ width: `${c.similarity_score}%` }}
                    />
                  </div>
                </div>
              )}
              <p className="text-sm text-gray-300">{c.explanation}</p>
              {c.rule_triggered && (
                <p className="text-xs text-gray-500 mt-1">
                  <span className="font-semibold text-gray-400">Rule: </span>{c.rule_triggered}
                </p>
              )}
              <p className="text-xs text-gray-400 mt-1">
                <span className="font-semibold text-gray-300">Fix: </span>{c.recommendation}
              </p>
              {c.source_url && (
                <a
                  href={c.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-blue-400 hover:underline mt-1 inline-block"
                >
                  View source GR ↗
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TermCard({ english, marathi, abbreviation, domain, highlight }: {
  english: string; marathi: string; abbreviation?: string; domain?: string; highlight?: boolean
}) {
  return (
    <div className={`p-2.5 rounded-lg border bg-[#161b22] ${highlight ? 'border-orange-700' : 'border-[#30363d]'}`}>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-sm font-semibold text-gray-200">{english}</span>
        {abbreviation && (
          <span className="text-xs bg-[#21262d] text-gray-400 px-1.5 py-0.5 rounded font-mono">{abbreviation}</span>
        )}
        {domain && <span className="text-xs text-gray-500 ml-auto">[{domain}]</span>}
      </div>
      <div className="text-sm text-blue-400 mt-1">मराठी: {marathi}</div>
    </div>
  )
}

function GlossaryTab({
  data, loading, deptGlossary, department
}: {
  data: AlignResponse | null
  loading: boolean
  deptGlossary: GlossaryTerm[]
  department: string
}) {
  const analysisFindings = data?.glossary?.findings ?? []
  const analysisTermKeys = new Set(analysisFindings.map(f => f.english_term.toLowerCase()))
  const mismatches = data?.glossary?.mismatches ?? []

  return (
    <div className="space-y-4">
      {/* Terminology mismatches — FR-8/FR-9 — moved to the very top: this is
          actionable feedback the user needs to see first, not buried below
          a 50-term reference list they have to scroll past. */}
      {loading && (
        <div className="text-xs text-gray-500 text-center py-4">Checking terminology in draft…</div>
      )}
      {!loading && mismatches.length > 0 && (
        <div>
          <div className="text-xs font-semibold text-red-400 uppercase tracking-widest mb-2">
            Non-Standard Terminology ({mismatches.length})
          </div>
          <div className="space-y-1.5">
            {mismatches.map((m, i) => (
              <div key={i} className="rounded-lg border border-red-700 bg-[#161b22] p-2.5">
                <div className="text-sm">
                  <span className="text-red-300 line-through">{m.found}</span>
                  {' → '}
                  <span className="text-green-400 font-semibold">{m.expected}</span>
                </div>
                {m.marathi_equivalent && (
                  <div className="text-sm text-blue-400 mt-1">मराठी: {m.marathi_equivalent}</div>
                )}
                <div className="mt-1.5 text-xs text-red-300 bg-red-950/30 rounded px-2 py-1">
                  ✦ {m.reason}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && analysisFindings.length > 0 && (
        <div>
          <div className="text-xs font-semibold text-orange-400 uppercase tracking-widest mb-2">
            Found in Draft ({analysisFindings.length})
          </div>
          <div className="space-y-1.5">
            {analysisFindings.map((f, i) => (
              <div key={i} className="rounded-lg border border-orange-700 bg-[#161b22] p-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-gray-200">{f.english_term}</span>
                  {f.abbreviation && (
                    <span className="text-xs bg-[#21262d] text-gray-400 px-1.5 py-0.5 rounded font-mono">{f.abbreviation}</span>
                  )}
                  {f.domain && <span className="text-xs text-gray-500 ml-auto">[{f.domain}]</span>}
                </div>
                <div className="text-sm text-blue-400 mt-1">मराठी: {f.marathi_equivalent}</div>
                {f.suggestion && (
                  <div className="mt-1.5 text-xs text-orange-300 bg-orange-950/30 rounded px-2 py-1">
                    ✦ {f.suggestion}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Department glossary — always visible, moved below the actionable results */}
      <div>
        <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
          {department} Department — Standard Terms ({deptGlossary.length})
        </div>
        {deptGlossary.length === 0 ? (
          <p className="text-xs text-gray-500">No terms loaded.</p>
        ) : (() => {
          const specific = deptGlossary.filter(t => t.domain !== 'general')
          const general = deptGlossary.filter(t => t.domain === 'general')
          return (
            <div className="space-y-1.5">
              {specific.map((t, i) => (
                <TermCard key={i} english={t.english} marathi={t.marathi} abbreviation={t.abbreviation} domain={t.domain} highlight={analysisTermKeys.has(t.english.toLowerCase())} />
              ))}
              {general.length > 0 && (
                <>
                  <div className="flex items-center gap-2 py-1">
                    <div className="flex-1 border-t border-[#30363d]" />
                    <span className="text-xs text-gray-600 uppercase tracking-widest">General</span>
                    <div className="flex-1 border-t border-[#30363d]" />
                  </div>
                  {general.map((t, i) => (
                    <TermCard key={i} english={t.english} marathi={t.marathi} abbreviation={t.abbreviation} domain={t.domain} highlight={analysisTermKeys.has(t.english.toLowerCase())} />
                  ))}
                </>
              )}
            </div>
          )
        })()}
      </div>
    </div>
  )
}

function AuditTab() {
  const [entries, setEntries] = useState<AuditEntry[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    fetchAudit().then(data => { setEntries(data); setLoading(false) })
  }, [])

  if (loading) return <EmptyState message="Loading audit trail…" />
  if (entries.length === 0) return <EmptyState message="No drafts saved yet. Generate a draft to start the audit trail." />

  return (
    <div className="space-y-2">
      <div className="text-xs text-gray-500 border border-[#30363d] rounded px-3 py-2 bg-[#161b22]">
        Last {entries.length} audit event(s) — drafts, human edits, and AI suggestions — FR-15
      </div>
      {entries.map(e => (
        e.type === 'ai_suggestions' ? (
          <div key={`sugg-${e.id}`} className="p-3 rounded-lg border border-[#30363d] bg-[#161b22] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-gray-500 font-mono">#{e.id}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-900 text-blue-300 font-semibold">AI Suggestions</span>
              <span className="text-xs text-gray-500 ml-auto">{e.created_at?.slice(0, 16).replace('T', ' ')}</span>
            </div>
            <div className="text-sm text-gray-200 font-medium">
              {e.department}{e.draft_id ? ` · draft #${e.draft_id}` : ''}
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <span>{e.unverified_references ?? 0} unverified ref(s)</span>
              <span>·</span>
              <span>{e.conflicts_flagged ?? 0} conflict(s) flagged</span>
              <span>·</span>
              <span>{e.glossary_mismatches ?? 0} glossary mismatch(es)</span>
            </div>
          </div>
        ) : (
          <div key={`draft-${e.id}`} className="p-3 rounded-lg border border-[#30363d] bg-[#161b22] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-gray-500 font-mono">#{e.id}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${e.compliant ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
                {e.compliant ? 'Compliant' : 'Non-compliant'}
              </span>
              {e.source === 'human_edit' && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-purple-900 text-purple-300 font-semibold">Human Edit</span>
              )}
              <span className="text-xs text-gray-500 ml-auto">{e.created_at?.slice(0, 16).replace('T', ' ')}</span>
            </div>
            <div className="text-sm text-gray-200 font-medium truncate">{e.subject}</div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">{e.department}</span>
              <span className="text-xs text-gray-600">·</span>
              <span className="text-xs text-gray-400">MOP score: <span className="font-semibold">{e.compliance_score}</span></span>
            </div>
          </div>
        )
      ))}
    </div>
  )
}

export default function RightPanel({ activeTab, setActiveTab, templateData, alignData, analyzeLoading, aiLoading, deptGlossary, department }: Props) {
  return (
    <div className="flex flex-col h-full">
      {/* Tabs */}
      <div className="flex border-b border-[#30363d] mb-4">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-white text-white'
                : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            {tab.label}
            {tab.id === 'conflicts' && alignData && alignData.conflicts.conflicts.length > 0 && (
              <span className="ml-1.5 bg-red-700 text-white text-xs rounded-full px-1.5 py-0.5">
                {alignData.conflicts.conflicts.length}
              </span>
            )}
            {tab.id === 'references' && alignData && alignData.references.unverified_grs > 0 && (
              <span className="ml-1.5 bg-yellow-700 text-white text-xs rounded-full px-1.5 py-0.5">
                {alignData.references.unverified_grs}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'template' && <TemplateTab data={templateData} loading={aiLoading} />}
        {activeTab === 'references' && <ReferencesTab data={alignData} loading={analyzeLoading} />}
        {activeTab === 'conflicts' && <ConflictsTab data={alignData} loading={analyzeLoading} />}
        {activeTab === 'glossary' && <GlossaryTab data={alignData} loading={analyzeLoading} deptGlossary={deptGlossary} department={department} />}
        {activeTab === 'audit' && <AuditTab />}
      </div>
    </div>
  )
}