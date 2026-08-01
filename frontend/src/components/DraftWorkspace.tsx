import type { PrecedentSuggestion } from '../api'
interface Props {
  onExportDocx: () => void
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

export default function DraftWorkspace({
  subject, setSubject,
  amount, setAmount,
  notes, setNotes,
  draftText, setDraftText,
  onAiAssist, onAnalyze,
  aiLoading, analyzeLoading,
  analyzed, marathiText, onTranslate, translateLoading, showMarathi,
  setShowMarathi, precedents, onSuggestPrecedents,
  precedentsLoading, onAddPrecedentRef, onExportDocx,
}: Props) {
  return (
    <div className="flex flex-col h-full">
      {/* Workspace header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-gray-200">Draft Workspace</h2>
        <div className="flex gap-2">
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
            ) : (
              <>✦ AI Draft Assist</>
            )}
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

          {/* PDF button — active only after analysis */}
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
          <button
            onClick={() => { if (!marathiText) onTranslate(); setShowMarathi(!showMarathi) }}
            disabled={translateLoading || !draftText.trim()}
            title={showMarathi ? 'Hide Marathi version' : 'Generate/View Marathi version'}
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
            ) : (showMarathi ? 'Hide मराठी' : 'मराठी')}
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
            className="w-full bg-[#fafaf7] text-gray-900 border border-[#30363d] rounded-lg px-4 py-3 text-sm leading-relaxed resize-none min-h-[300px]"
          />
        </div>
      )}

    </div>
  )
}
