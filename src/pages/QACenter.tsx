import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, ClipboardCheck, FolderClock, RotateCcw, Save, ShieldCheck, XCircle } from 'lucide-react'
import { QA_CRITERIA } from '../data/catalog'
import { GAMES } from '../data/games'
import { intent } from '../lib/intent'
import { qaOverall } from '../lib/report'
import { fmtDate, uid, useNav, useStore } from '../lib/store'
import { Badge, Button, Callout, Card, CardHeader, Field, InfoTip, PageHeader, SourceTag, cx, type Tone } from '../components/ui'
import type { QAReport, Rating } from '../types'

const RATINGS: { v: Rating; icon: typeof CheckCircle2; on: string }[] = [
  { v: 'Pass', icon: CheckCircle2, on: 'bg-good/15 text-good ring-good/50' },
  { v: 'Needs Improvement', icon: AlertTriangle, on: 'bg-warn/15 text-warn ring-warn/50' },
  { v: 'Fail', icon: XCircle, on: 'bg-bad/15 text-bad ring-bad/50' },
]

export const overallTone = (o: ReturnType<typeof qaOverall>): Tone => ({ Pass: 'good', 'Needs Improvement': 'warn', Fail: 'bad', Incomplete: 'neutral' } as const)[o]

type Errors = Partial<Record<'game' | 'profile' | 'tester' | 'ratings' | 'reviewer' | 'attested', string>>

function blank(): Omit<QAReport, 'id' | 'createdAt'> {
  return { gameTitle: intent.qaGameTitle ?? '', profileName: intent.qaProfileName ?? '', buildVersion: '', tester: '', ratings: {}, observations: {}, reviewer: '', reviewerNotes: '', attested: false }
}

