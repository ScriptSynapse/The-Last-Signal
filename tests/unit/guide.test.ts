import { describe, expect, it } from 'vitest'
import { ROOMS } from '@/data/rooms'
import { nextStep } from '@/game/missions/guide'
import { ENDINGS, chooseEnding, endingAvailable } from '@/game/endings/endings'
import { connectEvidence } from '@/game/evidence/board'
import { SIGNAL } from '@/game/puzzles/signal'
import { answerPattern, lockFragment } from '@/game/systems/decoder'
import { visibleHotspots } from '@/game/systems/interactions'
import { enterRoom } from '@/game/systems/navigation'
import { CASE_IDS, ENDING_IDS, FRAGMENT_IDS, type CaseId, type EventId } from '@/types/game'
import { Player } from './helpers'

const CASE_AT: Record<string, CaseId> = { phish: 'phish', firewall: 'firewall', audit: 'audit', notebook: 'cipher', permissions: 'access', response: 'response' }
/** Knows nothing: does exactly what the guide says, and nothing else. */
function follow(p: Player) {
  for (let i = 0; i < 150; i++) {
    const s = nextStep(p.d)
    if (!s) throw new Error('The guide went quiet')
    if (s.command) { expect(p.type(s.command).ok, s.command).toBe(true); continue }
    if (s.pair) { expect(p.do((c) => connectEvidence(c, ...s.pair!)), s.text).toBe('made'); continue }
    if (s.room && s.room !== p.d.player.room) { expect(p.do((c) => enterRoom(c, s.room!)), s.text).toBe(true); continue }
    expect(visibleHotspots(p.d, s.room!).some((h) => h.id === s.spot), s.spot).toBe(true)
    if (s.spot === 'lattice') return i
    if (s.spot === 'conduits') p.conduits()
    else if (s.spot === 'decoder') for (const id of FRAGMENT_IDS) { p.do((c) => lockFragment(c, id, SIGNAL[id].target)); p.do((c) => answerPattern(c, id, SIGNAL[id].answer)) }
    else if (CASE_AT[s.spot!]) p.solve(CASE_AT[s.spot!])
    else p.use(s.spot!)
  }
  throw new Error('Went round in circles at: ' + nextStep(p.d)?.text)
}
const HARD: Partial<Record<EventId, string>> = { 'power-failure': 'dim', 'reactor-instability': 'damp', security: 'force', breach: 'field' }

describe('the guide', () => {
  it.each([['gentle choices', {}], ['the choices that cost the most power', HARD]])('leads a beginner from waking to an ending, with %s', (_, choices) => {
    const p = new Player(choices as typeof HARD)
    follow(p)
    const open = ENDING_IDS.filter((id) => endingAvailable(p.d, id))
    expect(open.length).toBeGreaterThan(0)
    p.do((c) => chooseEnding(c, open[0]))
    expect(ENDINGS[p.d.ending.reached!]).toBeDefined()
    expect(CASE_IDS.every((id) => p.d.player.flags[`${id}-solved`])).toBe(true)
  })
  it('only names rooms and objects that exist', () => {
    const p = new Player(); const s = nextStep(p.d)!
    expect(ROOMS[s.room!].hotspots.some((h) => h.id === s.spot)).toBe(true)
  })
})
