import { GAMES } from '../data/games'
import type { Game } from '../types'

export const DEMAND_LABELS = ['Light', 'Moderate', 'Demanding', 'Very demanding'] as const
/** requirement profiles in the engine's scale (base FPS on an RTX 3060-class card at 1080p High, CPU-limited FPS, RAM) */
export const DEMAND_TABLE = [
  { base: 400, cpu: 250, ram: 4 },
  { base: 150, cpu: 130, ram: 8 },
  { base: 85, cpu: 100, ram: 12 },
  { base: 48, cpu: 75, ram: 16 },
] as const

/**
 * RAWG Video Games Database client (https://rawg.io/apidocs).
 *
 * Used for: searching any PC game by name, and finding similar-genre games.
 * NOT used for performance: RAWG has no benchmark data. When a RAWG game is
 * not in GameLens's sample library, its requirement profile is *estimated*
 * from release year, genres and tags, and labelled as such in the UI.
 *
 * Every request needs a free API key passed as the `key` query parameter.
 * The key can come from a VITE_RAWG_API_KEY env variable or be pasted into
 * the app (kept in this browser's localStorage). Note: a key used from the
 * browser is visible to anyone using the page.
 */

const BASE = 'https://api.rawg.io/api'
const LS_KEY = 'gamelens:rawgKey'
const PC = 4

export interface RawgGame {
  id: number
  slug: string
  name: string
  released: string | null
  background_image: string | null
  rating: number
  metacritic: number | null
  added?: number
  genres?: { slug: string; name: string }[]
  tags?: { slug: string; name: string }[]
}

export class RawgError extends Error {
  constructor(public kind: 'no-key' | 'auth' | 'rate' | 'network' | 'server', msg: string) { super(msg) }
}

export function getRawgKey(): string {
  try {
    const stored = localStorage.getItem(LS_KEY)
    if (stored) return stored
  } catch { /* storage unavailable */ }
  return (import.meta.env.VITE_RAWG_API_KEY as string | undefined)?.trim() ?? ''
}

export function setRawgKey(k: string) {
  try {
    if (k.trim()) localStorage.setItem(LS_KEY, k.trim())
    else localStorage.removeItem(LS_KEY)
  } catch { /* ignore */ }
}

export const hasRawgKey = () => !!getRawgKey()

async function call<T>(path: string, params: Record<string, string | number>, signal?: AbortSignal): Promise<T> {
  const key = getRawgKey()
  if (!key) throw new RawgError('no-key', 'Add a RAWG API key to search the full game database.')
  const qs = new URLSearchParams({ key, ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) })
  let res: Response
  try {
    res = await fetch(`${BASE}${path}?${qs}`, { signal })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new RawgError('network', 'Could not reach RAWG. Check your connection — the hosted preview also blocks outside requests.')
  }
  if (res.status === 401 || res.status === 403) throw new RawgError('auth', 'RAWG rejected the API key. Check that it was copied correctly.')
  if (res.status === 429) throw new RawgError('rate', 'RAWG rate limit reached. Wait a moment and try again.')
  if (!res.ok) throw new RawgError('server', `RAWG returned an error (${res.status}).`)
  return res.json() as Promise<T>
}

export async function searchRawg(query: string, signal?: AbortSignal): Promise<RawgGame[]> {
  const data = await call<{ results: RawgGame[] }>('/games', { search: query, search_precise: 'true', platforms: PC, page_size: 8 }, signal)
  return data.results ?? []
}

export async function similarFromRawg(genres: string[], excludeTitle: string, signal?: AbortSignal): Promise<RawgGame[]> {
  if (!genres.length) return []
  const data = await call<{ results: RawgGame[] }>('/games', { genres: genres.slice(0, 2).join(','), platforms: PC, ordering: '-added', page_size: 30 }, signal)
  const ex = norm(excludeTitle)
  return (data.results ?? []).filter((g) => norm(g.name) !== ex)
}

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Find the hand-written sample profile for a RAWG result, if we have one. */
export function matchLocal(name: string): Game | undefined {
  const n = norm(name)
  return GAMES.find((g) => norm(g.name) === n) ?? GAMES.find((g) => n.length > 8 && (norm(g.name).startsWith(n) || n.startsWith(norm(g.name))))
}

/** Rough demand level from metadata. Transparent and deliberately simple. */
export function estimateDemand(r: RawgGame): { level: 1 | 2 | 3 | 4; reasons: string[] } {
  const year = r.released ? Number(r.released.slice(0, 4)) : 2018
  const g = new Set((r.genres ?? []).map((x) => x.slug))
  const t = new Set((r.tags ?? []).map((x) => x.slug))
  const reasons: string[] = []
  const twoD = t.has('2d') || t.has('pixel-graphics') || g.has('puzzle') || g.has('casual') || g.has('card') || g.has('board-games')
  if (twoD) { reasons.push('2D / pixel art or a casual genre'); return { level: 1, reasons } }
  let level: 1 | 2 | 3 | 4 = year < 2012 ? 1 : year < 2017 ? 2 : year < 2022 ? 3 : 4
  reasons.push(`released ${year}`)
  const heavy = g.has('action') || g.has('shooter') || g.has('role-playing-games-rpg') || g.has('racing') || g.has('adventure')
  if (!heavy && level > 2) { level = (level - 1) as 1 | 2 | 3; reasons.push('genre is usually lighter on graphics') }
  if (g.has('indie') && level > 2) { level = (level - 1) as 1 | 2 | 3; reasons.push('indie title') }
  if (t.has('open-world') && level < 4 && year >= 2018) { level = (level + 1) as 2 | 3 | 4; reasons.push('large open world') }
  return { level, reasons }
}

