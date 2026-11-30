import { QA_CRITERIA } from '../data/catalog'
import type { Analysis, ComparisonRecord, HardwareProfile, QAReport } from '../types'
import { RES_LABEL, check, inputDelay, range, scoreFor, shownFps, statusFor, takeEffect, verdict, where } from './check'
import { fmtDate } from './store'

const NOTE = 'NOTE: GameLens is an STS prototype. FPS values are rough, untested estimates from sample data and a simple formula — not benchmark measurements. AI suggestions are simulated. Verify with real testing.'

export function analysisText(a: Analysis) {
  const q = a.query, r = check(a.game, q), v = verdict(q, r), score = scoreFor(q, r)
  return [
    `GameLens — Game Check`,
    `Game: ${a.game.name} (${a.game.genre})${a.game.source === 'rawg' ? ' — requirement profile estimated from RAWG' : ''}`,
    `Hardware profile: ${a.profileName}`,
    `Date: ${fmtDate(a.createdAt, true)}`,
    ``,
    `YOUR PC`,
    `  Graphics: ${r.gpu.name} (${r.gpu.vram ? r.gpu.vram + ' GB VRAM' : 'shared memory'})`,
    `  Processor: ${r.cpu.name} (${r.cpu.cores})`,
    `  RAM: ${q.ram} GB at ${q.speed} MHz · ${q.form}`,
    `  Screen: ${RES_LABEL[q.res]} at ${q.hz} Hz · Target: ${q.target} fps`,
    ``,
    `VERDICT: ${v.text}`,
    r.ramShort ? `  Needs about ${a.game.ram} GB of RAM.` : `  Estimated real fps: ${range(shownFps(r))} · ${(1000 / r.fps).toFixed(1)} ms per frame · limited by ${r.limit}`,
    `  Compatibility score: ${score}/100 (${statusFor(score)})`,
    ``,
    ...(r.status !== 'no' ? [
      `SETTINGS TO USE (start from the High preset, apply in order)`,
      ...(r.used.length ? r.used.map((u) => `  • ${u.name} → ${u.value} (+${u.gain} fps). Where: ${where(u.name)}. You lose: ${u.cost}`) : ['  No changes needed.']),
      ...(r.push ? [``, `TO PUSH TOWARD ${q.target} FPS (est. ${range(r.push.fps)} fps)`, ...r.push.used.map((u) => `  • ${u.name} → ${u.value} (+${u.gain} fps)`)] : []),
      ``, `INPUT DELAY`, ...inputDelay(r).map((t) => `  ${t}`),
      ``, `MAKE IT TAKE EFFECT`, ...takeEffect(q, r).map(([t, d], i) => `  ${i + 1}. ${t}. ${d}`),
    ] : []),
    ``,
    NOTE,
  ].join('\n')
}

export function qaText(q: QAReport) {
  return [
    `GameLens — QA Test Report`,
    `Game: ${q.gameTitle}`,
    `Hardware profile: ${q.profileName}`,
    `Build / version: ${q.buildVersion || '—'}`,
    `Tester: ${q.tester}`,
    `Date: ${fmtDate(q.createdAt, true)}`,
    `Overall: ${qaOverall(q)}`,
    ``,
    `CRITERIA`,
    ...QA_CRITERIA.map((c) => `  • ${c.label}: ${q.ratings[c.key] ?? 'Not rated'}${q.observations[c.key] ? `\n    Observation: ${q.observations[c.key]}` : ''}`),
    ``,
    `HUMAN REVIEW`,
    `  Reviewer: ${q.reviewer || '—'}`,
    `  Attested results came from actual testing: ${q.attested ? 'Yes' : 'No'}`,
    `  Notes: ${q.reviewerNotes || '—'}`,
    ``,
    'This report records human test observations entered by the tester.',
  ].join('\n')
}

export function comparisonText(c: ComparisonRecord) {
  return [
    `GameLens — Hardware Comparison`,
    `Game: ${c.gameTitle} · ${RES_LABEL[c.res]} · target ${c.target} fps`,
    `Date: ${fmtDate(c.createdAt, true)}`,
    ``,
    ...c.rows.map((r) => `  • ${r.profileName}: ${r.verdict} (~${r.fps} fps, score ${r.score})`),
    ``,
    NOTE,
  ].join('\n')
}

export function profileText(p: HardwareProfile) {
  const h = p.hw
  return [`GameLens — Hardware Profile`, `Name: ${p.name} (${p.cls})`, `Graphics: ${h.gpu}`, `Processor: ${h.cpu}`,
    `RAM: ${h.ram} GB at ${h.speed} MHz · ${h.form}`, `Screen: ${RES_LABEL[h.res]} at ${h.hz} Hz`].join('\n')
}

export function qaOverall(q: Pick<QAReport, 'ratings'>): 'Pass' | 'Needs Improvement' | 'Fail' | 'Incomplete' {
  const vals = QA_CRITERIA.map((c) => q.ratings[c.key])
  if (vals.some((v) => !v)) return 'Incomplete'
  if (vals.some((v) => v === 'Fail')) return 'Fail'
  if (vals.some((v) => v === 'Needs Improvement')) return 'Needs Improvement'
  return 'Pass'
}

export function downloadHtml(title: string, text: string) {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>body{font:14px/1.55 system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;color:#111}pre{white-space:pre-wrap;font:inherit}</style></head><body><pre>${esc}</pre><script>window.onload=()=>window.print()</script></body></html>`
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${title.replace(/[^\w-]+/g, '_')}.html`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}
