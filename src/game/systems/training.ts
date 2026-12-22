/* The learning layer: hints, tries, quick checks, scores, and the way out when a team is stuck. */
import type { Ctx } from '@/game/engine/context'
import type { CaseId, CaseProgress, GameData, TrainingState } from '@/types/game'
import { CASE_IDS } from '@/types/game'
import { CASES, CASE_BY_ID, caseSolved } from '@/data/cases'
import { MAILS, checkMail, firewallOk, stepsRight, type RuleSet, type Verdicts } from '@/game/puzzles/cyber'

export const newProgress = (): CaseProgress => ({ tries: 0, hints: 0, check: null, revealed: false })
export const createTraining = (workshop = false, team = ''): TrainingState => ({ workshop, team, cases: Object.fromEntries(CASE_IDS.map((id) => [id, newProgress()])) as TrainingState['cases'] })

export const miss = (c: Ctx, id: CaseId) => { if (!caseSolved(c.d, id)) c.d.training.cases[id].tries++; c.sound('error') }
export function solve(c: Ctx, id: CaseId) {
  if (caseSolved(c.d, id)) return
  c.flag(`${id}-solved`)
  c.log(`Case closed: ${CASE_BY_ID[id].title}`, 'good')
  if (!c.d.training.workshop) c.toast(`Case ${CASE_BY_ID[id].n} closed. Field notes updated.`, 'good')
  c.sound('success')
}
export function takeHint(c: Ctx, id: CaseId) {
  const p = c.d.training.cases[id]
  if (p.hints < CASE_BY_ID[id].hints.length && !caseSolved(c.d, id)) p.hints++
}
/** Only the first answer to a quick check is scored. */
export function answerCheck(c: Ctx, id: CaseId, option: number) {
  const p = c.d.training.cases[id]
  if (!caseSolved(c.d, id) || p.check !== null || option < 0 || option > 3) return
  p.check = option
  c.sound(option === CASE_BY_ID[id].check.answer ? 'success' : 'error')
}
export function submitPhish(c: Ctx, v: Verdicts): string[] {
  const wrong = MAILS.filter((m) => !checkMail(m, v[m.id])).map((m) => m.id)
  if (wrong.length) miss(c, 'phish'); else solve(c, 'phish')
  return wrong
}
export function submitFirewall(c: Ctx, set: RuleSet): boolean {
  const ok = firewallOk(set)
  if (ok) { solve(c, 'firewall'); if (!c.d.training.workshop) c.power(6) } else miss(c, 'firewall')
  return ok
}
export function submitResponse(c: Ctx, order: string[]): number {
  const n = stepsRight(order)
  if (n === order.length) { solve(c, 'response'); if (!c.d.training.workshop) c.hull(12) } else miss(c, 'response')
  return n
}

export const MAX_CASE = 120
export const MAX_SCORE = MAX_CASE * CASES.length
/** Hints are free on purpose: a beginner should never hesitate to ask. */
export const SCORING = { solve: 100, wrong: 10, floor: 40, check: 20 }
export function caseScore(d: GameData, id: CaseId): number {
  if (!caseSolved(d, id)) return 0
  const p = d.training.cases[id]
  return (p.revealed ? SCORING.floor : Math.max(SCORING.floor, SCORING.solve - p.tries * SCORING.wrong)) + (p.check === CASE_BY_ID[id].check.answer ? SCORING.check : 0)
}
export const totalScore = (d: GameData) => CASES.reduce((s, x) => s + caseScore(d, x.id), 0)
export const checksRight = (d: GameData) => CASES.filter((x) => d.training.cases[x.id].check === x.check.answer).length
export const rank = (score: number) => (score >= 0.9 * MAX_SCORE ? 'Incident commander' : score >= 0.7 * MAX_SCORE ? 'Senior analyst' : score >= 0.45 * MAX_SCORE ? 'Analyst' : 'Trainee')

export const cleanTeam = (s: string) => s.replace(/[\p{Cc}|]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24)
