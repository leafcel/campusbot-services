import { ArrowRight, Bot, MapPinned, Phone, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="border-t border-white/8 bg-[linear-gradient(180deg,#24133b_0%,#180d2a_100%)] text-white/90">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.2fr_0.8fr_0.8fr] lg:px-8">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-western-gold text-western-purple shadow-[0_12px_32px_rgba(240,188,66,0.18)]">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold tracking-[0.16em] text-white">CAMPUSBOT SERVICES</p>
              <p className="text-xs uppercase tracking-[0.18em] text-white">Modular Campus Operations</p>
            </div>
          </div>
          <p className="mt-4 max-w-xl text-sm leading-7 text-white/82">
            A modular operations platform for winter campus response, precise mapping, robot dispatch,
            and future autonomous services beyond snow.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold">
              <Bot className="h-4 w-4 text-western-gold" />
              Simulated fleet dispatch
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold">
              <MapPinned className="h-4 w-4 text-western-gold" />
              Google Maps accuracy
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold">
              <ShieldCheck className="h-4 w-4 text-western-gold" />
              Local state persistence
            </span>
          </div>
        </div>

        <div>
          <p className="font-display text-sm font-bold tracking-[0.14em] text-white">Explore</p>
          <div className="mt-4 space-y-3 text-sm">
            {[
              { to: '/report', label: 'Submit a Report' },
              { to: '/map', label: 'Campus Map' },
              { to: '/services', label: 'Other Services' },
              { to: '/admin', label: 'Ops Dashboard' },
            ].map((link) => (
              <Link key={link.to} to={link.to} className="flex items-center gap-2 text-white/88 transition hover:text-white">
                <ArrowRight className="h-4 w-4 text-western-gold" />
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <p className="font-display text-sm font-bold tracking-[0.14em] text-white">Support</p>
          <div className="mt-4 space-y-4 text-sm">
            <p className="rounded-3xl border border-white/10 bg-white/5 p-4 leading-6">
              Facilities Operations
              <br />
              facilities@example.com
            </p>
            <p className="rounded-3xl border border-white/10 bg-white/5 p-4 leading-6">
              Campus Safety
              <br />
              <Phone className="mr-2 inline h-4 w-4 text-western-gold" />
              555-0100
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/8 px-4 py-5 text-center text-xs text-white/74">
        CampusBot Services prototype. London, Ontario. Map data and routing are for demonstration only.
      </div>
    </footer>
  )
}
