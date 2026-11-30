import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle, ArrowDown, ChevronDown, ClipboardCheck, Columns3, Cpu, Database, Info, ListChecks, Loader2,
  MousePointerClick, Save, Search, SlidersHorizontal, Sparkles, Star, Timer, Wrench, X, Zap,
} from 'lucide-react'
import { GAMES } from '../data/games'
import { CPUS, GPUS, cpuGroup, findCpu, findGpu, gpuGroup, isLaptopCpu, isLaptopGpu } from '../data/hardware'
import { simulateSuggestions } from '../lib/ai'
import {
  HZ, RAM_SIZES, RAM_SPEEDS, RESOLUTIONS, RES_LABEL, TARGETS, alternatives, check, gpuTable, inputDelay, range, scoreFor,
  shownFps, statusFor, takeEffect, upscalerFor, verdict, where, type CheckResult,
} from '../lib/check'
import { intent } from '../lib/intent'
import { DEMAND_LABELS, GENRE_RAWG, hasRawgKey, rawgToGame, RawgError, searchRawg, similarFromRawg, withDemand, type RawgGame } from '../lib/rawg'
import { analysisText } from '../lib/report'
import { fmtDate, uid, useNav, useStore } from '../lib/store'
import { ExportActions, PrintSheet } from '../components/ExportActions'
import { RawgKeyCard } from '../components/RawgKeyCard'
import { Badge, Button, Callout, Card, CardHeader, Field, GameIcon, InfoTip, Modal, PageHeader, ScoreRing, Segmented, SourceTag, StatusBadge, cx } from '../components/ui'
import type { Analysis, Game, Hardware, Query, Target } from '../types'

// The form survives navigating away and back within a session
const draft: { game: Game; q: Query } = {
  game: GAMES.find((g) => g.name === 'Cyberpunk 2077')!,
  q: { gpu: 'GTX 1650', cpu: 'Ryzen 5 3600', ram: 16, speed: 3200, res: 1080, form: 'desktop', hz: 60, target: 60 },
}

const sameHw = (a: Hardware, b: Hardware) => a.gpu === b.gpu && a.cpu === b.cpu && a.ram === b.ram && a.speed === b.speed && a.res === b.res && a.form === b.form && a.hz === b.hz

