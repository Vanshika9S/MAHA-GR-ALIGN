import { useState, useEffect } from 'react'

import DraftWorkspace from './components/DraftWorkspace'
import RightPanel from './components/RightPanel'
import HomePage from './components/HomePage'
import { generateDraft, alignDraft, fetchDepartmentGlossary, validateFreeTextDraft, translateDraft, suggestPrecedents, exportDocx, exportPdf, uploadDraft, saveHumanEdit } from './api'
import type { DraftResponse, AlignResponse, ValidationIssue, GlossaryTerm, PrecedentSuggestion } from './api'

type Tab = 'template' | 'references' | 'conflicts' | 'glossary' | 'audit'

const DEPARTMENTS = ['Finance', 'Revenue', 'Agriculture', 'Public Works', 'Health']

interface TemplateData {
  valid: boolean
  score: number
  issues: ValidationIssue[]
}

function draftToText(draft: Record<string, unknown>): string {
  const lines: string[] = []
  const header = draft.header as Record<string, string> | undefined
  if (header) {
    lines.push(`GOVERNMENT OF MAHARASHTRA`)
    lines.push(`${header.department?.toUpperCase()}`)
    lines.push(`GR No.: ${header.gr_number}    Date: ${header.date}`)
    lines.push(`Subject: ${header.subject}`)
    lines.push('')
  }
  if (draft.preamble) {
    lines.push('PREAMBLE')
    lines.push(draft.preamble as string)
    lines.push('')
  }
  const refs = draft.references as string[] | undefined
  if (refs && refs.length > 0) {
    lines.push('REFERENCES')
    refs.forEach((r, i) => lines.push(`${i + 1}. ${r}`))
    lines.push('')
  }
  if (draft.resolution_text) {
    lines.push('GOVERNMENT RESOLUTION')
    lines.push(draft.resolution_text as string)
    lines.push('')
  }
  const fin = draft.financial_implications as Record<string, string> | undefined
  if (fin && fin.estimated_annual_cost !== 'Not applicable') {
    lines.push('FINANCIAL IMPLICATIONS')
    lines.push(`Budget Head: ${fin.budget_head}`)
    lines.push(`Estimated Cost: ${fin.estimated_annual_cost}`)
    lines.push(`Source: ${fin.source}`)
    lines.push('')
  }
  const dist = draft.distribution_list as string[] | undefined
  if (dist && dist.length > 0) {
    lines.push('DISTRIBUTION LIST')
    dist.forEach((d, i) => lines.push(`${i + 1}. ${d}`))
    lines.push('')
  }
  const sig = draft.signature_block as Record<string, string> | undefined
  if (sig) {
    lines.push('')
    lines.push(sig.signatory_name ?? '')
    lines.push(sig.designation ?? '')
    lines.push(sig.department ?? '')
  }
  return lines.join('\n')
}

