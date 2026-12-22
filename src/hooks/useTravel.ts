import { useCallback } from 'react'
import { connected, lockReason, route } from '@/game/systems/navigation'
import { visibleHotspots } from '@/game/systems/interactions'
import { audio } from '@/services/audio'
import { pickData, useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'
import type { RoomId } from '@/types/game'

let busy = false
/** Walks between rooms and uses objects, with the camera move and door timing in one place. */
export function useTravel() {
  const travel = useCallback((to: RoomId) => {
    const game = useGame.getState(), ui = useUI.getState(), d = pickData(game)
    if (busy || to === d.player.room) return
    const locked = lockReason(d, to)
    if (locked) { audio.play('locked'); ui.toast(locked, 'warn'); return }
    const path = route(d, to)
    if (!path) return
    busy = true
    // A distant room is reached through the first door on the way.
    const door = connected(d.player.room, to) ? to : path[0]
    useUI.setState({ overlay: null, back: null })
    ui.setTravel(door)
    audio.play('door')
    const instant = !ui.settings.motion || ui.settings.graphics === 'off' || !ui.webgl
    setTimeout(() => { useGame.getState().enter(to); useUI.getState().setTravel(null); busy = false }, instant ? 180 : 1150)
  }, [])
  const use = useCallback((id: string) => {
    const ui = useUI.getState()
    if (busy || ui.cards.length || ui.overlay) return
    const spot = visibleHotspots(pickData(useGame.getState()), useGame.getState().player.room).find((h) => h.id === id)
    if (!spot) return
    ui.setFocus(id)
    useGame.getState().interact(id)
    if (!useUI.getState().cards.length && !useUI.getState().overlay) setTimeout(() => useUI.getState().setFocus(null), 900)
  }, [])
  return { travel, use }
}
