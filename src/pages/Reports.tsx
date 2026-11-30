import { useMemo, useState } from 'react'
import { ClipboardCheck, Columns3, Cpu, Eye, RotateCcw, ScanSearch, Search, Trash2 } from 'lucide-react'
import { QA_CRITERIA } from '../data/catalog'
import { RES_LABEL, RES_SHORT, check, range, shownFps } from '../lib/check'
import { VerdictBadge } from '../components/Verdict'
import { comparisonText, profileText, qaOverall, qaText } from '../lib/report'
import { fmtDate, useNav, useStore } from '../lib/store'
import { ExportActions, PrintSheet } from '../components/ExportActions'
import { Badge, Button, Card, ConfirmDialog, EmptyState, GameIcon, Modal, PageHeader, SourceTag, StatusBadge, cx } from '../components/ui'
import { overallTone } from './QACenter'
import type { ComparisonRecord, HardwareProfile, QAReport } from '../types'

type Tab = 'analyses' | 'profiles' | 'qa' | 'comparisons'

export function Reports() {
  const go = useNav()
  const s = useStore()
  const [tab, setTab] = useState<Tab>('analyses')
  const [q, setQ] = useState('')
  const [del, setDel] = useState<{ kind: Tab; id: string; label: string } | null>(null)
  const [reset, setReset] = useState(false)
  const [openQA, setOpenQA] = useState<QAReport | null>(null)
  const [openCmp, setOpenCmp] = useState<ComparisonRecord | null>(null)
  const [openProf, setOpenProf] = useState<HardwareProfile | null>(null)

  const m = (t: string) => !q || t.toLowerCase().includes(q.toLowerCase())
  const analyses = useMemo(() => s.analyses.filter((a) => m(`${a.game.name} ${a.game.genre} ${a.profileName}`)).map((a) => ({ a, r: check(a.game, a.query) })), [s.analyses, q])
  const profiles = s.allProfiles.filter((p) => m(`${p.name} ${p.hw.cpu} ${p.hw.gpu}`))
  const qa = s.qa.filter((r) => m(`${r.gameTitle} ${r.profileName} ${r.tester}`))
  const cmps = s.comparisons.filter((c) => m(c.gameTitle))

  const tabs: { id: Tab; label: string; icon: typeof Cpu; n: number }[] = [
    { id: 'analyses', label: 'Game analyses', icon: ScanSearch, n: s.analyses.length },
    { id: 'profiles', label: 'Hardware profiles', icon: Cpu, n: s.allProfiles.length },
    { id: 'qa', label: 'QA reports', icon: ClipboardCheck, n: s.qa.length },
    { id: 'comparisons', label: 'Comparisons', icon: Columns3, n: s.comparisons.length },
  ]

  const doDelete = () => {
    if (!del) return
    if (del.kind === 'analyses') s.removeAnalysis(del.id)
    if (del.kind === 'profiles') s.removeProfile(del.id)
    if (del.kind === 'qa') s.removeQA(del.id)
    if (del.kind === 'comparisons') s.removeComparison(del.id)
    s.toast(`Deleted "${del.label}"`, 'info')
  }

  const DelBtn = ({ kind, id, label }: { kind: Tab; id: string; label: string }) => (
    <button onClick={() => setDel({ kind, id, label })} className="grid size-9 place-items-center rounded-lg text-ink-3 transition-colors hover:bg-bad/10 hover:text-bad" aria-label={`Delete ${label}`}><Trash2 size={16} /></button>
  )
  const Row = ({ children }: { children: React.ReactNode }) => <li className="flex flex-wrap items-center gap-3 px-5 py-3.5 hover:bg-white/[0.015] sm:flex-nowrap">{children}</li>

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Records" title="Reports & History" subtitle="Everything is stored in this browser's local storage. Open, export or delete any record."
        actions={<Button variant="ghost" icon={RotateCcw} onClick={() => setReset(true)}>Reset sample data</Button>} />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-surface-2 p-1 ring-1 ring-line-strong" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={cx('flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-[13.5px] font-medium transition-colors',
                tab === t.id ? 'bg-surface-3 text-ink shadow ring-1 ring-line-strong' : 'text-ink-3 hover:text-ink-2')}>
              <t.icon size={15} />{t.label}<span className="num rounded-full bg-white/[0.06] px-1.5 text-[11.5px]">{t.n}</span>
            </button>
          ))}
        </div>
        <div className="relative lg:w-72">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" />
          <input className="field pl-10" placeholder="Search records…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search records" />
        </div>
      </div>

      <Card className="overflow-hidden">
        {tab === 'analyses' && (analyses.length === 0 ? (
          <EmptyState icon={ScanSearch} title={q ? 'No matching analyses' : 'No analyses saved'} body={q ? 'Try a different search.' : 'Analyses you run appear here.'}
            action={!q && <Button variant="primary" onClick={() => go('analyzer')}>Benchmark a game</Button>} />
        ) : (
          <ul className="divide-y divide-line">
            {analyses.map(({ a, r }) => (
              <Row key={a.id}>
                <GameIcon game={a.game} size={38} />
                <div className="min-w-0 flex-1 basis-[calc(100%-56px)] sm:basis-auto">
                  <div className="flex flex-wrap items-center gap-2 font-medium">{a.game.name}{a.sample && <Badge>Sample</Badge>}{a.game.source === 'rawg' && <Badge tone="violet">RAWG</Badge>}</div>
                  <div className="truncate text-[12.5px] text-ink-3">{a.profileName} · {RES_SHORT[a.query.res]} · target {a.query.target} fps · {fmtDate(a.createdAt, true)}</div>
                </div>
                <div className="num w-24 text-right text-[14px] font-semibold">{r.ramShort ? '—' : range(shownFps(r))}<div className="text-[11px] font-normal text-ink-3">est. fps</div></div>
                <div className="w-28"><VerdictBadge status={r.status} target={a.query.target} /></div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="subtle" icon={Eye} onClick={() => go(`results-${a.id}`)}>Open</Button>
                  <DelBtn kind="analyses" id={a.id} label={a.game.name} />
                </div>
              </Row>
            ))}
          </ul>
        ))}

        {tab === 'profiles' && (profiles.length === 0 ? <EmptyState icon={Cpu} title="No matching profiles" body="Try a different search." /> : (
          <ul className="divide-y divide-line">
            {profiles.map((p) => (
              <Row key={p.id}>
                <span className="grid size-[38px] place-items-center rounded-xl bg-white/[0.04] text-accent ring-1 ring-line"><Cpu size={18} /></span>
                <div className="min-w-0 flex-1 basis-[calc(100%-56px)] sm:basis-auto">
                  <div className="flex flex-wrap items-center gap-2 font-medium">{p.name}<Badge>{p.cls}</Badge>{p.builtIn && <Badge tone="accent">Built-in</Badge>}</div>
                  <div className="truncate text-[12.5px] text-ink-3">{p.hw.gpu} · {p.hw.cpu} · {p.hw.ram} GB · {p.hw.form}</div>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="subtle" icon={Eye} onClick={() => setOpenProf(p)}>Open</Button>
                  {p.builtIn ? <span className="size-9" aria-hidden /> : <DelBtn kind="profiles" id={p.id} label={p.name} />}
                </div>
              </Row>
            ))}
          </ul>
        ))}

        {tab === 'qa' && (qa.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title={q ? 'No matching reports' : 'No QA reports yet'} body={q ? 'Try a different search.' : 'Save a test session in the QA Testing Center.'}
            action={!q && <Button variant="primary" onClick={() => go('qa')}>Open QA Center</Button>} />
        ) : (
          <ul className="divide-y divide-line">
            {qa.map((r) => {
              const o = qaOverall(r)
              return (
                <Row key={r.id}>
                  <span className="grid size-[38px] place-items-center rounded-xl bg-white/[0.04] text-good ring-1 ring-line"><ClipboardCheck size={18} /></span>
                  <div className="min-w-0 flex-1 basis-[calc(100%-56px)] sm:basis-auto">
                    <div className="flex flex-wrap items-center gap-2 font-medium">{r.gameTitle}{r.sample && <Badge>Sample</Badge>}</div>
                    <div className="truncate text-[12.5px] text-ink-3">{r.profileName} · Tester {r.tester} · Reviewer {r.reviewer} · {fmtDate(r.createdAt)}</div>
                  </div>
                  <Badge tone={overallTone(o)}>{o}</Badge>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="subtle" icon={Eye} onClick={() => setOpenQA(r)}>Open</Button>
                    <DelBtn kind="qa" id={r.id} label={`${r.gameTitle} QA report`} />
                  </div>
                </Row>
              )
            })}
          </ul>
        ))}

        {tab === 'comparisons' && (cmps.length === 0 ? (
          <EmptyState icon={Columns3} title={q ? 'No matching comparisons' : 'No saved comparisons'} body={q ? 'Try a different search.' : 'Use "Save comparison" on the Hardware Comparison page.'}
            action={!q && <Button variant="primary" onClick={() => go('compare')}>Compare hardware</Button>} />
        ) : (
          <ul className="divide-y divide-line">
            {cmps.map((c) => (
              <Row key={c.id}>
                <span className="grid size-[38px] place-items-center rounded-xl bg-white/[0.04] text-violet ring-1 ring-line"><Columns3 size={18} /></span>
                <div className="min-w-0 flex-1 basis-[calc(100%-56px)] sm:basis-auto">
                  <div className="font-medium">{c.gameTitle}</div>
                  <div className="truncate text-[12.5px] text-ink-3">{RES_SHORT[c.res]} · {c.target} fps · {c.rows.map((r) => `${r.profileName.split(' ')[0]} ~${r.fps}`).join(' · ')} · {fmtDate(c.createdAt)}</div>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="subtle" icon={Eye} onClick={() => setOpenCmp(c)}>Open</Button>
                  <DelBtn kind="comparisons" id={c.id} label={`${c.gameTitle} comparison`} />
                </div>
              </Row>
            ))}
          </ul>
        ))}
      </Card>
      <p className="text-[12.5px] text-ink-3">Tip: "Print / PDF" uses your browser's print dialog — choose "Save as PDF". To export an analysis, open it and use the buttons at the top of the results page.</p>

      {/* modals */}
      <Modal open={!!openQA} onClose={() => setOpenQA(null)} title="QA test report" wide footer={openQA && <ExportActions title={`GameLens QA - ${openQA.gameTitle}`} text={qaText(openQA)} />}>
        {openQA && <>
          <PrintSheet text={qaText(openQA)} />
          <div className="mb-4 flex flex-wrap items-center gap-2"><span className="text-[17px] font-semibold">{openQA.gameTitle}</span><Badge tone={overallTone(qaOverall(openQA))}>{qaOverall(openQA)}</Badge><SourceTag kind="human" /></div>
          <div className="mb-4 grid gap-2 text-[13.5px] sm:grid-cols-2">
            <div><span className="text-ink-3">Hardware: </span>{openQA.profileName}</div><div><span className="text-ink-3">Build: </span>{openQA.buildVersion || '—'}</div>
            <div><span className="text-ink-3">Tester: </span>{openQA.tester}</div><div><span className="text-ink-3">Date: </span>{fmtDate(openQA.createdAt, true)}</div>
          </div>
          <ul className="divide-y divide-line rounded-xl ring-1 ring-line">
            {QA_CRITERIA.map((c) => {
              const v = openQA.ratings[c.key]
              return (
                <li key={c.key} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2"><span className="font-medium">{c.label}</span>{v && <Badge tone={v === 'Pass' ? 'good' : v === 'Fail' ? 'bad' : 'warn'}>{v}</Badge>}</div>
                  {openQA.observations[c.key] && <p className="mt-1 text-[13px] text-ink-2">{openQA.observations[c.key]}</p>}
                </li>
              )
            })}
          </ul>
          <div className="mt-4 rounded-xl bg-good/[0.05] p-4 text-[13.5px] ring-1 ring-good/20">
            <div className="font-semibold">Reviewed by {openQA.reviewer}</div>
            <div className="mt-0.5 text-ink-2">{openQA.reviewerNotes || 'No reviewer notes.'}</div>
            <div className="mt-1 text-[12px] text-ink-3">{openQA.attested ? 'Attested: results observed in actual testing.' : 'Not attested.'}</div>
          </div>
        </>}
      </Modal>

      <Modal open={!!openCmp} onClose={() => setOpenCmp(null)} title="Saved comparison" footer={openCmp && <ExportActions title={`GameLens comparison - ${openCmp.gameTitle}`} text={comparisonText(openCmp)} />}>
        {openCmp && <>
          <PrintSheet text={comparisonText(openCmp)} />
          <div className="mb-1 text-[17px] font-semibold">{openCmp.gameTitle}</div>
          <div className="mb-4 flex items-center gap-2 text-[13px] text-ink-3">{RES_LABEL[openCmp.res]} · target {openCmp.target} fps · {fmtDate(openCmp.createdAt, true)} <SourceTag kind="estimate" /></div>
          <ul className="space-y-2">
            {openCmp.rows.map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.02] px-4 py-3 ring-1 ring-line">
                <span className="font-medium">{r.profileName}</span>
                <span className="flex items-center gap-3"><span className="num text-[14px]">~{r.fps} FPS · {r.score}</span><StatusBadge status={r.status} /></span>
              </li>
            ))}
          </ul>
        </>}
      </Modal>

      <Modal open={!!openProf} onClose={() => setOpenProf(null)} title="Hardware profile" footer={openProf && <ExportActions title={`GameLens profile - ${openProf.name}`} text={profileText(openProf)} />}>
        {openProf && <>
          <PrintSheet text={profileText(openProf)} />
          <div className="mb-4 flex items-center gap-2"><span className="text-[17px] font-semibold">{openProf.name}</span><Badge>{openProf.cls}</Badge></div>
          <dl className="grid gap-3 text-[14px] sm:grid-cols-2">
            {[['Graphics card', openProf.hw.gpu], ['Processor', openProf.hw.cpu], ['RAM', `${openProf.hw.ram} GB at ${openProf.hw.speed} MHz`],
              ['Computer type', openProf.hw.form === 'laptop' ? 'Laptop' : 'Desktop'], ['Screen', RES_LABEL[openProf.hw.res]], ['Refresh rate', `${openProf.hw.hz} Hz`]].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-white/[0.02] p-3 ring-1 ring-line"><dt className="text-[12px] text-ink-3">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>
            ))}
          </dl>
        </>}
      </Modal>

      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Delete record?" body={`"${del?.label}" will be permanently removed from this browser.`} onConfirm={doDelete} />
      <ConfirmDialog open={reset} onClose={() => setReset(false)} title="Reset to sample data?" confirmLabel="Reset"
        body="This replaces all analyses, saved profiles, QA reports, AI reviews and comparisons with the original sample records."
        onConfirm={() => { s.resetAll(); s.toast('Sample data restored', 'info') }} />
    </div>
  )
}
