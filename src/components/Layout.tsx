import { useEffect, useId, useState, type ReactNode } from 'react'
import {
  BookOpen, ClipboardCheck, Columns3, FolderClock, LayoutDashboard, Menu, ScanSearch, Sparkles, X, type LucideIcon,
} from 'lucide-react'
import { cx } from './ui'
import { useNav, useStore, type Route } from '../lib/store'

const NAV: { id: Route; label: string; icon: LucideIcon; group: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Players' },
  { id: 'analyzer', label: 'Game Analyzer', icon: ScanSearch, group: 'Players' },
  { id: 'compare', label: 'Hardware Comparison', icon: Columns3, group: 'Players' },
  { id: 'ai', label: 'AI Insights & Review', icon: Sparkles, group: 'Developers & QA' },
  { id: 'qa', label: 'QA Testing Center', icon: ClipboardCheck, group: 'Developers & QA' },
  { id: 'reports', label: 'Reports & History', icon: FolderClock, group: 'Records' },
  { id: 'about', label: 'Methodology', icon: BookOpen, group: 'Records' },
]

export function Logo() {
  const gid = useId().replace(/:/g, '')
  return (
    <div className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#22d3ee" /><stop offset="1" stopColor="#a78bfa" /></linearGradient>
        </defs>
        <rect x="1" y="1" width="30" height="30" rx="9" fill="#0f1217" stroke={`url(#${gid})`} strokeWidth="1.5" />
        <circle cx="16" cy="16" r="7" fill="none" stroke={`url(#${gid})`} strokeWidth="2.2" />
        <circle cx="16" cy="16" r="2.6" fill="#22d3ee" />
        <path d="M21.5 21.5 25 25" stroke="#a78bfa" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <div className="leading-none">
        <div className="text-[16px] font-bold tracking-tight">GameLens</div>
        <div className="mt-1 text-[10.5px] font-medium tracking-wide text-ink-3">STS PROTOTYPE</div>
      </div>
    </div>
  )
}

function NavList({ route, onPick }: { route: Route; onPick: () => void }) {
  const go = useNav()
  const { ai } = useStore()
  const pending = ai.filter((a) => a.status === 'Pending Review').length
  const active = (id: Route) => route === id || (id === 'analyzer' && route.startsWith('results-'))
  let last = ''
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Main">
      {NAV.map((n, idx) => {
        const head = n.group !== last ? n.group : null
        last = n.group
        return (
          <div key={n.id}>
            {head && <div className={cx('mb-2 px-3 text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase', idx > 0 && 'mt-6')}>{head}</div>}
            <button
              onClick={() => { go(n.id); onPick() }}
              aria-current={active(n.id) ? 'page' : undefined}
              className={cx(
                'group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors',
                active(n.id) ? 'bg-white/[0.06] text-ink' : 'text-ink-2 hover:bg-white/[0.035] hover:text-ink',
              )}
            >
              {active(n.id) && <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-accent" />}
              <n.icon size={18} className={active(n.id) ? 'text-accent' : 'text-ink-3 group-hover:text-ink-2'} />
              <span className="flex-1 text-left">{n.label}</span>
              {n.id === 'ai' && pending > 0 && (
                <span className="num rounded-full bg-violet/15 px-2 py-0.5 text-[11px] font-semibold text-violet" aria-label={`${pending} pending reviews`}>{pending}</span>
              )}
            </button>
          </div>
        )
      })}
    </nav>
  )
}

function SideFooter() {
  return (
    <div className="rounded-xl border border-line bg-white/[0.02] p-3.5 text-[12.5px] leading-relaxed text-ink-3">
      <div className="mb-1 font-semibold text-ink-2">Transparency notice</div>
      All FPS values and scores are illustrative estimates from sample data and simple rules. Nothing here is a real benchmark or a live AI model.
      <div className="mt-2">
        Game data from <a className="text-accent hover:underline" href="https://rawg.io" target="_blank" rel="noreferrer">RAWG</a>
      </div>
    </div>
  )
}

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const { persistent } = useStore()
  useEffect(() => setOpen(false), [route])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
  }, [open])

  return (
    <div className="min-h-dvh">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-line bg-[#0b0d11] px-4 py-5 lg:flex">
        <div className="px-2 pb-6"><Logo /></div>
        <div className="flex-1 overflow-y-auto"><NavList route={route} onPick={() => {}} /></div>
        <SideFooter />
      </aside>

      {/* mobile top bar */}
      <header className="glass sticky top-0 z-40 flex h-14 items-center justify-between border-x-0 border-t-0 px-4 lg:hidden">
        <Logo />
        <button onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-xl text-ink-2 hover:bg-white/[0.06]" aria-label="Open navigation" aria-expanded={open}>
          <Menu size={20} />
        </button>
      </header>

      {/* mobile drawer */}
      <div className={cx('fixed inset-0 z-50 lg:hidden', open ? '' : 'pointer-events-none')} aria-hidden={!open}>
        <div className={cx('absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity', open ? 'opacity-100' : 'opacity-0')} onClick={() => setOpen(false)} />
        <aside className={cx('absolute inset-y-0 left-0 flex w-[84%] max-w-[300px] flex-col border-r border-line bg-[#0b0d11] px-4 py-4 transition-transform duration-200', open ? 'translate-x-0' : '-translate-x-full')}>
          <div className="mb-6 flex items-center justify-between px-2">
            <Logo />
            <button onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-lg text-ink-3 hover:bg-white/[0.06]" aria-label="Close navigation"><X size={18} /></button>
          </div>
          <div className="flex-1 overflow-y-auto"><NavList route={route} onPick={() => setOpen(false)} /></div>
          <SideFooter />
        </aside>
      </div>

      <main id="main" className="lg:pl-[264px]">
        {!persistent && (
          <div className="border-b border-warn/20 bg-warn/[0.06] px-4 py-2 text-center text-[13px] text-warn">
            Browser storage is unavailable here, so changes last only until you reload.
          </div>
        )}
        <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">{children}</div>
      </main>
    </div>
  )
}
