import { motion } from 'framer-motion'
import { useState } from 'react'
import { Settings } from '@/components/panels/Simple'
import { resetTerminal } from '@/components/panels/TerminalScreen'
import { WORKSHOP_ENABLED } from '@/config'
import { ROOMS } from '@/data/rooms'
import { ENDINGS } from '@/game/endings/endings'
import { loadGame } from '@/services/save'
import { createInitialState } from '@/game/engine/initialState'
import { useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'
import { ENDING_IDS } from '@/types/game'

export function MainMenu() {
  const [save] = useState(loadGame), [panel, setPanel] = useState<'settings' | 'confirm' | null>(null)
  const { goto } = useUI(), { load, newGame } = useGame()
  const data = save.status === 'ok' ? save.data : null, resumable = data && !data.ending.reached && data.player.seconds + Object.keys(data.player.flags).length > 0
  const seen = data?.ending.seen ?? []
  const newWorkshopStage = () => { load(createInitialState(seen)); goto('workshop') }
  const begin = () => { newGame(); resetTerminal(); goto('intro') }
  return (
    <main className="absolute inset-0 flex flex-col justify-end bg-gradient-to-r from-void/85 via-void/25 to-transparent p-6 sm:p-12 lg:justify-center lg:pl-[7vw]">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.4 }}>
        <h1 className="glitch-title w-fit text-[clamp(46px,8.4vw,116px)] leading-[.92] font-semibold" data-text="The Last Signal">The Last Signal</h1>
        <p className="mt-4 max-w-[30em] font-prose text-lg text-ink/90">You wake aboard a vessel no one built for you. The crew is gone. Somewhere inside, something is still transmitting. Follow the evidence, and learn how real security teams think.</p>
        {save.status === 'corrupt' && <p role="alert" className="mt-4 max-w-md border-l-2 border-amber pl-3 text-amber">Your saved game could not be read ({save.reason}). It has been set aside, and you can start a new one.</p>}
        <nav className="mt-7 flex w-full max-w-[290px] flex-col gap-2.5">
          {resumable && data && <button className="btn btn-main !justify-between" onClick={() => { load(data); goto('game') }}>Continue<span className="text-[14px] font-normal">Ch. {data.missions.chapter}, {ROOMS[data.player.room].name}</span></button>}
          <button className={`btn !justify-start ${resumable ? '' : 'btn-main'}`} onClick={() => (resumable ? setPanel('confirm') : begin())}>{resumable ? 'New story' : 'Play the story'}</button>
          {WORKSHOP_ENABLED && <button className="btn !justify-between" onClick={() => { newWorkshopStage() }}>Workshop<span className="text-[14px] text-mute">6 short cases</span></button>}
          <button className="btn !justify-start" onClick={() => setPanel('settings')}>Settings</button>
        </nav>
        {seen.length > 0 && <p className="mt-6 text-mute">Endings seen: <span className="text-ink">{ENDING_IDS.filter((e) => seen.includes(e)).map((e) => ENDINGS[e].title).join(', ')}</span> ({seen.length} of 3)</p>}
        <p className="mt-6 text-[14px] text-mute">Best with headphones. Progress saves by itself in this browser.</p>
      </motion.div>
      {panel === 'settings' && <Settings onClose={() => setPanel(null)} />}
      {panel === 'confirm' && <div className="absolute inset-0 z-40 grid place-items-center bg-void/75 p-4"><div role="alertdialog" aria-label="Start a new game" className="panel max-w-md p-6"><p className="font-prose text-lg">Start again from the beginning? This replaces your saved game.</p><div className="mt-5 flex gap-3"><button className="btn btn-danger flex-1" onClick={begin}>Start new game</button><button autoFocus className="btn flex-1" onClick={() => setPanel(null)}>Cancel</button></div></div></div>}
    </main>
  )
}
