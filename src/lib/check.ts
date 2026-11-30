import { GAMES, QUIRKS, WHERE } from '../data/games'
import { GPUS, findCpu, findGpu, isLaptopGpu } from '../data/hardware'
import type { Cpu, Game, Gpu, Query, Resolution, Status, Target } from '../types'

/**
 * GameLens estimate engine — ported from the "Low-End Gaming Matters" prototype.
 *
 * A simple, transparent formula using assumed relative scores. It does NOT run
 * or benchmark any game. Every constant is listed here and on the Methodology page.
 * This is the stand-in for a future POST /check API call.
 */

export const RESF: Record<Resolution, number> = { 720: 1.8, 900: 1.35, 1080: 1, 1440: 0.67, 2160: 0.38 }
export const RES_LABEL: Record<Resolution, string> = { 720: '1280 × 720', 900: '1600 × 900', 1080: '1920 × 1080', 1440: '2560 × 1440', 2160: '3840 × 2160' }
export const RES_SHORT: Record<Resolution, string> = { 720: '720p', 900: '900p', 1080: '1080p', 1440: '1440p', 2160: '4K' }
export const RESOLUTIONS: Resolution[] = [720, 900, 1080, 1440, 2160]
/** desktop graphics card in a laptop chassis: power-limited */
export const LAPTOP = 0.75
/** targets we step down through, best first */
export const LADDER: Target[] = [120, 90, 60, 30]
export const TARGETS: Target[] = [120, 90, 60, 30]
export const RAM_SIZES = [4, 8, 12, 16, 32]
export const RAM_SPEEDS = [1333, 1600, 2133, 2400, 2666, 3000, 3200, 3600, 4800, 5200, 5600, 6000, 6400, 7200]
export const HZ = [60, 75, 100, 120, 144, 165, 240]

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

export function upscalerFor(game: Game, gpu: Gpu): 'DLSS' | 'XeSS' | 'FSR' | null {
  if (!game.up) return null
  if (gpu.tier.startsWith('rtx') && game.up !== 'fsr') return 'DLSS'
  if (gpu.tier === 'arc' && game.up === 'all') return 'XeSS'
  return 'FSR'
}

export function fgFor(game: Game, gpu: Gpu): string | null {
  if (!game.fg || game.comp) return null
  if (gpu.tier === 'rtx40') return 'DLSS Frame Generation'
  if (['rtx', 'fsr', 'arc'].includes(gpu.tier)) return 'FSR Frame Generation'
  return null
}

/** [setting, value, GPU gain, CPU gain, visual cost] — ordered from least to most visible */
type Step = [string, string, number, number, string]

function steps(game: Game, gpu: Gpu, res: Resolution): Step[] {
  const s: Step[] = []
  const u = upscalerFor(game, gpu)
  if (game.heavy) {
    s.push(['Volumetric effects / fog', 'Medium', 1.06, 1, 'Barely noticeable'], ['Shadow quality', 'Medium', 1.08, 1.03, 'Slightly softer shadows'], ['Reflections', 'Medium', 1.05, 1, 'Less detail on shiny surfaces'])
    if (u) s.push([u + ' upscaling', 'Quality', 1.25, 1, 'Slight softness'])
    s.push(['Crowd, view and object distance', 'Medium', 1.03, 1.18, 'Less distant detail'], ['Remaining graphics options', 'Low', 1.15, 1.05, 'Visibly plainer'])
    if (u) s.push([u + ' upscaling', 'Performance', 1.2, 1, res >= 1440 ? 'Some blur in motion' : 'Clearly blurry at this resolution'])
  }
  ;([900, 720] as Resolution[]).filter((r) => r < res).forEach((r) => {
    if (!u) s.push(['Resolution', r + 'p', RESF[r] / RESF[res], 1, 'Softer image'])
  })
  return s
}

export interface Tweak { name: string; value: string; gain: number; cost: string }
export interface Run { fps: number; used: Tweak[]; limit: string }
export type CheckStatus = 'yes' | 'partial' | 'no'

export interface CheckResult extends Run {
  game: Game
  gpu: Gpu
  cpu: Cpu
  status: CheckStatus
  ramShort: boolean
  push: Run | null
  goal: Target
  /** out of the box: High preset, no tweaks */
  raw: number
}

