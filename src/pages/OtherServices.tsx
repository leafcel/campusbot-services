import { Lock, Package, Sparkles } from 'lucide-react'

const services = [
  'Lawn care',
  'Litter pickup',
  'Delivery support',
  'Outdoor event setup support',
  'Path inspection',
]

export default function OtherServices() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="rounded-[2rem] border border-white/60 bg-white p-8 shadow-[0_30px_90px_rgba(26,18,44,0.08)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <p className="eyebrow">Platform Modularity</p>
            <h1 className="mt-3 font-display text-4xl font-bold text-slate-950">Other Services</h1>
            <p className="mt-4 text-sm leading-7 text-slate-600">
              The same queueing, routing, robot telemetry, and campus map foundations can support future
              attachments beyond winter response. These service modules are intentionally locked while the snow
              workflow is refined.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700">
            <Lock className="h-4 w-4" />
            Coming Soon
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {services.map((service) => (
            <button
              key={service}
              type="button"
              disabled
              title="Coming soon"
              className="group rounded-[2rem] border border-slate-200 bg-slate-50 p-5 text-left opacity-75"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-western-purple shadow-sm">
                <Package className="h-5 w-5" />
              </div>
              <p className="mt-4 font-display text-lg font-bold text-slate-900">{service}</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Locked preview. Enable once the attachment and route package is ready.
              </p>
              <p className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                <Sparkles className="h-4 w-4" />
                Coming soon
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
