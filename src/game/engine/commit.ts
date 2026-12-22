import type { Fx, GameData } from '@/types/game'
import { triggerEvents } from '@/game/events/eventEngine'
import { settleMissions } from '@/game/missions/missions'
import { Ctx } from './context'

/** Runs one change against a copy of the state, then lets missions and events react to the result. */
export function commit(data: GameData, change: (c: Ctx) => void): { data: GameData; fx: Fx[] } {
  const c = new Ctx(structuredClone(data))
  change(c)
  if (!c.d.ending.reached && !c.d.training.workshop) {
    settleMissions(c)
    triggerEvents(c)
  }
  return { data: c.d, fx: c.fx }
}
