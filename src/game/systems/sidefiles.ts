import type { Ctx } from '@/game/engine/context'
import { ECHO_BY_ID } from '@/data/echoes'
import type { CaseId, GameData } from '@/types/game'
import { miss, solve, submitFirewall, submitPhish, submitResponse } from './training'
import { ACCESS_GOAL, AUDIT_STEPS, CIPHER_KEY, FIREWALL_ANSWER, MAILS, STEPS, auditStep, checkAccess, type Matrix } from '@/game/puzzles/cyber'

export function flagAudit(c: Ctx, row: string): { ok: boolean; text: string } {
  const n = auditStep(c.d.player.flags), step = AUDIT_STEPS[n]
  if (!step) return { ok: false, text: '' }
  if (row !== step.answer) { miss(c, 'audit'); return { ok: false, text: step.nudge } }
  if (n === 2) { solve(c, 'audit'); if (!c.d.training.workshop) c.find('audit-trail') } else { c.flag(`audit-${n + 1}`); c.sound('success') }
  return { ok: true, text: step.right }
}
export function tryKey(c: Ctx, key: string): boolean {
  if (key.trim().toUpperCase() !== CIPHER_KEY) { miss(c, 'cipher'); return false }
  solve(c, 'cipher')
  if (!c.d.training.workshop) c.find('varga-note')
  return true
}
export function applyAccess(c: Ctx, m: Matrix) {
  const r = checkAccess(m)
  if (r.ok) solve(c, 'access'); else miss(c, 'access')
  return r
}
/** The first answer given to an echo is the one that counts. */
export function answerEcho(c: Ctx, id: string, reply: string) {
  const def = ECHO_BY_ID[id], r = def?.replies.find((x) => x.id === reply)
  if (!r || c.has(`${id}-heard`) || !def.appears(c.d)) return
  c.flag(`${id}-heard`)
  c.flag(`${id}-${reply}`)
  c.resonate(r.resonance)
  c.log(`Spoke with the echo of ${def.name}`, 'signal')
  c.sound('pulse')
}

/** Offered after both hints and two tries. The case still counts, for fewer points, and nobody stays stuck. */
export const canReveal = (d: GameData, id: CaseId) => !d.player.flags[`${id}-solved`] && d.training.cases[id].hints >= 2 && d.training.cases[id].tries >= 2
export function reveal(c: Ctx, id: CaseId) {
  if (!canReveal(c.d, id)) return
  c.d.training.cases[id].revealed = true
  if (id === 'phish') submitPhish(c, Object.fromEntries(MAILS.map((m) => [m.id, { fake: m.fake, reason: m.reason }])))
  else if (id === 'firewall') submitFirewall(c, FIREWALL_ANSWER)
  else if (id === 'audit') AUDIT_STEPS.slice(auditStep(c.d.player.flags)).forEach((s) => flagAudit(c, s.answer))
  else if (id === 'cipher') tryKey(c, CIPHER_KEY)
  else if (id === 'access') applyAccess(c, ACCESS_GOAL)
  else submitResponse(c, STEPS.map((s) => s.id))
}
