import { describe, expect, it } from 'vitest'
import { commit } from '@/game/engine/commit'
import { createInitialState } from '@/game/engine/initialState'
import { ECHOES } from '@/data/echoes'
import { ENDINGS } from '@/game/endings/endings'
import { EVENTS } from '@/game/events/eventDefs'
import { MEMORIES, REACTIONS, bond, memories } from '@/game/narrative/memory'
import { ACCESS_GOAL, ACCESS_START, AUDIT, AUDIT_STEPS, CIPHER_KEY, CIPHER_PLAIN, CIPHER_TEXT, checkAccess, vigenere } from '@/game/puzzles/cyber'
import { visibleHotspots, interact } from '@/game/systems/interactions'
import { applyAccess, flagAudit, tryKey } from '@/game/systems/sidefiles'
import { tick } from '@/game/systems/survival'
import { ENDING_IDS } from '@/types/game'
import { Player } from './helpers'

describe('the ship remembers', () => {
  it('has a memory for every choice and for doing nothing', () => {
    for (const e of EVENTS) expect(Object.keys(MEMORIES[e.id]).sort()).toEqual([...e.choices.map((c) => c.id), 'timeout'].sort())
  })
  it('plays each later consequence once, and only for the choice that earned it', () => {
    const dim = new Player({ 'power-failure': 'dim' }); dim.go('reactor').conduits().go('quarters').go('bridge')
    expect(dim.d.player.flags['memory-lights']).toBe(true)
    expect(dim.d.player.flags['memory-vents']).toBeUndefined()
    const air = new Player({ 'power-failure': 'reroute' }); air.go('reactor').conduits().go('quarters').go('bridge')
    expect(air.d.player.flags['memory-vents']).toBe(true)
    expect(new Set(REACTIONS.map((r) => r.id)).size).toBe(REACTIONS.length)
  })
  it('gives kind and cruel players different endings', () => {
    const kind = new Player({ 'power-failure': 'dim', movement: 'listen', incoming: 'speak', security: 'honest', breach: 'trust' }).toDecision()
    const cruel = new Player({ 'power-failure': 'reroute', movement: 'lock', incoming: 'mute', security: 'force', breach: 'bulkhead' }).toDecision()
    expect(bond(kind.d)).toBe('family'); expect(bond(cruel.d)).toBe('threat')
    for (const id of ENDING_IDS) expect(ENDINGS[id].lines(kind.d)).not.toEqual(ENDINGS[id].lines(cruel.d))
    expect(memories(kind.d)).toHaveLength(EVENTS.length)
  })
  it('saves a friend from suffocating, exactly once', () => {
    let d = createInitialState(); d.player.resonance = 5; d.ship.oxygen = 17
    d = commit(d, (c) => tick(c, 1)).data
    expect(d.ship.oxygen).toBeGreaterThan(45)
    d.ship.oxygen = 17
    expect(commit(d, (c) => tick(c, 1)).data.ship.oxygen).toBeLessThan(18)
  })
  it('is grudging with someone who hurt it', () => {
    let d = createInitialState(); d.player.resonance = -4; d.ship.oxygen = 30
    d = commit(d, (c) => interact(c, 'membrane')).data
    expect(d.ship.oxygen).toBe(55)
  })
})

describe('echoes', () => {
  it('puts one person in every room, hidden until earned', () => {
    expect(new Set(ECHOES.map((e) => e.room)).size).toBe(6)
    const d = createInitialState()
    for (const e of ECHOES) expect(visibleHotspots(d, e.room).some((h) => h.id === e.id)).toBe(false)
    const p = new Player().toDecision()
    for (const e of ECHOES) expect(visibleHotspots(p.d, e.room).some((h) => h.id === e.id), e.id).toBe(true)
  })
  it('counts only the first answer, and rewards hearing all six', () => {
    const p = new Player().toDecision(), before = ENDINGS.contact.lines(p.d).length
    p.speak('echo-okoro', 'yes'); const r = p.d.player.resonance
    p.speak('echo-okoro', 'no'); expect(p.d.player.resonance).toBe(r)
    ECHOES.forEach((e) => p.speak(e.id, e.replies[0].id))
    expect(ENDINGS.contact.lines(p.d)).toHaveLength(before + 1)
  })
})

describe('security puzzles', () => {
  it('walks through the audit in order', () => {
    const p = new Player()
    expect(p.do((c) => flagAudit(c, 'a12')).ok).toBe(false)
    for (const s of AUDIT_STEPS) { expect(AUDIT.some((r) => r.id === s.answer)).toBe(true); expect(p.do((c) => flagAudit(c, s.answer)).ok).toBe(true) }
    expect(p.d.evidence.found['audit-trail']).toBeDefined()
  })
  it('enciphers and deciphers, and opens only to the right key', () => {
    expect(vigenere(CIPHER_TEXT, CIPHER_KEY, -1)).toBe(CIPHER_PLAIN)
    expect(CIPHER_TEXT).not.toBe(CIPHER_PLAIN)
    const p = new Player()
    expect(p.do((c) => tryKey(c, 'VARGA'))).toBe(false)
    expect(p.do((c) => tryKey(c, ' lucia '))).toBe(true)
    expect(p.d.evidence.found['varga-note']).toBeDefined()
  })
  it('enforces least privilege, and that changes the Transmission ending', () => {
    expect(checkAccess(ACCESS_START).ok).toBe(false)
    const p = new Player().toDecision(), locked = ENDINGS.transmission.lines(p.d)
    delete p.d.player.flags['access-solved']
    const open = ENDINGS.transmission.lines(p.d)
    expect(locked).not.toEqual(open)
    p.do((c) => applyAccess(c, ACCESS_START)); expect(p.d.player.flags['access-solved']).toBeUndefined()
    p.do((c) => applyAccess(c, ACCESS_GOAL))
    expect(ENDINGS.transmission.lines(p.d)).not.toEqual(open)
  })
})
