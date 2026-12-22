import type { Ctx } from '@/game/engine/context'
import { EVENTS, EVENT_BY_ID } from './eventDefs'

/** Deterministic: each event fires once, in list order, the first time its condition is true. */
export function triggerEvents(c: Ctx) {
  if (c.d.events.active) return
  const next = EVENTS.find((e) => !(e.id in c.d.events.resolved) && e.trigger(c.d))
  if (!next) return
  c.d.events.active = { id: next.id, remaining: next.duration }
  c.log(`${next.title}: response required`, next.severity)
  c.sound(next.severity === 'signal' ? 'static' : 'glitch')
  c.fx.push({ kind: 'shake' })
}
export function resolveEvent(c: Ctx, choiceId: string) {
  const active = c.d.events.active
  if (!active) return
  const def = EVENT_BY_ID[active.id]
  const choice = def.choices.find((x) => x.id === choiceId)
  if (!choice || choice.requires?.(c.d)) return
  choice.apply(c)
  finish(c, active.id, choice.id, choice.result, 'info')
}
export function expireEvent(c: Ctx) {
  const active = c.d.events.active
  if (!active) return
  const def = EVENT_BY_ID[active.id]
  def.timeout.apply(c)
  finish(c, active.id, 'timeout', def.timeout.result, 'warn')
}
function finish(c: Ctx, id: keyof typeof EVENT_BY_ID, choice: string, result: string, sev: 'info' | 'warn') {
  c.d.events.resolved[id] = choice
  c.d.events.active = null
  c.log(result, sev)
  c.card(EVENT_BY_ID[id].title, result)
  c.sound(sev === 'info' ? 'success' : 'boom')
}
