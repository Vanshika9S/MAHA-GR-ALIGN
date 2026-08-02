import { useEffect, useRef, useState } from 'react'

/**
 * The homepage's signature element: a small self-playing loop that shows the
 * actual thing this product does — a GR gets typed out, then stamped
 * compliant — rather than a generic stat block or icon grid. Cycles through
 * a few departments so it also quietly demonstrates multi-department support.
 */

interface MockGR {
  department: string
  grNumber: string
  date: string
  subject: string
  preamble: string
  resolution: string
  score: number
}

const MOCK_DRAFTS: MockGR[] = [
  {
    department: 'REVENUE DEPARTMENT',
    grNumber: 'REV/2026/CR-114/L-3',
    date: '02/08/2026',
    subject: 'Regularisation of encroached grazing land, Solapur taluka',
    preamble: 'The District Collector, Solapur, vide letter No. DCS/2025/4521 dated 14/11/2025, has proposed regularisation of 12.4 hectares of gairan land under encroachment since 2009, subject to payment of nazrana as per the prevailing ready reckoner rate.',
    resolution: 'Government is pleased to sanction regularisation of the said land subject to recovery of nazrana within 90 days and subject to conditions in Schedule-A of the Maharashtra Land Revenue Code, 1966.',
    score: 96,
  },
  {
    department: 'PUBLIC HEALTH DEPARTMENT',
    grNumber: 'PHD/2026/CR-08/EST-2',
    date: '02/08/2026',
    subject: 'Sanction of 40 additional Staff Nurse posts, Nashik Civil Hospital',
    preamble: 'Considering the increased bed capacity of Nashik Civil Hospital from 300 to 450 beds and the resultant staffing shortfall reported by the Civil Surgeon vide letter dated 20/12/2025, creation of additional posts is necessary.',
    resolution: 'Government sanctions creation of 40 posts of Staff Nurse (Group-C) on the establishment of Nashik Civil Hospital with effect from the date of issue, subject to budget provision under Budget Head 2210-01-110.',
    score: 91,
  },
  {
    department: 'PUBLIC WORKS DEPARTMENT',
    grNumber: 'PWD/2026/CR-51/B-1',
    date: '02/08/2026',
    subject: 'Administrative approval for widening of Karad–Patan road',
    preamble: 'The Superintending Engineer, Satara Circle, has submitted a detailed project report for widening 18.6 km of the Karad–Patan road at an estimated cost of ₹42.8 crore to ease congestion on this route.',
    resolution: 'Administrative approval is accorded for the said work at an estimated cost of ₹42.8 crore, to be executed by the Public Works Division, Satara, within 18 months of mobilisation.',
    score: 94,
  },
]

const TYPE_SPEED_MS = 14

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const listener = () => setReduced(mq.matches)
    mq.addEventListener('change', listener)
    return () => mq.removeEventListener('change', listener)
  }, [])
  return reduced
}

