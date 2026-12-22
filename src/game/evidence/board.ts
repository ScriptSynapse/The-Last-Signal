import type { EvidenceId, GameData } from '@/types/game'
import type { Ctx } from '@/game/engine/context'
import { DEDUCTIONS, EVIDENCE } from '@/data/evidence'

const matches = (pair: EvidenceId[], a: EvidenceId, b: EvidenceId) => pair.includes(a) && pair.includes(b)

export function connectEvidence(c: Ctx, a: EvidenceId, b: EvidenceId): 'made' | 'known' | 'related' | 'none' {
  const e = c.d.evidence
  if (a === b || !e.found[a] || !e.found[b]) return 'none'
  const def = DEDUCTIONS.find((x) => matches(x.pair, a, b))
  if (def) {
    if (e.deductions.includes(def.id)) return 'known'
    e.deductions.push(def.id)
    def.pair.forEach((id) => { e.found[id]!.status = 'connected' })
    c.log(`Deduction: ${def.title}`, 'signal')
    c.toast(`Deduction: ${def.title}`, 'signal')
    c.sound('success')
    return 'made'
  }
  if (EVIDENCE[a].related.includes(b) || EVIDENCE[b].related.includes(a)) { c.sound('click'); return 'related' }
  e.misses++
  c.sound('error')
  return 'none'
}
/** Deductions the player already holds both halves of. */
export const openThreads = (d: GameData) =>
  DEDUCTIONS.filter((x) => !d.evidence.deductions.includes(x.id) && x.pair.every((id) => d.evidence.found[id]))
