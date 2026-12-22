import { hotspotState, visibleHotspots } from '@/game/systems/interactions'
import { ROOMS } from '@/data/rooms'
import { useGuideTarget } from '@/components/hud/Guide'
import { useTravel } from '@/hooks/useTravel'
import { pickData, useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'

/** Marker buttons live in the normal page; the 3D scene only tells them where to be. */
export const markerNodes = new Map<string, HTMLElement>()

/** In the page: the buttons. Keyboard and screen-reader users get the same list in the right-hand panel. */
export function Markers() {
  const game = useGame(), room = ROOMS[game.player.room]
  const { use } = useTravel()
  const hidden = useUI((s) => !!s.overlay || s.cards.length > 0 || !!s.travel)
  const target = useGuideTarget()
  if (hidden) return null
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden>
      {visibleHotspots(pickData(game), room.id).map((h) => (
        <button key={h.id} ref={(el) => { if (el) markerNodes.set(h.id, el); else markerNodes.delete(h.id) }} style={{ visibility: 'hidden' }} tabIndex={-1}
          className={`marker ${h.id === target ? 'marker-target' : ''} marker-${hotspotState(pickData(game), room.id, h.id)}`} onClick={() => use(h.id)}>
          <span className="marker-gem" /><span className="marker-label">{h.verb}<b>{h.label}</b></span>
        </button>))}
    </div>
  )
}