export default function LiveDraftDemo() {
  const reducedMotion = usePrefersReducedMotion()
  const [draftIndex, setDraftIndex] = useState(0)
  const [charsShown, setCharsShown] = useState(0)
  const [showStamp, setShowStamp] = useState(false)
  const [scoreShown, setScoreShown] = useState(0)
  const timers = useRef<number[]>([])

  const draft = MOCK_DRAFTS[draftIndex]
  const fullText = `${draft.preamble}\u0000${draft.resolution}`

  useEffect(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []

    if (reducedMotion) {
      setCharsShown(fullText.length)
      setShowStamp(true)
      setScoreShown(draft.score)
      return
    }

    setCharsShown(0)
    setShowStamp(false)
    setScoreShown(0)

    let i = 0
    const typeInterval = window.setInterval(() => {
      i += 3
      setCharsShown(Math.min(i, fullText.length))
      if (i >= fullText.length) {
        window.clearInterval(typeInterval)
        const stampTimer = window.setTimeout(() => {
          setShowStamp(true)
          const scoreStart = Date.now()
          const scoreInterval = window.setInterval(() => {
            const elapsed = Date.now() - scoreStart
            const pct = Math.min(1, elapsed / 500)
            setScoreShown(Math.round(pct * draft.score))
            if (pct >= 1) window.clearInterval(scoreInterval)
          }, 20)
          timers.current.push(scoreInterval)
        }, 350)
        timers.current.push(stampTimer)

        const nextTimer = window.setTimeout(() => {
          setDraftIndex(prev => (prev + 1) % MOCK_DRAFTS.length)
        }, 4800)
        timers.current.push(nextTimer)
      }
    }, TYPE_SPEED_MS)
    timers.current.push(typeInterval)

    return () => timers.current.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftIndex, reducedMotion])

  const shownText = fullText.slice(0, charsShown)
  const [preambleShown, resolutionShown] = shownText.split('\u0000')

  return (
    <div className="relative select-none">
      <div
        className="relative rounded-sm border border-[var(--border-default)] bg-[var(--bg-card)] px-7 py-6 sm:px-9 sm:py-8 overflow-hidden"
        style={{ boxShadow: 'var(--card-shadow), 0 24px 48px -24px rgba(11, 31, 77, 0.25)' }}
      >
        {/* Perforated top edge, like a form torn from a pad */}
        <div className="absolute top-0 left-0 right-0 h-2 flex justify-between px-2" aria-hidden="true">
          {Array.from({ length: 22 }).map((_, i) => (
            <span key={i} className="w-1.5 h-1.5 rounded-full -mt-0.5" style={{ background: 'var(--bg-page)' }} />
          ))}
        </div>

        <div className="text-center border-b border-[var(--border-default)] pb-3 mb-4">
          <div className="text-[10px] tracking-[0.2em] text-gray-500 font-semibold">GOVERNMENT OF MAHARASHTRA</div>
          <div key={draft.department} className="font-display text-sm font-semibold text-[var(--text-heading)] mt-0.5 transition-opacity duration-300">
            {draft.department}
          </div>
        </div>

        <div className="flex justify-between text-[11px] text-gray-500 mb-3 font-mono">
          <span>GR No.: {draft.grNumber}</span>
          <span>{draft.date}</span>
        </div>

        <div className="text-xs font-semibold text-[var(--text-primary)] mb-4 leading-snug">
          Subject: {draft.subject}
        </div>

        <div className="text-[10px] tracking-[0.15em] text-gray-500 font-semibold mb-1.5">PREAMBLE</div>
        <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed mb-4 min-h-[54px]">
          {preambleShown}
          {charsShown < (draft.preamble.length) && <span className="inline-block w-[2px] h-3 bg-orange-400 ml-0.5 align-middle animate-pulse" />}
        </p>

        {resolutionShown !== undefined && resolutionShown.length > 0 && (
          <>
            <div className="text-[10px] tracking-[0.15em] text-gray-500 font-semibold mb-1.5">GOVERNMENT RESOLUTION</div>
            <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed min-h-[40px]">
              {resolutionShown}
              {charsShown < fullText.length && <span className="inline-block w-[2px] h-3 bg-orange-400 ml-0.5 align-middle animate-pulse" />}
            </p>
          </>
        )}

        {/* Stamp */}
        <div
          className={`absolute right-6 bottom-6 sm:right-8 sm:bottom-8 transition-all duration-500 ${
            showStamp ? 'opacity-100 scale-100 rotate-[-9deg]' : 'opacity-0 scale-75 rotate-[-9deg]'
          }`}
          aria-hidden="true"
        >
          <div className="border-[3px] border-green-600 rounded-md px-3 py-1.5 text-green-600" style={{ mixBlendMode: 'multiply' }}>
            <div className="font-display-sc text-[13px] font-bold tracking-wider leading-none">MOP COMPLIANT</div>
            <div className="text-center text-[11px] font-bold mt-0.5">{scoreShown} / 100</div>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-gray-500 mt-3">
        Live simulation — drafted, referenced, and stamped by GR-Setu in seconds
      </p>
    </div>
  )
}