export function QACenter() {
  const go = useNav()
  const { allProfiles, analyses, qa, saveQA, toast } = useStore()
  const [f, setF] = useState(() => { const b = blank(); intent.qaGameTitle = intent.qaProfileName = undefined; return b })
  const [errors, setErrors] = useState<Errors>({})
  const gameTitles = useMemo(() => [...new Set([...analyses.filter((a) => a.game.source === 'rawg' || a.game.source === 'custom').map((a) => a.game.name), ...GAMES.map((g) => g.name)])], [analyses])

  const rated = QA_CRITERIA.filter((c) => f.ratings[c.key]).length
  const overall = qaOverall(f)
  const counts = { Pass: 0, 'Needs Improvement': 0, Fail: 0 } as Record<Rating, number>
  QA_CRITERIA.forEach((c) => { const r = f.ratings[c.key]; if (r) counts[r]++ })

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => { setF((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k === 'gameTitle' ? 'game' : k === 'profileName' ? 'profile' : k]: undefined })) }

  const save = () => {
    const e: Errors = {}
    if (!f.gameTitle) e.game = 'Select the game you tested.'
    if (!f.profileName) e.profile = 'Select the hardware profile used for testing.'
    if (!f.tester.trim()) e.tester = 'Enter the tester\'s name.'
    if (rated < QA_CRITERIA.length) e.ratings = `Rate all ${QA_CRITERIA.length} criteria (${QA_CRITERIA.length - rated} left).`
    if (!f.reviewer.trim()) e.reviewer = 'A human reviewer must sign off on the report.'
    if (!f.attested) e.attested = 'Confirm that results come from actual testing.'
    setErrors(e)
    if (Object.keys(e).length) { toast('Report not saved — please complete the highlighted fields.', 'danger'); return }
    saveQA({ ...f, id: uid('q'), createdAt: new Date().toISOString() })
    toast('QA report saved')
    setF(blank()); setErrors({})
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Developers & QA" title="QA Testing Center"
        subtitle="Record what actually happened when the game ran on real hardware. Estimates and AI suggestions are only useful once a person has tested them."
        actions={<Button variant="ghost" icon={FolderClock} onClick={() => go('reports')}>Saved reports ({qa.length})</Button>} />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardHeader title="Test session" icon={ClipboardCheck} subtitle="What was tested, on what, and by whom" />
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <Field label="Game" htmlFor="qa-game" error={errors.game}>
                <select id="qa-game" className={cx('field', errors.game && 'field-error')} value={f.gameTitle} onChange={(e) => set('gameTitle', e.target.value)}>
                  <option value="">Select a game…</option>
                  {gameTitles.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Hardware profile" htmlFor="qa-prof" error={errors.profile}>
                <select id="qa-prof" className={cx('field', errors.profile && 'field-error')} value={f.profileName} onChange={(e) => set('profileName', e.target.value)}>
                  <option value="">Select a profile…</option>
                  {allProfiles.map((p) => <option key={p.id}>{p.name}</option>)}
                </select>
              </Field>
              <Field label="Tester name" htmlFor="qa-tester" error={errors.tester}>
                <input id="qa-tester" className={cx('field', errors.tester && 'field-error')} value={f.tester} onChange={(e) => set('tester', e.target.value)} placeholder="e.g. J. Santos" />
              </Field>
              <Field label="Build / version (optional)" htmlFor="qa-build">
                <input id="qa-build" className="field" value={f.buildVersion} onChange={(e) => set('buildVersion', e.target.value)} placeholder="e.g. v1.2.0 / patch 2.1" />
              </Field>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Testing checklist" icon={CheckCircle2} subtitle="Mark each criterion and note what you observed" action={<Badge tone={rated === QA_CRITERIA.length ? 'good' : 'neutral'}>{rated}/{QA_CRITERIA.length} rated</Badge>} />
            {errors.ratings && <div className="px-5 pt-4 sm:px-6"><Callout tone="bad">{errors.ratings}</Callout></div>}
            <ul className="divide-y divide-line">
              {QA_CRITERIA.map((c, i) => {
                const val = f.ratings[c.key]
                const missing = errors.ratings && !val
                return (
                  <li key={c.key} className={cx('grid gap-3 px-5 py-4 sm:px-6 lg:grid-cols-[220px_1fr]', missing && 'bg-bad/[0.03]')}>
                    <div>
                      <div className="flex items-center gap-2 font-semibold"><span className="num text-[12px] text-ink-3">{String(i + 1).padStart(2, '0')}</span>{c.label}<InfoTip content={c.hint} /></div>
                      <p className="mt-0.5 text-[12.5px] text-ink-3 lg:pr-4">{c.hint}</p>
                    </div>
                    <div className="space-y-2.5">
                      <div role="radiogroup" aria-label={c.label} className="grid grid-cols-3 gap-2">
                        {RATINGS.map((r) => (
                          <button key={r.v} type="button" role="radio" aria-checked={val === r.v}
                            onClick={() => { setF((x) => ({ ...x, ratings: { ...x.ratings, [c.key]: r.v } })); setErrors((e) => ({ ...e, ratings: undefined })) }}
                            className={cx('flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[12.5px] font-semibold ring-1 transition-all sm:text-[13px]',
                              val === r.v ? r.on : 'text-ink-3 ring-line-strong hover:text-ink-2 hover:ring-white/20')}>
                            <r.icon size={14} className="hidden sm:block" />{r.v}
                          </button>
                        ))}
                      </div>
                      <textarea rows={1} aria-label={`${c.label} observations`} className="field min-h-[42px] resize-y py-2 text-[14px]" placeholder="Observations (optional)"
                        value={f.observations[c.key] ?? ''} onChange={(e) => setF((x) => ({ ...x, observations: { ...x.observations, [c.key]: e.target.value } }))} />
                    </div>
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Human reviewer sign-off" icon={ShieldCheck} subtitle="A second person checks the report before it counts" action={<SourceTag kind="human" />} />
            <div className="space-y-4 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Reviewer name" htmlFor="qa-rev" error={errors.reviewer}>
                  <input id="qa-rev" className={cx('field', errors.reviewer && 'field-error')} value={f.reviewer} onChange={(e) => set('reviewer', e.target.value)} placeholder="e.g. A. Reyes" />
                </Field>
                <Field label="Reviewer notes" htmlFor="qa-notes">
                  <input id="qa-notes" className="field" value={f.reviewerNotes} onChange={(e) => set('reviewerNotes', e.target.value)} placeholder="Context, follow-ups, retest requests…" />
                </Field>
              </div>
              <label className={cx('flex cursor-pointer items-start gap-3 rounded-xl p-4 ring-1', errors.attested ? 'bg-bad/[0.05] ring-bad/40' : 'bg-white/[0.02] ring-line')}>
                <input type="checkbox" checked={f.attested} onChange={(e) => set('attested', e.target.checked)} className="mt-0.5 size-4 accent-[#22d3ee]" />
                <span className="text-[14px]"><span className="font-medium">I confirm these results were observed in actual testing on the listed hardware</span>
                  <span className="mt-0.5 block text-[12.5px] text-ink-3">Not copied from GameLens estimates or AI suggestions.</span></span>
              </label>
              {errors.attested && <p className="-mt-2 text-[12.5px] text-bad">{errors.attested}</p>}
            </div>
          </Card>
        </div>

        {/* summary */}
        <div className="space-y-4 xl:sticky xl:top-8 xl:self-start">
          <Card className="p-5">
            <div className="text-[13px] font-medium text-ink-3">Overall testing status</div>
            <div className="mt-2 flex items-center gap-3">
              <span className={cx('text-[24px] font-bold', { good: 'text-good', warn: 'text-warn', bad: 'text-bad', neutral: 'text-ink-2', accent: '', violet: '' }[overallTone(overall)])}>{overall}</span>
            </div>
            <p className="mt-1 text-[12.5px] text-ink-3">Any Fail → Fail. Any Needs Improvement → Needs Improvement. All Pass → Pass.</p>
            <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="bg-good transition-all" style={{ width: `${(counts.Pass / QA_CRITERIA.length) * 100}%` }} />
              <div className="bg-warn transition-all" style={{ width: `${(counts['Needs Improvement'] / QA_CRITERIA.length) * 100}%` }} />
              <div className="bg-bad transition-all" style={{ width: `${(counts.Fail / QA_CRITERIA.length) * 100}%` }} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[12px]">
              <div className="rounded-lg bg-white/[0.02] py-2 ring-1 ring-line"><div className="num text-[18px] font-bold text-good">{counts.Pass}</div>Pass</div>
              <div className="rounded-lg bg-white/[0.02] py-2 ring-1 ring-line"><div className="num text-[18px] font-bold text-warn">{counts['Needs Improvement']}</div>Improve</div>
              <div className="rounded-lg bg-white/[0.02] py-2 ring-1 ring-line"><div className="num text-[18px] font-bold text-bad">{counts.Fail}</div>Fail</div>
            </div>
            <div className="mt-5 flex gap-2">
              <Button variant="primary" icon={Save} className="flex-1" onClick={save}>Save test report</Button>
              <Button variant="ghost" icon={RotateCcw} aria-label="Reset form" onClick={() => { setF(blank()); setErrors({}) }} />
            </div>
          </Card>
          <Callout tone="accent" title="Why manual testing?">Automated estimates can't see stutter, crashes, driver bugs, overheating, or whether the game is actually fun on that PC. People can.</Callout>
          <Card className="overflow-hidden">
            <CardHeader title="Recent reports" />
            {qa.length === 0 ? <p className="px-5 py-6 text-[13.5px] text-ink-3">No saved reports yet.</p> : (
              <ul className="divide-y divide-line">
                {qa.slice(0, 4).map((r) => {
                  const o = qaOverall(r)
                  return (
                    <li key={r.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div className="min-w-0"><div className="truncate text-[14px] font-medium">{r.gameTitle}</div><div className="truncate text-[12px] text-ink-3">{r.profileName} · {fmtDate(r.createdAt)}</div></div>
                      <Badge tone={overallTone(o)}>{o}</Badge>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
