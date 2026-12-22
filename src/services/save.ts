import { createInitialState } from '@/game/engine/initialState'
import { cleanTeam, createTraining } from '@/game/systems/training'
import type { GameData } from '@/types/game'
import { CASE_IDS, DEDUCTION_IDS, ENDING_IDS, EVENT_IDS, EVIDENCE_IDS, FRAGMENT_IDS, ITEM_IDS, ROOM_IDS } from '@/types/game'

export const SAVE_VERSION = 3
export const SAVE_KEY = 'the-last-signal.save'
export const WORKSHOP_KEY = 'the-last-signal.workshop'
export const CHECKPOINT_KEY = 'the-last-signal.checkpoint'
const CORRUPT_KEY = 'the-last-signal.corrupt'

interface SaveFile { version: number; savedAt: string; data: unknown }
type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

/** migrations[n] turns a version n payload into version n+1. */
const migrations: Record<number, (d: Obj) => Obj> = {
  // v1 kept the board and endings seen outside the save.
  1: (d) => ({ ...d, evidence: { layout: {}, misses: 0, ...(d.evidence as Obj) }, ending: { reached: null, seen: [], ...(isObj(d.ending) ? d.ending : {}) } }),
  // v3 added the training record: tries, hints and quick checks.
  2: (d) => ({ ...d, training: createTraining() }),
}

const num = (v: unknown, fallback: number, lo = 0, hi = 100) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback)
const only = <T extends string>(v: unknown, allowed: readonly T[]): T[] => (Array.isArray(v) ? [...new Set(v)].filter((x): x is T => allowed.includes(x as T)) : [])
const need = (v: unknown, what: string): Obj => { if (!isObj(v)) throw new Error(`Save is missing ${what}`); return v }

/** Rebuilds a save field by field, so a damaged or hand-edited file can never inject bad state. */
export function sanitize(raw: unknown): GameData {
  const base = createInitialState()
  const r = need(raw, 'data')
  const p = need(r.player, 'player'), s = need(r.ship, 'ship'), e = need(r.evidence, 'evidence')
  const m = need(r.missions, 'missions'), z = need(r.puzzles, 'puzzles'), v = need(r.events, 'events')
  const tr = need(r.training, 'training')
  const inv = need(r.inventory, 'inventory'), end = need(r.ending, 'ending')
  if (!ROOM_IDS.includes(p.room as never)) throw new Error('Save has an unknown room')
  const room = p.room as GameData['player']['room']

  const found: GameData['evidence']['found'] = {}
  if (isObj(e.found)) for (const id of EVIDENCE_IDS) {
    const x = e.found[id]
    if (isObj(x)) found[id] = { at: num(x.at, 0, 0, 1e9), status: x.status === 'connected' || x.status === 'new' ? x.status : 'examined' }
  }
  const layout: GameData['evidence']['layout'] = {}
  if (isObj(e.layout)) for (const id of EVIDENCE_IDS) {
    const x = e.layout[id]
    if (Array.isArray(x) && x.length === 2) layout[id] = [num(x[0], 50), num(x[1], 50)]
  }
  const inventory: GameData['inventory'] = {}
  for (const id of ITEM_IDS) { const n = num(inv[id], 0, 0, 9); if (n > 0) inventory[id] = Math.floor(n) }
  const resolved: GameData['events']['resolved'] = {}
  if (isObj(v.resolved)) for (const id of EVENT_IDS) if (typeof v.resolved[id] === 'string') resolved[id] = v.resolved[id] as string
  const active = isObj(v.active) && EVENT_IDS.includes(v.active.id as never) ? { id: v.active.id as (typeof EVENT_IDS)[number], remaining: num(v.active.remaining, 30, 0, 300) } : null
  const signal = base.puzzles.signal
  if (isObj(z.signal)) for (const id of FRAGMENT_IDS) {
    const x = z.signal[id]
    if (isObj(x)) signal[id] = { freq: num(x.freq, 50), phase: num(x.phase, 50), gain: num(x.gain, 50), aligned: x.aligned === true, solved: x.solved === true }
  }
  const training = createTraining(tr.workshop === true, typeof tr.team === 'string' ? cleanTeam(tr.team) : '')
  if (isObj(tr.cases)) for (const id of CASE_IDS) {
    const x = tr.cases[id]
    if (isObj(x)) training.cases[id] = { tries: Math.floor(num(x.tries, 0, 0, 999)), hints: Math.floor(num(x.hints, 0, 0, 2)), check: Number.isInteger(x.check) && (x.check as number) >= 0 && (x.check as number) < 4 ? (x.check as number) : null, revealed: x.revealed === true }
  }
  const flags: Record<string, true> = {}
  if (isObj(p.flags)) for (const [k, on] of Object.entries(p.flags)) if (on === true) flags[k] = true

  return {
    player: {
      room, flags,
      visited: [...new Set([...only(p.visited, ROOM_IDS), room])],
      unlocked: [...new Set([...base.player.unlocked, ...only(p.unlocked, ROOM_IDS), room])],
      seconds: num(p.seconds, 0, 0, 1e9), blackouts: num(p.blackouts, 0, 0, 1e6), resonance: num(p.resonance, 0, -10, 10),
    },
    ship: {
      power: num(s.power, 14), oxygen: num(s.oxygen, 60), hull: num(s.hull, 80), comms: num(s.comms, 0),
      reactor: s.reactor === 'online' || s.reactor === 'auxiliary' ? s.reactor : 'dormant',
    },
    missions: { chapter: Math.round(num(m.chapter, 1, 1, 6)), done: Array.isArray(m.done) ? m.done.filter((x): x is string => typeof x === 'string') : [] },
    evidence: { found, layout, deductions: only(e.deductions, DEDUCTION_IDS), misses: num(e.misses, 0, 0, 1e6) },
    inventory,
    puzzles: {
      conduits: Array.isArray(z.conduits) && z.conduits.length === base.puzzles.conduits.length ? z.conduits.map((x, i) => (Number.isInteger(x) && x >= 0 && x < 16 ? x : base.puzzles.conduits[i])) : base.puzzles.conduits,
      conduitsSolved: z.conduitsSolved === true, signal, decoded: z.decoded === true,
    },
    events: {
      active, resolved,
      log: Array.isArray(v.log) ? v.log.filter((l) => isObj(l) && typeof l.msg === 'string' && typeof l.t === 'number').slice(-80) as GameData['events']['log'] : [],
    },
    ending: { reached: ENDING_IDS.includes(end.reached as never) ? (end.reached as GameData['ending']['reached']) : null, seen: only(end.seen, ENDING_IDS) },
    training,
  }
}

