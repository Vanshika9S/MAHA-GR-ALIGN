import { useState } from 'react'
import type { DraftRequest } from '../api'

const DEPARTMENTS = ['Finance', 'Revenue', 'Agriculture', 'Public Works', 'Health']

interface Props {
  onSubmit: (req: DraftRequest) => void
  loading: boolean
}

export default function DraftForm({ onSubmit, loading }: Props) {
  const [department, setDepartment] = useState('')
  const [subject, setSubject] = useState('')
  const [purpose, setPurpose] = useState('')
  const [keyPointsRaw, setKeyPointsRaw] = useState('')
  const [refsRaw, setRefsRaw] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const key_points = keyPointsRaw.split('\n').map(s => s.trim()).filter(Boolean)
    const references = refsRaw.split('\n').map(s => s.trim()).filter(Boolean)
    onSubmit({ department, subject, purpose, key_points, references })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Department *</label>
        <select
          required
          value={department}
          onChange={e => setDepartment(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ashoka"
        >
          <option value="">Select department…</option>
          {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
        </select>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Subject *</label>
        <input
          required
          type="text"
          value={subject}
          onChange={e => setSubject(e.target.value)}
          placeholder="e.g. Revision of Pay Scale for Class III Employees"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ashoka"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Purpose / Background *</label>
        <textarea
          required
          rows={3}
          value={purpose}
          onChange={e => setPurpose(e.target.value)}
          placeholder="Brief description of why this GR is needed…"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ashoka"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Key Points <span className="text-gray-400 font-normal">(one per line) *</span>
        </label>
        <textarea
          required
          rows={4}
          value={keyPointsRaw}
          onChange={e => setKeyPointsRaw(e.target.value)}
          placeholder={"Increase pay by 15%\nApply from 01/01/2025\nBenefits apply to permanent employees only"}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ashoka font-mono text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          References <span className="text-gray-400 font-normal">(GR numbers / Acts, one per line — optional)</span>
        </label>
        <textarea
          rows={2}
          value={refsRaw}
          onChange={e => setRefsRaw(e.target.value)}
          placeholder={"FIN/2023/CR-001/FIN-1\nMaharashtra Civil Services Act 1983"}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ashoka font-mono text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-ashoka text-white font-semibold py-2.5 rounded-lg hover:bg-blue-900 disabled:opacity-50 transition-colors"
      >
        {loading ? 'Generating GR…' : 'Generate GR Draft'}
      </button>
    </form>
  )
}
