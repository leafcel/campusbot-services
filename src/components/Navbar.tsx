import { Bot, Menu, Snowflake, X, MapPinned, ClipboardList, LayoutDashboard, FilePlus2, Lock, Layers3 } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'

const baseLinks = [
  { to: '/', label: 'Home', icon: Snowflake },
  { to: '/report', label: 'Submit Report', icon: FilePlus2 },
  { to: '/my-reports', label: 'My Reports', icon: ClipboardList },
  { to: '/map', label: 'Campus Map', icon: MapPinned },
  { to: '/services', label: 'Other Services', icon: Layers3 },
]

export default function Navbar() {
  const { preferences, setOpsMode } = useApp()
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  const links = preferences.isOpsMode
    ? [...baseLinks, { to: '/admin', label: 'Ops Dashboard', icon: LayoutDashboard }]
    : baseLinks

  const isActive = (target: string) =>
    target === '/' ? location.pathname === '/' : location.pathname.startsWith(target)

  return (
    <nav className="sticky top-0 z-50 border-b border-white/10 bg-[rgba(37,19,63,0.88)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-western-gold text-western-purple shadow-[0_12px_32px_rgba(240,188,66,0.25)]">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-sm font-bold tracking-[0.16em] text-white">CAMPUSBOT SERVICES</p>
            <p className="text-xs uppercase tracking-[0.18em] text-white">Modular Campus Operations</p>
          </div>
        </Link>

        <div className="hidden items-center gap-2 lg:flex">
          {links.map((link) => {
            const Icon = link.icon
            const active = isActive(link.to)
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? 'bg-white text-western-purple shadow-sm'
                    : 'text-white hover:bg-white/16 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            )
          })}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setOpsMode(!preferences.isOpsMode)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              preferences.isOpsMode
                ? 'border-western-gold bg-western-gold text-western-purple'
                : 'border-white/20 bg-white/8 text-white hover:bg-white/14'
            }`}
          >
            <Lock className="h-4 w-4" />
            {preferences.isOpsMode ? 'Ops View' : 'User View'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white lg:hidden"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[rgba(37,19,63,0.97)] px-4 py-4 lg:hidden">
          <div className="space-y-2">
            {links.map((link) => {
              const Icon = link.icon
              const active = isActive(link.to)
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold ${
                    active
                      ? 'bg-white text-western-purple'
                      : 'bg-white/8 text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </nav>
  )
}
