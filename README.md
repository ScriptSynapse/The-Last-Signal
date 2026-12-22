# The Last Signal

**A sci-fi mystery game that teaches cybersecurity, played in the browser.**

You wake up alone on a ship that nobody built. Its six-person crew is gone, its systems are failing, and something on board is still sending a signal. Explore the ship, find out what happened, and decide how it ends.

Along the way you solve six security cases. Each one teaches a real skill before it tests you, so you don't need any experience.

![Main menu of The Last Signal](docs/screenshots/menu.jpg)

## Features

- **Six 3D rooms** to explore, from the Bridge to the Containment Chamber
- **Six security cases**, each with a short lesson, a puzzle and a quick question
- **A guide** that always shows your next step and can take you there
- **Lessons in English and Hinglish**, with field notes to read again later
- **An investigation board** where you connect 20 pieces of evidence
- **Choices the ship remembers**, and three endings that change with how you behaved
- **Automatic saving**, keyboard shortcuts and a phone layout
- **No accounts and no paid services.** Models, textures and sounds are generated in code.

| Always know what to do next | Learn first, then play |
| --- | --- |
| ![The guide pointing at an object on the Bridge](docs/screenshots/guide.jpg) | ![The lesson shown before the phishing case](docs/screenshots/lesson.jpg) |

## What you learn

| Case | Topic | Skill |
| --- | --- | --- |
| 1 | Phishing | Check a sender, a link and an attachment |
| 2 | Firewall rules | Understand rule order and default deny |
| 3 | Log analysis | Spot password guessing and suspicious sign-ins |
| 4 | Encryption | See why the key matters as much as the cipher |
| 5 | Least privilege | Decide who needs which access |
| 6 | Incident response | Handle an attack in the right order |

Everything is fictional and defensive. The game contains no real hacking tools.

## Getting started

You need [Node.js](https://nodejs.org) 20.19 or newer in version 20, or 22.12 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## How to play

Follow the guide at the bottom of the screen. Click a glowing diamond to use an object, click a door to walk through it, and drag to look around.

| Key | Opens | Key | Opens |
| --- | --- | --- | --- |
| `E` | Evidence | `I` | Inventory |
| `B` | Investigation board | `M` | Deck plan |
| `T` | Terminal | `O` | Objectives and hints |
| `D` | Signal decoder | `K` | Saves the game |
| `F` | Field notes | `Esc` | Closes a screen, or pauses |

Keys `1` to `6` take you to a room, if it is unlocked.

If the game runs slowly, open **Settings** and choose **Low** or **3D off**. You can finish the whole game with 3D off.

## Built with

- **React**, **TypeScript** and **Vite**
- **Three.js** with React Three Fiber, for the 3D rooms
- **Zustand**, for game state
- **Tailwind CSS** and Framer Motion, for the interface
- **Howler.js**, for sound
- **Vitest**, React Testing Library and **Playwright**, for tests


## Project structure

```
src/
  app/          main menu, intro and endings
  components/   3D building blocks, HUD and panels
  data/         rooms, evidence, cases and lessons
  game/         the rules: events, missions, puzzles, endings
  hooks/        game loop, travel and shortcuts
  scenes/       the six rooms and the view from outside
  services/     saving and sound
  store/        game and interface state
  styles/       global styles
  types/        shared types
tests/          unit and browser tests
```

The rules in `src/game` do not depend on React or Three.js, so tests can play the whole story without opening a browser. To change what a case says or teaches, edit `src/data/cases.ts` and `src/data/lessons.ts`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Checks types and builds the game into `dist/` |
| `npm run preview` | Serves the finished build |
| `npm test` | Runs the unit and component tests |
| `npm run test:e2e` | Runs the browser tests |

Before running the browser tests for the first time, run `npx playwright install chromium`. They test the finished build, so run `npm run build` first.

## Deployment

The game is a static site, so it runs on any static host. For Vercel, import this repository at [vercel.com/new](https://vercel.com/new) and deploy; the settings are already in `vercel.json`.

## Known limitations

- Saves stay in one browser and do not sync between devices.
- You look around each room from one spot; there is no free walking.
- Recordings use the browser's built-in voice, so they sound different on each device. A transcript always shows.
- Only the lessons and field notes have a Hinglish version. The rest of the game is in English.
