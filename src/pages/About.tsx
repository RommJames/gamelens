import { Accessibility, Database, Eye, FlaskConical, Scale, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react'
import { GAMES } from '../data/games'
import { CPUS, GPUS } from '../data/hardware'
import { LAPTOP, RESF, RES_SHORT } from '../lib/check'
import { DEMAND_LABELS, DEMAND_TABLE } from '../lib/rawg'
import { RawgKeyCard } from '../components/RawgKeyCard'
import { Badge, Callout, Card, CardHeader, PageHeader, SourceTag } from '../components/ui'
import type { Resolution } from '../types'

export function About() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Methodology & STS principles" title="How GameLens works — and where it stops"
        subtitle="GameLens is a technology prototype for a Science, Technology & Society project. This page explains exactly where every number comes from." />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          { i: Accessibility, t: 'Hardware accessibility', d: 'Games are checked on integrated graphics and old laptops as well as high-end PCs, and the 30 fps floor is treated as playable.' },
          { i: ShieldCheck, t: 'Human accountability', d: 'AI-style suggestions stay "Pending" until a named human reviewer records a decision.' },
          { i: Eye, t: 'Transparency', d: 'Every value is tagged as sample data, an illustrative estimate, simulated AI, or human-recorded.' },
          { i: FlaskConical, t: 'Technology limitations', d: 'No tool here can guarantee better performance. Real profiling and testing remain necessary.' },
          { i: Scale, t: 'Inclusivity', d: 'Free settings changes come first; when a game will not run, GameLens suggests similar games that do.' },
          { i: Sparkles, t: 'Honest AI framing', d: 'There is no AI model in this prototype. The "AI" is a labelled rule table, so its limits are visible.' },
        ].map((x) => (
          <Card key={x.t} className="p-5">
            <span className="grid size-9 place-items-center rounded-xl bg-white/[0.04] text-accent ring-1 ring-line"><x.i size={17} /></span>
            <div className="mt-3 font-semibold">{x.t}</div>
            <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{x.d}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <CardHeader title="Labels you'll see" />
        <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6">
          <div className="flex items-start gap-3"><SourceTag kind="sample" /><span className="text-[14px] text-ink-2">Values written for this prototype: {GAMES.length} game profiles, {GPUS.length} graphics cards, {CPUS.length} processors. Not official.</span></div>
          <div className="flex items-start gap-3"><SourceTag kind="estimate" /><span className="text-[14px] text-ink-2">Calculated by the formula below. Not a benchmark or a measurement.</span></div>
          <div className="flex items-start gap-3"><SourceTag kind="simulated-ai" /><span className="text-[14px] text-ink-2">Rule-generated suggestions styled like AI output. No model is running.</span></div>
          <div className="flex items-start gap-3"><SourceTag kind="human" /><span className="text-[14px] text-ink-2">Entered by a person after testing or reviewing.</span></div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader title="The estimate formula" subtitle="Simple on purpose, so anyone can check it" />
        <div className="space-y-5 p-5 text-[14px] leading-relaxed text-ink-2 sm:p-6">
          <ol className="list-decimal space-y-2 pl-5">
            <li><b className="text-ink">Scores.</b> Each graphics card and processor has a relative score (RTX 3060 = 100, Ryzen 5 3600 = 100). Each game has a base fps at 1080p High on a 100-score card, and a processor-limited fps on a 100-score CPU.</li>
            <li><b className="text-ink">Graphics fps</b> = game base × card score ÷ 100 × resolution factor × {LAPTOP} if a desktop card is in a laptop × a RAM-speed factor for integrated graphics (they use RAM as video memory).</li>
            <li><b className="text-ink">Processor fps</b> = game CPU fps × processor score ÷ 100 × a small RAM-speed factor.</li>
            <li><b className="text-ink">Estimate</b> = the lower of the two, limited by the game's own frame cap. Ranges shown are −15% / +15%.</li>
            <li><b className="text-ink">Settings ladder.</b> Starting from High, tweaks are applied from least to most visible (volumetrics, shadows, reflections, upscaling Quality, view distance, remaining options, upscaling Performance, then resolution) until the target is reached. Each one is listed with its estimated gain and what you lose.</li>
            <li><b className="text-ink">Target.</b> GameLens walks down 120 → 90 → 60 → 30 fps and settles on the highest rate the PC can hold up to what you asked for. Below 30 fps, or with too little RAM, the game is "not playable" and similar games are suggested.</li>
            <li><b className="text-ink">Frame generation never counts toward a target</b> — controls still respond at the real frame rate. It is suggested only above ~55 fps and never for competitive games.</li>
            <li><b className="text-ink">Compatibility score</b> = 75 (hits target), 50 (lower target) or 10 (not playable), plus up to 25 for headroom on High with no changes; capped at 25 when RAM is short.</li>
          </ol>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-white/[0.02] p-4 ring-1 ring-line"><div className="mb-2 text-[12.5px] font-semibold text-ink-3">Resolution factor</div>
              {(Object.keys(RESF) as unknown as Resolution[]).map((k) => <div key={k} className="num flex justify-between"><span>{RES_SHORT[k]}</span><span className="text-ink">×{RESF[k]}</span></div>)}</div>
            <div className="rounded-xl bg-white/[0.02] p-4 ring-1 ring-line"><div className="mb-2 text-[12.5px] font-semibold text-ink-3">Settings ladder gains (graphics × / processor ×)</div>
              {[['Volumetric effects → Medium', '1.06 / 1'], ['Shadows → Medium', '1.08 / 1.03'], ['Reflections → Medium', '1.05 / 1'], ['Upscaling Quality', '1.25 / 1'], ['View & crowd distance → Medium', '1.03 / 1.18'], ['Remaining options → Low', '1.15 / 1.05'], ['Upscaling Performance', '1.2 / 1']].map(([k, v]) => <div key={k} className="num flex justify-between gap-3"><span>{k}</span><span className="text-ink">{v}</span></div>)}</div>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader title="Game data: the RAWG API" icon={Database} subtitle="The one external service GameLens can call" />
        <div className="space-y-4 p-5 text-[14px] leading-relaxed text-ink-2 sm:p-6">
          <p>With a free RAWG key, GameLens can search any PC game and find similar-genre alternatives. RAWG provides <b className="text-ink">metadata only</b>: names, genres, release years and tags. It has no performance data. Games that are in the sample list use their hand-written profile. For other games, GameLens <b className="text-ink">estimates</b> a profile from release year, genres and tags, maps the genre onto the sample list's genres, labels the game, and lets you adjust the estimate:</p>
          <div className="grid gap-2 sm:grid-cols-4">
            {DEMAND_TABLE.map((d, i) => <div key={i} className="rounded-xl bg-white/[0.02] p-3 text-[13px] ring-1 ring-line"><div className="font-semibold text-ink">{DEMAND_LABELS[i]}</div><div className="num text-ink-3">base {d.base} · CPU {d.cpu} · {d.ram} GB</div></div>)}
          </div>
          <RawgKeyCard />
          <p className="text-[12.5px] text-ink-3">The hosted preview blocks outside network requests, so RAWG only works when the app runs locally (npm run dev). Without a key, everything still works from the sample list.</p>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader title="What this model ignores" icon={SlidersHorizontal} />
        <div className="flex flex-wrap gap-2 p-5 sm:p-6">
          {['Driver versions', 'Game patches', 'Thermal throttling', 'Background software', 'Ray tracing', 'Mods', 'Frame-time consistency (1% lows)', 'Specific scenes and maps', 'Storage speed', 'Upscaler image quality', 'Network performance'].map((x) => <Badge key={x}>{x}</Badge>)}
        </div>
      </Card>

      <Callout tone="warn" title="Bottom line">GameLens helps people ask better questions about performance. It cannot answer them on its own. Developers and QA testers must verify recommendations with actual profiling, benchmarking and controlled testing.</Callout>
    </div>
  )
}
