import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertCircle, AlertTriangle, Box, Car, CheckCircle2, Crosshair, FlaskConical, Gamepad2, HelpCircle, Info,
  Mountain, Pickaxe, ShieldCheck, Sparkles, Swords, Target, X, XCircle, type LucideIcon,
} from 'lucide-react'
import type { Game, ReviewStatus, Status } from '../types'
import { useStore } from '../lib/store'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

// ------------------------------------------------------------------ Card
export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('card', className)} {...rest}>{children}</div>
}

export function CardHeader({ title, subtitle, icon: Icon, action }: { title: ReactNode; subtitle?: ReactNode; icon?: LucideIcon; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-accent ring-1 ring-line"><Icon size={16} /></span>}
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[13px] text-ink-3">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

// ------------------------------------------------------------------ Button
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle'
export function Button({ variant = 'secondary', size = 'md', icon: Icon, iconRight: IconR, className, children, loading, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; icon?: LucideIcon; iconRight?: LucideIcon; loading?: boolean }) {
  const v: Record<BtnVariant, string> = {
    primary: 'bg-accent text-[#03141a] hover:bg-[#4fe0f4] active:bg-accent-strong shadow-[0_0_0_1px_rgb(34_211_238/0.4),0_8px_24px_-8px_rgb(34_211_238/0.5)]',
    secondary: 'bg-surface-3 text-ink ring-1 ring-line-strong hover:bg-[#232a35] active:bg-surface-2',
    subtle: 'bg-white/[0.04] text-ink-2 ring-1 ring-line hover:bg-white/[0.07] hover:text-ink',
    ghost: 'text-ink-2 hover:bg-white/[0.05] hover:text-ink',
    danger: 'bg-bad/10 text-bad ring-1 ring-bad/30 hover:bg-bad/20',
  }
  const s = { sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg', md: 'h-10 px-4 text-[14px] gap-2 rounded-xl', lg: 'h-12 px-6 text-[15px] gap-2.5 rounded-xl' }[size]
  return (
    <button
      className={cx('inline-flex select-none items-center justify-center font-semibold whitespace-nowrap transition-all duration-150 disabled:pointer-events-none disabled:opacity-45', v[variant], s, className)}
      {...rest}
    >
      {loading ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : Icon && <Icon size={size === 'sm' ? 14 : 16} />}
      {children}
      {IconR && <IconR size={size === 'sm' ? 14 : 16} />}
    </button>
  )
}

// ------------------------------------------------------------------ Badge
export type Tone = 'neutral' | 'accent' | 'violet' | 'good' | 'warn' | 'bad'
const toneCls: Record<Tone, string> = {
  neutral: 'bg-white/[0.05] text-ink-2 ring-line-strong',
  accent: 'bg-accent/10 text-accent ring-accent/25',
  violet: 'bg-violet/10 text-violet ring-violet/25',
  good: 'bg-good/10 text-good ring-good/25',
  warn: 'bg-warn/10 text-warn ring-warn/25',
  bad: 'bg-bad/10 text-bad ring-bad/25',
}
export function Badge({ tone = 'neutral', icon: Icon, children, className }: { tone?: Tone; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap ring-1 ring-inset', toneCls[tone], className)}>
      {Icon && <Icon size={12} strokeWidth={2.4} />}
      {children}
    </span>
  )
}

export const statusTone = (s: Status): Tone => ({ Excellent: 'good', Good: 'accent', Fair: 'warn', Poor: 'bad' } as const)[s]
export const statusIcon = (s: Status): LucideIcon => ({ Excellent: CheckCircle2, Good: CheckCircle2, Fair: AlertTriangle, Poor: XCircle } as const)[s]
export const statusColor = (s: Status) => ({ Excellent: 'var(--color-good)', Good: 'var(--color-accent)', Fair: 'var(--color-warn)', Poor: 'var(--color-bad)' })[s]

export function StatusBadge({ status }: { status: Status }) {
  return <Badge tone={statusTone(status)} icon={statusIcon(status)}>{status}</Badge>
}


export const reviewTone = (s: ReviewStatus): Tone =>
  ({ 'Pending Review': 'neutral', Verified: 'good', Rejected: 'bad', 'Needs Further Testing': 'warn' } as const)[s]
export const reviewIcon = (s: ReviewStatus): LucideIcon =>
  ({ 'Pending Review': HelpCircle, Verified: ShieldCheck, Rejected: XCircle, 'Needs Further Testing': FlaskConical } as const)[s]
export function ReviewBadge({ status }: { status: ReviewStatus }) {
  return <Badge tone={reviewTone(status)} icon={reviewIcon(status)}>{status}</Badge>
}

/** Transparency label: where does this information come from? */
export function SourceTag({ kind, className }: { kind: 'sample' | 'estimate' | 'simulated-ai' | 'human'; className?: string }) {
  const m = {
    sample: { t: 'Sample data', tone: 'neutral' as Tone, icon: Info, tip: 'Illustrative values written for this prototype. Not official requirements.' },
    estimate: { t: 'Illustrative estimate', tone: 'warn' as Tone, icon: AlertCircle, tip: 'Calculated by a transparent rule set. Not a benchmark or a measurement.' },
    'simulated-ai': { t: 'Simulated AI', tone: 'violet' as Tone, icon: Sparkles, tip: 'Generated by fixed rules that imitate an AI assistant. No AI model is running.' },
    human: { t: 'Human-recorded', tone: 'good' as Tone, icon: ShieldCheck, tip: 'Entered by a human tester or reviewer.' },
  }[kind]
  return (
    <Tooltip content={m.tip}>
      <Badge tone={m.tone} icon={m.icon} className={cx('cursor-help', className)}>{m.t}</Badge>
    </Tooltip>
  )
}

// ------------------------------------------------------------------ Tooltip
export function Tooltip({ content, children, side = 'top' }: { content: ReactNode; children: ReactNode; side?: 'top' | 'bottom' }) {
  const id = useId()
  return (
    <span className="group/tt relative inline-flex" tabIndex={0} aria-describedby={id}>
      {children}
      <span
        role="tooltip" id={id}
        className={cx(
          'pointer-events-none absolute left-1/2 z-50 w-max max-w-[260px] -translate-x-1/2 rounded-lg border border-line-strong bg-[#1b2129] px-3 py-2 text-[12.5px] leading-snug font-normal text-ink-2 normal-case tracking-normal opacity-0 shadow-xl transition-opacity duration-150 group-hover/tt:opacity-100 group-focus/tt:opacity-100',
          side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
        )}
      >{content}</span>
    </span>
  )
}

export function InfoTip({ content }: { content: ReactNode }) {
  return <Tooltip content={content}><HelpCircle size={14} className="cursor-help text-ink-3 hover:text-ink-2" aria-label="More info" /></Tooltip>
}

// ------------------------------------------------------------------ Forms
export function Field({ label, hint, error, children, htmlFor, tip }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string; tip?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label flex items-center gap-1.5">{label}{tip && <InfoTip content={tip} />}</label>
      {children}
      {error ? <p className="mt-1.5 flex items-center gap-1 text-[12.5px] text-bad" role="alert"><AlertCircle size={13} />{error}</p>
        : hint ? <p className="mt-1.5 text-[12.5px] text-ink-3">{hint}</p> : null}
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label, size = 'md' }: { value: T; options: readonly T[]; onChange: (v: T) => void; label: string; size?: 'sm' | 'md' }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex w-full rounded-xl bg-surface-2 p-1 ring-1 ring-line-strong">
      {options.map((o) => (
        <button
          key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)}
          className={cx('flex-1 rounded-lg font-medium transition-all', size === 'sm' ? 'px-2.5 py-1 text-[12.5px]' : 'px-3 py-1.5 text-[13.5px]',
            value === o ? 'bg-surface-3 text-ink shadow ring-1 ring-line-strong' : 'text-ink-3 hover:text-ink-2')}
        >{o}</button>
      ))}
    </div>
  )
}

