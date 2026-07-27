import { useState } from 'react'
import DraftForm from './components/DraftForm'
import DraftOutput from './components/DraftOutput'
import AlignPanel from './components/AlignPanel'
import { generateDraft, alignDraft } from './api'
import type { DraftRequest, DraftResponse, AlignResponse } from './api'

type Tab = 'draft' | 'align'

export default function App() {
  const [draftLoading, setDraftLoading] = useState(false)
  const [alignLoading, setAlignLoading] = useState(false)
  const [draftResult, setDraftResult] = useState<DraftResponse | null>(null)
  const [alignResult, setAlignResult] = useState<AlignResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('draft')
  const [lastDept, setLastDept] = useState('')

  async function handleDraft(req: DraftRequest) {
    setDraftLoading(true)
    setError(null)
    setDraftResult(null)
    setAlignResult(null)
    setLastDept(req.department)
    try {
      const res = await generateDraft(req)
      setDraftResult(res)
      setActiveTab('draft')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unknown error')
    } finally {
      setDraftLoading(false)
    }
  }

  async function handleAlign() {
    if (!draftResult) return
    setAlignLoading(true)
    setError(null)
    try {
      const res = await alignDraft(draftResult.draft, lastDept, draftResult.draft_id)
      setAlignResult(res)
      setActiveTab('align')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unknown error')
    } finally {
      setAlignLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-ashoka text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-4">
          <div className="text-3xl">🏛️</div>
          <div>
            <h1 className="text-xl font-bold leading-tight">MAHA-GR-Align</h1>
            <p className="text-xs text-blue-200">Maharashtra Government Resolution Drafting & Alignment Tool</p>
          </div>
          <div className="ml-auto flex items-center gap-2 text-xs text-blue-200">
            <span className="bg-saffron text-white px-2 py-0.5 rounded font-semibold">AI-Assisted</span>
            <span>MOP-Compliant Drafting</span>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-8">
        {/* Left — form */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-base font-bold text-gray-800 mb-4 flex items-center gap-2">
              <span>📝</span> Draft New GR
            </h2>
            <DraftForm onSubmit={handleDraft} loading={draftLoading} />
          </div>

          {draftResult && (
            <button
              onClick={handleAlign}
              disabled={alignLoading}
              className="w-full bg-saffron text-white font-semibold py-2.5 rounded-lg hover:bg-orange-500 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              <span>🔍</span>
              {alignLoading ? 'Checking alignment…' : 'Run Alignment Checks'}
            </button>
          )}
        </div>

        {/* Right — results */}
        <div>
          {error && (
            <div className="mb-4 bg-red-50 border border-red-300 rounded-lg p-4 text-red-700 text-sm">
              <span className="font-semibold">Error: </span>{error}
            </div>
          )}

          {(draftResult || alignResult) && (
            <>
              {/* Tabs */}
              <div className="flex gap-1 mb-4 bg-white border border-gray-200 rounded-lg p-1 w-fit">
                <button
                  onClick={() => setActiveTab('draft')}
                  className={`px-4 py-1.5 rounded text-sm font-semibold transition-colors ${
                    activeTab === 'draft' ? 'bg-ashoka text-white' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  GR Draft
                </button>
                <button
                  onClick={() => setActiveTab('align')}
                  disabled={!alignResult && !alignLoading}
                  className={`px-4 py-1.5 rounded text-sm font-semibold transition-colors disabled:opacity-40 ${
                    activeTab === 'align' ? 'bg-saffron text-white' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  Alignment
                  {alignResult && (() => {
                    const n = alignResult.conflicts.conflicts.length + alignResult.references.unverified_grs
                    return n > 0 ? <span className="ml-1 bg-red-500 text-white rounded-full text-xs px-1.5">{n}</span> : null
                  })()}
                </button>
              </div>

              {activeTab === 'draft' && draftResult && <DraftOutput result={draftResult} />}
              {activeTab === 'align' && (alignResult || alignLoading) && (
                <AlignPanel result={alignResult!} loading={alignLoading} />
              )}
            </>
          )}

          {!draftResult && !draftLoading && (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
              <span className="text-5xl mb-3">📄</span>
              <p className="text-sm">Fill the form and generate your first GR draft</p>
            </div>
          )}

          {draftLoading && (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <svg className="animate-spin h-10 w-10 mb-4 text-ashoka" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <p className="text-sm">Drafting your Government Resolution…</p>
              <p className="text-xs text-gray-400 mt-1">Claude is generating a MOP-compliant draft</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
