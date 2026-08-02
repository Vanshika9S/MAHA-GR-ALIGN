import LiveDraftDemo from './LiveDraftDemo'

interface Props {
  onEnter: () => void
}

const FEATURES = [
  {
    icon: '✦',
    title: 'AI Draft Assist',
    desc: 'Generate a complete MOP-compliant Government Resolution draft from just a subject, purpose, and key points. Powered by LLaMA 3.3 70B.',
  },
  {
    icon: '📋',
    title: 'MOP Template Enforcement',
    desc: 'Every draft is instantly validated against the Maharashtra Manual of Office Procedure — 7 required sections checked with a compliance score.',
  },
  {
    icon: '🔗',
    title: 'Reference Tracking',
    desc: 'GR numbers, circulars, court orders, and Acts cited in your draft are automatically extracted and verified against a corpus of existing GRs.',
  },
  {
    icon: '⚔️',
    title: 'Cross-Department Conflict Detection',
    desc: 'AI scans your draft against GRs from other departments and flags contradictions, overlapping jurisdiction, or duplicate delegations.',
  },
  {
    icon: '📖',
    title: 'Bilingual Terminology',
    desc: 'Standard English legal terms are matched to their Marathi equivalents from the official Maharashtra glossary — department-specific terms shown first.',
  },
  {
    icon: '📄',
    title: 'Save as PDF or Word',
    desc: 'Export your finalized GR draft as a formatted PDF or DOCX document, ready for official circulation.',
  },
]

const STEPS = [
  {
    number: '01',
    title: 'Select your Department',
    desc: 'Choose your department from the top-right dropdown. The glossary and conflict corpus will automatically adjust to your department.',
  },
  {
    number: '02',
    title: 'Enter Subject & Notes',
    desc: 'Fill in the GR subject, an optional budget amount, and rough notes — reasons, decisions, who\'s responsible. These guide the AI.',
  },
  {
    number: '03',
    title: 'Generate with AI Draft Assist',
    desc: 'Click "AI Draft Assist" to generate a complete MOP-compliant draft. The Template tab will show your compliance score instantly.',
  },
  {
    number: '04',
    title: 'Review & Edit the Draft',
    desc: 'The generated GR appears in the Draft Workspace. Edit it freely — correct names, dates, amounts, or clauses as needed.',
  },
  {
    number: '05',
    title: 'Run Analyze Draft',
    desc: 'Click "Analyze Draft" to check references, detect cross-department conflicts, and validate bilingual terminology in one click.',
  },
  {
    number: '06',
    title: 'Save as PDF or Word',
    desc: 'Once satisfied, use the PDF or DOCX button (active after analysis) to export a clean, formatted Government Resolution document.',
  },
]

const DEPARTMENTS = [
  { name: 'Finance', color: 'text-green-400', bg: 'bg-green-950/40 border-green-800' },
  { name: 'Revenue', color: 'text-blue-400', bg: 'bg-blue-950/40 border-blue-800' },
  { name: 'Agriculture', color: 'text-yellow-400', bg: 'bg-yellow-950/40 border-yellow-800' },
  { name: 'Public Works', color: 'text-orange-400', bg: 'bg-orange-950/40 border-orange-800' },
  { name: 'Health', color: 'text-red-400', bg: 'bg-red-950/40 border-red-800' },
]

