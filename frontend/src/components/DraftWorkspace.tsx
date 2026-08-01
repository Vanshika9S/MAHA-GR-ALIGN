import { useRef, useState } from 'react'
import type { PrecedentSuggestion } from '../api'

interface Props {
  onExportDocx: () => void
  onUpload: (file: File) => void
  uploadLoading: boolean
  originalText: string
  department: string
  subject: string
  setSubject: (v: string) => void
  amount: string
  setAmount: (v: string) => void
  notes: string
  setNotes: (v: string) => void
  draftText: string
  setDraftText: (v: string) => void
  onAiAssist: () => void
  onAnalyze: () => void
  aiLoading: boolean
  analyzeLoading: boolean
  analyzed: boolean
  marathiText: string
  onTranslate: () => void
  translateLoading: boolean
  showMarathi: boolean
  setShowMarathi: (v: boolean) => void
  translatedFor: string
  precedents: PrecedentSuggestion[]
  onSuggestPrecedents: () => void
  precedentsLoading: boolean
  onAddPrecedentRef: (grNumber: string) => void
}

function handleSavePdf(subject: string, draftText: string) {
  const win = window.open('', '_blank')
  if (!win) return
  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>${subject || 'Government Resolution'}</title>
  <style>
    body { font-family: 'Times New Roman', serif; font-size: 12pt; margin: 2.5cm 3cm 2.5cm 2.5cm; color: #000; }
    h1 { font-size: 14pt; text-align: center; margin-bottom: 4px; }
    .subtitle { text-align: center; font-size: 11pt; margin-bottom: 20px; color: #333; }
    pre { white-space: pre-wrap; font-family: inherit; font-size: 12pt; line-height: 1.7; }
    @media print { body { margin: 2cm; } }
  </style>
</head>
<body>
  <h1>GOVERNMENT OF MAHARASHTRA</h1>
  <div class="subtitle">Government Resolution</div>
  <pre>${draftText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
  <script>window.onload = () => { window.print(); }<\/script>
</body>
</html>`)
  win.document.close()
}

/** Simple line-diff: returns segments tagged added/removed/unchanged */
function computeDiff(original: string, current: string) {
  const aLines = original.split('\n')
  const bLines = current.split('\n')
  const result: Array<{ text: string; type: 'unchanged' | 'removed' | 'added' }> = []

  // LCS-based diff (greedy, good enough for GR text sizes)
  const aSet = new Set(aLines)
  const bSet = new Set(bLines)
  let ai = 0
  let bi = 0
  while (ai < aLines.length || bi < bLines.length) {
    const a = aLines[ai]
    const b = bLines[bi]
    if (ai >= aLines.length) {
      result.push({ text: b, type: 'added' })
      bi++
    } else if (bi >= bLines.length) {
      result.push({ text: a, type: 'removed' })
      ai++
    } else if (a === b) {
      result.push({ text: a, type: 'unchanged' })
      ai++; bi++
    } else if (!bSet.has(a)) {
      result.push({ text: a, type: 'removed' })
      ai++
    } else if (!aSet.has(b)) {
      result.push({ text: b, type: 'added' })
      bi++
    } else {
      result.push({ text: a, type: 'removed' })
      result.push({ text: b, type: 'added' })
      ai++; bi++
    }
  }
  return result
}

export default function DraftWorkspace({
  subject, setSubject,
  amount, setAmount,
  notes, setNotes,
  draftText, setDraftText,
  onAiAssist, onAnalyze,
  aiLoading, analyzeLoading,
  analyzed, marathiText, onTranslate, translateLoading, showMarathi,
  setShowMarathi, translatedFor, precedents, onSuggestPrecedents,
  precedentsLoading, onAddPrecedentRef, onExportDocx,
  onUpload, uploadLoading, originalText,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [showDiff, setShowDiff] = useState(false)
  const hasDiff = Boolean(originalText && originalText !== draftText)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) onUpload(file)
    e.target.value = ''
  }

  const diff = showDiff && hasDiff ? computeDiff(originalText, draftText) : []

  return (
    <div className="flex flex-col h-full">
      {/* Workspace header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-gray-200">Draft Workspace</h2>
        <div className="flex gap-2 flex-wrap justify-end">

          {/* Upload button — FR-13 */}
          <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleFileChange} />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploadLoading}
            title="Upload PDF, DOCX, or TXT draft"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-600 text-sm font-medium text-gray-300 hover:bg-[#21262d] disabled:opacity-40 transition-colors"
          >
            {uploadLoading ? (
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            )}
            Upload
          </button>

          <button
            onClick={onSuggestPrecedents}
            disabled={precedentsLoading || !subject.trim()}
            title={subject.trim() ? 'Find relevant prior GRs' : 'Enter a subject first'}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-purple-600 text-sm font-medium text-purple-400 hover:bg-purple-950/40 disabled:opacity-40 transition-colors"
          >
            {precedentsLoading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Finding…
              </>
            ) : '📚 Suggest Precedents'}
          </button>

          <button
            onClick={onAiAssist}
            disabled={aiLoading || analyzeLoading}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-600 text-sm font-medium text-gray-300 hover:bg-[#21262d] disabled:opacity-40 transition-colors"
          >
            {aiLoading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Generating…
              </>
            ) : <>✦ AI Draft Assist</>}
          </button>

          <button
            onClick={onAnalyze}
            disabled={aiLoading || analyzeLoading || !draftText.trim()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white text-sm font-semibold disabled:opacity-40 transition-colors"
          >
            {analyzeLoading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Analyzing…
              </>
            ) : 'Analyze Draft'}
          </button>

          {/* Diff toggle — FR-14 */}
          {hasDiff && (
            <button
              onClick={() => setShowDiff(v => !v)}
              title="Compare original vs AI suggestion side by side"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                showDiff
                  ? 'border-green-600 text-green-400 bg-green-950/30'
                  : 'border-green-700 text-green-500 hover:bg-green-950/20'
              }`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h8M8 12h8m-8 5h8M3 7h1m-1 5h1m-1 5h1" />
              </svg>
              {showDiff ? 'Hide Diff' : 'Show Diff'}
            </button>
          )}

          {/* PDF button */}
          <button
            onClick={() => handleSavePdf(subject, draftText)}
            disabled={!analyzed}
            title={analyzed ? 'Save as PDF' : 'Run Analyze Draft first'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
              analyzed
                ? 'border-orange-600 text-orange-400 hover:bg-orange-950/40 cursor-pointer'
                : 'border-[#30363d] text-gray-600 cursor-not-allowed'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3M3 7V4a1 1 0 011-1h5l2 2h7a1 1 0 011 1v3" />
            </svg>
            PDF
          </button>

          {/* DOCX button — FR-16 */}
          <button
            onClick={onExportDocx}
            disabled={!analyzed}
            title={analyzed ? 'Download as Word document' : 'Run Analyze Draft first'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
              analyzed
                ? 'border-blue-600 text-blue-400 hover:bg-blue-950/40 cursor-pointer'
                : 'border-[#30363d] text-gray-600 cursor-not-allowed'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            DOCX
          </button>

          {/* Single मराठी button — translates/retranslates if needed, else toggles panel */}
          <button
            onClick={() => {
              if (!marathiText || translatedFor !== draftText) {
                onTranslate()
                setShowMarathi(true)
              } else {
                setShowMarathi(!showMarathi)
              }
            }}
            disabled={translateLoading || !draftText.trim()}
            title="Translate to Marathi"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-600 text-sm font-medium text-blue-400 hover:bg-blue-950/40 disabled:opacity-40 transition-colors"
          >
            {translateLoading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Translating…
              </>
            ) : 'मराठी'}
          </button>
        </div>
      </div>

      {/* Top fields */}
      <div className="flex gap-3 mb-3">
        <input
          type="text"
          placeholder="Subject of the GR"
          value={subject}
          onChange={e => setSubject(e.target.value)}
          className="flex-1 bg-[#161b22] border border-[#30363d] rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-gray-400"
        />
        <input
          type="text"
          placeholder="Amount, Rs. (optional)"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          className="w-48 bg-[#161b22] border border-[#30363d] rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-gray-400"
        />
      </div>

      {precedents.length > 0 && (
        <div className="mb-3 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500">Suggested Precedents</h3>
          {precedents.map((p, i) => (
            <div key={i} className="border border-purple-800 bg-purple-950/20 rounded-lg px-3 py-2 text-sm flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold text-purple-300">
                  {p.gr_number} <span className="text-gray-500 font-normal">— {p.department}</span>
                </div>
                <div className="text-gray-400 text-xs mb-1">{p.subject}</div>
                <div className="text-gray-300 text-xs">{p.relevance_reason}</div>
              </div>
              <button
                onClick={() => onAddPrecedentRef(p.gr_number)}
                className="shrink-0 px-2 py-1 rounded border border-purple-600 text-purple-400 text-xs hover:bg-purple-900/40"
              >
                + Add
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Notes */}
      <textarea
        placeholder="Officer's rough notes for AI Draft Assist (optional) — e.g. reasons, decisions, who's responsible…"
        value={notes}
        onChange={e => setNotes(e.target.value)}
        rows={2}
        className="w-full bg-[#161b22] border border-[#30363d] rounded-lg px-3 py-2 text-sm text-gray-300 placeholder-gray-500 focus:outline-none focus:border-gray-400 resize-none mb-3"
      />

      {/* Side-by-side diff view — FR-14 */}
      {showDiff && hasDiff ? (
        <div className="flex gap-2 flex-1 min-h-[400px]">
          <div className="flex-1 flex flex-col">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1">Original / Uploaded</div>
            <div className="flex-1 overflow-y-auto bg-[#0d1117] border border-[#30363d] rounded-lg px-4 py-3 font-mono text-xs leading-relaxed">
              {diff.map((seg, i) =>
                seg.type !== 'added' ? (
                  <div
                    key={i}
                    className={seg.type === 'removed' ? 'bg-red-900/30 text-red-300' : 'text-gray-400'}
                  >
                    {seg.text || ' '}
                  </div>
                ) : (
                  <div key={i} className="text-transparent select-none">{seg.text || ' '}</div>
                )
              )}
            </div>
          </div>
          <div className="flex-1 flex flex-col">
            <div className="text-xs font-semibold text-green-500 uppercase tracking-widest mb-1">AI Suggestion / Current</div>
            <div className="flex-1 overflow-y-auto bg-[#0d1117] border border-[#30363d] rounded-lg px-4 py-3 font-mono text-xs leading-relaxed">
              {diff.map((seg, i) =>
                seg.type !== 'removed' ? (
                  <div
                    key={i}
                    className={seg.type === 'added' ? 'bg-green-900/30 text-green-300' : 'text-gray-400'}
                  >
                    {seg.text || ' '}
                  </div>
                ) : (
                  <div key={i} className="text-transparent select-none">{seg.text || ' '}</div>
                )
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Main draft textarea */}
          <textarea
            placeholder={`Paste or write the full GR draft here, then click Analyze Draft…`}
            value={draftText}
            onChange={e => setDraftText(e.target.value)}
            className="flex-1 w-full bg-[#fafaf7] text-gray-900 border border-[#30363d] rounded-lg px-4 py-3 text-sm font-mono leading-relaxed focus:outline-none focus:border-gray-400 resize-none min-h-[400px]"
          />
          {showMarathi && (
            <div className="mt-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1">
                Marathi Version
              </h3>
              <textarea
                readOnly
                value={translateLoading ? 'भाषांतर होत आहे…' : marathiText}
                lang="mr"
                className="font-devanagari w-full bg-[#fafaf7] text-gray-900 border border-[#30363d] rounded-lg px-4 py-3 text-sm leading-relaxed resize-none min-h-[300px]"
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}
