import { useMemo, useState } from 'react'
import { ArrowRight, Check, FlaskConical, MessageSquare, RotateCcw, Search, ShieldCheck, Sparkles, Trash2, User, Wand2, X } from 'lucide-react'
import { simulateSuggestions } from '../lib/ai'
import { fmtDate, useStore } from '../lib/store'
import {
  Badge, Button, Callout, Card, ConfirmDialog, EmptyState, Field, Meter, PageHeader, ReviewBadge, SourceTag, Tooltip, cx, reviewIcon, reviewTone,
} from '../components/ui'
import type { AISuggestion, ReviewStatus } from '../types'

const STATUSES: ReviewStatus[] = ['Pending Review', 'Verified', 'Rejected', 'Needs Further Testing']

export function AIInsights() {
  const { ai, analyses, addSuggestions, toast, removeSuggestion } = useStore()
  const [filter, setFilter] = useState<ReviewStatus | 'All'>('All')
  const [q, setQ] = useState('')
  const [reviewer, setReviewer] = useState(() => { try { return localStorage.getItem('gamelens:reviewer') ?? '' } catch { return '' } })
  const [del, setDel] = useState<string | null>(null)

  const list = useMemo(() => ai.filter((s) => (filter === 'All' || s.status === filter) &&
    (!q || `${s.gameTitle} ${s.profileName} ${s.suggestion} ${s.category}`.toLowerCase().includes(q.toLowerCase()))), [ai, filter, q])
  const counts = Object.fromEntries(STATUSES.map((s) => [s, ai.filter((x) => x.status === s).length])) as Record<ReviewStatus, number>

  const setName = (v: string) => { setReviewer(v); try { localStorage.setItem('gamelens:reviewer', v) } catch { /* ignore */ } }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Developers & QA" title="AI Insights & Human Verification"
        subtitle="Suggestions flagged by an assistant are only hypotheses. A human reviewer decides what happens next — and real profiling, benchmarking and controlled tests decide what's true."
        actions={<Button variant="primary" icon={Wand2} disabled={!analyses.length} onClick={() => {
          const s = simulateSuggestions(analyses[0]); addSuggestions(s)
          toast(`${s.length} simulated suggestion${s.length > 1 ? 's' : ''} generated from "${analyses[0].game.name}"`)
          setFilter('Pending Review')
        }}>Generate from latest analysis</Button>} />

      <Callout tone="violet" icon={Sparkles} title="Simulated AI — no model is running">
        In this prototype, "AI" suggestions come from a fixed rule table that reads the estimate engine's output. Confidence values are illustrative. AI suggestions are never guaranteed solutions.
      </Callout>

      {/* workflow */}
      <Card className="p-4 sm:p-5">
        <ol className="grid gap-3 sm:grid-cols-4">
          {[
            { i: Sparkles, t: 'AI flags an issue', d: 'Pattern-based hypothesis', c: 'text-violet' },
            { i: User, t: 'Human reviews', d: 'Developer or QA tester', c: 'text-accent' },
            { i: FlaskConical, t: 'Real testing', d: 'Profiling & benchmarks', c: 'text-warn' },
            { i: ShieldCheck, t: 'Decision recorded', d: 'Verified, rejected, or retest', c: 'text-good' },
          ].map((s, n) => (
            <li key={s.t} className="relative flex items-center gap-3 rounded-xl bg-white/[0.02] p-3 ring-1 ring-line">
              <span className={cx('grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.04]', s.c)}><s.i size={17} /></span>
              <div><div className="text-[13.5px] font-semibold">{s.t}</div><div className="text-[12px] text-ink-3">{s.d}</div></div>
              {n < 3 && <ArrowRight size={14} className="absolute top-1/2 -right-3 z-10 hidden -translate-y-1/2 text-ink-3 sm:block" />}
            </li>
          ))}
        </ol>
      </Card>

      {/* filters */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATUSES.map((s) => {
          const Icon = reviewIcon(s)
          const tone = reviewTone(s)
          const on = filter === s
          return (
            <button key={s} onClick={() => setFilter(on ? 'All' : s)} aria-pressed={on}
              className={cx('card flex items-center gap-3 p-4 text-left transition-all hover:border-line-strong', on && 'ring-2 ring-accent/50')}>
              <span className={cx('grid size-9 place-items-center rounded-xl', { neutral: 'bg-white/[0.05] text-ink-2', good: 'bg-good/10 text-good', bad: 'bg-bad/10 text-bad', warn: 'bg-warn/10 text-warn', accent: '', violet: '' }[tone])}><Icon size={17} /></span>
              <div><div className="num text-[22px] leading-none font-bold">{counts[s]}</div><div className="mt-1 text-[12.5px] text-ink-3">{s}</div></div>
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" />
          <input className="field pl-10" placeholder="Search suggestions by game, profile or text…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search suggestions" />
        </div>
        <div className="md:w-72">
          <Field label="Reviewing as" htmlFor="rev-name"><input id="rev-name" className="field" placeholder="Your name (required to review)" value={reviewer} onChange={(e) => setName(e.target.value)} /></Field>
        </div>
        {filter !== 'All' && <Button variant="ghost" icon={X} onClick={() => setFilter('All')}>Clear filter</Button>}
      </div>

      {list.length === 0 ? (
        <Card><EmptyState icon={Sparkles} title={ai.length ? 'No suggestions match' : 'No suggestions yet'}
          body={ai.length ? 'Try a different filter or search.' : 'Run an analysis, then send it to AI review from the results page.'} /></Card>
      ) : (
        <div className="space-y-4">
          {list.map((s) => <SuggestionCard key={s.id} s={s} reviewer={reviewer} onDelete={() => setDel(s.id)} />)}
        </div>
      )}

      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Delete suggestion?" body="This removes the suggestion and its review history from this browser."
        onConfirm={() => { if (del) { removeSuggestion(del); toast('Suggestion deleted', 'info') } }} />
    </div>
  )
}

function SuggestionCard({ s, reviewer, onDelete }: { s: AISuggestion; reviewer: string; onDelete: () => void }) {
  const { reviewSuggestion, toast } = useStore()
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [open, setOpen] = useState(s.status === 'Pending Review')

  const act = (status: ReviewStatus) => {
    if (!reviewer.trim()) return setErr('Enter your name in "Reviewing as" before recording a decision.')
    if ((status === 'Rejected' || status === 'Needs Further Testing') && !note.trim()) return setErr('Add a review note explaining this decision.')
    reviewSuggestion(s.id, status, { author: reviewer.trim(), text: note.trim() || (status === 'Verified' ? 'Approved.' : ''), status, at: new Date().toISOString() })
    setNote(''); setErr(''); setOpen(false)
    toast(`Marked as ${status}`)
  }
  const confTone = s.confidence >= 70 ? 'accent' : s.confidence >= 50 ? 'violet' : 'neutral'

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="violet" icon={Sparkles}>{s.category}</Badge>
          <span className="text-[13.5px] font-semibold">{s.gameTitle}</span>
          <span className="text-[13px] text-ink-3">· {s.profileName} · {fmtDate(s.createdAt)}</span>
        </div>
        <div className="flex items-center gap-2"><ReviewBadge status={s.status} />
          <button onClick={onDelete} className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-bad/10 hover:text-bad" aria-label="Delete suggestion"><Trash2 size={15} /></button>
        </div>
      </div>
      <div className="grid gap-5 p-5 lg:grid-cols-[1fr_260px]">
        <div className="space-y-3">
          <div className="text-[13px] text-ink-3"><span className="font-medium text-ink-2">Potential issue detected:</span> {s.issue}</div>
          <div className="rounded-xl border border-violet/20 bg-violet/[0.06] p-4">
            <div className="mb-1 flex items-center gap-2 text-[12px] font-semibold tracking-wide text-violet uppercase"><Sparkles size={13} />AI suggestion <SourceTag kind="simulated-ai" className="ml-1 normal-case tracking-normal" /></div>
            <div className="text-[15.5px] font-semibold">"{s.suggestion}"</div>
          </div>
          <div className="text-[14px] leading-relaxed text-ink-2"><span className="font-medium text-ink">Explanation: </span>{s.explanation}</div>
        </div>
        <div className="space-y-3 rounded-xl bg-white/[0.02] p-4 ring-1 ring-line">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[13px]">
              <Tooltip content="Illustrative only. In this prototype it reflects how far inputs are from the rule's threshold — not a statistical probability.">
                <span className="cursor-help border-b border-dashed border-ink-3 text-ink-3">Confidence (illustrative)</span>
              </Tooltip>
              <span className="num font-semibold">{s.confidence}%</span>
            </div>
            <Meter pct={s.confidence} tone={confTone} />
          </div>
          <div className="text-[12.5px] leading-relaxed text-ink-3">Not a guaranteed solution. Must be verified with profiling, benchmarking and controlled testing.</div>
        </div>
      </div>

      {s.notes.length > 0 && (
        <div className="border-t border-line px-5 py-4">
          <div className="mb-2 flex items-center gap-2 text-[12.5px] font-semibold text-ink-3"><MessageSquare size={14} />Review history</div>
          <ul className="space-y-2">
            {s.notes.map((n, i) => (
              <li key={i} className="flex gap-3 text-[13.5px]">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-3 text-[11px] font-bold text-ink-2">{n.author.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{n.author}</span><ReviewBadge status={n.status} /><span className="text-[12px] text-ink-3">{fmtDate(n.at, true)}</span></div>
                  {n.text && <p className="mt-0.5 text-ink-2">{n.text}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="border-t border-line bg-white/[0.012] px-5 py-4">
        {open ? (
          <div className="space-y-3">
            <Field label="Review note" htmlFor={`n-${s.id}`} error={err} hint="Describe what you tested and what you observed. Required to reject or request more testing.">
              <textarea id={`n-${s.id}`} rows={2} className={cx('field resize-y', err && 'field-error')} value={note} onChange={(e) => { setNote(e.target.value); setErr('') }} placeholder="e.g. Tested in the market district, 3 runs: +6 FPS average, no visible quality loss." />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" className="!text-good" icon={Check} onClick={() => act('Verified')}>Approve (Verified)</Button>
              <Button size="sm" variant="secondary" className="!text-warn" icon={FlaskConical} onClick={() => act('Needs Further Testing')}>Needs further testing</Button>
              <Button size="sm" variant="secondary" className="!text-bad" icon={X} onClick={() => act('Rejected')}>Reject</Button>
              {s.status !== 'Pending Review' && <Button size="sm" variant="ghost" onClick={() => { setOpen(false); setErr('') }}>Cancel</Button>}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] text-ink-3">{s.status === 'Pending Review' ? 'Awaiting a human decision.' : `Decision recorded by ${s.notes.at(-1)?.author ?? 'a reviewer'}.`}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="subtle" icon={MessageSquare} onClick={() => setOpen(true)}>Add review</Button>
              {s.status !== 'Pending Review' && <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => { reviewSuggestion(s.id, 'Pending Review'); setOpen(true) }}>Reopen</Button>}
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}
