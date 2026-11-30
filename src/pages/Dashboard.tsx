import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, BarChart3, ChevronLeft, ChevronRight, Cpu, Gauge, Gamepad2, Lightbulb, ScanSearch, ShieldCheck } from 'lucide-react'
import { BUILTIN_PROFILES, INSIGHTS } from '../data/catalog'
import { GAMES } from '../data/games'
import { RES_SHORT, check, range, shownFps } from '../lib/check'
import { fmtDate, useNav, useStore } from '../lib/store'
import { Button, Card, CardHeader, ChartTip, EmptyState, GameIcon, Segmented, SeriesLegend, SourceTag, cx } from '../components/ui'
import { VerdictBadge } from '../components/Verdict'
import type { Resolution } from '../types'

const TIERS = [
  { name: 'Low-end', p: BUILTIN_PROFILES[0], color: 'var(--color-tier-1)' },
  { name: 'Mid-range', p: BUILTIN_PROFILES[1], color: 'var(--color-tier-2)' },
  { name: 'High-end', p: BUILTIN_PROFILES[2], color: 'var(--color-tier-3)' },
] as const
const CHART_GAMES = ['Cyberpunk 2077', 'Grand Theft Auto V', 'Valorant', 'Minecraft (Java)', 'Elden Ring', 'Red Dead Redemption 2', 'Apex Legends', 'Counter-Strike 2']
const SHORT: Record<string, string> = { 'Grand Theft Auto V': 'GTA V', 'Red Dead Redemption 2': 'RDR2', 'Counter-Strike 2': 'CS2', 'Minecraft (Java)': 'Minecraft', 'Cyberpunk 2077': 'Cyberpunk' }
const g = (n: string) => GAMES.find((x) => x.name === n)!

function Stat({ icon: Icon, label, value, sub, tag }: { icon: typeof Gauge; label: string; value: string; sub: string; tag?: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="grid size-9 place-items-center rounded-xl bg-white/[0.04] text-accent ring-1 ring-line"><Icon size={17} /></span>
        {tag}
      </div>
      <div className="mt-4 text-[13px] font-medium text-ink-3">{label}</div>
      <div className="num mt-1 text-[28px] leading-tight font-bold tracking-tight">{value}</div>
      <div className="mt-1 text-[12.5px] text-ink-3">{sub}</div>
    </Card>
  )
}

