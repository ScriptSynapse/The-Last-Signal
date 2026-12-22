import { Compass } from 'lucide-react'
import { ROOMS } from '@/data/rooms'
import { nextStep } from '@/game/missions/guide'
import { useTravel } from '@/hooks/useTravel'
import { pickData, useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'

/** The hotspot the guide is pointing at, if it is in this room. */
export function useGuideTarget(): string | null {
  const g = useGame(), on = useUI((s) => s.settings.guided)
  if (!on || g.events.active) return null
  const s = nextStep(pickData(g))
  return s?.spot && s.room === g.player.room ? s.spot : null
}
/** Always says the next thing to do, and offers to take the player there. */
export function Guide() {
  const g = useGame(), { settings, overlay, cards, travel: moving, open, setSetting } = useUI(), { travel, use } = useTravel()
  if (!settings.guided || overlay || cards.length || moving || g.events.active) return null
  const step = nextStep(pickData(g))
  if (!step) return null
  const away = step.room && step.room !== g.player.room
  const go = () => { if (step.tool) open(step.tool); else if (away) travel(step.room!); else if (step.spot) use(step.spot) }
  const label = step.tool === 'terminal' ? 'Open the terminal' : step.tool === 'board' ? 'Open the board' : away ? `Go to ${ROOMS[step.room!].name}` : 'Do this now'
  return (
    <section aria-label="Guide" className="panel absolute bottom-[116px] left-1/2 z-20 flex w-[min(640px,calc(100%-16px))] -translate-x-1/2 flex-wrap items-center gap-x-4 gap-y-2 !bg-void/90 px-4 py-3 sm:flex-nowrap lg:bottom-[84px]" style={{ borderTop: '2px solid #e5a64d' }}>
      <Compass size={22} className="hidden shrink-0 text-amber sm:block" />
      <div className="min-w-0 flex-1 basis-full sm:basis-0" role="status"><p className="text-[17px] leading-snug font-medium">{step.text}</p><p className="font-prose text-[15px] leading-snug text-mute">{step.why}</p></div>
      <button className="btn btn-main shrink-0 max-sm:flex-1" onClick={go}>{label}</button>
      <button className="shrink-0 px-1 py-2 text-[14px] text-mute hover:text-ink" onClick={() => setSetting('guided', false)} title="You can turn the guide on again in Settings">Hide guide</button>
    </section>
  )
}
