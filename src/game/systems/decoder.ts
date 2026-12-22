import type { FragmentId, GameData, Tuning } from '@/types/game'
import { FRAGMENT_IDS } from '@/types/game'
import type { Ctx } from '@/game/engine/context'
import { DECODER_POWER, SIGNAL, lockNeeded, lockStrength } from '@/game/puzzles/signal'

export function decoderBlocker(d: GameData): string | null {
  if (d.puzzles.decoded) return null
  if (!d.player.visited.includes('comms')) return 'The decoder is in the Communications Room. You have not reached it yet.'
  if (d.ship.power < DECODER_POWER) return `The decoder needs ${DECODER_POWER}% power. Rebalance the core in the Reactor Chamber.`
  if (!FRAGMENT_IDS.some((id) => d.evidence.found[id])) return 'No signal fragments recovered yet.'
  return null
}
export function lockFragment(c: Ctx, id: FragmentId, t: Tuning): boolean {
  if (decoderBlocker(c.d) || !c.d.evidence.found[id]) return false
  const f = c.d.puzzles.signal[id]
  Object.assign(f, t)
  f.aligned = lockStrength(id, t) >= lockNeeded(c.d.player.resonance)
  c.sound(f.aligned ? 'success' : 'error')
  if (f.aligned) c.log(`Carrier locked: ${id.replace('fragment-', 'fragment ')}`, 'signal')
  return f.aligned
}
export function answerPattern(c: Ctx, id: FragmentId, option: number): boolean {
  const f = c.d.puzzles.signal[id]
  if (decoderBlocker(c.d) || !f.aligned || f.solved) return false
  if (option !== SIGNAL[id].answer) {
    // A wrong guess knocks the carrier loose, so guessing costs more than looking.
    f.aligned = false
    f.phase = (f.phase + 23) % 100
    f.freq = Math.max(0, f.freq - 9)
    c.sound('static')
    c.toast('Interference. The carrier slipped; tune it again.', 'warn')
    return false
  }
  f.solved = true
  c.sound('success')
  if (FRAGMENT_IDS.every((x) => c.d.puzzles.signal[x].solved)) {
    c.d.puzzles.decoded = true
    c.find('transmission')
    c.log('Transmission decoded. Source: aboard this vessel.', 'signal')
    c.sound('pulse')
  }
  return true
}
