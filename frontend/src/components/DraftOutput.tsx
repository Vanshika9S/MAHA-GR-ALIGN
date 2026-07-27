import type { DraftResponse } from '../api'

interface Props {
  result: DraftResponse
}

const SEVERITY_STYLES = {
  error: 'bg-red-50 border-red-300 text-red-800',
  warning: 'bg-yellow-50 border-yellow-300 text-yellow-800',
  info: 'bg-blue-50 border-blue-300 text-blue-700',
}

const SEVERITY_ICON = { error: '✗', warning: '⚠', info: 'ℹ' }

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1">{title}</h3>
      <div className="text-sm text-gray-800 leading-relaxed">{children}</div>
    </div>
  )
}

export default function DraftOutput({ result }: Props) {
  const { draft, validation } = result
  const header = draft.header as Record<string, string> | undefined
  const sig = draft.signature_block as Record<string, string> | undefined
  const fin = draft.financial_implications as Record<string, string> | null | undefined
  const refs = draft.references as string[] | undefined
  const distrib = draft.distribution_list as string[] | undefined

  const scoreColor =
    validation.score >= 85 ? 'text-green-700' :
    validation.score >= 60 ? 'text-yellow-600' : 'text-red-600'

  return (
    <div className="space-y-6">
      {/* Validation banner */}
      <div className={`rounded-lg border p-4 flex items-start gap-3 ${validation.valid ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'}`}>
        <span className="text-2xl">{validation.valid ? '✓' : '✗'}</span>
        <div>
          <p className="font-semibold">
            MOP Compliance Score: <span className={scoreColor}>{validation.score}/100</span>
          </p>
          <p className="text-sm text-gray-600 mt-0.5">
            {validation.valid ? 'All required sections present.' : 'Some required sections are missing or incomplete.'}
          </p>
        </div>
      </div>

      {/* Validation issues */}
      {validation.issues.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">Validation Issues</h3>
          {validation.issues.map((issue, i) => (
            <div key={i} className={`border rounded px-3 py-2 text-sm flex gap-2 ${SEVERITY_STYLES[issue.severity]}`}>
              <span className="font-bold">{SEVERITY_ICON[issue.severity]}</span>
              <div>
                <span className="font-semibold">{issue.label}: </span>
                {issue.message}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* GR Document */}
      <div className="border border-gray-200 rounded-lg bg-white p-6 font-serif text-sm leading-relaxed">
        {/* Header */}
        <div className="text-center mb-6 border-b pb-4">
          <div className="text-xs font-bold text-gray-500 mb-1">GOVERNMENT OF MAHARASHTRA</div>
          <div className="font-bold text-base">{header?.department?.toUpperCase()}</div>
          <div className="text-sm mt-1">
            <span className="font-semibold">GR No.:</span> {header?.gr_number} &nbsp;|&nbsp;
            <span className="font-semibold">Date:</span> {header?.date}
          </div>
          <div className="mt-2">
            <span className="font-semibold">Subject: </span>
            {header?.subject}
          </div>
        </div>

        <Section title="Preamble / Background">
          <p>{draft.preamble as string}</p>
        </Section>

        {refs && refs.length > 0 && (
          <Section title="References">
            <ol className="list-decimal list-inside space-y-0.5">
              {refs.map((r, i) => <li key={i}>{r}</li>)}
            </ol>
          </Section>
        )}

        <Section title="Government Resolution">
          <p className="whitespace-pre-line">{draft.resolution_text as string}</p>
        </Section>

        {fin && fin.estimated_annual_cost !== 'Not applicable' && (
          <Section title="Financial Implications">
            <p><span className="font-semibold">Budget Head:</span> {fin.budget_head}</p>
            <p><span className="font-semibold">Estimated Cost:</span> {fin.estimated_annual_cost}</p>
            <p><span className="font-semibold">Source:</span> {fin.source}</p>
          </Section>
        )}

        {distrib && distrib.length > 0 && (
          <Section title="Distribution List">
            <ol className="list-decimal list-inside space-y-0.5">
              {distrib.map((d, i) => <li key={i}>{d}</li>)}
            </ol>
          </Section>
        )}

        {sig && (
          <div className="mt-6 pt-4 border-t text-right">
            <div className="font-semibold">{sig.signatory_name}</div>
            <div className="text-sm text-gray-600">{sig.designation}</div>
            <div className="text-sm text-gray-600">{sig.department}</div>
          </div>
        )}
      </div>
    </div>
  )
}
