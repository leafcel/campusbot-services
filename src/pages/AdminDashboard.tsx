import { Battery, Bot, Lock, Send } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ActivityTimeline from '../components/ActivityTimeline'
import { PriorityChip, RobotStatusBadge, SeverityBadge, StatusBadge } from '../components/Badges'
import { useApp } from '../context/AppContext'
import {
  calculateEtaMinutes,
  formatStatus,
  getEstimatedAverageEta,
  getHighPriorityCount,
  type IssueType,
  type QueueSort,
  type ReportStatus,
  type RobotId,
} from '../types'

const statusSteps: ReportStatus[] = ['New', 'Triaged', 'InProgress', 'Resolved']

export default function AdminDashboard() {
  const {
    completeReport,
    dispatchReport,
    locations,
    preferences,
    reports,
    robots,
    setOpsMode,
    setQueueSort,
    setQueueStatusFilter,
    setReportStatus,
  } = useApp()
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null)
  const [issueFilter, setIssueFilter] = useState<IssueType | 'All'>('All')
  const [severityFilter, setSeverityFilter] = useState<number | 'All'>('All')
  const [robotChoice, setRobotChoice] = useState<RobotId | ''>('')

  const availableRobots = useMemo(
    () => robots.filter((robot) => robot.status === 'Available').sort((left, right) => right.batteryPct - left.batteryPct),
    [robots],
  )

  const filteredQueue = useMemo(() => {
    const filtered = reports.filter((report) => {
      if (preferences.queueStatusFilter !== 'All' && report.status !== preferences.queueStatusFilter) return false
      if (issueFilter !== 'All' && report.issueType !== issueFilter) return false
      if (severityFilter !== 'All' && report.severity !== severityFilter) return false
      return true
    })

    return filtered.slice().sort((left, right) => {
      if (preferences.queueSort === 'newest') {
        return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
      }
      if (preferences.queueSort === 'severity') {
        return right.severity - left.severity
      }
      return right.priorityScore - left.priorityScore
    })
  }, [issueFilter, preferences.queueSort, preferences.queueStatusFilter, reports, severityFilter])

  const selectedReport = filteredQueue.find((report) => report.id === selectedReportId) ?? filteredQueue[0] ?? null
  const selectedLocation = selectedReport
    ? locations.find((location) => location.id === selectedReport.locationId)
    : null
  const suggestedRobot = availableRobots[0]

  useEffect(() => {
    if (!selectedReportId && filteredQueue[0]) setSelectedReportId(filteredQueue[0].id)
  }, [filteredQueue, selectedReportId])

  useEffect(() => {
    if (!selectedReport) return
    if (selectedReport.status === 'InProgress' && selectedReport.assignedRobotId) {
      setRobotChoice(selectedReport.assignedRobotId)
      return
    }
    setRobotChoice(suggestedRobot?.id ?? '')
  }, [selectedReport, suggestedRobot])

  if (!preferences.isOpsMode) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-3xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="panel max-w-xl p-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[rgba(79,38,131,0.08)] text-western-purple">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-6 font-display text-3xl font-bold text-slate-950">Ops View Required</h1>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            Turn on Ops View in the navigation bar to access the unified queue, dispatch panel, and robot status workspace.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setOpsMode(true)}
              className="rounded-2xl bg-western-purple px-5 py-3 text-sm font-semibold text-white"
            >
              Enable Ops View
            </button>
            <Link to="/" className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700">
              Back home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const robotsAvailable = availableRobots.length
  const activeReports = reports.filter((report) => report.status !== 'Resolved').length
  const highPriorityCount = getHighPriorityCount(reports)
  const averageEta = getEstimatedAverageEta(reports)

  function handleStatusChange(status: ReportStatus) {
    if (!selectedReport) return
    if (status === 'InProgress') {
      dispatchReport(selectedReport.id, robotChoice || undefined)
      return
    }
    if (status === 'Resolved') {
      if (selectedReport.status === 'InProgress') completeReport(selectedReport.id)
      else setReportStatus(selectedReport.id, 'Resolved')
      return
    }
    setReportStatus(selectedReport.id, status)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="panel p-6">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="eyebrow">Operations Workspace</p>
            <h1 className="mt-3 font-display text-4xl font-bold text-slate-950">Dispatch and fleet control</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600">
              Queue, map, robots, ETA, and completion are synchronized through a single reducer store.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['Robots Available', `${robotsAvailable}`],
              ['Active Reports', `${activeReports}`],
              ['High Priority', `${highPriorityCount}`],
              ['Estimated Avg ETA', averageEta ? `${averageEta} min` : 'Idle'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{label}</p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-950">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="panel p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="eyebrow">Queue</p>
              <h2 className="mt-2 font-display text-3xl font-bold text-slate-950">Live report queue</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <select
                value={preferences.queueStatusFilter}
                onChange={(event) => setQueueStatusFilter(event.target.value as ReportStatus | 'All')}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"
              >
                <option value="All">All statuses</option>
                {statusSteps.map((status) => (
                  <option key={status} value={status}>
                    {formatStatus(status)}
                  </option>
                ))}
              </select>
              <select
                value={issueFilter}
                onChange={(event) => setIssueFilter(event.target.value as IssueType | 'All')}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"
              >
                <option value="All">All issue types</option>
                {[...new Set(reports.map((report) => report.issueType))].map((issueType) => (
                  <option key={issueType} value={issueType}>
                    {issueType}
                  </option>
                ))}
              </select>
              <select
                value={severityFilter}
                onChange={(event) => setSeverityFilter(event.target.value === 'All' ? 'All' : Number(event.target.value))}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"
              >
                <option value="All">All severities</option>
                {[1, 2, 3, 4, 5].map((severity) => (
                  <option key={severity} value={severity}>
                    Severity {severity}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            {[
              ['priority', 'Priority'],
              ['newest', 'Newest'],
              ['severity', 'Severity'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setQueueSort(value as QueueSort)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${
                  preferences.queueSort === value
                    ? 'bg-western-purple text-white'
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-4">
            {filteredQueue.map((report) => {
              const location = locations.find((item) => item.id === report.locationId)
              const selected = selectedReport?.id === report.id
              return (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => setSelectedReportId(report.id)}
                  className={`w-full rounded-[2rem] border p-5 text-left transition ${
                    selected
                      ? 'border-western-purple bg-[rgba(79,38,131,0.08)]'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{location?.name ?? report.locationId}</p>
                      <p className="mt-1 text-sm text-slate-500">{report.issueType}</p>
                    </div>
                    <PriorityChip score={report.priorityScore} />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <StatusBadge status={report.status} />
                    <SeverityBadge severity={report.severity} />
                  </div>
                  <p className="mt-4 text-sm leading-7 text-slate-600">{report.description}</p>
                </button>
              )
            })}
          </div>
        </section>

        <div className="space-y-6">
          <section className="panel p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="eyebrow">Robot Status</p>
                <h2 className="mt-2 font-display text-3xl font-bold text-slate-950">Fleet</h2>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {robots.map((robot) => {
                const assignment = reports.find((report) => report.id === robot.currentReportId)
                const assignmentLocation = assignment
                  ? locations.find((location) => location.id === assignment.locationId)
                  : null

                return (
                  <article key={robot.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Bot className="h-5 w-5 text-western-purple" />
                          <p className="text-lg font-semibold text-slate-900">{robot.name}</p>
                        </div>
                        <p className="mt-2 text-sm text-slate-500">
                          {assignmentLocation?.name ?? 'Ready'}
                        </p>
                      </div>
                      <RobotStatusBadge status={robot.status} />
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
                      <Battery className="h-4 w-4 text-slate-400" />
                      Battery {robot.batteryPct}%
                    </div>
                    <div className="mt-4 rounded-full bg-slate-200">
                      <div
                        className="h-2 rounded-full bg-western-purple"
                        style={{ width: `${robot.batteryPct}%` }}
                      />
                    </div>
                    <div className="mt-4 text-sm text-slate-600">
                      {robot.status === 'Available'
                        ? 'Ready'
                        : `Current assignment: ${assignment?.issueType ?? 'In progress'}${robot.etaMinutes ? ` | ETA ${robot.etaMinutes} min` : ''}`}
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          <section className="panel p-6">
            <p className="eyebrow">Dispatch Panel</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-slate-950">Selected report</h2>

            {selectedReport ? (
              <>
                <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold text-slate-900">{selectedLocation?.name ?? selectedReport.locationId}</p>
                      <p className="mt-1 text-sm text-slate-500">{selectedReport.issueType}</p>
                    </div>
                    <PriorityChip score={selectedReport.priorityScore} />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <StatusBadge status={selectedReport.status} />
                    <SeverityBadge severity={selectedReport.severity} />
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
                      ETA {selectedReport.status === 'InProgress'
                        ? `${selectedReport.etaMinutes ?? 'N/A'} min`
                        : `${calculateEtaMinutes(selectedReport.issueType, selectedReport.severity)} min`}
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
                      Robot {robotChoice || suggestedRobot?.id || 'Auto select'}
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {statusSteps.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => handleStatusChange(status)}
                      disabled={
                        status === 'InProgress' && selectedReport.status !== 'InProgress' && availableRobots.length === 0
                      }
                      className={`rounded-2xl border px-3 py-3 text-sm font-semibold transition ${
                        selectedReport.status === status
                          ? 'border-western-purple bg-western-purple text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      {formatStatus(status)}
                    </button>
                  ))}
                </div>

                <div className="mt-5">
                  <label className="field-label">Assign robot</label>
                  <select
                    value={robotChoice}
                    onChange={(event) => setRobotChoice(event.target.value as RobotId | '')}
                    disabled={selectedReport.status === 'InProgress' || availableRobots.length === 0}
                    className="field-input"
                  >
                    {availableRobots.length === 0 ? (
                      <option value="">No robots available</option>
                    ) : (
                      availableRobots.map((robot) => (
                        <option key={robot.id} value={robot.id}>
                          {robot.name} ({robot.batteryPct}% battery)
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    selectedReport.status === 'InProgress'
                      ? completeReport(selectedReport.id)
                      : dispatchReport(selectedReport.id, robotChoice || undefined)
                  }
                  disabled={selectedReport.status !== 'InProgress' && availableRobots.length === 0}
                  className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm font-semibold text-white transition ${
                    selectedReport.status === 'InProgress'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-western-purple hover:bg-western-purple-mid'
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <Send className="h-4 w-4" />
                  {selectedReport.status === 'InProgress' ? 'Mark Completed' : 'Dispatch'}
                </button>

                <div className="mt-6">
                  <ActivityTimeline entries={selectedReport.activityLog} />
                </div>
              </>
            ) : (
              <div className="mt-6 rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
                Select a report from the queue to view the dispatch summary, status controls, and activity timeline.
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
