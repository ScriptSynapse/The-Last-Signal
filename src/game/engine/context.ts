import type { EvidenceId, Fx, GameData, ItemId, RoomId, Severity, SoundId } from '@/types/game'
import { EVIDENCE } from '@/data/evidence'
import { ITEMS } from '@/data/items'
import { ROOMS } from '@/data/rooms'

const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v))
/** Hull never reaches zero: the ship may limp, but it cannot end a run unfairly. */
export const HULL_FLOOR = 15
export const POWER_CAP = { dormant: 14, auxiliary: 45, online: 90 } as const

/**
 * Wraps a mutable copy of the game data for the duration of one commit.
 * Every system changes state through this, so logging, sounds and clamping stay in one place.
 */
export class Ctx {
  fx: Fx[] = []
  constructor(public d: GameData) {}

  log(msg: string, sev: Severity = 'info') {
    this.d.events.log.push({ t: Math.floor(this.d.player.seconds), msg, sev })
    if (this.d.events.log.length > 80) this.d.events.log.shift()
  }
  toast(text: string, sev: Severity = 'info') { this.fx.push({ kind: 'toast', text, sev }) }
  sound(id: SoundId) { this.fx.push({ kind: 'sound', id }) }
  card(title: string, text: string, evidence?: EvidenceId) { this.fx.push({ kind: 'card', title, text, evidence }) }

  has(flag: string) { return !!this.d.player.flags[flag] }
  flag(flag: string) { this.d.player.flags[flag] = true }
  resonate(n: number) { this.d.player.resonance = clamp(this.d.player.resonance + n, -10, 10) }

  power(delta: number) { this.d.ship.power = clamp(this.d.ship.power + delta, 5, POWER_CAP[this.d.ship.reactor]) }
  oxygen(delta: number) { this.d.ship.oxygen = clamp(this.d.ship.oxygen + delta) }
  hull(delta: number) { this.d.ship.hull = clamp(this.d.ship.hull + delta, HULL_FLOOR) }
  comms(value: number) { this.d.ship.comms = clamp(value) }

  find(id: EvidenceId, quiet = false): boolean {
    if (this.d.evidence.found[id]) return false
    this.d.evidence.found[id] = { at: Math.floor(this.d.player.seconds), status: quiet ? 'new' : 'examined' }
    this.log(`Evidence recovered: ${EVIDENCE[id].name}`, id.startsWith('fragment') || id === 'transmission' ? 'signal' : 'good')
    this.toast(`Evidence recovered: ${EVIDENCE[id].name}`, 'good')
    this.sound('evidence')
    return true
  }
  /** Shows a recovered item of evidence as a reading card, adding it first if it is new. */
  read(id: EvidenceId) { this.find(id); this.card(EVIDENCE[id].name, EVIDENCE[id].body, id) }

  give(id: ItemId, n = 1) {
    this.d.inventory[id] = (this.d.inventory[id] ?? 0) + n
    this.log(`Picked up: ${ITEMS[id].name}`)
    this.toast(`Picked up: ${ITEMS[id].name}`, 'good')
    this.sound('pickup')
  }
  count(id: ItemId) { return this.d.inventory[id] ?? 0 }
  spend(id: ItemId) {
    const left = this.count(id) - 1
    if (left > 0) this.d.inventory[id] = left
    else delete this.d.inventory[id]
  }
  unlock(room: RoomId) {
    if (this.d.player.unlocked.includes(room)) return
    this.d.player.unlocked.push(room)
    this.log(`${ROOMS[room].name} unlocked`, 'good')
    this.toast(`${ROOMS[room].name} unlocked`, 'good')
    this.sound('door')
  }
}
