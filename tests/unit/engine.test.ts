import { describe, expect, it } from 'vitest'
import { commit } from '@/game/engine/commit'
import { createInitialState } from '@/game/engine/initialState'
import { ROOMS } from '@/data/rooms'
import { EVIDENCE } from '@/data/evidence'
import { ENDINGS, canDecide, chooseEnding, endingAvailable } from '@/game/endings/endings'
import { EVENTS } from '@/game/events/eventDefs'
import { CONDUIT_SOLUTION, CONDUIT_START, flow } from '@/game/puzzles/conduits'
import { LOCK_THRESHOLD, SIGNAL, lockStrength, signalStart } from '@/game/puzzles/signal'
import { lockFragment, answerPattern } from '@/game/systems/decoder'
import { HANDLER_IDS } from '@/game/systems/interactions'
import { lockReason, route } from '@/game/systems/navigation'
import { tick } from '@/game/systems/survival'
import { connectEvidence } from '@/game/evidence/board'
import { ENDING_IDS, EVENT_IDS, EVIDENCE_IDS, FRAGMENT_IDS } from '@/types/game'
import { Player } from './helpers'

describe('data integrity', () => {
  it('gives every hotspot a handler and every handler a hotspot', () => {
    const spots = Object.values(ROOMS).flatMap((r) => r.hotspots.map((h) => h.id))
    expect([...spots].sort()).toEqual([...HANDLER_IDS].sort())
  })
  it('has two-way doors', () => {
    for (const r of Object.values(ROOMS)) for (const e of r.exits) expect(ROOMS[e.to].exits.some((x) => x.to === r.id), `${r.id}-${e.to}`).toBe(true)
  })
  it('defines every evidence item and event', () => {
    expect(Object.keys(EVIDENCE).sort()).toEqual([...EVIDENCE_IDS].sort())
    expect(EVENTS.map((e) => e.id).sort()).toEqual([...EVENT_IDS].sort())
    expect(new Set(Object.values(EVIDENCE).map((e) => e.category)).size).toBe(8)
  })
  it('always offers at least one unconditional choice per event', () => {
    for (const e of EVENTS) expect(e.choices.some((c) => !c.requires), e.id).toBe(true)
  })
})

describe('puzzles', () => {
  it('starts the conduits unsolved and accepts the solution', () => {
    expect(flow(CONDUIT_START).solved).toBe(false)
    expect(flow(CONDUIT_SOLUTION).solved).toBe(true)
  })
  it('starts every fragment out of tune, and locks on target', () => {
    for (const id of FRAGMENT_IDS) {
      expect(lockStrength(id, signalStart()[id])).toBeLessThan(0.7)
      expect(lockStrength(id, SIGNAL[id].target)).toBe(1)
    }
  })
  it('treats phase as circular', () => {
    const t = SIGNAL['fragment-3'].target
    expect(lockStrength('fragment-3', { ...t, phase: 98 })).toBeCloseTo(lockStrength('fragment-3', { ...t, phase: 68 }))
  })
  it('refuses to decode without power, and unlocks the carrier on a wrong pattern', () => {
    const p = new Player()
    p.do((c) => { c.find('fragment-1'); c.d.player.visited.push('comms') })
    expect(p.do((c) => lockFragment(c, 'fragment-1', SIGNAL['fragment-1'].target))).toBe(false)
    p.do((c) => { c.d.ship.reactor = 'online'; c.d.ship.power = 90 })
    expect(p.do((c) => lockFragment(c, 'fragment-1', SIGNAL['fragment-1'].target))).toBe(true)
    p.do((c) => answerPattern(c, 'fragment-1', 0))
    expect(p.d.puzzles.signal['fragment-1'].aligned).toBe(false)
    expect(lockStrength('fragment-1', p.d.puzzles.signal['fragment-1'])).toBeLessThan(LOCK_THRESHOLD)
  })
})

