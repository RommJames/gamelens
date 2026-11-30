import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, Cpu, Heart, MemoryStick, Monitor, MonitorSmartphone, Save, Scale, SlidersHorizontal } from 'lucide-react'
import { BUILTIN_PROFILES } from '../data/catalog'
import { GAMES, GENRES } from '../data/games'
import { RESOLUTIONS, RES_LABEL, RES_SHORT, TARGETS, check, range, scoreFor, shownFps, statusFor, verdict } from '../lib/check'
import { intent } from '../lib/intent'
import { uid, useStore } from '../lib/store'
import { Button, Callout, Card, CardHeader, ChartTip, Field, GameIcon, PageHeader, ScoreRing, Segmented, SeriesLegend, SourceTag, StatusBadge, cx } from '../components/ui'
import type { Resolution, Target } from '../types'

const COLORS = ['var(--color-tier-1)', 'var(--color-tier-2)', 'var(--color-tier-3)']

export function Comparison() {
  const { allProfiles, saveComparison, toast } = useStore()
  const [gameName, setGameName] = useState(() => { const g = intent.compareGame ?? 'Cyberpunk 2077'; intent.compareGame = undefined; return GAMES.some((x) => x.name === g) ? g : 'Cyberpunk 2077' })
  const [res, setRes] = useState<Resolution>(1080)
  const [target, setTarget] = useState<Target>(60)
  const [slots, setSlots] = useState([BUILTIN_PROFILES[0].id, BUILTIN_PROFILES[1].id, BUILTIN_PROFILES[2].id])
  const game = GAMES.find((g) => g.name === gameName) ?? GAMES[0]

  const rows = useMemo(() => slots.map((id, i) => {
    const p = allProfiles.find((x) => x.id === id) ?? BUILTIN_PROFILES[i]
    const q = { ...p.hw, res, target }
    const r = check(game, q)
    return { p, q, r, score: scoreFor(q, r), v: verdict(q, r) }
  }), [slots, allProfiles, game, res, target])

  const chart = useMemo(() => RESOLUTIONS.map((rs) => ({
    res: RES_SHORT[rs], ...Object.fromEntries(rows.map((x, i) => [`${i + 1}. ${x.p.name}`, Math.round(check(game, { ...x.q, res: rs }).raw)])),
  })), [rows, game])
  const keys = Object.keys(chart[0]).filter((k) => k !== 'res')

  const low = rows[0]
  const lowAt30 = check(game, { ...low.q, target: 30 })

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Hardware Comparison" title="Same game, different hardware"
        subtitle="See how one game might run on low-end, mid-range and high-end PCs. Swap any slot for a saved profile."
        actions={<Button variant="primary" icon={Save} onClick={() => {
          saveComparison({ id: uid('c'), gameTitle: game.name, res, target, createdAt: new Date().toISOString(),
            rows: rows.map((x) => ({ profileName: x.p.name, fps: Math.round(shownFps(x.r)), verdict: x.v.text, score: x.score, status: statusFor(x.score) })) })
          toast('Comparison saved to history')
        }}>Save comparison</Button>} />

      <Card className="p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-[1.3fr_1fr_1.2fr]">
          <Field label="Game" htmlFor="cmp-game">
            <select id="cmp-game" className="field" value={gameName} onChange={(e) => setGameName(e.target.value)}>
              {GENRES.map((gn) => <optgroup key={gn} label={gn}>{GAMES.filter((x) => x.genre === gn).map((x) => <option key={x.name}>{x.name}</option>)}</optgroup>)}
            </select>
          </Field>
          <Field label="Screen resolution" htmlFor="cmp-res">
            <select id="cmp-res" className="field" value={res} onChange={(e) => setRes(+e.target.value as Resolution)}>
              {RESOLUTIONS.map((x) => <option key={x} value={x}>{RES_LABEL[x]}</option>)}
            </select>
          </Field>
          <div><div className="label">Frame rate wanted</div><Segmented label="Target" value={`${target} fps`} options={TARGETS.map((t) => `${t} fps`)} onChange={(v) => setTarget(+v.split(' ')[0] as Target)} /></div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {rows.map(({ q, r, score, v }, i) => (
          <Card key={i} className="overflow-hidden">
            <div className="h-1" style={{ background: COLORS[i] }} />
            <div className="p-5">
              <div className="mb-3 text-[12px] font-semibold tracking-wide text-ink-3 uppercase">{['Low-end hardware', 'Mid-range hardware', 'High-end hardware'][i]}</div>
              <select aria-label={`Profile for slot ${i + 1}`} className="field mb-4 py-2 text-[14px] font-semibold" value={slots[i]} onChange={(e) => setSlots((s) => s.map((x, j) => (j === i ? e.target.value : x)))}>
                {allProfiles.map((pp) => <option key={pp.id} value={pp.id}>{pp.name}</option>)}
              </select>
              <div className="flex items-center gap-4">
                <ScoreRing score={score} status={statusFor(score)} size={92} stroke={8} />
                <div className="min-w-0">
                  <div className="text-[12.5px] text-ink-3">Illustrative est. fps</div>
                  <div className="num text-[26px] leading-tight font-bold">{r.ramShort ? '—' : range(shownFps(r))}</div>
                  <div className="mt-1"><StatusBadge status={statusFor(score)} /></div>
                </div>
              </div>
              <div className={cx('mt-4 text-[15px] font-semibold', { good: 'text-good', warn: 'text-warn', bad: 'text-bad' }[v.tone])}>{v.text}</div>
              <div className="mt-1 flex items-center gap-1.5 text-[12.5px] text-ink-3"><SlidersHorizontal size={13} />{r.status === 'no' ? 'No settings plan' : r.used.length ? `${r.used.length} setting change${r.used.length > 1 ? 's' : ''} from High` : 'High preset, no changes'}</div>
              <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-[13.5px]">
                {([[Cpu, 'CPU', r.cpu.name], [MonitorSmartphone, 'GPU', `${r.gpu.name} · ${r.gpu.vram ? r.gpu.vram + ' GB' : 'shared'}`], [MemoryStick, 'RAM', `${q.ram} GB · ${q.speed} MHz`], [Monitor, 'Screen', `${RES_SHORT[q.res]} · ${q.hz} Hz · ${q.form}`]] as const).map(([I, k, val]) => (
                  <div key={k} className="flex items-start gap-2.5"><I size={15} className="mt-0.5 shrink-0 text-ink-3" /><dt className="w-14 shrink-0 text-ink-3">{k}</dt><dd className="min-w-0 text-ink-2">{val}</dd></div>
                ))}
              </dl>
            </div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <CardHeader title={`${game.name} — estimated fps by resolution`} subtitle="High preset, no setting changes · one bar per profile" icon={BarChart3} action={<SourceTag kind="estimate" />} />
        <div className="px-6 pt-4"><SeriesLegend items={keys.map((k, i) => ({ name: k, color: COLORS[i] }))} /></div>
        <div className="h-[320px] px-2 pt-3 pb-2 sm:px-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} barGap={2} barCategoryGap="24%" margin={{ left: -10, right: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="res" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={48} />
              <RTooltip cursor={{ fill: 'rgb(255 255 255 / 0.04)' }} content={<ChartTip unit="fps" />} />
              {keys.map((k, i) => <Bar key={k} dataKey={k} fill={COLORS[i]} radius={[4, 4, 0, 0]} maxBarSize={30} />)}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Callout tone="violet" icon={Scale} title="Price is not the same as performance">
          A more expensive PC does not always mean a proportionally better experience. Frame caps, processor limits and diminishing returns mean a high-end card can cost several times more for a smaller real gain. Used and previous-generation parts can be strong value.
        </Callout>
        <Callout tone="good" icon={Heart} title="Not owning high-end hardware ≠ inaccessible">
          {lowAt30.status !== 'no'
            ? <>On the <b className="text-ink">{low.p.name}</b> profile, {game.name} is estimated to be playable at <b className="text-ink">{lowAt30.goal}+ fps</b> with the recommended settings. A game shouldn't be treated as inaccessible just because it can't run at Ultra.</>
            : <>On the <b className="text-ink">{low.p.name}</b> profile, {game.name} is estimated to fall below 30 fps even with every setting lowered. That is a signal for developers: better low-end scaling would let more players in.</>}
        </Callout>
      </div>
      <div className="flex items-center gap-3 text-[12.5px] text-ink-3"><GameIcon game={game} size={24} />All values are illustrative estimates from sample data and the GameLens formula.</div>
    </div>
  )
}
