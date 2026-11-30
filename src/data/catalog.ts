import type { HardwareProfile } from '../types'

const T0 = '2026-11-01T09:00:00.000Z'

/** Sample hardware profiles. Users can save their own from the Analyzer. */
export const BUILTIN_PROFILES: HardwareProfile[] = [
  { id: 'p-low', name: 'Low-end desktop', cls: 'Low-end', builtIn: true, createdAt: T0,
    hw: { gpu: 'GTX 1050 Ti', cpu: 'Ryzen 3 3200G', ram: 8, speed: 2666, res: 1080, form: 'desktop', hz: 60 } },
  { id: 'p-mid', name: 'Mid-range desktop', cls: 'Mid-range', builtIn: true, createdAt: T0,
    hw: { gpu: 'RTX 3060', cpu: 'Ryzen 5 3600', ram: 16, speed: 3200, res: 1080, form: 'desktop', hz: 144 } },
  { id: 'p-high', name: 'High-end desktop', cls: 'High-end', builtIn: true, createdAt: T0,
    hw: { gpu: 'RTX 4080', cpu: 'Ryzen 7 7800X3D', ram: 32, speed: 6000, res: 1440, form: 'desktop', hz: 165 } },
  { id: 'p-laptop', name: 'Budget laptop (integrated)', cls: 'Low-end', builtIn: true, createdAt: T0,
    hw: { gpu: 'Intel Iris Xe (integrated)', cpu: 'Core i5-1135G7 (laptop)', ram: 8, speed: 3200, res: 1080, form: 'laptop', hz: 60 } },
  { id: 'p-glaptop', name: 'Older gaming laptop', cls: 'Mid-range', builtIn: true, createdAt: T0,
    hw: { gpu: 'GTX 1650 Laptop', cpu: 'Core i5-10300H (laptop)', ram: 8, speed: 2666, res: 1080, form: 'laptop', hz: 120 } },
]

export const QA_CRITERIA: { key: string; label: string; hint: string }[] = [
  { key: 'fps', label: 'FPS stability', hint: 'Does the frame rate hold steady across scenes? Record average and 1% lows.' },
  { key: 'stutter', label: 'Stuttering', hint: 'Note hitches during traversal, combat, or shader compilation.' },
  { key: 'loading', label: 'Loading time', hint: 'Time from menu to playable. Compare SSD vs HDD if possible.' },
  { key: 'crashes', label: 'Game crashes', hint: 'Any crash, freeze, or hang during the test session.' },
  { key: 'graphics', label: 'Graphics quality', hint: 'Artifacts, missing textures, pop-in, or unreadable visuals at this preset.' },
  { key: 'compat', label: 'Hardware compatibility', hint: 'Did the game launch and detect the hardware correctly?' },
  { key: 'experience', label: 'Overall gameplay experience', hint: 'Would a player on this hardware enjoy the game?' },
]

export const INSIGHTS = [
  { title: 'Performance is a system, not a single part', body: 'Game performance depends on several factors, including CPU, GPU, RAM, resolution, graphics settings, and optimization. Upgrading one part rarely fixes everything.' },
  { title: 'Settings often matter more than upgrades', body: 'Dropping from Ultra to High can noticeably raise frame rates with little visual loss. Try settings before spending money.' },
  { title: 'Accessible games reach more players', body: 'Many players cannot upgrade often because of hardware prices. Games that scale down well are playable by far more people.' },
  { title: 'Estimates are a starting point, not proof', body: 'Only real testing — profiling, benchmarking, and play sessions on actual hardware — can confirm how a game performs.' },
]