// ------------------------------------------------------------------ Score ring & meter
export function ScoreRing({ score, status, size = 168, stroke = 12 }: { score: number; status: Status; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const color = statusColor(status)
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`Compatibility score ${score} out of 100, ${status}`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(255 255 255 / 0.06)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)', filter: `drop-shadow(0 0 10px ${color}55)` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <div className="num text-[44px] leading-none font-bold tracking-tight" style={{ fontSize: size * 0.27 }}>{score}</div>
        <div className="mt-1 text-[12px] text-ink-3">out of 100</div>
      </div>
    </div>
  )
}

export function Meter({ pct, tone }: { pct: number; tone: Tone }) {
  const col = { neutral: '#8a93a1', accent: 'var(--color-accent)', violet: 'var(--color-violet)', good: 'var(--color-good)', warn: 'var(--color-warn)', bad: 'var(--color-bad)' }[tone]
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: col }} />
    </div>
  )
}

// ------------------------------------------------------------------ Page header & empty state
export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div className="max-w-3xl">
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1 className="text-[26px] leading-tight font-bold tracking-tight sm:text-[30px]">{title}</h1>
        {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-white/[0.04] text-ink-3 ring-1 ring-line"><Icon size={24} /></div>
      <h4 className="text-[15px] font-semibold">{title}</h4>
      <p className="mt-1.5 max-w-sm text-[14px] text-ink-3">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Callout({ tone = 'accent', icon: Icon = Info, title, children }: { tone?: Tone; icon?: LucideIcon; title?: string; children: ReactNode }) {
  const bg = { neutral: 'bg-white/[0.03] ring-line', accent: 'bg-accent/[0.06] ring-accent/20', violet: 'bg-violet/[0.07] ring-violet/20', good: 'bg-good/[0.06] ring-good/20', warn: 'bg-warn/[0.06] ring-warn/20', bad: 'bg-bad/[0.06] ring-bad/20' }[tone]
  const fg = { neutral: 'text-ink-2', accent: 'text-accent', violet: 'text-violet', good: 'text-good', warn: 'text-warn', bad: 'text-bad' }[tone]
  return (
    <div className={cx('flex gap-3 rounded-xl p-4 ring-1 ring-inset', bg)}>
      <Icon size={18} className={cx('mt-0.5 shrink-0', fg)} />
      <div className="text-[14px] leading-relaxed text-ink-2">
        {title && <div className="mb-0.5 font-semibold text-ink">{title}</div>}
        {children}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ Modal
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; prev?.focus() }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={ref} tabIndex={-1} role="dialog" aria-modal="true"
        className={cx('animate-in relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-line-strong bg-surface shadow-2xl outline-none sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <h2 className="text-[16px] font-semibold">{title}</h2>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-white/[0.06] hover:text-ink" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({ open, title, body, confirmLabel = 'Delete', onConfirm, onClose }: { open: boolean; title: string; body: string; confirmLabel?: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Button></>}>
      <p className="text-[14px] text-ink-2">{body}</p>
    </Modal>
  )
}

// ------------------------------------------------------------------ Toasts
export function Toaster() {
  const { toasts } = useStore()
  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-[90] flex flex-col gap-2 sm:right-6 sm:bottom-6" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="animate-in glass pointer-events-auto flex items-center gap-2.5 rounded-xl px-4 py-3 text-[14px] shadow-2xl">
          {t.tone === 'success' ? <CheckCircle2 size={16} className="text-good" /> : t.tone === 'danger' ? <XCircle size={16} className="text-bad" /> : <Info size={16} className="text-accent" />}
          {t.text}
        </div>
      ))}
    </div>
  )
}

