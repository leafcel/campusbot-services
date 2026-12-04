import { formatStatus, severityLabel, type ReportStatus, type RobotStatus } from '../types'

export function StatusBadge({ status }: { status: ReportStatus }) {
  const styles =
    status === 'Resolved'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : status === 'InProgress'
        ? 'border-orange-200 bg-orange-50 text-orange-700'
        : status === 'Triaged'
          ? 'border-amber-200 bg-amber-50 text-amber-700'
          : 'border-sky-200 bg-sky-50 text-sky-700'

  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${styles}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {formatStatus(status)}
    </span>
  )
}

export function SeverityBadge({ severity }: { severity: number }) {
  const styles =
    severity >= 5
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : severity >= 4
        ? 'border-orange-200 bg-orange-50 text-orange-700'
        : severity >= 3
          ? 'border-amber-200 bg-amber-50 text-amber-700'
          : severity >= 2
            ? 'border-teal-200 bg-teal-50 text-teal-700'
            : 'border-slate-200 bg-slate-50 text-slate-700'

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${styles}`}>
      {severityLabel(severity)} {severity}/5
    </span>
  )
}

export function PriorityChip({ score }: { score: number }) {
  const styles =
    score >= 55
      ? 'bg-rose-600 text-white'
      : score >= 40
        ? 'bg-orange-500 text-white'
        : score >= 25
          ? 'bg-amber-400 text-amber-950'
          : 'bg-slate-200 text-slate-700'

  return (
    <span className={`inline-flex min-w-[3rem] items-center justify-center rounded-xl px-3 py-1 text-xs font-bold ${styles}`}>
      {score}
    </span>
  )
}

export function RobotStatusBadge({ status }: { status: RobotStatus }) {
  const styles =
    status === 'Available'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : 'border-orange-200 bg-orange-50 text-orange-700'

  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${styles}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  )
}