export function check(game: Game, q: Query): CheckResult {
  const gpu = findGpu(q.gpu), cpu = findCpu(q.cpu)
  // RAM speed (assumed effect): small on processor limit, large on integrated graphics, which uses RAM as video memory
  const speed = (q.speed || 3200) / 3200
  const gMem = gpu.vram ? 1 : clamp(speed ** 0.6, 0.6, 1.35), cMem = clamp(speed ** 0.2, 0.85, 1.1)
  const g0 = game.base * gpu.score / 100 * RESF[q.res] * (q.form === 'laptop' && !isLaptopGpu(gpu) ? LAPTOP : 1) * gMem
  const c0 = game.cpu * cpu.score / 100 * cMem
  const cap = game.cap || Infinity

  const run = (target: number, push = false): Run => {
    let g = g0, c = c0, resGain = 1
    const used: Tweak[] = []
    const fps = () => Math.min(g, c, cap)
    const list = steps(game, gpu, q.res), u = upscalerFor(game, gpu)
    if (push && u) {
      const extra = ([[900, 1.15], [720, 1.3]] as [Resolution, number][]).filter((x) => x[0] < q.res && q.res <= 1080)
      extra.forEach(([r, m], i, a) => list.push(['Screen resolution (keep upscaling on)', r + 'p', i ? m / a[0][1] : m, 1, 'Very soft image, fine detail is lost']))
    }
    for (const st of list) {
      if (fps() >= target) break
      const before = fps()
      if (st[0] === 'Resolution') {
        g = g / resGain * st[2]; resGain = st[2]
        const i = used.findIndex((x) => x.name === 'Resolution'); if (i > -1) used.splice(i, 1)
      } else { g *= st[2]; c *= st[3] }
      const gain = fps() - before
      if (st[0].startsWith('Screen resolution')) { const i = used.findIndex((x) => x.name === st[0]); if (i > -1) used.splice(i, 1) }
      if (gain >= 0.5 || st[0].includes('esolution')) used.push({ name: st[0], value: st[1], gain: Math.round(gain), cost: st[4] })
    }
    return { fps: fps(), used, limit: game.cap && fps() >= game.cap ? "the game's frame cap" : c < g ? 'your processor' : 'your graphics card' }
  }

  // Walk down 120, 90, 60, 30 and settle on the highest rate this PC can actually hold
  const goal = LADDER.find((t) => t <= q.target && run(t).fps >= t) || 30
  const r = run(goal)
  const ramShort = q.ram < game.ram
  // Only offer a "push" list if the game's own cap doesn't block the target
  let push = q.target > goal && q.target <= cap && !ramShort && r.fps >= 30 ? run(q.target, true) : null
  if (push && push.fps < goal * 1.1) push = null
  const status: CheckStatus = ramShort || r.fps < 30 ? 'no' : goal === q.target ? 'yes' : 'partial'
  return { game, gpu, cpu, status, ramShort, push, goal: goal as Target, ...r, raw: Math.min(g0, c0, cap) }
}

// ------------------------------------------------------------------ presentation helpers
export const range = (f: number) => `${Math.round(f * 0.85)}–${Math.round(f * 1.15)}`
export const tier = (f: number) => LADDER.find((t) => f >= t * 0.97) || 0
export const shownFps = (r: CheckResult) => (r.game.cap ? Math.min(r.fps, r.game.cap) : r.fps)

export function verdict(q: Query, r: CheckResult): { tone: 'good' | 'warn' | 'bad'; text: string } {
  const capped = !!r.game.cap && q.target > r.game.cap
  const pt = r.push ? tier(r.push.fps) : 0
  if (r.status === 'no') return { tone: 'bad', text: r.ramShort ? 'Not enough RAM' : 'Not playable on this PC' }
  if (r.status === 'yes') return { tone: 'good', text: `Playable at ${q.target} fps` }
  if (capped) return { tone: 'warn', text: `Playable at ${r.goal} fps, the game's own limit` }
  if (pt > r.goal) return { tone: 'warn', text: `${r.goal} fps comfortably, ${pt} fps ${upscalerFor(r.game, r.gpu) ? 'with a big quality drop' : 'at lower quality'}` }
  return { tone: 'warn', text: `Playable at ${r.goal} fps, not ${q.target}` }
}

