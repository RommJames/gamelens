import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BUILTIN_PROFILES } from '../data/catalog'
import { GAMES } from '../data/games'
import type { AISuggestion, Analysis, Query, ComparisonRecord, HardwareProfile, QAReport, ReviewNote, ReviewStatus } from '../types'

const KEY = 'gamelens:v3'

export const uid = (p = '') => p + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3)

function daysAgo(d: number, h = 10) {
  const t = new Date()
  t.setDate(t.getDate() - d)
  t.setHours(h, 15, 0, 0)
  return t.toISOString()
}

const g = (name: string) => GAMES.find((x) => x.name === name)!
const p = (id: string) => BUILTIN_PROFILES.find((x) => x.id === id)!

function seed(): Data {
  const a = (id: string, game: string, prof: string, d: number, target: Query['target'] = 60): Analysis => ({
    id, game: g(game), profileName: p(prof).name, query: { ...p(prof).hw, target }, createdAt: daysAgo(d), sample: true,
  })
  return {
    analyses: [
      a('s1', 'Cyberpunk 2077', 'p-mid', 0),
      a('s2', 'Valorant', 'p-low', 1, 120),
      a('s3', 'Elden Ring', 'p-high', 2),
      a('s4', 'Red Dead Redemption 2', 'p-low', 3),
      a('s5', 'Minecraft (Java)', 'p-laptop', 4),
      a('s6', 'Black Myth: Wukong', 'p-laptop', 5),
      a('s7', 'Counter-Strike 2', 'p-glaptop', 6, 90),
    ],
    profiles: [],
    qa: [
      {
        id: 'q1', sample: true, gameTitle: 'Red Dead Redemption 2', profileName: 'Low-end desktop', buildVersion: 'v1.0 (sample)', tester: 'J. Santos',
        ratings: { fps: 'Needs Improvement', stutter: 'Needs Improvement', loading: 'Fail', crashes: 'Pass', graphics: 'Pass', compat: 'Pass', experience: 'Needs Improvement' },
        observations: { fps: 'Average ~38 FPS in towns, ~50 in the wilderness (sample note).', loading: 'Initial load ~2.5 min on HDD.', stutter: 'Hitches when riding fast through new areas.' },
        reviewer: 'A. Reyes', reviewerNotes: 'Loading issue is consistent with HDD streaming. Retest on SSD before drawing conclusions.', attested: true, createdAt: daysAgo(2, 15),
      },
      {
        id: 'q2', sample: true, gameTitle: 'Valorant', profileName: 'Budget laptop (integrated)', buildVersion: 'v1.0 (sample)', tester: 'M. Cruz',
        ratings: { fps: 'Pass', stutter: 'Pass', loading: 'Pass', crashes: 'Pass', graphics: 'Pass', compat: 'Pass', experience: 'Pass' },
        observations: { fps: 'Stable ~90 FPS on Low (sample note).', experience: 'Fully playable for casual matches.' },
        reviewer: 'A. Reyes', reviewerNotes: 'Good example of a game that stays accessible on integrated graphics.', attested: true, createdAt: daysAgo(5, 14),
      },
    ],
    ai: [
      {
        id: 'ai1', gameTitle: 'Cyberpunk 2077', profileName: 'Mid-range desktop', category: 'GPU', createdAt: daysAgo(0, 9),
        issue: 'Estimated GPU-bound below 60 FPS at 1080p High.',
        suggestion: 'Consider reducing shadow quality to improve GPU performance.',
        explanation: 'High shadow quality can increase GPU workload. Lowering it may improve performance, depending on the game and hardware.',
        confidence: 72, status: 'Pending Review', notes: [],
      },
      {
        id: 'ai2', gameTitle: 'Red Dead Redemption 2', profileName: 'Low-end desktop', category: 'GPU', createdAt: daysAgo(3, 11),
        issue: 'The 4 GB graphics card may run out of video memory at High textures.',
        suggestion: 'Set texture quality to Medium to avoid stutter.',
        explanation: 'When textures do not fit in video memory, the game swaps them over the PCIe bus, which can cause hitching. Lower textures may smooth this out, with some loss of detail up close.',
        confidence: 81, status: 'Verified',
        notes: [{ author: 'A. Reyes', text: 'Confirmed in QA run: stutter in Saint Denis mostly gone at Medium textures (sample note).', status: 'Verified', at: daysAgo(2, 16) }],
      },
      {
        id: 'ai3', gameTitle: 'Valorant', profileName: 'Low-end desktop', category: 'Display', createdAt: daysAgo(1, 13),
        issue: 'Frame rate may fall short of a 120 fps target.',
        suggestion: 'Lower the rendering resolution to 720p.',
        explanation: 'Fewer pixels reduce GPU work. However, the estimate suggests this setup is closer to CPU-limited, so the gain may be small.',
        confidence: 38, status: 'Rejected',
        notes: [{ author: 'M. Cruz', text: 'Tested: no meaningful FPS change, and text became hard to read. Rejected.', status: 'Rejected', at: daysAgo(1, 17) }],
      },
      {
        id: 'ai4', gameTitle: 'Elden Ring', profileName: 'Budget laptop (integrated)', category: 'Memory', createdAt: daysAgo(4, 10),
        issue: '8 GB RAM is below the sample minimum of 12 GB.',
        suggestion: 'Close background applications and browser tabs before launching.',
        explanation: 'Freeing memory reduces swapping to disk. It may lessen stutter but cannot make up for the RAM gap entirely.',
        confidence: 55, status: 'Needs Further Testing',
        notes: [{ author: 'J. Santos', text: 'Mixed results — need a controlled run with the same route and save file.', status: 'Needs Further Testing', at: daysAgo(3, 12) }],
      },
    ],
    comparisons: [],
  }
}

