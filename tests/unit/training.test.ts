import { describe, expect, it } from 'vitest'
import { CASES } from '@/data/cases'
import { ROOMS } from '@/data/rooms'
import { FIREWALL_ANSWER, MAILS, PACKETS, RULE_START, STEP_START, firewallCoach, firewallOk, judge, stepsRight } from '@/game/puzzles/cyber'
import { MAX_SCORE, answerCheck, caseScore, createTraining, submitFirewall, submitPhish, submitResponse, takeHint, totalScore } from '@/game/systems/training'
import { loadGame, saveGame, WORKSHOP_KEY, SAVE_KEY } from '@/services/save'
import { createInitialState } from '@/game/engine/initialState'
import { CASE_IDS } from '@/types/game'
import { canReveal, reveal } from '@/game/systems/sidefiles'
import { LESSONS } from '@/data/lessons'
import { Player } from './helpers'

describe('case content', () => {
  it('has one case per room, each reachable there', () => {
    expect(CASES.map((c) => c.id).sort()).toEqual([...CASE_IDS].sort())
    expect(new Set(CASES.map((c) => c.room)).size).toBe(6)
    const spot: Record<string, string> = { cipher: 'notebook', access: 'permissions' }
    for (const c of CASES) expect(ROOMS[c.room].hotspots.some((h) => h.id === (spot[c.id] ?? c.id)), c.id).toBe(true)
  })
  it('does not favour one answer letter', () => {
    const n = [0, 0, 0, 0]; CASES.forEach((c) => n[c.check.answer]++)
    expect(Math.max(...n)).toBeLessThanOrEqual(2); expect(Math.min(...n)).toBeGreaterThanOrEqual(1)
  })
  it('gives every fake message a valid giveaway, and starts every puzzle unsolved', () => {
    for (const m of MAILS) expect(m.fake ? m.reasons![m.reason!] : 'ok').toBeTruthy()
    expect(firewallOk(RULE_START)).toBe(false); expect(stepsRight(STEP_START)).toBe(0)
  })
})
describe('firewall', () => {
  it('stops at the first match and denies by default', () => {
    expect(judge(PACKETS[1], RULE_START)).toEqual({ act: 'ALLOW', by: 'r1' })
    expect(judge(PACKETS[5], FIREWALL_ANSWER)).toEqual({ act: 'DENY', by: 'default' })
    expect(firewallOk(FIREWALL_ANSWER)).toBe(true)
  })
  it('cares about order: a general block above its exception fails', () => {
    expect(firewallOk([FIREWALL_ANSWER[0], FIREWALL_ANSWER[2], FIREWALL_ANSWER[1], ...FIREWALL_ANSWER.slice(3)])).toBe(false)
  })
})
describe('scoring', () => {
  it('gives full marks for a clean run', () => {
    const p = new Player().solve(...CASE_IDS)
    expect(totalScore(p.d)).toBe(MAX_SCORE)
  })
  it('keeps hints free and charges for wrong tries, down to a floor, and only before the case is closed', () => {
    const p = new Player()
    p.do((c) => takeHint(c, 'response')); p.do((c) => submitResponse(c, STEP_START))
    p.solve('response')
    expect(caseScore(p.d, 'response')).toBe(100 - 10 + 20)
    p.do((c) => submitResponse(c, STEP_START)); p.do((c) => takeHint(c, 'response'))
    expect(caseScore(p.d, 'response')).toBe(110)
    for (let i = 0; i < 20; i++) p.do((c) => submitPhish(c, {}))
    p.solve('phish')
    expect(caseScore(p.d, 'phish')).toBe(60)
  })
  it('scores only the first quick-check answer, and not before the case is solved', () => {
    const p = new Player()
    p.do((c) => answerCheck(c, 'firewall', 0)); expect(p.d.training.cases.firewall.check).toBeNull()
    p.do((c) => submitFirewall(c, FIREWALL_ANSWER)); p.do((c) => answerCheck(c, 'firewall', 2)); p.do((c) => answerCheck(c, 'firewall', 0))
    expect(p.d.training.cases.firewall.check).toBe(2)
  })
})
describe('help for beginners', () => {
  it('has a lesson in English and Hinglish for every case', () => {
    for (const id of CASE_IDS) { expect(LESSONS[id].steps).toHaveLength(3); expect(LESSONS[id].hi.steps).toHaveLength(3); expect(LESSONS[id].hi.idea).not.toBe(LESSONS[id].idea) }
  })
  it('coaches the firewall from its first state to a solution, one fix at a time', () => {
    expect(firewallCoach(RULE_START)).toMatch(/anything to anywhere/)
    const off = RULE_START.map((r) => ({ ...r, on: r.id !== 'r1' }))
    expect(firewallCoach(off)).toMatch(/engineer is locked out/)
    expect(firewallCoach([off[2], off[1], off[3], off[4], off[0]])).toMatch(/Which one should come first/)
  })
  it.each(CASE_IDS)('can show the answer to %s, but only after hints and tries', (id) => {
    const p = new Player()
    p.do((c) => reveal(c, id)); expect(p.d.player.flags[`${id}-solved`]).toBeUndefined()
    p.do((c) => { takeHint(c, id); takeHint(c, id); c.d.training.cases[id].tries = 2 })
    expect(canReveal(p.d, id)).toBe(true)
    p.do((c) => reveal(c, id))
    expect(p.d.player.flags[`${id}-solved`]).toBe(true)
    expect(caseScore(p.d, id)).toBe(40)
  })
})
describe('workshop saves', () => {
  it('keeps the team and progress, apart from the story save', () => {
    const d = { ...createInitialState(), training: createTraining(true, 'Red') }
    d.training.cases.phish = { tries: 2, hints: 1, check: 2, revealed: false }
    saveGame(createInitialState(), SAVE_KEY); saveGame(d, WORKSHOP_KEY)
    const w = loadGame(WORKSHOP_KEY), s = loadGame(SAVE_KEY)
    expect(w.status === 'ok' && w.data.training).toEqual(d.training)
    expect(s.status === 'ok' && s.data.training.workshop).toBe(false)
  })
})