export function Analyzer({ savedId }: { savedId?: string }) {
  const go = useNav()
  const { analyses, allProfiles, addAnalysis, saveProfile, addSuggestions, toast } = useStore()
  const saved = savedId ? analyses.find((a) => a.id === savedId) : undefined
  const [game, setGame] = useState<Game>(saved?.game ?? draft.game)
  const [q, setQ] = useState<Query>(saved?.query ?? draft.q)
  const [profileOpen, setProfileOpen] = useState(false)
  const [nameOpen, setNameOpen] = useState(false)
  const [pname, setPname] = useState('')
  const [pErr, setPErr] = useState('')
  const outRef = useRef<HTMLDivElement>(null)

  useEffect(() => { if (saved) { setGame(saved.game); setQ(saved.query) } }, [savedId]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!saved) { draft.game = game; draft.q = q } }, [game, q, saved])

  const r = useMemo(() => check(game, q), [game, q])
  const profile = allProfiles.find((p) => sameHw(p.hw, q))
  const profileName = profile?.name ?? 'Custom hardware'

  const set = <K extends keyof Query>(k: K, v: Query[K]) => setQ((x) => {
    const n = { ...x, [k]: v }
    // picking a laptop part switches the computer type, like the original form
    if ((k === 'gpu' && isLaptopGpu(findGpu(v as string))) || (k === 'cpu' && isLaptopCpu(findCpu(v as string)))) n.form = 'laptop'
    return n
  })

  const save = () => {
    const last = analyses[0]
    if (last && last.game.name === game.name && JSON.stringify(last.query) === JSON.stringify(q)) { toast('Already saved to history', 'info'); return last }
    const a: Analysis = { id: uid('a'), game, query: q, profileName, createdAt: new Date().toISOString() }
    addAnalysis(a)
    toast(`Saved "${game.name}" check to history`)
    return a
  }

  if (savedId && !saved) {
    return (
      <Card className="p-10 text-center">
        <h2 className="text-[17px] font-semibold">Check not found</h2>
        <p className="mt-1 text-ink-3">It may have been deleted.</p>
        <div className="mt-5 flex justify-center gap-2"><Button onClick={() => go('reports')}>Open history</Button><Button variant="primary" onClick={() => go('analyzer')}>New check</Button></div>
      </Card>
    )
  }

  return (
    <div>
      <PageHeader eyebrow="Game Analyzer" title="Know your frame rate before you play"
        subtitle="Pick a game and your PC parts. Get a 30, 60, 90 or 120 fps verdict, the settings to change and where to find them, and other games to try if yours won't run. All numbers are rough, untested estimates." />

      {saved && (
        <div className="mb-5"><Callout tone="violet" icon={Info} title={`Saved check · ${fmtDate(saved.createdAt, true)}`}>
          You're viewing a saved check. Change anything to explore — the saved copy stays as it was unless you save again.
        </Callout></div>
      )}

      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)] xl:grid-cols-[400px_minmax(0,1fr)]">
        {/* ---------------------------------------------------------------- form */}
        <form className="lg:sticky lg:top-6 lg:self-start" onSubmit={(e) => { e.preventDefault(); outRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>
          <Card className="space-y-4 p-4 sm:p-5">
            <GamePicker game={game} onPick={setGame} />

            <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
              <div className="text-[13px] text-ink-3">Hardware: <span className="font-medium text-ink-2">{profileName}</span></div>
              <div className="relative">
                <Button type="button" size="sm" variant="subtle" iconRight={ChevronDown} onClick={() => setProfileOpen((o) => !o)} aria-expanded={profileOpen}>Load profile</Button>
                {profileOpen && (
                  <div className="absolute right-0 z-30 mt-1 w-64 overflow-hidden rounded-xl border border-line-strong bg-surface-2 py-1 shadow-2xl" role="menu">
                    {allProfiles.map((p) => (
                      <button key={p.id} type="button" role="menuitem" className="block w-full px-3.5 py-2 text-left text-[13.5px] hover:bg-white/[0.05]"
                        onClick={() => { setQ((x) => ({ ...p.hw, target: x.target })); setProfileOpen(false) }}>
                        <div className="font-medium">{p.name}</div><div className="truncate text-[12px] text-ink-3">{p.hw.gpu} · {p.hw.cpu}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <Field label="Graphics card" htmlFor="gpu" tip="Windows: Task Manager → Performance → GPU shows your graphics card.">
              <select id="gpu" className="field" value={q.gpu} onChange={(e) => set('gpu', e.target.value)}>
                {groupBy(GPUS, gpuGroup).map(([grp, list]) => (
                  <optgroup key={grp} label={grp}>{list.map((g) => <option key={g.name} value={g.name}>{g.name} ({g.vram ? `${g.vram} GB VRAM` : 'shared memory'})</option>)}</optgroup>
                ))}
              </select>
            </Field>
            <Field label="Processor" htmlFor="cpu">
              <select id="cpu" className="field" value={q.cpu} onChange={(e) => set('cpu', e.target.value)}>
                {groupBy(CPUS, cpuGroup).map(([grp, list]) => (
                  <optgroup key={grp} label={grp}>{list.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.cores.replace(' cores / ', 'C/').replace(' threads', 'T')})</option>)}</optgroup>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="RAM size" htmlFor="ram">
                <select id="ram" className="field" value={q.ram} onChange={(e) => set('ram', +e.target.value)}>
                  {RAM_SIZES.map((x) => <option key={x} value={x}>{x === 32 ? '32 GB or more' : `${x} GB`}</option>)}
                </select>
              </Field>
              <Field label="RAM speed" htmlFor="speed" tip="Windows: Task Manager → Performance → Memory shows the speed.">
                <select id="speed" className="field" value={q.speed} onChange={(e) => set('speed', +e.target.value)}>
                  {RAM_SPEEDS.map((x) => <option key={x} value={x}>{x} MHz</option>)}
                </select>
              </Field>
            </div>
            <Field label="Screen resolution" htmlFor="res">
              <select id="res" className="field" value={q.res} onChange={(e) => set('res', +e.target.value as Query['res'])}>
                {RESOLUTIONS.map((x) => <option key={x} value={x}>{RES_LABEL[x]}</option>)}
              </select>
            </Field>
            <div>
              <div className="label">Computer type</div>
              <Segmented label="Computer type" value={q.form === 'desktop' ? 'Desktop' : 'Laptop'} options={['Desktop', 'Laptop'] as const} onChange={(v) => set('form', v === 'Desktop' ? 'desktop' : 'laptop')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Monitor refresh" htmlFor="hz" tip="Windows: Settings → Display → Advanced display.">
                <select id="hz" className="field" value={q.hz} onChange={(e) => set('hz', +e.target.value)}>
                  {HZ.map((x) => <option key={x} value={x}>{x} Hz</option>)}
                </select>
              </Field>
              <Field label="Frame rate you want" htmlFor="target">
                <select id="target" className="field" value={q.target} onChange={(e) => set('target', +e.target.value as Target)}>
                  {TARGETS.map((x) => <option key={x} value={x}>{x} fps</option>)}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-line pt-4">
              <div className="lg:hidden"><Button type="submit" variant="primary" icon={ArrowDown} className="w-full">Check my PC</Button></div>
              <div className="hidden lg:block"><Button type="button" variant="primary" icon={Save} className="w-full" onClick={save}>Save check</Button></div>
              <Button type="button" variant="subtle" icon={Cpu} className="w-full" onClick={() => setNameOpen(true)} disabled={!!profile}>{profile ? 'PC saved' : 'Save my PC'}</Button>
            </div>
            <p className="text-[12px] leading-relaxed text-ink-3">Results update as you change anything. Nothing leaves your browser except RAWG game searches.</p>
          </Card>
        </form>

        {/* ---------------------------------------------------------------- output */}
        <div ref={outRef} className="min-w-0 scroll-mt-20 space-y-5" aria-live="polite">
          <Output game={game} q={q} r={r} onPickGame={setGame} />
          <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-[13.5px] text-ink-2">Next: verify with people, not just formulas.</div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="primary" icon={Save} className="lg:hidden" onClick={save}>Save</Button>
                <Button size="sm" variant="secondary" icon={Sparkles} onClick={() => { const a = save(); const s = simulateSuggestions(a); addSuggestions(s); toast(`${s.length} simulated suggestion${s.length > 1 ? 's' : ''} sent for human review`); go('ai') }}>Send to AI review</Button>
                <Button size="sm" variant="secondary" icon={Columns3} onClick={() => { intent.compareGame = game.source === 'sample' || !game.source ? game.name : undefined; go('compare') }}>Compare hardware</Button>
                <Button size="sm" variant="secondary" icon={ClipboardCheck} onClick={() => { intent.qaGameTitle = game.name; intent.qaProfileName = profile?.name; go('qa') }}>Start QA test</Button>
              </div>
            </div>
            <div className="mt-3 border-t border-line pt-3"><ExportActions title={`GameLens - ${game.name}`} text={analysisText({ id: '', game, query: q, profileName, createdAt: new Date().toISOString() })} /></div>
          </Card>
          <Modal open={nameOpen} onClose={() => setNameOpen(false)} title="Save my PC"
            footer={<><Button variant="ghost" onClick={() => setNameOpen(false)}>Cancel</Button><Button variant="primary" icon={Save} type="submit" form="pc-name">Save</Button></>}>
            <form id="pc-name" onSubmit={(e) => {
              e.preventDefault()
              if (pname.trim().length < 2) return setPErr('Enter a name, e.g. "My gaming laptop".')
              saveProfile({ id: uid('p'), name: pname.trim(), cls: 'Custom', hw: { gpu: q.gpu, cpu: q.cpu, ram: q.ram, speed: q.speed, res: q.res, form: q.form, hz: q.hz }, createdAt: new Date().toISOString() })
              toast(`Saved hardware as "${pname.trim()}"`); setPname(''); setPErr(''); setNameOpen(false)
            }}>
              <Field label="Name" htmlFor="pc-name-input" error={pErr}><input id="pc-name-input" autoFocus className={cx('field', pErr && 'field-error')} value={pname} onChange={(e) => { setPname(e.target.value); setPErr('') }} placeholder="e.g. My gaming laptop" /></Field>
              <p className="mt-3 text-[12.5px] text-ink-3">{q.gpu} · {q.cpu} · {q.ram} GB · {RES_LABEL[q.res]} · {q.hz} Hz</p>
            </form>
          </Modal>
          <PrintSheet text={analysisText({ id: '', game, query: q, profileName, createdAt: saved?.createdAt ?? new Date().toISOString() })} />
        </div>
      </div>
    </div>
  )
}

function groupBy<T>(list: T[], key: (t: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>()
  list.forEach((x) => m.set(key(x), [...(m.get(key(x)) ?? []), x]))
  return [...m.entries()]
}

// ======================================================================== game picker
function GamePicker({ game, onPick }: { game: Game; onPick: (g: Game) => void }) {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [keyOn, setKeyOn] = useState(hasRawgKey())
  const [keyModal, setKeyModal] = useState(false)
  const [remote, setRemote] = useState<RawgGame[]>([])
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [hi, setHi] = useState(0)
  const box = useRef<HTMLDivElement>(null)

  const t = text.trim().toLowerCase()
  const local = useMemo(() => (t ? GAMES.filter((g) => g.name.toLowerCase().includes(t) || g.genre.toLowerCase().includes(t)) : GAMES), [t])
  const localNames = new Set(local.map((g) => g.name.toLowerCase()))
  const remoteGames = remote.map(rawgToGame).filter((g) => !localNames.has(g.name.toLowerCase()) && !GAMES.some((x) => x.name === g.name))
  const options: Game[] = [...local.slice(0, 60), ...remoteGames]

  useEffect(() => {
    setErr('')
    if (!keyOn || t.length < 2) { setRemote([]); setLoading(false); return }
    setLoading(true)
    const c = new AbortController()
    const timer = setTimeout(() => {
      searchRawg(text.trim(), c.signal).then(setRemote)
        .catch((e) => { if (e.name !== 'AbortError') { setRemote([]); setErr(e instanceof RawgError ? e.message : 'Search failed.') } })
        .finally(() => { if (!c.signal.aborted) setLoading(false) })
    }, 400)
    return () => { clearTimeout(timer); c.abort() }
  }, [t, keyOn]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  useEffect(() => setHi(0), [t])

  const pick = (g: Game) => { onPick(g); setText(''); setOpen(false) }

  return (
    <div ref={box} className="relative">
      <label htmlFor="game" className="label flex items-center justify-between">
        <span>Game</span>
        <button type="button" onClick={() => setKeyModal(true)} className={cx('flex items-center gap-1 text-[12px] font-medium', keyOn ? 'text-good' : 'text-accent hover:underline')}>
          <Database size={12} />{keyOn ? 'RAWG connected' : 'Search all games (RAWG)'}
        </button>
      </label>
      <div className="flex items-center gap-3 rounded-xl bg-white/[0.025] p-2.5 ring-1 ring-line">
        <GameIcon game={game} size={38} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{game.name}</div>
          <div className="truncate text-[12px] text-ink-3">{game.genre}{game.source === 'rawg' ? ' · from RAWG (estimated)' : game.source === 'custom' ? ' · custom' : ''}</div>
        </div>
      </div>
      <div className="relative mt-2">
        <Search size={15} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" />
        <input id="game" role="combobox" aria-expanded={open} aria-controls="game-list" aria-autocomplete="list" autoComplete="off"
          className="field pl-10" placeholder={keyOn ? `Search ${GAMES.length} games + RAWG…` : `Search ${GAMES.length} games or a genre…`}
          value={text} onFocus={() => setOpen(true)} onChange={(e) => { setText(e.target.value); setOpen(true) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((h) => Math.min(h + 1, options.length - 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
            else if (e.key === 'Enter' && open && options[hi]) { e.preventDefault(); pick(options[hi]) }
            else if (e.key === 'Escape') setOpen(false)
          }} />
        {loading ? <Loader2 size={15} className="absolute top-1/2 right-3 -translate-y-1/2 animate-spin text-ink-3" />
          : text && <button type="button" className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-ink-3 hover:text-ink" onClick={() => setText('')} aria-label="Clear search"><X size={14} /></button>}
        {open && (
          <ul id="game-list" role="listbox" className="absolute z-40 mt-1 max-h-[340px] w-full overflow-y-auto rounded-xl border border-line-strong bg-surface-2 py-1 shadow-2xl">
            {options.length === 0 && !loading && (
              <li className="px-3.5 py-3 text-[13px] text-ink-3">{err || (keyOn ? 'No games found.' : `Not in the sample list. Connect RAWG to search every PC game.`)}</li>
            )}
            {options.map((g, i) => (
              <li key={g.name + (g.rawgId ?? '')} role="option" aria-selected={i === hi}>
                <button type="button" onMouseEnter={() => setHi(i)} onClick={() => pick(g)}
                  className={cx('flex w-full items-center gap-2.5 px-3 py-2 text-left', i === hi && 'bg-white/[0.06]')}>
                  <GameIcon game={g} size={28} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[14px]">{g.name}</span><span className="block truncate text-[11.5px] text-ink-3">{g.genre}</span></span>
                  {g.source === 'rawg' && <Badge tone="violet">RAWG</Badge>}
                </button>
              </li>
            ))}
            {err && options.length > 0 && <li className="px-3.5 py-2 text-[12px] text-bad">{err}</li>}
          </ul>
        )}
      </div>
      {(game.source === 'rawg' || game.source === 'custom') && game.demand && (
        <div className="mt-2.5">
          <div className="mb-1 flex items-center gap-1.5 text-[12px] text-ink-3">How demanding is it? <InfoTip content="Not in the sample list, so its requirements are estimated from release year and genre. Adjust if you know better." /></div>
          <Segmented size="sm" label="How demanding is it?" value={DEMAND_LABELS[game.demand - 1]} options={DEMAND_LABELS} onChange={(v) => onPick(withDemand(game, (DEMAND_LABELS.indexOf(v) + 1) as 1 | 2 | 3 | 4))} />
        </div>
      )}
      <Modal open={keyModal} onClose={() => setKeyModal(false)} title="Search every PC game">
        <RawgKeyCard onChange={() => setKeyOn(hasRawgKey())} />
      </Modal>
    </div>
  )
}

// ======================================================================== output
function Output({ game, q, r, onPickGame }: { game: Game; q: Query; r: CheckResult; onPickGame: (g: Game) => void }) {
  const v = verdict(q, r)
  const score = scoreFor(q, r)
  const ms = 1000 / r.fps
  const shown = shownFps(r)
  const W = 50, pos = (x: number) => Math.min(100, (x / W) * 100)
  const toneText = { good: 'text-good', warn: 'text-warn', bad: 'text-bad' }[v.tone]
  const toneGlow = { good: 'var(--color-good)', warn: 'var(--color-warn)', bad: 'var(--color-bad)' }[v.tone]

  return (
    <>
      {/* verdict */}
      <Card className="relative overflow-hidden">
        <div className="absolute inset-0 opacity-70" style={{ background: `radial-gradient(70% 90% at 0% 0%, ${toneGlow}1f, transparent 65%)` }} />
        <div className="relative p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[13px] text-ink-3"><GameIcon game={game} size={22} />{game.name} · {game.genre}</div>
              <h2 className={cx('mt-2 text-[28px] leading-[1.1] font-bold tracking-tight sm:text-[34px]', toneText)}>{v.text}</h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <SourceTag kind="estimate" />
                {game.source === 'rawg' ? <Badge tone="violet" icon={Database}>Estimated from RAWG</Badge> : game.source === 'custom' ? <Badge tone="violet">Custom profile</Badge> : <SourceTag kind="sample" />}
              </div>
            </div>
            <div className="flex flex-col items-center">
              <ScoreRing score={score} status={statusFor(score)} size={96} stroke={8} />
              <div className="mt-1.5"><StatusBadge status={statusFor(score)} /></div>
            </div>
          </div>

          {r.ramShort ? (
            <p className="mt-4 text-[15px] text-ink-2">This game needs about <b className="text-ink">{game.ram} GB</b> of RAM and you have <b className="text-ink">{q.ram} GB</b>. Settings changes won't fix that.</p>
          ) : (
            <>
              <div className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
                <div><div className="num font-mono text-[26px] font-semibold">{game.cap && shown >= game.cap ? game.cap : range(shown)}</div><div className="text-[12px] text-ink-3">estimated real fps</div></div>
                <div><div className="num font-mono text-[26px] font-semibold">{ms.toFixed(1)} ms</div><div className="text-[12px] text-ink-3">time per frame</div></div>
                <div><div className="num font-mono text-[26px] font-semibold">{Math.round(r.raw)}</div><div className="text-[12px] text-ink-3">fps on High, no changes</div></div>
              </div>
              <div className="mt-4">
                <div className="relative h-3 overflow-hidden rounded bg-white/[0.07]" role="img" aria-label={`Frame time ${ms.toFixed(1)} milliseconds`}>
                  <div className="h-full rounded" style={{ width: `${pos(ms)}%`, background: toneGlow }} />
                  <i className="absolute top-0 bottom-0 w-0.5 bg-ink" style={{ left: `${pos(16.7)}%` }} />
                  <i className="absolute top-0 bottom-0 w-0.5 bg-ink" style={{ left: `${pos(33.3)}%` }} />
                </div>
                <div className="relative h-5 font-mono text-[11px] text-ink-3">
                  <span className="absolute -translate-x-1/2" style={{ left: `${pos(16.7)}%` }}>60 fps</span>
                  <span className="absolute -translate-x-1/2" style={{ left: `${pos(33.3)}%` }}>30 fps</span>
                </div>
                <p className="text-[13px] text-ink-3">Shorter bar means smoother and more responsive. Limited by <span className="text-ink-2">{r.limit}</span>.</p>
              </div>
            </>
          )}
          <p className="mt-3 text-[13px] text-ink-3">Your hardware: {r.gpu.name}, {r.gpu.vram ? `${r.gpu.vram} GB VRAM` : 'shared memory'}. {r.cpu.name}, {r.cpu.cores}. {q.ram} GB RAM at {q.speed} MHz.</p>
          {q.speed < 2666 && <p className="mt-2 text-[13px] text-warn">Your RAM speed is low and may be costing frames{r.gpu.vram ? '' : ', especially with integrated graphics'}. If it is rated higher than this, check that its XMP or EXPO profile is on in the BIOS.</p>}
        </div>
      </Card>

      {r.status !== 'no' && (
        <>
          <Card className="overflow-hidden">
            <CardHeader title="Settings to use" icon={SlidersHorizontal} subtitle="Start from the High preset, then apply these in order." />
            {r.used.length ? <TweakTable list={r.used} /> : <p className="px-5 py-4 text-[14px] sm:px-6"><b>No changes needed.</b> The High preset should reach your target.</p>}
            {r.gpu.vram > 0 && r.gpu.vram <= 4 && game.heavy && <p className="border-t border-line px-5 py-3 text-[13px] text-warn sm:px-6">Your card has {r.gpu.vram} GB of video memory. Set textures to Medium or Low to avoid stutter.</p>}
          </Card>

          {r.push && <PushPanel q={q} r={r} />}

          <Card className="overflow-hidden">
            <CardHeader title="Input delay" icon={Timer} />
            <div className="space-y-2 px-5 py-4 text-[14px] leading-relaxed text-ink-2 sm:px-6">{inputDelay(r).map((t) => <p key={t}>{t}</p>)}</div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Make it take effect" icon={ListChecks} subtitle="Do these outside the graphics menu too" />
            <ol className="space-y-3 px-5 py-4 sm:px-6">
              {takeEffect(q, r).map(([t, d], i) => (
                <li key={t} className="flex gap-3 text-[14px] leading-relaxed text-ink-2">
                  <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-accent/10 text-[12px] font-bold text-accent">{i + 1}</span>
                  <span><b className="text-ink">{t}.</b> {d}</span>
                </li>
              ))}
            </ol>
          </Card>
        </>
      )}

      {r.status === 'no' && <Alternatives game={game} q={q} onPick={onPickGame} />}

      <DevTable game={game} q={q} />
    </>
  )
}

function TweakTable({ list }: { list: CheckResult['used'] }) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-[14px]">
          <thead className="text-[12px] text-ink-3"><tr className="border-b border-line">
            <th className="py-2.5 pr-3 pl-6 font-medium">Setting</th><th className="px-3 py-2.5 font-medium">Set to</th><th className="px-3 py-2.5 font-medium">Where to find it</th>
            <th className="px-3 py-2.5 text-right font-medium">Gain</th><th className="py-2.5 pr-6 pl-3 font-medium">What you lose</th>
          </tr></thead>
          <tbody>
            {list.map((u, i) => (
              <tr key={u.name + i} className="border-b border-line align-top last:border-0">
                <td className="py-3 pr-3 pl-6 font-medium">{u.name}</td>
                <td className="px-3 py-3 font-semibold text-accent">{u.value}</td>
                <td className="px-3 py-3 text-[13px] text-ink-2">{where(u.name)}</td>
                <td className="num px-3 py-3 text-right font-mono whitespace-nowrap text-good">+{u.gain} fps</td>
                <td className="py-3 pr-6 pl-3 text-[13px] text-ink-3">{u.cost}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ol className="divide-y divide-line md:hidden">
        {list.map((u, i) => (
          <li key={u.name + i} className="px-5 py-3.5">
            <div className="flex items-start justify-between gap-3"><span className="font-medium">{i + 1}. {u.name}</span><span className="font-semibold text-accent">{u.value}</span></div>
            <div className="mt-1 text-[12.5px] text-ink-3">{where(u.name)}</div>
            <div className="mt-1.5 flex justify-between text-[12.5px]"><span className="text-ink-3">You lose: {u.cost}</span><span className="num font-mono text-good">+{u.gain} fps</span></div>
          </li>
        ))}
      </ol>
    </>
  )
}

function PushPanel({ q, r }: { q: Query; r: CheckResult }) {
  const u = upscalerFor(r.game, r.gpu)
  const ok = r.push!.fps >= q.target * 0.97
  return (
    <Card className="overflow-hidden ring-1 ring-warn/25">
      <CardHeader title={ok ? `Want ${q.target} fps anyway?` : `Pushing as close to ${q.target} fps as possible`} icon={Zap} />
      <div className="space-y-2 px-5 pt-4 text-[14px] leading-relaxed text-ink-2 sm:px-6">
        {u ? <p>Your {r.gpu.name} can still use <b className="text-ink">{u}</b> in this game. It draws the game at a lower resolution and scales it up. At the aggressive levels needed here, expect a <b className="text-warn">drastic drop in quality</b>: blur, shimmering on foliage and reflections, and smearing in motion.</p>
          : <p>This means lowering settings or resolution much further.</p>}
        <p className="text-[13px] text-ink-3">Use this list instead of the one above, starting from High. Estimated result: <b className="text-ink">{range(r.push!.fps)} fps</b>{ok ? `, so ${q.target} is likely but not guaranteed` : `, still short of a steady ${q.target}`}.</p>
      </div>
      <div className="mt-3 border-t border-line"><TweakTable list={r.push!.used} /></div>
      {r.game.fg && <p className="border-t border-line px-5 py-3 text-[13px] text-ink-3 sm:px-6">This number does not count frame generation. Generated frames would not make the game respond any faster.</p>}
    </Card>
  )
}

function Alternatives({ game, q, onPick }: { game: Game; q: Query; onPick: (g: Game) => void }) {
  const local = useMemo(() => alternatives(game, q), [game, q])
  const [remote, setRemote] = useState<Game[]>([])
  const [state, setState] = useState<'off' | 'loading' | 'done' | 'error'>(hasRawgKey() ? 'loading' : 'off')
  useEffect(() => {
    if (!hasRawgKey()) { setState('off'); return }
    const slugs = game.rawgGenres?.length ? game.rawgGenres : GENRE_RAWG[game.genre] ?? ['action']
    const c = new AbortController()
    setState('loading')
    similarFromRawg(slugs, game.name, c.signal)
      .then((res) => { setRemote(res.map(rawgToGame).filter((g) => g.source === 'rawg')); setState('done') })
      .catch((e) => { if (e.name !== 'AbortError') setState('error') })
    return () => c.abort()
  }, [game.name]) // eslint-disable-line react-hooks/exhaustive-deps
  const fromRawg = useMemo(() => remote.map((g) => check(g, q)).filter((a) => a.status !== 'no' && a.game.genre === game.genre).slice(0, 3), [remote, q, game.genre])

  const Btn = ({ a }: { a: CheckResult }) => (
    <button type="button" onClick={() => { onPick(a.game); window.scrollTo({ top: 0, behavior: 'smooth' }); document.getElementById('main')?.scrollTo({ top: 0 }) }}
      className="flex items-center gap-3 rounded-xl bg-white/[0.02] p-3 text-left ring-1 ring-line transition-all hover:-translate-y-0.5 hover:ring-accent/50">
      <GameIcon game={a.game} size={40} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{a.game.name}</span>
        <span className="block truncate text-[12.5px] text-ink-3">{a.game.genre}, about {range(a.fps)} fps</span>
      </span>
      {a.game.source === 'rawg' && <Badge tone="violet">RAWG</Badge>}
      <MousePointerClick size={15} className="shrink-0 text-ink-3" />
    </button>
  )

  return (
    <Card className="overflow-hidden ring-1 ring-violet/25">
      <CardHeader icon={Star} title={local.list.length ? (local.same ? 'Similar games your PC can play' : 'No similar game fits. These do run:') : 'No game in the sample list fits this PC'}
        subtitle="Each one is estimated to reach at least 30 fps on the hardware you entered"
        action={state === 'loading' ? <Badge icon={Loader2}>Searching RAWG…</Badge> : undefined} />
      <div className="space-y-4 p-5 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{local.list.map((a) => <Btn key={a.game.name} a={a} />)}</div>
        {fromRawg.length > 0 && (
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-3"><Database size={13} />More from RAWG (estimated requirements)</div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{fromRawg.map((a) => <Btn key={a.game.name} a={a} />)}</div>
          </div>
        )}
        {state === 'error' && <p className="flex items-center gap-1.5 text-[12.5px] text-ink-3"><AlertCircle size={13} />RAWG couldn't be reached, so only the sample list was searched.</p>}
        {state === 'off' && <p className="text-[12.5px] text-ink-3">Connect RAWG (next to the Game box) to search beyond the {GAMES.length}-game sample list.</p>}
      </div>
    </Card>
  )
}

function DevTable({ game, q }: { game: Game; q: Query }) {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const rows = useMemo(() => (open ? gpuTable(game, q) : []), [open, game, q])
  const shown = rows.filter((x) => !filter || x.gpu.name.toLowerCase().includes(filter.toLowerCase()))
  const counts = { yes: rows.filter((x) => x.status === 'yes').length, partial: rows.filter((x) => x.status === 'partial').length, no: rows.filter((x) => x.status === 'no').length }
  return (
    <Card className="overflow-hidden">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-4 text-left sm:px-6">
        <span className="grid size-8 place-items-center rounded-lg bg-white/[0.04] text-accent ring-1 ring-line"><Wrench size={16} /></span>
        <span className="flex-1"><span className="block text-[15px] font-semibold">For developers: which graphics cards can run it?</span>
          <span className="block text-[13px] text-ink-3">Uses your processor, RAM, resolution and computer type, with tweaks applied.</span></span>
        <ChevronDown size={18} className={cx('text-ink-3 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="border-t border-line">
          <div className="flex flex-wrap items-center gap-3 px-5 py-3 sm:px-6">
            <div className="relative min-w-[180px] flex-1">
              <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
              <input className="field py-2 pl-9 text-[13.5px]" placeholder="Filter graphics cards…" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter graphics cards" />
            </div>
            <Badge tone="good">{counts.yes} reach {q.target}</Badge><Badge tone="warn">{counts.partial} lower</Badge><Badge tone="bad">{counts.no} below 30</Badge>
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            <table className="w-full text-left text-[13.5px]">
              <thead className="sticky top-0 bg-surface text-[12px] text-ink-3"><tr className="border-b border-line"><th className="py-2 pl-6 font-medium">Graphics card</th><th className="py-2 pr-6 font-medium">Best target reached</th></tr></thead>
              <tbody>
                {shown.map((x) => (
                  <tr key={x.gpu.name} className={cx('border-b border-line last:border-0', x.gpu.name === q.gpu && 'bg-accent/[0.06]')}>
                    <td className="py-2 pl-6">{x.gpu.name} <span className="text-ink-3">({x.gpu.vram ? `${x.gpu.vram} GB` : 'shared'})</span>{x.gpu.name === q.gpu && <Badge tone="accent" className="ml-2">yours</Badge>}</td>
                    <td className={cx('py-2 pr-6 font-medium', { yes: 'text-good', partial: 'text-warn', no: 'text-bad' }[x.status])}>{x.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Card>
  )
}

