import { AlertTriangle, ArrowRight, Bot, Clock3, Layers3, MapPinned, ShieldCheck, Snowflake } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { useApp } from '../context/AppContext'
import { getEstimatedAverageEta, getHighPriorityCount } from '../types'
import { PriorityChip, SeverityBadge, StatusBadge } from '../components/Badges'

export default function Landing() {
  const { reports, robots, locations } = useApp()

  const robotsAvailable = robots.filter((robot) => robot.status === 'Available').length
  const activeReports = reports.filter((report) => report.status !== 'Resolved')
  const averageEta = useMemo(() => getEstimatedAverageEta(reports), [reports])
  const highPriorityCount = useMemo(() => getHighPriorityCount(reports), [reports])

  return (
    <div>
      <section className="relative overflow-hidden border-b border-white/10 bg-[radial-gradient(circle_at_top_left,#6a38ad_0%,#31184d_42%,#140a23_100%)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(240,188,66,0.12)_1px,transparent_1px)] bg-[length:28px_28px] opacity-30" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:px-8">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-sm font-semibold text-western-gold">
              <Snowflake className="h-4 w-4" />
              Campus winter response is live
            </div>
            <h1 className="mt-8 max-w-3xl font-display text-5xl font-bold leading-tight text-white sm:text-6xl">
              Precise map dispatch for campus snow incidents.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]">
              Report hazards in seconds, triage them in one shared queue, and dispatch the best
              robot with a deterministic ETA that stays synchronized across every screen.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                to="/report"
                className="inline-flex items-center gap-2 rounded-2xl bg-western-gold px-6 py-4 text-base font-bold text-western-purple transition hover:bg-[#f5c95c]"
              >
                Submit report
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-6 py-4 text-base font-semibold text-white transition hover:bg-white/15"
              >
                View map
                <MapPinned className="h-4 w-4" />
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 px-6 py-4 text-base font-semibold text-white transition hover:bg-white/10"
              >
                Other services
                <Layers3 className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {[
              { icon: Bot, label: 'Robots Available', value: `${robotsAvailable}` },
              { icon: AlertTriangle, label: 'Active Reports', value: `${activeReports.length}` },
              { icon: ShieldCheck, label: 'High Priority', value: `${highPriorityCount}` },
              { icon: Clock3, label: 'Estimated Avg ETA', value: averageEta ? `${averageEta} min` : 'Idle' },
            ].map((card) => (
              <div key={card.label} className="rounded-[2rem] border border-white/18 bg-[rgba(30,14,52,0.62)] p-6 backdrop-blur-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/12 text-western-gold">
                  <card.icon className="h-5 w-5" />
                </div>
                <p className="mt-4 text-sm uppercase tracking-[0.18em] text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]">{card.label}</p>
                <p className="mt-2 font-display text-4xl font-bold text-white">{card.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="panel p-6">
            <p className="eyebrow">How it works</p>
            <h2 className="mt-3 font-display text-3xl font-bold text-slate-950">One store, every view</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600">
              Reports, robots, ETAs, map filters, and edited hotspot coordinates are persisted once and reused
              everywhere. Dispatch and completion never drift out of sync.
            </p>
          </div>
          <div className="panel p-6">
            <p className="eyebrow">Map accuracy</p>
            <h2 className="mt-3 font-display text-3xl font-bold text-slate-950">Real live hotspots</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600">
              Western campus locations now sit on live Google Maps coordinates for cleaner building-level
              routing and sharper dispatch decisions.
            </p>
          </div>
          <div className="panel p-6">
            <p className="eyebrow">Modularity</p>
            <h2 className="mt-3 font-display text-3xl font-bold text-slate-950">Built for future services</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600">
              The same platform can support future robot attachments and workflows beyond winter operations.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="panel p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="eyebrow">Recent queue activity</p>
                <h2 className="mt-3 font-display text-3xl font-bold text-slate-950">Latest reports</h2>
              </div>
              <Link to="/admin" className="text-sm font-semibold text-western-purple">
                Open ops dashboard
              </Link>
            </div>
            <div className="mt-6 space-y-4">
              {reports.slice(0, 4).map((report) => {
                const location = locations.find((item) => item.id === report.locationId)
                return (
                  <article key={report.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{location?.name ?? report.locationId}</p>
                        <p className="mt-1 text-sm text-slate-500">{report.issueType}</p>
                      </div>
                      <PriorityChip score={report.priorityScore} />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <StatusBadge status={report.status} />
                      <SeverityBadge severity={report.severity} />
                    </div>
                  </article>
                )
              })}
            </div>
          </div>

          <div className="panel p-6">
            <p className="eyebrow">Service roadmap</p>
            <h2 className="mt-3 font-display text-3xl font-bold text-slate-950">Winter first, modular next</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600">
              The dispatch stack is already structured for more than snow. The locked service page previews how
              the same routing and fleet model can support other campus operations.
            </p>
            <Link
              to="/services"
              className="mt-8 inline-flex items-center gap-2 rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Explore service modules
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
