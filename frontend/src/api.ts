const BASE = (import.meta.env.VITE_API_BASE_URL || '/api').trim().replace(/\/$/, '')

export interface DraftRequest {
  department: string
  subject: string
  purpose: string
  key_points: string[]
  references: string[]
}
export interface PrecedentSuggestion {
  gr_number: string
  department: string
  subject: string
  relevance_reason: string
  source_url?: string
}

export interface ValidationIssue {
  severity: 'error' | 'warning' | 'info'
  section: string
  label: string
  message: string
}

export interface DraftResponse {
  draft: Record<string, unknown>
  validation: {
    valid: boolean
    score: number
    issues: ValidationIssue[]
  }
  draft_id: number
}

export interface AlignResponse {
  references: {
    gr_references: Array<{ gr_number: string; found: boolean; subject?: string; department?: string; warning?: string }>
    act_references: Array<{ act: string; note: string }>
    circular_references: Array<{ circular: string; note: string }>
    court_references: Array<{ court_order: string; note: string }>
    total_gr_citations: number
    unverified_grs: number
  }
  conflicts: {
    conflicts: Array<{
      conflicting_gr: string
      department: string
      conflict_type: string
      severity: 'high' | 'medium' | 'low'
      similarity_score?: number
      rule_triggered?: string
      explanation: string
      recommendation: string
      source_url?: string
    }>
    corpus_size: number
    summary: string
  }
  glossary: {
    terms_found: number
    findings: Array<{
      english_term: string
      marathi_equivalent: string
      abbreviation?: string
      domain?: string
      suggestion: string
    }>
    mismatches_found: number
    mismatches: Array<{
      found: string
      expected: string
      marathi_equivalent?: string | null
      domain?: string
      reason: string
    }>
    note: string
  }
}

export async function generateDraft(req: DraftRequest): Promise<DraftResponse> {
  const res = await fetch(`${BASE}/draft`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail ?? `HTTP ${res.status}`)
  }
  return res.json()
}

export interface GlossaryTerm {
  english: string
  marathi: string
  abbreviation?: string
  domain?: string
}

export async function fetchDepartmentGlossary(department: string): Promise<GlossaryTerm[]> {
  const res = await fetch(`${BASE}/glossary?department=${encodeURIComponent(department)}`)
  if (!res.ok) return []
  const data = await res.json()
  return data.terms ?? []
}

export async function validateFreeTextDraft(draft_text: string): Promise<DraftResponse['validation']> {
  const res = await fetch(`${BASE}/validate-text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ draft_text }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail ?? `HTTP ${res.status}`)
  }
  return res.json()
}

export async function alignDraft(
  draft: Record<string, unknown>,
  department: string,
  draft_id?: number
): Promise<AlignResponse> {
  const res = await fetch(`${BASE}/align`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ draft, department, draft_id }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail ?? `HTTP ${res.status}`)
  }
  return res.json()
}

export async function translateDraft(text: string, department: string): Promise<string> {
  const res = await fetch(`${BASE}/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, department }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail ?? `HTTP ${res.status}`)
  }
  const data = await res.json()
  return data.marathi_text as string
}
export async function exportDocx(draft: Record<string, unknown>, subject: string): Promise<void> {
  const res = await fetch(`${BASE}/export/docx`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ draft, subject }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const header = (draft.header as Record<string, string> | undefined)
  a.download = `GR_${(header?.gr_number ?? 'draft').replace(/\//g, '-')}.docx`
  a.click()
  URL.revokeObjectURL(url)
}

export async function exportPdf(draft: Record<string, unknown>, subject: string): Promise<void> {
  const res = await fetch(`${BASE}/export/pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ draft, subject }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const header = (draft.header as Record<string, string> | undefined)
  a.download = `GR_${(header?.gr_number ?? 'draft').replace(/\//g, '-')}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}

export async function uploadDraft(file: File): Promise<{ text: string; filename: string }> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${BASE}/upload-draft`, { method: 'POST', body: form })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail ?? `HTTP ${res.status}`)
  }
  return res.json()
}

export interface AuditEntry {
  id: number
  type?: 'draft' | 'ai_suggestions'
  department: string
  subject: string | null
  created_at: string
  compliance_score?: number
  compliant?: boolean
  source?: 'human_edit' | 'ai_generated' | 'ai_suggestions'
  draft_id?: number
  unverified_references?: number
  conflicts_flagged?: number
  glossary_mismatches?: number
}

export async function saveHumanEdit(
  department: string, subject: string, draft_text: string,
  validation_score: number, validation_valid: boolean
): Promise<void> {
  await fetch(`${BASE}/audit/human-edit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ department, subject, draft_text, validation_score, validation_valid }),
  })
}

export async function fetchAudit(): Promise<AuditEntry[]> {
  const res = await fetch(`${BASE}/audit`)
  if (!res.ok) return []
  const data = await res.json()
  return data.entries ?? []
}

export async function suggestPrecedents(
  subject: string,
  purpose: string,
  department: string
): Promise<PrecedentSuggestion[]> {
  const res = await fetch(`${BASE}/precedents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subject, purpose, department }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail ?? `HTTP ${res.status}`)
  }
  const data = await res.json()
  return data.suggestions ?? []
}