interface Data {
  analyses: Analysis[]
  profiles: HardwareProfile[]
  qa: QAReport[]
  ai: AISuggestion[]
  comparisons: ComparisonRecord[]
}

function load(): { data: Data; persistent: boolean } {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { data: { ...seed(), ...JSON.parse(raw) }, persistent: true }
    return { data: seed(), persistent: true }
  } catch {
    return { data: seed(), persistent: false }
  }
}

export interface Toast { id: string; text: string; tone: 'success' | 'info' | 'danger' }

interface Store extends Data {
  allProfiles: HardwareProfile[]
  persistent: boolean
  addAnalysis: (a: Analysis) => void
  removeAnalysis: (id: string) => void
  saveProfile: (p: HardwareProfile) => void
  removeProfile: (id: string) => void
  saveQA: (r: QAReport) => void
  removeQA: (id: string) => void
  addSuggestions: (s: AISuggestion[]) => void
  reviewSuggestion: (id: string, status: ReviewStatus, note?: ReviewNote) => void
  removeSuggestion: (id: string) => void
  saveComparison: (c: ComparisonRecord) => void
  removeComparison: (id: string) => void
  resetAll: () => void
  toasts: Toast[]
  toast: (text: string, tone?: Toast['tone']) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const init = useRef(load())
  const [data, setData] = useState<Data>(init.current.data)
  const [persistent, setPersistent] = useState(init.current.persistent)
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
      setPersistent(false)
    }
  }, [data])

  const toast = useCallback((text: string, tone: Toast['tone'] = 'success') => {
    const id = uid()
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const value = useMemo<Store>(() => {
    const upd = <K extends keyof Data>(k: K, f: (v: Data[K]) => Data[K]) => setData((d) => ({ ...d, [k]: f(d[k]) }))
    return {
      ...data,
      persistent,
      allProfiles: [...BUILTIN_PROFILES, ...data.profiles],
      addAnalysis: (a) => upd('analyses', (v) => [a, ...v]),
      removeAnalysis: (id) => upd('analyses', (v) => v.filter((x) => x.id !== id)),
      saveProfile: (p) => upd('profiles', (v) => [p, ...v.filter((x) => x.id !== p.id)]),
      removeProfile: (id) => upd('profiles', (v) => v.filter((x) => x.id !== id)),
      saveQA: (r) => upd('qa', (v) => [r, ...v.filter((x) => x.id !== r.id)]),
      removeQA: (id) => upd('qa', (v) => v.filter((x) => x.id !== id)),
      addSuggestions: (s) => upd('ai', (v) => [...s, ...v]),
      reviewSuggestion: (id, status, note) =>
        upd('ai', (v) => v.map((x) => (x.id === id ? { ...x, status, notes: note ? [...x.notes, note] : x.notes } : x))),
      removeSuggestion: (id) => upd('ai', (v) => v.filter((x) => x.id !== id)),
      saveComparison: (c) => upd('comparisons', (v) => [c, ...v]),
      removeComparison: (id) => upd('comparisons', (v) => v.filter((x) => x.id !== id)),
      resetAll: () => setData(seed()),
      toasts,
      toast,
    }
  }, [data, persistent, toasts, toast])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useStore outside provider')
  return c
}

// ---------------------------------------------------------------- routing
export type Route = 'dashboard' | 'analyzer' | 'compare' | 'ai' | 'qa' | 'reports' | 'about' | `results-${string}`

const ROUTES = ['dashboard', 'analyzer', 'compare', 'ai', 'qa', 'reports', 'about']

function readHash(): Route {
  const h = window.location.hash.replace(/^#/, '')
  if (ROUTES.includes(h) || h.startsWith('results-')) return h as Route
  return 'dashboard'
}

export function useHashRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(readHash)
  useEffect(() => {
    const on = () => setRoute(readHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = useCallback((r: Route) => {
    if (window.location.hash !== '#' + r) window.location.hash = r
    else setRoute(r)
    window.scrollTo({ top: 0 })
    document.getElementById('main')?.scrollTo({ top: 0 })
  }, [])
  return [route, go]
}

export const NavCtx = createContext<(r: Route) => void>(() => {})
export const useNav = () => useContext(NavCtx)

export function fmtDate(iso: string, withTime = false) {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}) })
}
