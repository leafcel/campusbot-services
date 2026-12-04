import { ClipboardList, Pencil, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ActivityTimeline from '../components/ActivityTimeline'
import { PriorityChip, SeverityBadge, StatusBadge } from '../components/Badges'
import Modal from '../components/Modal'
import { useApp } from '../context/AppContext'
import { calculateEtaMinutes, type Report } from '../types'

function EditReportModal({
  report,
  onClose,
}: {
  report: Report
  onClose: () => void
}) {
  const { updateReport } = useApp()
  const [description, setDescription] = useState(report.description)

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Edit report"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              updateReport(report.id, { description: description.trim() })
              onClose()
            }}
            disabled={description.trim().length < 12}
            className="rounded-2xl bg-western-purple px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save
          </button>
        </>
      }
    >
      <textarea
        rows={6}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        className="field-input min-h-[10rem] resize-none"
      />
    </Modal>
  )
}

export default function MyReports() {
  const { deleteReport, locations, preferences, reports, setReportSort } = useApp()
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null)
  const [editingReport, setEditingReport] = useState<Report | null>(null)
  const [filter, setFilter] = useState<'all' | 'active' | 'resolved'>('all')

  const visibleReports = useMemo(() => {
    const filtered = reports.filter((report) => {
      if (filter === 'active') return report.status !== 'Resolved'
      if (filter === 'resolved') return report.status === 'Resolved'
      return true
    })

    return filtered.slice().sort((left, right) => {
      if (preferences.reportSort === 'priority') return right.priorityScore - left.priorityScore
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
    })
  }, [filter, preferences.reportSort, reports])

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {editingReport && <EditReportModal report={editingReport} onClose={() => setEditingReport(null)} />}

      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">Your Queue</p>
          <h1 className="mt-3 font-display text-4xl font-bold text-slate-950">My Reports</h1>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            Review live statuses, ETA updates, and the activity timeline for every report in your browser session.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            value={preferences.reportSort}
            onChange={(event) => setReportSort(event.target.value as 'priority' | 'newest')}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"
          >
            <option value="newest">Sort by newest</option>
            <option value="priority">Sort by priority</option>
          </select>
          <Link
            to="/report"
            className="inline-flex items-center rounded-2xl bg-western-purple px-5 py-3 text-sm font-semibold text-white"
          >
            New report
          </Link>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {[
          ['all', 'All'],
          ['active', 'Active'],
          ['resolved', 'Resolved'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value as 'all' | 'active' | 'resolved')}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              filter === value
                ? 'bg-western-purple text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-8 space-y-5">
        {visibleReports.length > 0 ? (
          visibleReports.map((report) => {
            const location = locations.find((item) => item.id === report.locationId)
            const expanded = expandedReportId === report.id
            const etaPreview =
              report.status === 'InProgress'
                ? report.etaMinutes
                : calculateEtaMinutes(report.issueType, report.severity)

            return (
              <article key={report.id} className="panel p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <p className="text-lg font-semibold text-slate-900">{location?.name ?? report.locationId}</p>
                    <p className="mt-1 text-sm text-slate-500">{report.issueType}</p>
                  </div>
                  <PriorityChip score={report.priorityScore} />
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <StatusBadge status={report.status} />
                  <SeverityBadge severity={report.severity} />
                </div>

                <p className="mt-4 text-sm leading-7 text-slate-600">{report.description}</p>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-500">
                  <span>ETA: {report.status === 'Resolved' ? 'Completed' : `${etaPreview} min`}</span>
                  <span>Updated: {new Date(report.updatedAt).toLocaleString('en-CA')}</span>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  {(report.status === 'New' || report.status === 'Triaged') && (
                    <button
                      type="button"
                      onClick={() => setEditingReport(report)}
                      className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                    >
                      <Pencil className="h-4 w-4" />
                      Edit description
                    </button>
                  )}
                  {report.status === 'New' && (
                    <button
                      type="button"
                      onClick={() => deleteReport(report.id)}
                      className="inline-flex items-center gap-2 rounded-2xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpandedReportId(expanded ? null : report.id)}
                    className="rounded-2xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700"
                  >
                    {expanded ? 'Hide timeline' : 'Show timeline'}
                  </button>
                </div>

                {expanded && (
                  <div className="mt-6">
                    <ActivityTimeline entries={report.activityLog} />
                  </div>
                )}
              </article>
            )
          })
        ) : (
          <div className="panel flex flex-col items-center p-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[rgba(79,38,131,0.08)] text-western-purple">
              <ClipboardList className="h-7 w-7" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-slate-950">No reports here yet</h2>
            <p className="mt-3 max-w-md text-sm leading-7 text-slate-500">
              Submit a campus hazard and it will show up here with live queue status, ETA updates, and the full activity trail.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