/** Map RAWG genres/tags onto the sample library's genre names, so alternatives line up. */
export function genreFromRawg(genres: string[], tags: string[]): { genre: string; comp: boolean } {
  const g = new Set(genres), t = new Set(tags)
  const comp = (g.has('shooter') || g.has('fighting') || g.has('sports')) && (t.has('pvp') || t.has('competitive') || t.has('esports'))
  if (t.has('horror') || t.has('survival-horror')) return { genre: 'Horror', comp }
  if (g.has('shooter')) return { genre: comp ? 'Competitive shooter' : t.has('co-op') || t.has('online-co-op') ? 'Co-op shooter' : 'Story shooter', comp }
  if (g.has('role-playing-games-rpg')) {
    if (t.has('turn-based') || t.has('turn-based-combat')) return { genre: 'Turn-based RPG', comp }
    if (t.has('souls-like') || t.has('soulslike')) return { genre: 'Soulslike action', comp }
    return { genre: t.has('open-world') ? 'Open-world RPG' : 'Action RPG', comp }
  }
  if (g.has('massively-multiplayer')) return { genre: 'MMORPG', comp }
  if (g.has('racing')) return { genre: 'Racing', comp }
  if (g.has('fighting')) return { genre: 'Fighting', comp }
  if (g.has('sports')) return { genre: 'Sports', comp }
  if (g.has('strategy')) return { genre: t.has('moba') ? 'MOBA' : 'Strategy', comp }
  if (g.has('platformer')) return { genre: 'Platformer', comp }
  if (t.has('roguelike') || t.has('roguelite')) return { genre: 'Roguelike action', comp }
  if (t.has('survival') || t.has('sandbox') || t.has('crafting')) return { genre: 'Sandbox survival', comp }
  if (g.has('simulation')) return { genre: 'Life sim', comp }
  if (t.has('open-world')) return { genre: 'Open-world action', comp }
  return { genre: 'Story action', comp }
}

/** RAWG genre slugs to search with, for a sample-library genre. */
export const GENRE_RAWG: Record<string, string[]> = {
  'Open-world RPG': ['role-playing-games-rpg'], 'Action RPG': ['role-playing-games-rpg', 'action'], 'Turn-based RPG': ['role-playing-games-rpg', 'strategy'],
  'Tactical RPG': ['role-playing-games-rpg', 'strategy'], 'MMORPG': ['massively-multiplayer'], 'Soulslike action': ['action', 'role-playing-games-rpg'],
  'Open-world action': ['action', 'adventure'], 'Story action': ['action', 'adventure'], 'Roguelike action': ['action', 'indie'],
  'Competitive shooter': ['shooter'], 'Story shooter': ['shooter'], 'Co-op shooter': ['shooter'], 'Horror': ['action', 'adventure'],
  'Racing': ['racing'], 'Sports': ['sports'], 'Fighting': ['fighting'], 'Strategy': ['strategy'], 'MOBA': ['strategy'],
  'Sandbox survival': ['adventure', 'simulation'], 'Life sim': ['simulation'], 'Farming sim': ['simulation'], 'Platformer': ['platformer'],
}

/** Turn a RAWG result into something the engine can use. */
export function rawgToGame(r: RawgGame): Game {
  const local = matchLocal(r.name)
  if (local) return { ...local, source: 'sample', rawgId: r.id, image: r.background_image ?? undefined }
  const genres = (r.genres ?? []).map((x) => x.slug)
  const tags = (r.tags ?? []).map((x) => x.slug)
  const { level } = estimateDemand(r)
  const year = r.released ? Number(r.released.slice(0, 4)) : new Date().getFullYear()
  const { genre, comp } = genreFromRawg(genres, tags)
  return withDemand({ name: r.name, genre, comp, source: 'rawg', rawgId: r.id, image: r.background_image ?? undefined, rawgGenres: genres, year, base: 0, cpu: 0, ram: 0 }, level)
}

/** (Re)apply a demand level to an estimated or custom game. */
export function withDemand(g: Game, level: 1 | 2 | 3 | 4): Game {
  const d = DEMAND_TABLE[level - 1]
  const year = g.year ?? new Date().getFullYear()
  return {
    ...g, demand: level, base: d.base, cpu: d.cpu, ram: d.ram, heavy: level >= 2,
    up: level >= 4 || (level >= 3 && year >= 2021) ? 'all' : level >= 3 && year >= 2019 ? 'fsr' : undefined,
    fg: level >= 3 && year >= 2023 && !g.comp ? true : undefined,
  }
}