/** 0–100 compatibility score: verdict plus headroom out of the box. Illustrative. */
export function scoreFor(q: Query, r: CheckResult) {
  const base = r.status === 'yes' ? 75 : r.status === 'partial' ? 50 : 10
  const head = Math.min(1, r.raw / q.target) * 25
  const s = Math.round(base + head)
  return r.ramShort ? Math.min(s, 25) : s
}
export const statusFor = (score: number): Status => (score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Fair' : 'Poor')

export const where = (name: string) => (WHERE.find((w) => name.includes(w[0])) ?? [0, 'Graphics menu'])[1]

export function inputDelay(r: CheckResult): string[] {
  const fg = fgFor(r.game, r.gpu)
  const ms = 1000 / r.fps
  const lat: string[] = []
  if (r.game.comp) lat.push('Keep frame generation off. Responsiveness matters most in competitive games.')
  else if (fg && r.fps >= 55) lat.push(`Optional: ${fg} for smoother motion. It adds roughly one frame of delay (about ${Math.round(ms)} ms or more), and controls still respond at your real frame rate.`)
  else if (fg) lat.push('Leave frame generation off. Your real frame rate is under about 60, so it would feel sluggish.')
  else lat.push("Frame generation isn't suggested for this game and graphics card.")
  if (r.gpu.vendor === 'nvidia') lat.push('Turn on NVIDIA Reflex if the game offers it.')
  else if (r.gpu.vendor === 'amd') lat.push('Turn on AMD Anti-Lag if your card and game support it.')
  return lat
}

/** "Make it take effect": ordered steps outside the graphics menu */
export function takeEffect(q: Query, r: CheckResult): [string, string][] {
  const g = r.game, lap = isLaptopGpu(r.gpu), L: [string, string][] = []
  const capped = !!g.cap && q.target > g.cap
  const drv = { nvidia: 'the NVIDIA app', amd: 'AMD Software: Adrenalin Edition', intel: 'Intel Graphics Software' }[r.gpu.vendor]
  L.push(['Update and set power', `Update your graphics driver with ${drv}. In Windows open Settings, Gaming, Game Mode and turn it on, then Settings, System, Power and pick Best performance.` + (q.form === 'laptop' ? ' Plug the charger in, because most laptops cut graphics power on battery.' : '')])
  if (lap) L.push(['Use the right graphics chip', "Windows Settings, System, Display, Graphics: add the game's .exe, press Options and choose High performance. Otherwise the laptop may run it on the weak built-in chip."])
  L.push(['Match your screen', q.hz < q.target
    ? `Your monitor is set to ${q.hz} Hz, so you would only see ${q.hz} fps. Open Windows Settings, System, Display, Advanced display and raise the refresh rate if your monitor supports ${q.target} Hz or more, otherwise aim for ${q.hz}.`
    : `Your monitor shows up to ${q.hz} Hz. In Windows Settings, System, Display, Advanced display, make sure it is actually set to that and not a lower default.`])
  L.push(['In-game display menu', `Set Display Mode to Fullscreen (Exclusive if offered), resolution to ${RES_LABEL[q.res].replace(' × ', '×')}, and the refresh rate to your highest option if the game has one. Borderless windowed can cost a few fps.`])
  L.push(['V-Sync and frame limit', g.cap
    ? `This game locks itself at ${g.cap} fps. ${capped ? "Your target is higher, so it can't be reached without mods." : 'Leave its limiter on.'}`
    : `Turn V-Sync off and set the in-game frame limit to ${q.target}. A steady limit feels smoother than a bouncing frame rate. With a G-Sync or FreeSync monitor, keep that on and cap a few fps under your refresh rate.`])
  L.push(['Graphics settings', 'Apply the settings table from the top. Press Apply or Save, and restart the game if it says so. Texture, upscaling and rendering-mode changes often don\'t fully work until a restart.'])
  if (r.limit === 'your processor') L.push(['Your processor is the limit', "Graphics presets won't help much here. Lower view distance, crowd density and physics or simulation quality, and close browsers and launchers running in the background."])
  if (g.comp) L.push(['Competitive extras', 'Turn motion blur and film grain off, and switch NVIDIA Reflex or AMD Anti-Lag on if offered.'])
  if (QUIRKS[g.name]) L.push([g.name + ' tip', QUIRKS[g.name]])
  L.push(['Check it worked', 'Turn on an fps counter (Steam, Settings, In Game, or Xbox Game Bar with Win+G). Test in the busiest area you play. If you are still short, apply the next row of the table.'])
  return L
}

const family = (genre: string) => genre.split(' ').pop()!

/** Other games to try when this one won't run: same genre, then same genre family, then anything that runs. */
export function alternatives(game: Game, q: Query, pool: Game[] = GAMES, max = 3) {
  const seen = new Set([game.name.toLowerCase()])
  const ok = pool
    .filter((g) => { const k = g.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
    .map((g) => check(g, q)).filter((a) => a.status !== 'no')
  let list = ok.filter((a) => a.game.genre === game.genre), same = true
  if (!list.length) list = ok.filter((a) => family(a.game.genre) === family(game.genre))
  if (!list.length) { list = ok.slice(0, max); same = false }
  return { list: list.slice(0, max), same }
}

/** For developers: the best target each graphics card reaches with this setup. */
export function gpuTable(game: Game, q: Query) {
  return GPUS.map((g) => {
    const a = check(game, { ...q, gpu: g.name })
    const t2 = a.push ? tier(a.push.fps) : 0
    const text = a.status === 'no' ? 'Below 30 fps' : a.status === 'yes' ? `${q.target} fps` : `${a.goal} fps${t2 > a.goal ? ` (${t2} at reduced quality)` : ''}`
    return { gpu: g, status: a.status, text }
  })
}
