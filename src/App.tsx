import { AnimatePresence, MotionConfig } from 'framer-motion'
import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { Ending } from '@/app/Ending'
import { Intro } from '@/app/Intro'
import { MainMenu } from '@/app/MainMenu'
import { Markers } from '@/components/environment/Markers'
import { Hud, Toasts } from '@/components/hud/Hud'
import { Guide } from '@/components/hud/Guide'
import { ReadingCard } from '@/components/hud/ReadingCard'
import { Archive } from '@/components/panels/Archive'
import { Board } from '@/components/panels/Board'
import { Conduits } from '@/components/panels/Conduits'
import { Decoder } from '@/components/panels/Decoder'
import { Decision, DeckPlan, Inventory, Missions, Pause, Settings } from '@/components/panels/Simple'
import { EchoTalk } from '@/components/panels/EchoTalk'
import { Access, Audit, Cipher, Firewall, Phish, Response } from '@/components/panels/Cases'
import { FieldNotes } from '@/components/panels/FieldNotes'
import { Workshop } from '@/app/Workshop'
import { TerminalScreen } from '@/components/panels/TerminalScreen'
import { ROOMS } from '@/data/rooms'
import { useGameLoop, useShortcuts, useSoundscape } from '@/hooks/useGameLoop'
import { useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'
import type { ScreenId } from '@/types/game'

const World = lazy(() => import('@/scenes/World'))
const PANELS: Record<ScreenId, ComponentType> = { archive: Archive, board: Board, terminal: TerminalScreen, decoder: Decoder, inventory: Inventory, map: DeckPlan, missions: Missions, conduits: Conduits, decision: Decision, pause: Pause, settings: Settings, echo: EchoTalk, audit: Audit, cipher: Cipher, access: Access, phish: Phish, firewall: Firewall, response: Response, notes: FieldNotes }

/** Shown when 3D is off or unavailable. The room's story still reads; interactions live in the side panel. */
function FlatRoom() {
  const room = ROOMS[useGame((s) => s.player.room)]
  return <div className="absolute inset-0 grid place-items-center" style={{ background: `radial-gradient(circle at 50% 42%, ${room.accent}22, #03080d 62%)` }}><p className="max-w-[24em] px-6 text-center font-prose text-xl leading-relaxed lg:max-w-[22em]">{room.description}</p></div>
}
function Play({ show3D }: { show3D: boolean }) {
  const overlay = useUI((s) => s.overlay), travel = useUI((s) => s.travel), shake = useUI((s) => s.shake), motion = useUI((s) => s.settings.motion)
  const brief = useGame((s) => s.brief)
  useGameLoop(); useShortcuts()
  useEffect(() => { brief() }, [brief])
  const Panel = overlay && PANELS[overlay]
  return (
    <>
      {show3D && <Markers />}
      <Hud />
      <Guide />
      <ReadingCard />
      <div className={`pointer-events-none absolute inset-0 z-20 bg-void transition-opacity ${travel ? 'opacity-100 delay-500 duration-500' : 'opacity-0 duration-700'}`} />
      {motion && (travel || shake > 0) && <div key={`${travel}-${shake}`} className="tear" />}
      <AnimatePresence>{Panel && <Panel key={overlay} />}</AnimatePresence>
      <Toasts />
    </>
  )
}
export default function App() {
  const stage = useUI((s) => s.stage), { graphics, motion } = useUI((s) => s.settings), webgl = useUI((s) => s.webgl), ending = useGame((s) => s.ending.reached)
  const overlay = useUI((s) => s.overlay), Overlay = overlay && PANELS[overlay]
  useSoundscape()
  const show3D = webgl && graphics !== 'off'
  const view = stage === 'game' ? 'ship' : stage === 'ending' && ending ? ending : stage === 'intro' ? 'intro' : 'menu'
  return (
    <MotionConfig reducedMotion={motion ? 'never' : 'always'}>
      <div className={`relative h-full overflow-hidden ${motion ? '' : 'still'}`}>
        {show3D ? <Suspense fallback={<div id="boot">Receiving signal…</div>}><World key={graphics} view={view} /></Suspense> : stage === 'game' ? <FlatRoom /> : <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_40%,#10212b,#03080d_60%)]" />}
        {stage === 'menu' && <MainMenu />}{stage === 'intro' && <Intro />}{stage === 'game' && <Play show3D={show3D} />}{stage === 'ending' && <Ending />}
        {stage === 'workshop' && <><Workshop />{Overlay && <Overlay key={overlay} />}</>}
      </div>
    </MotionConfig>
  )
}