export default function App() {
  const [page, setPage] = useState<'home' | 'app'>('home')
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('gr-setu-theme')
    return saved === 'light' ? 'light' : 'dark'
  })
  const [department, setDepartment] = useState('Finance')
  const [subject, setSubject] = useState('')
  const [amount, setAmount] = useState('')
  const [notes, setNotes] = useState('')
  const [draftText, setDraftText] = useState('')
  const [activeTab, setActiveTab] = useState<Tab>('template')

  const [aiLoading, setAiLoading] = useState(false)
  const [analyzeLoading, setAnalyzeLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [templateData, setTemplateData] = useState<TemplateData | null>(null)
  const [alignData, setAlignData] = useState<AlignResponse | null>(null)
  const [lastDraftRaw, setLastDraftRaw] = useState<DraftResponse | null>(null)
  const [deptGlossary, setDeptGlossary] = useState<GlossaryTerm[]>([])

  const [marathiText, setMarathiText] = useState('')
  const [translateLoading, setTranslateLoading] = useState(false)
  const [showMarathi, setShowMarathi] = useState(false)
  const [translatedFor, setTranslatedFor] = useState('')  // tracks which draftText was translated

  const [precedents, setPrecedents] = useState<PrecedentSuggestion[]>([])
  const [precedentsLoading, setPrecedentsLoading] = useState(false)
  const [originalText, setOriginalText] = useState('')
  const [uploadLoading, setUploadLoading] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
    localStorage.setItem('gr-setu-theme', theme)
  }, [theme])

  useEffect(() => {
    const dept = department.replace(' Department', '')
    fetchDepartmentGlossary(dept).then(setDeptGlossary)
  }, [department])

  function validateSubject(s: string): string | null {
    const trimmed = s.trim()
    if (!trimmed) return 'Please enter a subject.'
    if (trimmed.length < 15) return 'Subject is too short. Please provide a meaningful GR subject (e.g. "Revision of House Rent Allowance for State Employees").'
    const words = trimmed.split(/\s+/).filter(Boolean)
    if (words.length < 4) return 'Subject must be at least 4 words. A GR subject should clearly describe the policy action.'
    const uniqueChars = new Set(trimmed.toLowerCase().replace(/\s/g, '')).size
    if (uniqueChars < 5) return 'Subject appears to be random text. Please enter a valid GR subject.'
    const meaninglessPattern = /^[a-z\s]{1,10}$|^(.)\1+$/i
    if (meaninglessPattern.test(trimmed.replace(/\s/g, ''))) return 'Subject does not appear meaningful. Please describe the actual purpose of this Government Resolution.'
    return null
  }

  async function handleAiAssist() {
    const subjectError = validateSubject(subject)
    if (subjectError) {
      setError(subjectError)
      return
    }
    if (!notes.trim() && subject.split(/\s+/).length < 6) {
      setError('Please add some notes or key points to help the AI generate a meaningful draft.')
      return
    }
    setAiLoading(true)
    setError(null)
    setActiveTab('template')
    try {
      const keyPoints = notes.split('\n').map(s => s.trim()).filter(Boolean)
      const amountNote = amount ? [`Amount involved: ${amount}`] : []
      const res = await generateDraft({
        department,
        subject,
        purpose: notes || subject,
        key_points: [...keyPoints, ...amountNote].length > 0 ? [...keyPoints, ...amountNote] : [subject],
        references: [],
      })
      setOriginalText(draftText)   // save pre-AI text for FR-14 diff
      setLastDraftRaw(res)
      setDraftText(draftToText(res.draft))
      setTemplateData(res.validation)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unknown error')
    } finally {
      setAiLoading(false)
    }
  }

  async function handleTranslate() {
    if (!draftText.trim()) return
    setTranslateLoading(true)
    setError(null)
    try {
      const dept = department.replace(' Department', '')
      const marathi = await translateDraft(draftText, dept)
      setMarathiText(marathi)
      setTranslatedFor(draftText)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Translation failed')
    } finally {
      setTranslateLoading(false)
    }
  }

  async function handleSuggestPrecedents() {
    if (!subject.trim()) return
    setPrecedentsLoading(true)
    setError(null)
    try {
      const dept = department.replace(' Department', '')
      const results = await suggestPrecedents(subject, notes || subject, dept)
      setPrecedents(results)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not fetch precedents')
    } finally {
      setPrecedentsLoading(false)
    }
  }

  function handleAddPrecedentRef(grNumber: string) {
    setNotes(prev => prev + (prev ? '\n' : '') + `Reference: ${grNumber}`)
  }

  async function handleUpload(file: File) {
    setUploadLoading(true)
    setError(null)
    try {
      const { text } = await uploadDraft(file)
      setOriginalText(text)
      setDraftText(text)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setUploadLoading(false)
    }
  }

  async function handleExportDocx() {
    if (!lastDraftRaw?.draft) return
    try {
      await exportDocx(lastDraftRaw.draft, subject)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Export failed')
    }
  }

  async function handleExportPdf() {
    if (!lastDraftRaw?.draft) return
    try {
      await exportPdf(lastDraftRaw.draft, subject)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Export failed')
    }
  }

  function handleReset() {
    if (!confirm('Start over? This clears the current draft, translation, and analysis — it will not delete anything already exported or saved to the audit trail.')) return
    setSubject('')
    setAmount('')
    setNotes('')
    setDraftText('')
    setActiveTab('template')
    setTemplateData(null)
    setAlignData(null)
    setLastDraftRaw(null)
    setMarathiText('')
    setShowMarathi(false)
    setTranslatedFor('')
    setPrecedents([])
    setOriginalText('')
    setError(null)
  }

  async function handleAnalyze() {
    if (!draftText.trim()) return
    setAnalyzeLoading(true)
    setError(null)
    setActiveTab('references')
    try {
      const draft = lastDraftRaw?.draft ?? { resolution_text: draftText, preamble: draftText }
      const [alignRes, templateRes] = await Promise.all([
        alignDraft(draft, department, lastDraftRaw?.draft_id),
        validateFreeTextDraft(draftText),
      ])
      setAlignData(alignRes)
      setTemplateData(templateRes)

      // FR-15: if user manually edited the draft (differs from AI output), log it
      const aiText = lastDraftRaw ? draftToText(lastDraftRaw.draft) : ''
      if (draftText.trim() !== aiText.trim()) {
        saveHumanEdit(department, subject || 'Untitled', draftText, templateRes.score, templateRes.valid)
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unknown error')
    } finally {
      setAnalyzeLoading(false)
    }
  }

  const score = templateData?.score ?? 0
  const isCompliant = templateData?.valid ?? false

  if (page === 'home') return <HomePage onEnter={() => setPage('app')} />

  return (
    <div className="min-h-screen bg-[var(--bg-page)] flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-[var(--bg-hover)] bg-[var(--bg-page)]">
        <div className="flex items-center gap-3">
          <button onClick={() => setPage('home')} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <span className="text-xl">🏛️</span>
            <div>
              <span className="text-lg font-bold text-[var(--text-heading)]">GR-</span>
              <span className="text-lg font-bold text-orange-400">Setu</span>
            </div>
          </button>
          <span className="text-xs text-gray-500">Streamline Government Resolution processing.</span>
        </div>

        <div className="flex items-center gap-6">
          {/* Compliance Seal */}
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold border-2 ${
              isCompliant ? 'border-green-500 text-green-400' :
              score > 0 ? 'border-yellow-500 text-yellow-400' :
              'border-gray-600 text-gray-400'
            }`}>
              {score}
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase tracking-widest">Compliance Seal</div>
              <div className={`text-sm font-semibold ${isCompliant ? 'text-green-400' : score > 0 ? 'text-yellow-400' : 'text-gray-400'}`}>
                {score === 0 ? 'Not compliant' : isCompliant ? 'Compliant' : 'Needs review'}
              </div>
            </div>
          </div>

          {/* Department selector */}
          <select
            value={department}
            onChange={e => setDepartment(e.target.value)}
            className="bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-gray-400 cursor-pointer"
          >
            {DEPARTMENTS.map(d => (
              <option key={d} value={d}>{d} Department</option>
            ))}
          </select>

          {/* Theme toggle */}
          <button
            onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          {/* Reset / start over — avoids needing a full page reload */}
          <button
            onClick={handleReset}
            title="Clear the current draft and start over"
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
          >
            ↺
          </button>
        </div>
      </header>

      {/* Error banner */}
      {error && (
        <div className="mx-6 mt-3 bg-red-950/50 border border-red-800 rounded-lg px-4 py-2.5 text-red-400 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left — Draft Workspace */}
        <div className="flex-1 flex flex-col p-6 overflow-y-auto border-r border-[var(--bg-hover)]">
          <DraftWorkspace
            marathiText={marathiText}
            onTranslate={handleTranslate}
            translateLoading={translateLoading}
            showMarathi={showMarathi}
            setShowMarathi={setShowMarathi}
            translatedFor={translatedFor}
            department={department}
            subject={subject} setSubject={setSubject}
            amount={amount} setAmount={setAmount}
            notes={notes} setNotes={setNotes}
            draftText={draftText} setDraftText={setDraftText}
            onAiAssist={handleAiAssist}
            onAnalyze={handleAnalyze}
            onExportDocx={handleExportDocx}
            onExportPdf={handleExportPdf}
            onUpload={handleUpload}
            uploadLoading={uploadLoading}
            originalText={originalText}
            aiLoading={aiLoading}
            analyzeLoading={analyzeLoading}
            analyzed={alignData !== null && score >= 60}
            precedents={precedents}
            onSuggestPrecedents={handleSuggestPrecedents}
            precedentsLoading={precedentsLoading}
            onAddPrecedentRef={handleAddPrecedentRef}
          />
        </div>

        {/* Right — Panel */}
        <div className="w-[440px] flex flex-col p-6 overflow-y-auto">
          <RightPanel
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            templateData={templateData}
            alignData={alignData}
            analyzeLoading={analyzeLoading}
            aiLoading={aiLoading}
            deptGlossary={deptGlossary}
            department={department.replace(' Department', '')}
          />
        </div>
      </div>
    </div>
  )
}