export default function HomePage({ onEnter }: Props) {
  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">

      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-4 border-b border-[var(--bg-hover)]">
        <div className="flex items-center gap-2">
          <span className="text-xl">🏛️</span>
          <span className="text-lg font-bold text-[var(--text-heading)]">GR-</span>
          <span className="text-lg font-bold text-orange-400">Setu</span>
        </div>
        <button
          onClick={onEnter}
          className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-white text-sm font-semibold transition-colors"
        >
          Open App →
        </button>
      </nav>

      {/* Hero — the demo document IS the pitch, not a paragraph describing it */}
      <section className="max-w-6xl mx-auto px-8 pt-16 pb-20 grid lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-16 items-center">
        <div>
          <div className="text-[11px] tracking-[0.25em] text-orange-400 font-semibold mb-5 uppercase">
            Maharashtra Government · Digital Secretariat
          </div>
          <h1 className="font-display text-[2.75rem] sm:text-5xl font-semibold text-[var(--text-heading)] leading-[1.08] mb-5">
            Every GR, drafted<br />
            like the <span className="italic text-orange-400">last officer</span><br />
            already read it.
          </h1>
          <p className="text-[var(--text-secondary)] text-base max-w-md mb-9 leading-relaxed">
            GR-Setu drafts, cross-checks, and stamps Government Resolutions against the Manual of Office Procedure, existing precedent, and every other department's GRs — before a human reviewer ever sees it.
          </p>
          <div className="flex items-center gap-4">
            <button
              onClick={onEnter}
              className="px-7 py-3 rounded-lg bg-orange-500 hover:bg-orange-400 text-white font-semibold text-sm transition-colors"
            >
              Start Drafting →
            </button>
            <a
              href="#how-it-works"
              className="px-7 py-3 rounded-lg border border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-card)] font-semibold text-sm transition-colors"
            >
              See how it works
            </a>
          </div>
        </div>

        <LiveDraftDemo />
      </section>

      {/* Supported Departments */}
      <section className="max-w-4xl mx-auto px-8 pb-16">
        <p className="text-center text-xs text-gray-500 uppercase tracking-widest mb-4">Supported Departments</p>
        <div className="flex flex-wrap justify-center gap-3">
          {DEPARTMENTS.map(d => (
            <span key={d.name} className={`px-4 py-1.5 rounded-full border text-sm font-medium ${d.bg} ${d.color}`}>
              {d.name}
            </span>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-8 pb-20">
        <h2 className="font-display text-2xl font-semibold text-[var(--text-heading)] text-center mb-2">Everything you need in one place</h2>
        <p className="text-gray-500 text-center mb-10 text-sm">Six integrated capabilities built for the Maharashtra GR drafting workflow</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, i) => (
            <div key={i} className="p-5 rounded-md border border-[var(--bg-hover)] bg-[var(--bg-card)] hover:border-orange-800/60 transition-colors" style={{ boxShadow: 'var(--card-shadow)' }}>
              <div className="text-2xl mb-3">{f.icon}</div>
              <h3 className="text-sm font-bold text-[var(--text-heading)] mb-2">{f.title}</h3>
              <p className="text-xs text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-t border-[var(--bg-hover)] py-20 px-8">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-heading)] text-center mb-2">How to use GR-Setu</h2>
          <p className="text-gray-500 text-center mb-12 text-sm">Six steps from blank page to a compliant, conflict-checked GR</p>
          <ol className="relative">
            {STEPS.map((s, i) => (
              <li key={i} className="flex gap-5 pb-8 last:pb-0 relative">
                {i < STEPS.length - 1 && (
                  <div className="absolute left-6 top-12 bottom-0 w-px bg-[var(--border-default)]" aria-hidden="true" />
                )}
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-center z-10" style={{ boxShadow: 'var(--card-shadow)' }}>
                  <span className="font-display text-xs font-bold text-orange-400">{s.number}</span>
                </div>
                <div className="pt-1.5">
                  <h3 className="text-sm font-bold text-[var(--text-heading)] mb-1">{s.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-[var(--bg-hover)] py-16 px-8 text-center">
        <h2 className="font-display text-2xl font-semibold text-[var(--text-heading)] mb-3">Ready to draft your GR?</h2>
        <p className="text-gray-500 text-sm mb-8">Select your department, add your notes, and let AI handle the rest.</p>
        <button
          onClick={onEnter}
          className="px-10 py-3 rounded-lg bg-orange-500 hover:bg-orange-400 text-white font-semibold text-base transition-colors"
        >
          Open Draft Workspace →
        </button>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--bg-hover)] px-8 py-6 text-center text-xs text-gray-600">
        GR-Setu · Maharashtra Government Resolution Drafting & Alignment Tool · Powered by LLaMA 3.3 70B via Groq
      </footer>
    </div>
  )
}