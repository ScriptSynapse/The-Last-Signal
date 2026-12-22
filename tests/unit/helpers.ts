import { commit } from '@/game/engine/commit'
import type { Ctx } from '@/game/engine/context'
import { createInitialState } from '@/game/engine/initialState'
import { flow, rotate, CONDUIT_SOLUTION } from '@/game/puzzles/conduits'
import { SIGNAL } from '@/game/puzzles/signal'
import { connectEvidence } from '@/game/evidence/board'
import { resolveEvent } from '@/game/events/eventEngine'
import { answerCheck, submitFirewall, submitPhish, submitResponse } from '@/game/systems/training'
import { ACCESS_GOAL, AUDIT_STEPS, CIPHER_KEY, FIREWALL_ANSWER, MAILS, STEPS } from '@/game/puzzles/cyber'
import { CASE_BY_ID } from '@/data/cases'
import { applyAccess, flagAudit, tryKey } from '@/game/systems/sidefiles'
import { answerEcho } from '@/game/systems/sidefiles'
import { answerPattern, lockFragment } from '@/game/systems/decoder'
import { interact } from '@/game/systems/interactions'
import { enterRoom } from '@/game/systems/navigation'
import { runCommand } from '@/game/systems/terminal'
import { DEDUCTIONS } from '@/data/evidence'
import { FRAGMENT_IDS, type CaseId, type EventId, type GameData, type RoomId } from '@/types/game'

/** Drives the real engine the way a player would, answering each event with the given choice. */
export class Player {
  d: GameData = createInitialState()
  constructor(public choices: Partial<Record<EventId, string>> = {}) {}
  do<T>(fn: (c: Ctx) => T): T {
    let out!: T
    this.d = commit(this.d, (c) => { out = fn(c) }).data
    const a = this.d.events.active
    if (a) this.do((c) => resolveEvent(c, this.choices[a.id] ?? DEFAULTS[a.id]))
    return out
  }
  use(...ids: string[]) { ids.forEach((id) => this.do((c) => interact(c, id))); return this }
  go(room: RoomId) { if (!this.do((c) => enterRoom(c, room))) throw new Error(`Cannot reach ${room}`); return this }
  speak(id: string, reply: string) { this.do((c) => answerEcho(c, id, reply)); return this }
  solve(...ids: CaseId[]) {
    for (const id of ids) {
      if (id === 'phish') this.do((c) => submitPhish(c, Object.fromEntries(MAILS.map((m) => [m.id, { fake: m.fake, reason: m.reason }]))))
      if (id === 'firewall') this.do((c) => submitFirewall(c, FIREWALL_ANSWER))
      if (id === 'audit') AUDIT_STEPS.forEach((s) => this.do((c) => flagAudit(c, s.answer)))
      if (id === 'cipher') this.do((c) => tryKey(c, CIPHER_KEY))
      if (id === 'access') this.do((c) => applyAccess(c, ACCESS_GOAL))
      if (id === 'response') this.do((c) => submitResponse(c, STEPS.map((s) => s.id)))
      this.do((c) => answerCheck(c, id, CASE_BY_ID[id].check.answer))
    }
    return this
  }
  type(cmd: string) { return this.do((c) => runCommand(c, cmd)) }
  conduits() {
    this.do((c) => {
      const z = c.d.puzzles
      z.conduits = z.conduits.map((m, i) => { let r = m, n = 0; while (r !== CONDUIT_SOLUTION[i] && n++ < 4) r = rotate(r); return r })
      if (flow(z.conduits).solved) { z.conduitsSolved = true; c.d.ship.reactor = 'auxiliary'; c.d.ship.power = 45 }
    })
    return this
  }
  toDecision() {
    this.use('cradle', 'recorder'); this.type('STATUS')
    this.go('reactor').use('reyes-log', 'canister').conduits()
    this.go('quarters').use('nair-journal', 'locker', 'reyes-tape'); this.type('REACTOR REBALANCE'); this.type('ACCESS LAB 096')
    this.go('lab').use('antiphon', 'artefact', 'workbench', 'regulator', 'spectrograph')
    this.go('bridge').use('cradle', 'helm'); this.type('SCAN'); this.type('LOGS 000')
    this.go('lab').use('analyser')
    this.go('reactor').use('core', 'tap'); this.type('ACCESS COMMS ANTIPHON')
    this.go('comms').use('yun-audio', 'buffer'); this.type('REACTOR REBALANCE'); this.use('antenna')
    for (const id of FRAGMENT_IDS) { this.do((c) => lockFragment(c, id, SIGNAL[id].target)); this.do((c) => answerPattern(c, id, SIGNAL[id].answer)) }
    this.type('ACCESS CONTAINMENT SEVENTH')
    this.go('containment').use('okoro-tape', 'imprints', 'schematic')
    this.solve('phish', 'firewall', 'audit', 'cipher', 'access', 'response')
    for (const x of DEDUCTIONS) this.do((c) => connectEvidence(c, ...x.pair))
    return this
  }
}
const DEFAULTS: Record<EventId, string> = { 'power-failure': 'dim', 'oxygen-leak': 'vent', movement: 'listen', 'reactor-instability': 'vent', incoming: 'speak', security: 'honest', breach: 'bulkhead' }
