import type { GameData } from '@/types/game'
import { CONDUIT_START } from '@/game/puzzles/conduits'
import { createTraining } from '@/game/systems/training'
import { signalStart } from '@/game/puzzles/signal'

export const createInitialState = (seenEndings: GameData['ending']['seen'] = []): GameData => ({
  player: { room: 'bridge', visited: ['bridge'], unlocked: ['bridge', 'reactor', 'quarters'], flags: {}, seconds: 0, blackouts: 0, resonance: 0 },
  ship: { power: 14, oxygen: 62, hull: 81, comms: 0, reactor: 'dormant' },
  missions: { chapter: 1, done: [] },
  evidence: { found: {}, deductions: [], misses: 0, layout: {} },
  inventory: {},
  puzzles: { conduits: [...CONDUIT_START], conduitsSolved: false, signal: signalStart(), decoded: false },
  events: { active: null, resolved: {}, log: [{ t: 0, msg: 'Cradle 07 opened from within. Emergency protocols active.', sev: 'warn' }] },
  ending: { reached: null, seen: [...seenEndings] },
  training: createTraining(),
})
