import type { AISuggestion, Analysis } from '../types'
import { check, fgFor, upscalerFor } from './check'
import { isIntegrated } from '../data/hardware'
import { uid } from './store'

/**
 * SIMULATED AI. A fixed rule table dressed up the way an AI assistant's
 * output might look. No model is called. "Confidence" is illustrative: it is
 * derived from how far the input is from the threshold that triggered the rule.
 */
export function simulateSuggestions(a: Analysis): AISuggestion[] {
  const q = a.query
  const r = check(a.game, q)
  const now = new Date().toISOString()
  const base = { gameTitle: a.game.name, profileName: a.profileName, status: 'Pending Review' as const, notes: [], createdAt: now }
  const conf = (x: number) => Math.round(Math.max(25, Math.min(90, x)))
  const short = 1 - Math.min(1, r.raw / q.target)
  const out: AISuggestion[] = []
  const add = (s: Omit<AISuggestion, keyof typeof base | 'id'>) => out.push({ ...base, id: uid('ai'), ...s })

  if (r.ramShort) add({ category: 'Memory', issue: `${q.ram} GB RAM is below the ~${a.game.ram} GB this game needs (sample data).`,
    suggestion: 'Close background applications and browser tabs before launching.',
    explanation: 'Freeing memory may reduce swapping to disk and stutter. It cannot make up for the missing RAM, so a memory upgrade may still be needed.', confidence: conf(48) })
  if (r.limit === 'your graphics card' && a.game.heavy && short > 0) add({ category: 'GPU', issue: `Estimated GPU-limited at ~${Math.round(r.raw)} fps on High, below the ${q.target} fps target.`,
    suggestion: 'Consider reducing shadow quality to improve GPU performance.',
    explanation: 'High shadow quality can increase GPU workload. Lowering it may improve performance, depending on the game and hardware.', confidence: conf(50 + short * 50) })
  const u = upscalerFor(a.game, r.gpu)
  if (u && r.limit === 'your graphics card' && short > 0.15) add({ category: 'Display', issue: `GPU load is high at ${q.res}p.`,
    suggestion: `Enable ${u} upscaling in Quality mode.`,
    explanation: `${u} renders fewer pixels and reconstructs the image. It may raise frame rates noticeably, but image softness should be checked by a person on the actual screen.`, confidence: conf(62 + short * 20) })
  if (r.limit === 'your processor') add({ category: 'CPU', issue: 'The processor looks like the limit in this estimate.',
    suggestion: 'Lower crowd density, view distance and simulation quality.',
    explanation: 'When the CPU is the bottleneck, graphics presets help little. Settings that reduce simulation work may help more; the effect varies a lot by engine.', confidence: conf(55) })
  if (r.gpu.vram && r.gpu.vram <= 4 && a.game.heavy) add({ category: 'GPU', issue: `The card has ${r.gpu.vram} GB of video memory.`,
    suggestion: 'Set texture quality to Medium or Low.',
    explanation: 'Overflowing video memory can cause hitching. Lower textures may keep data on the GPU, at some loss of detail up close.', confidence: conf(70) })
  if (isIntegrated(r.gpu) && q.speed < 3200) add({ category: 'Memory', issue: `Integrated graphics with RAM at ${q.speed} MHz.`,
    suggestion: 'Check that the RAM\'s XMP / EXPO profile is enabled in the BIOS.',
    explanation: 'Integrated graphics use system RAM as video memory, so faster RAM may help noticeably — but only if the modules are rated for a higher speed.', confidence: conf(58) })
  if (q.form === 'laptop') add({ category: 'System', issue: 'Laptop: power limits and graphics switching can reduce performance.',
    suggestion: 'Plug in the charger and set the game to "High performance" in Windows graphics settings.',
    explanation: 'Many laptops cut graphics power on battery or run games on the built-in chip by default. Worth verifying with an FPS counter.', confidence: conf(66) })
  const fg = fgFor(a.game, r.gpu)
  if (fg && r.fps >= 55) add({ category: 'Display', issue: `Base frame rate is around ${Math.round(r.fps)} fps.`,
    suggestion: `Try ${fg} for smoother motion (optional).`,
    explanation: 'Frame generation adds roughly one frame of input delay, and controls still respond at the real frame rate. Testers should judge whether it feels better.', confidence: conf(45) })

  if (out.length === 0) add({ category: 'Display', issue: `No clear bottleneck at ${q.res}p for a ${q.target} fps target.`,
    suggestion: 'Cap the frame rate near the monitor refresh rate.',
    explanation: 'Running far above the refresh rate adds little and may increase heat and power use. Worth verifying frame-time consistency in testing.', confidence: conf(50) })
  return out
}
