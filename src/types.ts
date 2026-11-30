export type Vendor = 'nvidia' | 'amd' | 'intel'
/** upscaling / frame-generation feature tier of a graphics card */
export type GpuTier = 'basic' | 'fsr' | 'rtx' | 'rtx40' | 'arc'
export type Resolution = 720 | 900 | 1080 | 1440 | 2160
export type FormFactor = 'desktop' | 'laptop'
export type Target = 30 | 60 | 90 | 120
export type Status = 'Excellent' | 'Good' | 'Fair' | 'Poor'
export type ProfileClass = 'Low-end' | 'Mid-range' | 'High-end' | 'Custom'

export interface Gpu { name: string; score: number; vram: number; vendor: Vendor; tier: GpuTier }
export interface Cpu { name: string; score: number; cores: string }

export interface Game {
  name: string
  genre: string
  /** FPS at 1080p High on a GPU scoring 100 */
  base: number
  /** processor-limited FPS on a CPU scoring 100 */
  cpu: number
  /** RAM needed (GB) */
  ram: number
  cap?: number
  up?: 'all' | 'dlssfsr' | 'fsr'
  fg?: boolean
  comp?: boolean
  heavy?: boolean
  /** where the profile came from */
  source?: 'sample' | 'rawg' | 'custom'
  rawgId?: number
  image?: string
  rawgGenres?: string[]
  /** for RAWG / custom games: 1 Light … 4 Very demanding */
  demand?: 1 | 2 | 3 | 4
  year?: number
}

/** Everything a gamer enters, minus the game. */
export interface Hardware {
  gpu: string
  cpu: string
  ram: number
  speed: number
  res: Resolution
  form: FormFactor
  hz: number
}

export interface Query extends Hardware { target: Target }

export interface HardwareProfile {
  id: string
  name: string
  cls: ProfileClass
  hw: Hardware
  builtIn?: boolean
  createdAt: string
}

export interface Analysis {
  id: string
  game: Game
  query: Query
  profileName: string
  createdAt: string
  sample?: boolean
}

export type Rating = 'Pass' | 'Needs Improvement' | 'Fail'

export interface QAReport {
  id: string
  gameTitle: string
  profileName: string
  buildVersion: string
  tester: string
  ratings: Record<string, Rating | undefined>
  observations: Record<string, string>
  reviewer: string
  reviewerNotes: string
  attested: boolean
  createdAt: string
  sample?: boolean
}

export type ReviewStatus = 'Pending Review' | 'Verified' | 'Rejected' | 'Needs Further Testing'

export interface ReviewNote { author: string; text: string; status: ReviewStatus; at: string }

export interface AISuggestion {
  id: string
  gameTitle: string
  profileName: string
  category: 'GPU' | 'CPU' | 'Memory' | 'Display' | 'System'
  issue: string
  suggestion: string
  explanation: string
  confidence: number
  status: ReviewStatus
  notes: ReviewNote[]
  createdAt: string
}

export interface ComparisonRecord {
  id: string
  gameTitle: string
  res: Resolution
  target: Target
  rows: { profileName: string; fps: number; verdict: string; score: number; status: Status }[]
  createdAt: string
}