// ------------------------------------------------------------------ Game icon
function iconFor(genre: string): LucideIcon {
  if (/shooter/i.test(genre)) return Crosshair
  if (/racing|sports/i.test(genre)) return Car
  if (/sandbox|survival|farming|life sim/i.test(genre)) return Pickaxe
  if (/open-world/i.test(genre)) return Mountain
  if (/rpg|soulslike|fighting|roguelike|action/i.test(genre)) return Swords
  if (/moba|strategy/i.test(genre)) return Target
  if (/horror/i.test(genre)) return Box
  return Gamepad2
}
const hues = ['from-cyan-500/25 to-sky-700/10', 'from-violet-500/25 to-indigo-700/10', 'from-emerald-500/20 to-teal-700/10', 'from-amber-500/20 to-orange-700/10', 'from-rose-500/20 to-pink-700/10', 'from-blue-500/25 to-cyan-700/10']
export function GameIcon({ game, size = 40 }: { game: Pick<Game, 'name' | 'genre' | 'image'>; size?: number }) {
  const [broken, setBroken] = useState(false)
  if (game.image && !broken) {
    return <img src={game.image} alt="" onError={() => setBroken(true)} className="shrink-0 rounded-xl object-cover ring-1 ring-white/10" style={{ width: size, height: size }} />
  }
  const Icon = iconFor(game.genre)
  const h = hues[[...game.name].reduce((a, c) => a + c.charCodeAt(0), 0) % hues.length]
  return (
    <span className={cx('grid shrink-0 place-items-center rounded-xl bg-gradient-to-br text-ink ring-1 ring-white/10', h)} style={{ width: size, height: size }}>
      <Icon size={size * 0.45} strokeWidth={1.8} />
    </span>
  )
}

// ------------------------------------------------------------------ Chart tooltip
export function ChartTip({ active, payload, label, unit = 'FPS', note }: { active?: boolean; payload?: { name?: string; value?: number | string; color?: string; payload?: Record<string, unknown> }[]; label?: string | number; unit?: string; note?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-line-strong bg-[#161b22]/95 px-3.5 py-2.5 text-[13px] shadow-2xl backdrop-blur">
      <div className="mb-1.5 font-semibold text-ink">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-ink-2"><span className="size-2.5 rounded-sm" style={{ background: p.color }} />{p.name}</span>
          <span className="num font-semibold text-ink">{p.value} {unit}</span>
        </div>
      ))}
      <div className="mt-2 border-t border-line pt-1.5 text-[11.5px] text-ink-3">{note ?? 'Illustrative estimate, not a benchmark'}</div>
    </div>
  )
}

// ------------------------------------------------------------------ Series legend (fixed order)
export function SeriesLegend({ items }: { items: { name: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-ink-2">
      {items.map((i) => <span key={i.name} className="flex items-center gap-2"><span className="size-2.5 rounded-[3px]" style={{ background: i.color }} />{i.name}</span>)}
    </div>
  )
}
