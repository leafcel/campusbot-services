import { Camera, ChevronRight, Search, Send } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { ISSUE_TYPES, calculateEtaMinutes, clampSeverity, type IssueType, type ReporterType } from '../types'

type FormState = {
  locationId: string
  issueType: IssueType | ''
  severity: number
  description: string
  photoName: string
  reporterType: ReporterType
  contact: string
}

const initialForm: FormState = {
  locationId: '',
  issueType: '',
  severity: 3,
  description: '',
  photoName: '',
  reporterType: 'anonymous',
  contact: '',
}

export default function ReportForm() {
  const { addReport, locations } = useApp()
  const navigate = useNavigate()
  const [form, setForm] = useState<FormState>(initialForm)
  const [search, setSearch] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const deferredSearch = useDeferredValue(search)

  const filteredLocations = useMemo(() => {
    if (!deferredSearch.trim()) return locations
    const query = deferredSearch.toLowerCase()
    return locations.filter((location) => location.name.toLowerCase().includes(query))
  }, [deferredSearch, locations])

  const etaPreview =
    form.issueType && form.severity ? calculateEtaMinutes(form.issueType, form.severity) : null

  const selectedLocation = locations.find((location) => location.id === form.locationId)

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function canSubmit() {
    return Boolean(form.locationId && form.issueType && form.description.trim().length >= 12)
  }

  async function handleSubmit() {
    if (!form.issueType || !canSubmit()) return
    setSubmitting(true)
    addReport({
      locationId: form.locationId,
      issueType: form.issueType,
      severity: clampSeverity(form.severity),
      description: form.description.trim(),
      photoName: form.photoName || undefined,
      reporterType: form.reporterType,
      contact: form.reporterType === 'anonymous' ? undefined : form.contact.trim() || undefined,
    })
    navigate('/my-reports')
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="panel p-7">
          <p className="eyebrow">New Report</p>
          <h1 className="mt-3 font-display text-4xl font-bold text-slate-950">Submit a snow issue</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">
            Pick a verified campus hotspot, set the issue type and severity, and the store will calculate
            queue priority and ETA automatically.
          </p>

          <div className="mt-8 space-y-6">
            <div>
              <label className="field-label">Search location</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Find a campus hotspot"
                  className="field-input pl-11"
                />
              </div>
              <div className="mt-3 grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredLocations.map((location) => (
                  <button
                    key={location.id}
                    type="button"
                    onClick={() => update('locationId', location.id)}
                    className={`rounded-3xl border px-4 py-3 text-left transition ${
                      form.locationId === location.id
                        ? 'border-western-purple bg-[rgba(79,38,131,0.08)]'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">{location.name}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">{location.category}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="field-label">Issue type</label>
              <div className="grid gap-2 sm:grid-cols-2">
                {ISSUE_TYPES.map((issueType) => (
                  <button
                    key={issueType}
                    type="button"
                    onClick={() => update('issueType', issueType)}
                    className={`rounded-3xl border px-4 py-4 text-left transition ${
                      form.issueType === issueType
                        ? 'border-western-purple bg-[rgba(79,38,131,0.08)]'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">{issueType}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="field-label">Severity</label>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((severity) => (
                  <button
                    key={severity}
                    type="button"
                    onClick={() => update('severity', severity)}
                    className={`rounded-2xl border px-4 py-4 text-center text-sm font-semibold transition ${
                      form.severity === severity
                        ? 'border-western-purple bg-western-purple text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    {severity}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="field-label">Description</label>
              <textarea
                rows={5}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                placeholder="Describe what is blocked, how severe it is, and what someone approaching the area will see."
                className="field-input min-h-[10rem] resize-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label">Reporter type</label>
                <select
                  value={form.reporterType}
                  onChange={(event) => update('reporterType', event.target.value as ReporterType)}
                  className="field-input"
                >
                  <option value="anonymous">Anonymous</option>
                  <option value="student">Student</option>
                  <option value="staff">Staff</option>
                </select>
              </div>
              <div>
                <label className="field-label">Contact</label>
                <input
                  type="email"
                  value={form.contact}
                  onChange={(event) => update('contact', event.target.value)}
                  placeholder="Optional email for follow-up"
                  className="field-input"
                  disabled={form.reporterType === 'anonymous'}
                />
              </div>
            </div>

            <div>
              <label className="field-label">Photo filename</label>
              <label className="flex cursor-pointer items-center gap-3 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 transition hover:border-slate-400 hover:bg-white">
                <Camera className="h-5 w-5 text-western-purple" />
                <span className="flex-1 text-sm text-slate-600">
                  {form.photoName || 'Choose an image. Only the filename is stored in this prototype.'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => update('photoName', event.target.files?.[0]?.name ?? '')}
                />
              </label>
            </div>
          </div>
        </section>

        <aside className="panel p-7">
          <p className="eyebrow">Summary</p>
          <h2 className="mt-3 font-display text-3xl font-bold text-slate-950">Dispatch preview</h2>
          <div className="mt-6 space-y-4">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Location</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {selectedLocation?.name ?? 'Select a campus hotspot'}
              </p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Issue type</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{form.issueType || 'Choose an issue'}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Severity</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">Severity {form.severity}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Predicted ETA when dispatched</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{etaPreview ? `${etaPreview} minutes` : 'Select issue and severity'}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit() || submitting}
            className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-western-purple px-5 py-4 text-sm font-semibold text-white transition hover:bg-western-purple-mid disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting...' : 'Submit report'}
            <ChevronRight className="h-4 w-4" />
          </button>

          <p className="mt-4 text-sm leading-7 text-slate-500">
            Reports require a location, issue type, and at least 12 characters of description before they can enter the live queue.
          </p>
        </aside>
      </div>
    </div>
  )
}
