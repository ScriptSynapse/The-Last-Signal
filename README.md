# The Last Signal

A sci-fi investigation game for the browser. You wake aboard the *Eridu*, a vessel nobody built. Its six-person survey team is gone, its systems are failing, and something on board is still transmitting.

Six 3D rooms, 20 pieces of evidence, six deductions, seven emergencies, six crew echoes, and three endings that change with how you behaved.

It also teaches. Each room holds one security case: phishing, firewall rules, log analysis, encryption, least privilege and incident response. Solving a case unlocks a field note in English or Hinglish.

The cases are part of the story. A separate Workshop mode, with only the six cases, is built but switched off; set `WORKSHOP_ENABLED` to `true` in `src/config.ts` to bring it back, and see `FACILITATOR.md`.

## Run it

Needs Node 20.19 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type-check, then build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | TypeScript only |
| `npm test` | Unit and component tests (Vitest, React Testing Library) |
| `npm run test:e2e` | Browser tests (Playwright). First time: `npx playwright install chromium`, and run `npm run build` before it |

## Deploy to Vercel

Push the folder to GitHub and import it at vercel.com/new; `vercel.json` already has the settings. Or run `npx vercel --prod` from this folder. The build is a static site with relative URLs, so any static host works.

## Controls

Drag or use the arrow keys to look around. Click diamonds to examine things and doors to walk through them. Everything in a room is also listed in the right-hand panel, so the game can be played by keyboard alone or with 3D off.

`E` evidence, `B` board, `T` terminal, `D` decoder, `F` field notes, `I` inventory, `M` deck plan, `O` objectives and hints, `K` save, `1`-`6` go to a room, `Esc` close or pause.

## How the code is organised

```
src/
  data/                 rooms, evidence, items: the content, as typed tables
  types/                shared types and ID lists
  game/                 all rules; no React, no Three.js, no browser APIs
    engine/             initial state, commit(), and the context every rule writes through
    systems/            navigation, interactions, survival, terminal, decoder
    events/             event definitions and the deterministic event engine
    missions/ endings/ evidence/ puzzles/ narrative/
  store/                Zustand: gameStore (saved game data), uiStore (screens, settings, toasts)
  services/             save files, audio playback, sound synthesis
  scenes/               the 3D rooms, the exterior, and the canvas
  components/           environment (3D kit), hud, panels, common
  app/                  main menu, intro, endings
tests/                  unit and e2e
```

**One path for every change.** UI code calls an action on `gameStore`. The action runs a rule through `commit()`, which copies the state, applies the rule, then lets missions and events react. Rules return one-shot effects (sounds, toasts, reading cards) that `uiStore` carries out. The rules are plain functions, so tests can play the whole game without a browser.

**Adding things.** A new object needs an entry in `data/rooms.ts`, and a handler and state in `systems/interactions.ts`. A new emergency is one entry in `events/eventDefs.ts`. Unit tests fail if a hotspot has no handler, a door is one-way, or an event has no choice that is always available.

**The ship remembers.** `game/narrative/memory.ts` turns past choices into later scenes, a rescue, easier or harder signal tuning, different ending lines, and the "What the ship remembers of you" list. Tests check that every event choice has a memory.

**The six security cases** live in `data/cases.ts` (story, hints, lessons, quick checks) and `game/puzzles/cyber.ts` (puzzle rules). Hints, tries and scores are in `game/systems/training.ts`. To change what a case teaches, edit the data file; tests check that quick-check answers stay spread across A to D and that every puzzle starts unsolved.

**Made for beginners.** `game/missions/guide.ts` works out one next step from the current state, and the guide card offers to take the player there. Lessons (English and Hinglish) are in `data/lessons.ts`. A unit test and a browser test both play the whole story by following only the guide, so it can never point nowhere. Players can hide it in Settings.

**No dead ends.****No dead ends.** Running out of air causes a blackout, not a game over. Hull never drops below 15%. Power can always be restored from the reactor or the terminal. A test lets every emergency time out and checks that all three endings are still reachable.

**Saves** live in `localStorage` with a version number, step-by-step migrations and field-by-field validation. An unreadable save is set aside and reported, never loaded or silently deleted.

## Known limitations

- Saves stay in one browser. There is no cloud sync.
- Recordings use the browser's own speech voice over synthesised radio noise. Some browsers have no voice; the transcript always shows.
- 3D performance was checked only with software rendering, not across a range of real graphics cards. If it runs slowly, choose Low in Settings.
- You look around from one spot in each room rather than walking freely.
- English only.

<details><summary>Walkthrough (spoilers)</summary>

1. Bridge: cradle, recorder. Terminal: `STATUS`.
2. Reactor: solve the conduit lattice. Quarters: Dahl's locker. Terminal: `ACCESS LAB 096`.
3. Laboratory: file, artefact, workbench, hidden case, spectrograph. Bridge: swab the cradle, read the registry. Laboratory: analyser. Hidden log: `SCAN`, then `LOGS 000`.
4. Reactor: core cradle, resonance tap. Terminal: `ACCESS COMMS ANTIPHON`. Communications: headset, buffer, antenna, decoder.
5. Terminal: `ACCESS CONTAINMENT SEVENTH`. Containment: suit, lights, second cradle. On the board, connect: registry + corridor camera, registry + cradle residue, seventh cradle + transmission. Each ending also needs one of: commander + engineer, journal + ANTIPHON, Yun + fragment III.
6. Containment: the empty place. If power is under 60%, use `REACTOR REBALANCE`.

The six security cases are part of the chapters; their answers are in `FACILITATOR.md`. Speak to all six echoes for an extra line in every ending.

</details>
