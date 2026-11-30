# GameLens

**Understand Performance. Improve Compatibility. Play Without Limits.**

GameLens is a prototype built for a Science, Technology & Society (STS) project about AI-assisted game development, game performance, and hardware accessibility.

**For gamers (Game Analyzer):** pick a game and your PC parts (graphics card, processor, RAM size and speed, screen resolution, desktop or laptop, monitor refresh rate, target frame rate). The page shows a 30/60/90/120 fps verdict, estimated fps and frame time, the settings to change in order with **where to find each one, the fps gain, and what you lose**, an optional "push" list, input-delay advice, a "make it take effect" checklist, and **similar games to try** if yours won't run. A collapsible table shows developers which of the 128 graphics cards can run the game.

The input/output system, the estimate formula and the sample data (153 games, 128 graphics cards, 103 processors) come from the "Low-End Gaming Matters" prototype. The TypeScript port was checked against the original on 3,564 input combinations, with zero differences.

**For developers and QA:** hardware comparison, a human-review workflow for simulated AI suggestions, a QA testing checklist, and saved reports.

## Run it

Requirements: **Node.js 20+** (tested on Node 22).

```bash
npm install
npm run dev        # start the dev server, then open the printed URL (usually http://localhost:5173)
```

Other scripts:

```bash
npm run typecheck  # TypeScript check only
npm run build      # production build into dist/
npm run preview    # serve the production build locally
SINGLE=1 npm run build   # one self-contained dist/index.html you can open by double-clicking or share
```

On Windows PowerShell, use `$env:SINGLE=1; npm run build` for the single-file build.

### Optional: connect the RAWG game database

GameLens calls the [RAWG Video Games Database API](https://rawg.io/apidocs) to search any PC game and find similar-genre alternatives. Get a free key at rawg.io/apidocs, then either:

- paste it into the **RAWG game database** card in the Game Analyzer (stored only in your browser), or
- create a `.env.local` file in the project folder containing `VITE_RAWG_API_KEY=your_key_here`, then restart `npm run dev`.

RAWG supplies game metadata only, not performance data. For games outside the built-in sample library, GameLens estimates a requirement profile from release year, genres, and tags, labels it as estimated, and lets the user adjust it. Without a key, everything works from the built-in library. Keep in mind that a key used in a browser app is visible to anyone using the page, so use a free key, not one tied to anything important.

You don't need a backend or a paid service. All data is kept in the browser's `localStorage`. To restore the original sample records, go to **Reports & History → Reset sample data**.

## What's inside

| Section | What it does |
|---|---|
| Dashboard | Overview stats, recent analyses, a performance-by-tier chart, rotating insights, and an accessibility snapshot |
| Game Analyzer | A single page: the hardware form on the left and live results on the right (verdict, frame-time bar, compatibility score, settings table, push list, input delay, take-effect checklist, alternatives, developer GPU table). Saved checks reopen in the same view |
| Hardware Comparison | Three swappable profile slots, a comparison chart, and notes on price vs. performance and accessibility |
| AI Insights & Review | Simulated suggestions with an illustrative confidence value. A named reviewer can approve, reject, or mark a suggestion for further testing, and add notes |
| QA Testing Center | A 7-criterion Pass / Needs Improvement / Fail checklist with observations, a computed overall status, and a required reviewer sign-off and attestation |
| Reports & History | Analyses, hardware profiles, QA reports, and comparisons. You can search, open, delete, and print/PDF, download, or copy each record |
| Methodology | STS principles, data-source labels, and the full estimate formula |

## Project structure

```
src/
  data/catalog.ts        built-in hardware profiles, QA criteria, insights
  data/games.ts          153 sample game profiles, game-specific tips, where-to-find table
  data/hardware.ts       128 graphics cards and 103 processors with relative scores
  lib/check.ts           estimate engine (verdict, settings ladder, push list, alternatives, GPU table)
  lib/rawg.ts            RAWG API client, demand estimation, genre mapping, similar-game lookup
  lib/ai.ts              simulated "AI" suggestion rules
  lib/store.tsx          state + localStorage persistence + hash routing
  lib/report.ts          text/HTML report export
  components/            UI kit, layout (sidebar + mobile drawer), hardware form, export buttons
  pages/                 one file per section
```

Stack: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, and Lucide icons.

## Notes for the demo

- Game requirement profiles and GPU scores are sample values written for this prototype. They are not official specifications.
- In the hosted preview, the browser sandbox may block Print and Download. Use **Copy**, or run the app locally, where both work.
- RAWG requests only work when you run the app locally. The hosted preview blocks outside network calls, so it uses the sample library.
- **Frame generation is never counted toward a target.** Controls still respond at the real frame rate, so it is only suggested above about 55 fps and never for competitive games.
- Suggested demo path: Game Analyzer → *Cyberpunk 2077* on a GTX 1650 (60 fps with a big quality drop, shown in the push list) → switch the card to *Intel UHD 620* with 8 GB RAM and choose *Black Myth: Wukong* (not playable, similar games appear) → click a suggestion → **Send to AI review** → approve or reject as a reviewer → **Start QA test** → Reports.
