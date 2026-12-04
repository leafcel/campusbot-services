import { Clock3 } from 'lucide-react'
import { formatTimestamp, type ActivityLogEntry } from '../types'

export default function ActivityTimeline({
  entries,
  compact = false,
}: {
  entries: ActivityLogEntry[]
  compact?: boolean
}) {
  if (!entries.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-4 text-sm text-slate-500">
        No activity recorded yet.
      </div>
    )
  }

  return (
    <ol className={`space-y-4 ${compact ? '' : 'rounded-3xl border border-slate-200 bg-white p-5 shadow-sm'}`}>
      {entries
        .slice()
        .sort((left, right) => new Date(right.ts).getTime() - new Date(left.ts).getTime())
        .map((entry) => (
          <li key={`${entry.ts}-${entry.action}`} className="flex gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-[rgba(79,38,131,0.08)] text-western-purple">
              <Clock3 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">{entry.action}</p>
              <p className="mt-1 text-sm text-slate-600">{entry.detail}</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                {formatTimestamp(entry.ts)}
              </p>
            </div>
          </li>
        ))}
    </ol>
  )
}