describe('progression', () => {
  it('keeps story rooms locked until they are earned', () => {
    const d = createInitialState()
    expect(route(d, 'lab')).toBeNull()
    expect(lockReason(d, 'lab')).toMatch(/power/)
    const p = new Player()
    expect(p.type('ACCESS LAB 096').ok).toBe(false)
    p.go('reactor').conduits()
    expect(p.type('ACCESS LAB 123').ok).toBe(false)
    expect(p.type('ACCESS LAB 096').ok).toBe(true)
    expect(p.type('ACCESS CONTAINMENT SEVENTH').ok).toBe(false)
  })
  it('can be played from waking to the final decision', () => {
    const p = new Player().toDecision()
    expect(p.d.missions.chapter).toBe(6)
    expect(canDecide(p.d)).toBe(true)
    expect(Object.keys(p.d.evidence.found)).toHaveLength(EVIDENCE_IDS.length)
    expect(Object.keys(p.d.events.resolved)).toHaveLength(EVENT_IDS.length)
  })
  it.each(ENDING_IDS)('reaches the %s ending', (id) => {
    const p = new Player().toDecision()
    p.type('REACTOR REBALANCE')
    expect(endingAvailable(p.d, id)).toBe(true)
    p.do((c) => chooseEnding(c, id))
    expect(p.d.ending.reached).toBe(id)
    expect(ENDINGS[id].lines(p.d)).toHaveLength(6)
  })
  it('withholds an ending whose groundwork is missing', () => {
    const p = new Player().toDecision()
    p.d.evidence.deductions = p.d.evidence.deductions.filter((x) => x !== 'starved')
    p.do((c) => chooseEnding(c, 'termination'))
    expect(p.d.ending.reached).toBeNull()
  })
  it('never decides early', () => {
    const p = new Player()
    p.do((c) => chooseEnding(c, 'contact'))
    expect(p.d.ending.reached).toBeNull()
  })
})

describe('survival', () => {
  it('drains oxygen during a leak and resolves by itself on timeout', () => {
    let d = createInitialState()
    d.ship.oxygen = 80
    d.events.active = { id: 'oxygen-leak', remaining: 75 }
    for (let i = 0; i < 30; i++) d = commit(d, (c) => tick(c, 1)).data
    expect(d.ship.oxygen).toBeLessThan(72)
    for (let i = 0; i < 50; i++) d = commit(d, (c) => tick(c, 1)).data
    expect(d.events.active).toBeNull()
    expect(d.events.resolved['oxygen-leak']).toBe('timeout')
  })
  it('turns suffocation into a blackout, not a dead run', () => {
    let d = createInitialState()
    d.ship.oxygen = 0.1
    d.events.active = { id: 'oxygen-leak', remaining: 60 }
    d = commit(d, (c) => tick(c, 1)).data
    expect(d.player.blackouts).toBe(1)
    expect(d.player.room).toBe('bridge')
    expect(d.ship.oxygen).toBeGreaterThan(40)
    expect(d.events.active).toBeNull()
  })
  it('never suffocates an idle player, even before power is restored', () => {
    let d = createInitialState()
    for (let i = 0; i < 2000; i++) d = commit(d, (c) => tick(c, 1)).data
    expect(d.ship.oxygen).toBeGreaterThanOrEqual(35)
  })
  it('stays winnable when every event is allowed to time out', () => {
    const p = new Player()
    p.do = function <T>(this: Player, fn: (c: never) => T): T {
      let out!: T
      this.d = commit(this.d, (c) => { out = fn(c as never) }).data
      while (this.d.events.active) this.d = commit(this.d, (c) => tick(c, 5)).data
      return out
    } as never
    p.toDecision()
    expect(p.d.missions.chapter).toBe(6)
    p.type('REACTOR REBALANCE')
    for (const id of ENDING_IDS) expect(endingAvailable(p.d, id), id).toBe(true)
  })
})

describe('terminal and board', () => {
  it('validates commands', () => {
    const p = new Player()
    expect(p.type('help').ok).toBe(true)
    expect(p.type('stat').lines.join()).toMatch(/Did you mean STATUS/)
    expect(p.type('ACCESS').ok).toBe(false)
    expect(p.type('ACCESS NOWHERE 1').ok).toBe(false)
    expect(p.type('LOGS 000').ok).toBe(false)
  })
  it('accepts a true link in either order and counts false ones', () => {
    const p = new Player()
    p.do((c) => { c.find('okoro-log'); c.find('reyes-log'); c.find('nair-journal') })
    expect(p.do((c) => connectEvidence(c, 'okoro-log', 'nair-journal'))).toBe('none')
    expect(p.do((c) => connectEvidence(c, 'reyes-log', 'okoro-log'))).toBe('made')
    expect(p.do((c) => connectEvidence(c, 'okoro-log', 'reyes-log'))).toBe('known')
    expect(p.d.evidence.misses).toBe(1)
  })
})
