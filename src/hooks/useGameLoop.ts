import { useEffect } from 'react'
import { EVENT_BY_ID } from '@/game/events/eventDefs'
import { audio } from '@/services/audio'
import { startAutosave, useGame } from '@/store/gameStore'
import { isPaused, useUI } from '@/store/uiStore'
import { ROOM_IDS } from '@/types/game'
import { TOOLS } from '@/components/hud/Hud'
import { useTravel } from './useTravel'

/** Time passes only while nothing is open, so reading is never punished. */
export function useGameLoop() {
  useEffect(() => {
    const stop = startAutosave()
    const id = setInterval(() => { if (!isPaused() && document.visibilityState === 'visible') useGame.getState().tick(1) }, 1000)
    return () => { clearInterval(id); stop() }
  }, [])
}
export function useShortcuts() {
  const { travel } = useTravel()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ui = useUI.getState()
      if (ui.stage !== 'game' || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape') { e.preventDefault(); if (ui.cards.length) ui.dismissCard(); else if (ui.overlay) ui.close(); else ui.open('pause'); return }
      if ((e.target as HTMLElement).closest?.('input,textarea') || e.repeat) return
      const k = e.key.toUpperCase(), tool = TOOLS.find((t) => t.key === k)
      if (tool && !ui.cards.length) { e.preventDefault(); if (ui.overlay === tool.id) ui.close(); else ui.open(tool.id) }
      else if (ui.overlay || ui.cards.length) return
      else if (k === 'K') { const ok = useGame.getState().save(); ui.setSaved(ok); ui.toast(ok ? 'Game saved' : 'This browser is blocking storage', ok ? 'good' : 'warn') }
      else if (/^[1-6]$/.test(k)) travel(ROOM_IDS[+k - 1])
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [travel])
}
/** Ambience follows the ship: the reactor hums when it runs, alarms sound while danger is active. */
export function useSoundscape() {
  const stage = useUI((s) => s.stage), room = useGame((s) => s.player.room), reactor = useGame((s) => s.ship.reactor), active = useGame((s) => s.events.active?.id), paused = useUI((s) => !!s.overlay || s.cards.length > 0)
  const danger = !!active && EVENT_BY_ID[active].severity === 'danger'
  useEffect(() => {
    const inGame = stage === 'game'
    audio.loop('ambience', stage === 'ending' ? 0.25 : 0.9)
    audio.loop('reactor', inGame && reactor !== 'dormant' ? (room === 'reactor' ? 0.9 : reactor === 'online' ? 0.22 : 0.1) : 0)
    audio.loop('alarm', inGame && danger && !paused ? 0.35 : 0)
  }, [stage, room, reactor, danger, paused])
  useEffect(() => {
    const unlock = () => audio.unlock()
    addEventListener('pointerdown', unlock); addEventListener('keydown', unlock)
    return () => { removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock) }
  }, [])
}