export type LoadResult = { status: 'empty' } | { status: 'ok'; data: GameData; savedAt: string } | { status: 'corrupt'; reason: string }

/** Falls back to memory when the browser blocks storage, so the game still runs. */
const memory = new Map<string, string>()
const read = (k: string) => { try { return localStorage.getItem(k) ?? memory.get(k) ?? null } catch { return memory.get(k) ?? null } }
const write = (k: string, v: string) => { memory.set(k, v); try { localStorage.setItem(k, v); return true } catch { return false } }
const drop = (k: string) => { memory.delete(k); try { localStorage.removeItem(k) } catch { /* blocked storage */ } }

export function saveGame(data: GameData, key = SAVE_KEY): boolean {
  const file: SaveFile = { version: SAVE_VERSION, savedAt: new Date().toISOString(), data }
  return write(key, JSON.stringify(file))
}
export function loadGame(key = SAVE_KEY): LoadResult {
  const text = read(key)
  if (!text) return { status: 'empty' }
  try {
    const file = JSON.parse(text) as SaveFile
    if (!isObj(file) || !Number.isInteger(file.version)) throw new Error('Not a save file')
    if (file.version > SAVE_VERSION) throw new Error('Save comes from a newer version of the game')
    let data = need(file.data, 'data')
    for (let ver = file.version; ver < SAVE_VERSION; ver++) {
      if (!migrations[ver]) throw new Error(`No migration from version ${ver}`)
      data = migrations[ver](data)
    }
    return { status: 'ok', data: sanitize(data), savedAt: String(file.savedAt ?? '') }
  } catch (x) {
    write(CORRUPT_KEY, text) // kept aside for recovery rather than destroyed
    drop(key)
    return { status: 'corrupt', reason: x instanceof Error ? x.message : 'Unreadable save' }
  }
}
export const clearGame = (key = SAVE_KEY) => drop(key)

const SETTINGS_KEY = 'the-last-signal.settings'
export const readSettings = (): Obj => { try { const v = JSON.parse(read(SETTINGS_KEY) ?? '{}'); return isObj(v) ? v : {} } catch { return {} } }
export const writeSettings = (v: object) => { write(SETTINGS_KEY, JSON.stringify(v)) }