export function Dashboard() {
  const go = useNav()
  const { analyses, allProfiles } = useStore()
  const [res, setRes] = useState<Resolution>(1080)
  const [ins, setIns] = useState(0)

  const results = useMemo(() => analyses.map((a) => ({ a, r: check(a.game, a.query) })), [analyses])
  const uniqueGames = new Set(analyses.map((a) => a.game.name)).size
  const avgFps = results.length ? Math.round(results.reduce((s, x) => s + shownFps(x.r), 0) / results.length) : 0
  const playable = results.filter((x) => x.r.status !== 'no').length
  const laptop = BUILTIN_PROFILES[3]
  const laptopPlayable = useMemo(() => GAMES.filter((x) => check(x, { ...laptop.hw, target: 30 }).status !== 'no').length, [laptop])

  const chartData = useMemo(() => CHART_GAMES.map((n) => ({
    name: SHORT[n] ?? n,
    ...Object.fromEntries(TIERS.map((t) => [t.name, Math.round(check(g(n), { ...t.p.hw, res, target: 60 }).raw)])),
  })), [res])

  return (
    <div className="space-y-6">
      <Card className="hero-glow relative overflow-hidden">
        <div className="grid-bg absolute inset-0 opacity-60 [mask-image:linear-gradient(90deg,black,transparent)]" />
        <div className="relative flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:p-10">
          <div className="max-w-2xl">
            <div className="eyebrow mb-3">Understand Performance · Improve Compatibility · Play Without Limits</div>
            <h1 className="text-[30px] leading-[1.1] font-bold tracking-tight sm:text-[40px]">Welcome to GameLens</h1>
            <p className="mt-3 text-[16px] text-ink-2 sm:text-[17px]">Your hardware. Your games. Your performance.</p>
            <p className="mt-2 max-w-xl text-[14px] text-ink-3">Get a 30–120 fps verdict for {GAMES.length} games, the exact settings to change and where to find them, and similar games to try if yours won't run.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="primary" size="lg" icon={ScanSearch} onClick={() => go('analyzer')}>Benchmark a game</Button>
              <Button variant="secondary" size="lg" onClick={() => go('compare')}>Compare hardware</Button>
            </div>
          </div>
          <div className="grid shrink-0 grid-cols-3 gap-2 sm:gap-3 lg:w-[360px]">
            {TIERS.map((t) => {
              const r = check(g('Grand Theft Auto V'), { ...t.p.hw, res: 1080, target: 60 })
              return (
                <div key={t.name} className="glass rounded-xl p-3 text-center">
                  <div className="text-[11.5px] font-medium text-ink-3">{t.name}</div>
                  <div className="num mt-1 text-[22px] font-bold" style={{ color: t.color }}>{Math.round(r.raw)}</div>
                  <div className="text-[11px] text-ink-3">est. fps</div>
                </div>
              )
            })}
            <div className="col-span-3 text-center text-[11.5px] text-ink-3">GTA V · 1080p High · illustrative</div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat icon={Gamepad2} label="Games Analyzed" value={String(uniqueGames)} sub={`${analyses.length} checks saved`} />
        <Stat icon={Cpu} label="Hardware Profiles" value={String(allProfiles.length)} sub={`${allProfiles.length - BUILTIN_PROFILES.length} saved by you`} />
        <Stat icon={Gauge} label="Average Estimated FPS" value={results.length ? String(avgFps) : '—'} sub="With recommended settings" tag={<SourceTag kind="estimate" />} />
        <Stat icon={ShieldCheck} label="Compatibility Status" value={results.length ? `${playable}/${results.length}` : '—'} sub="Checks playable at 30 fps or more" />
      </div>

      <Card className="overflow-hidden">
        <CardHeader title="Recent analyses" subtitle="Estimates from your saved checks" icon={ScanSearch}
          action={<Button size="sm" variant="ghost" iconRight={ArrowRight} onClick={() => go('reports')}>View all</Button>} />
        {results.length === 0 ? (
          <EmptyState icon={ScanSearch} title="No analyses yet" body="Run your first check to see verdicts here."
            action={<Button variant="primary" icon={ScanSearch} onClick={() => go('analyzer')}>Benchmark a game</Button>} />
        ) : (
          <>
            <div className="hidden md:block">
              <table className="w-full text-left text-[14px]">
                <thead className="text-[12px] text-ink-3"><tr className="border-b border-line">
                  <th className="px-6 py-3 font-medium">Game</th><th className="px-3 py-3 font-medium">Hardware profile</th>
                  <th className="px-3 py-3 text-right font-medium">Est. FPS</th><th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Date</th><th className="px-6 py-3" />
                </tr></thead>
                <tbody>
                  {results.slice(0, 6).map(({ a, r }) => (
                    <tr key={a.id} className="border-b border-line last:border-0 hover:bg-white/[0.02]">
                      <td className="px-6 py-3"><div className="flex items-center gap-3"><GameIcon game={a.game} size={32} /><span className="font-medium">{a.game.name}</span></div></td>
                      <td className="px-3 py-3 text-ink-2">{a.profileName}<div className="text-[12px] text-ink-3">{RES_SHORT[a.query.res]} · target {a.query.target} fps</div></td>
                      <td className="num px-3 py-3 text-right font-semibold">{r.ramShort ? '—' : range(shownFps(r))}</td>
                      <td className="px-3 py-3"><VerdictBadge status={r.status} target={a.query.target} /></td>
                      <td className="px-3 py-3 text-ink-3">{fmtDate(a.createdAt)}</td>
                      <td className="px-6 py-3 text-right"><Button size="sm" variant="subtle" onClick={() => go(`results-${a.id}`)}>View details</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {results.slice(0, 6).map(({ a, r }) => (
                <li key={a.id}>
                  <button className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-white/[0.02]" onClick={() => go(`results-${a.id}`)}>
                    <GameIcon game={a.game} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{a.game.name}</div>
                      <div className="truncate text-[12.5px] text-ink-3">{a.profileName} · {fmtDate(a.createdAt)}</div>
                    </div>
                    <div className="text-right">
                      <div className="num text-[14px] font-semibold">{r.ramShort ? '—' : range(shownFps(r))}</div>
                      <VerdictBadge status={r.status} target={a.query.target} />
                    </div>
                    <ChevronRight size={16} className="text-ink-3" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader title="Performance overview by hardware tier" subtitle={`Estimated fps on the High preset, no changes, at ${RES_SHORT[res]}`} icon={BarChart3}
            action={<div className="flex flex-wrap items-center gap-2"><SourceTag kind="estimate" /><div className="w-[200px]"><Segmented size="sm" label="Resolution" value={RES_SHORT[res]} options={['720p', '1080p', '1440p'] as const} onChange={(v) => setRes(v === '720p' ? 720 : v === '1080p' ? 1080 : 1440)} /></div></div>} />
          <div className="px-6 pt-4"><SeriesLegend items={TIERS.map((t) => ({ name: `${t.name} (${t.p.hw.gpu})`, color: t.color }))} /></div>
          <div className="h-[320px] px-2 pt-3 pb-2 sm:px-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={2} barCategoryGap="22%" margin={{ left: -10, right: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 11.5 }} height={40} />
                <YAxis tickLine={false} axisLine={false} width={48} />
                <RTooltip cursor={{ fill: 'rgb(255 255 255 / 0.04)' }} content={<ChartTip unit="fps" />} />
                {TIERS.map((t) => <Bar key={t.name} dataKey={t.name} fill={t.color} radius={[4, 4, 0, 0]} maxBarSize={22} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="border-t border-line px-6 py-3 text-[12.5px] text-ink-3">Values come from GameLens's sample formula, not from benchmark runs. Elden Ring is capped at 60 by the game itself.</p>
        </Card>

        <Card className="flex flex-col overflow-hidden">
          <CardHeader title="Featured insight" icon={Lightbulb}
            action={<div className="flex gap-1">
              <button className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-white/[0.06] hover:text-ink" aria-label="Previous insight" onClick={() => setIns((i) => (i + INSIGHTS.length - 1) % INSIGHTS.length)}><ChevronLeft size={16} /></button>
              <button className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-white/[0.06] hover:text-ink" aria-label="Next insight" onClick={() => setIns((i) => (i + 1) % INSIGHTS.length)}><ChevronRight size={16} /></button>
            </div>} />
          <div className="flex flex-1 flex-col justify-between p-6">
            <div key={ins} className="animate-in">
              <h3 className="text-[19px] leading-snug font-semibold">{INSIGHTS[ins].title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{INSIGHTS[ins].body}</p>
            </div>
            <div className="mt-6 rounded-xl bg-white/[0.025] p-4 ring-1 ring-line">
              <div className="text-[12px] font-semibold tracking-wide text-ink-3 uppercase">Accessibility snapshot</div>
              <div className="mt-2 flex items-baseline gap-2"><span className="num text-[30px] leading-none font-bold text-good">{laptopPlayable}/{GAMES.length}</span><span className="text-[13.5px] text-ink-2">sample games</span></div>
              <p className="mt-1.5 text-[13px] text-ink-3">estimated playable at 30+ fps on a budget laptop with integrated graphics, with the recommended settings. Illustrative.</p>
            </div>
            <div className="mt-5 flex items-center justify-between">
              <div className="flex gap-1.5">
                {INSIGHTS.map((_, i) => <button key={i} aria-label={`Insight ${i + 1}`} onClick={() => setIns(i)} className={cx('h-1.5 rounded-full transition-all', i === ins ? 'w-6 bg-accent' : 'w-1.5 bg-white/15 hover:bg-white/30')} />)}
              </div>
              <Button size="sm" variant="ghost" iconRight={ArrowRight} onClick={() => go('about')}>How estimates work</Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
