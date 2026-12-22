import type { Ctx } from '@/game/engine/context'
import { ECHO_BY_ID } from '@/data/echoes'
import { AUDIT_STEPS, CIPHER_KEY, auditStep, checkAccess, type Matrix } from '@/game/puzzles/cyber'

export function flagAudit(c: Ctx, row: string): { ok: boolean; text: string } {
  const n = auditStep(c.d.player.flags), step = AUDIT_STEPS[n]
  if (!step) return { ok: false, text: '' }
  if (row !== step.answer) { c.sound('error'); return { ok: false, text: step.nudge } }
  c.flag(n === 2 ? 'audit-solved' : `audit-${n + 1}`)
  c.sound('success')
  if (n === 2) c.find('audit-trail')
  return { ok: true, text: step.right }
}
export function tryKey(c: Ctx, key: string): boolean {
  if (key.trim().toUpperCase() !== CIPHER_KEY) { c.sound('error'); return false }
  c.flag('cipher-solved')
  if (!c.find('varga-note')) c.sound('success')
  return true
}
export function applyAccess(c: Ctx, m: Matrix) {
  const r = checkAccess(m)
  if (r.ok && !c.has('access-solved')) {
    c.flag('access-solved')
    c.hull(8)
    c.log('Permissions rewritten. The lattice can no longer send on its own.', 'good')
    c.toast('Outbound channel secured', 'good')
  }
  c.sound(r.ok ? 'success' : 'error')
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
