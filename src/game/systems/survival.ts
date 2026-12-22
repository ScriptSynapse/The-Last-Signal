import type { Ctx } from '@/game/engine/context'
import { POWER_CAP } from '@/game/engine/context'
import { rescue } from '@/game/narrative/memory'
import { expireEvent } from '@/game/events/eventEngine'
import { EVENT_BY_ID } from '@/game/events/eventDefs'

export const OXYGEN_FLOOR_IDLE = 35

/** Advances the ship by `dt` seconds of play. */
export function tick(c: Ctx, dt: number, relaxed = false) {
  const { d } = c
  d.player.seconds += dt
  const active = d.events.active
  if (active) {
    if (!relaxed) {
      c.oxygen(-EVENT_BY_ID[active.id].drain * dt)
      active.remaining -= dt
      if (active.remaining <= 0) expireEvent(c)
    }
  } else if (d.ship.reactor === 'dormant') {
    // Without power the air slowly goes stale, but it never kills you while you explore.
    if (d.ship.oxygen > OXYGEN_FLOOR_IDLE) d.ship.oxygen = Math.max(OXYGEN_FLOOR_IDLE, d.ship.oxygen - 0.06 * dt)
  } else {
    // A torn hull leaks: life support can only hold as much air as the hull allows.
    const cap = d.ship.hull < 40 ? 60 : 85
    if (d.ship.oxygen < cap) d.ship.oxygen = Math.min(cap, d.ship.oxygen + 0.12 * dt)
  }
  rescue(c)
  if (d.ship.oxygen <= 0) blackout(c)
}
/** Running out of air costs time and power, never the run. */
export function blackout(c: Ctx) {
  const { d } = c
  if (d.events.active) { d.events.resolved[d.events.active.id] = 'timeout'; d.events.active = null }
  d.player.blackouts++
  d.player.room = 'bridge'
  d.ship.oxygen = 45
  c.power(-5)
  c.log('You lost consciousness. Something carried you back to the Bridge.', 'danger')
  c.card('Blackout', 'The edges go first. Then the middle.\n\nYou wake on the Bridge with a mask over your face. You did not put it there. There are no footprints in the frost but your own.')
  c.sound('boom')
}
export function rebalance(c: Ctx): string {
  const { ship } = c.d
  if (ship.reactor === 'dormant') return 'There is nothing to balance. Route the conduits first.'
  const cap = POWER_CAP[ship.reactor]
  if (ship.power >= cap - 1) return `Output is already at its limit of ${cap}%.`
  ship.power = cap
  c.log(`Reactor rebalanced: ${cap}% output`, 'good')
  c.sound('powerup')
  return `You ease the load back onto the core. Output rises to ${cap}%.`
}
export function useItem(c: Ctx, id: 'canister' | 'sealant') {
  if (!c.count(id)) return
  if (id === 'canister') {
    if (c.d.ship.oxygen >= 95) return c.toast('Oxygen is already full', 'info')
    c.oxygen(30); c.toast('Oxygen +30%', 'good')
  } else {
    if (c.d.ship.hull >= 95) return c.toast('The hull does not need it', 'info')
    c.hull(20); c.toast('Hull integrity +20%', 'good')
  }
  c.spend(id)
  c.log(id === 'canister' ? 'Oxygen canister used' : 'Hull sealant applied', 'good')
  c.sound('success')
}
