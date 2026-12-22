import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { ENDINGS, missionStats } from '@/game/endings/endings'
import { memories } from '@/game/narrative/memory'
import { audio } from '@/services/audio'
import { pickData, useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'
import type { EndingId, SoundId } from '@/types/game'
import { resetTerminal } from '@/components/panels/TerminalScreen'

const LOOK: Record<EndingId, { color: string; sound: SoundId; hold: number; place: string }> = {
  transmission: { color: '#20dccb', sound: 'endTransmission', hold: 6200, place: 'items-end justify-start text-left' },
  termination: { color: '#ffb27a', sound: 'endTermination', hold: 5200, place: 'items-end justify-center text-center' },
  contact: { color: '#d9c4ff', sound: 'endContact', hold: 6200, place: 'items-end justify-center text-center' },
}
/** The line of Termination on which the reactor goes. */
const BLAST = 4
export function Ending() {
  const g = useGame(), id = g.ending.reached, [i, setI] = useState(0), goto = useUI((s) => s.goto), motionOn = useUI((s) => s.settings.motion)
  const lines = id ? ENDINGS[id].lines(pickData(g)) : [], done = i >= lines.length
  const blown = id === 'termination' && i >= BLAST
  useEffect(() => { useUI.setState({ beat: i }) }, [i])
  useEffect(() => { if (id && id !== 'termination') audio.play(LOOK[id].sound); return () => audio.stopShots() }, [id])
  useEffect(() => { if (id !== 'termination') return; if (blown) audio.play('endTermination'); else audio.play('powerup') }, [id, blown])
  useEffect(() => { if (done || !id) return; const t = setTimeout(() => setI(i + 1), LOOK[id].hold); return () => clearTimeout(t) }, [i, done, id])
  if (!id) return null
  const def = ENDINGS[id], look = LOOK[id]
  return (
    <main className="absolute inset-0" onClick={() => !done && setI(i + 1)}>
      {blown && motionOn && <motion.div className="pointer-events-none absolute inset-0 bg-[#fff1dd]" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1, 0] }} transition={{ duration: 5, times: [0, 0.24, 0.27, 1] }} />}
      <div className={`absolute inset-0 ${id === 'contact' ? 'bg-[radial-gradient(circle,transparent_25%,rgb(10_6_20/.8))]' : 'bg-gradient-to-t from-black/90 via-transparent to-black/40'}`} />
      {!done ? <><div className={`absolute inset-0 flex p-[7vw] pb-[14vh] ${look.place}`}><AnimatePresence mode="wait"><motion.p key={i} aria-live="polite" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }} className="max-w-[25em] font-prose text-[clamp(20px,2.7vw,32px)] leading-snug [text-shadow:0_2px_18px_#000,0_0_4px_#000]" style={{ color: i === lines.length - 1 ? look.color : undefined }}>{lines[i]}</motion.p></AnimatePresence></div>
        <button className="btn absolute right-4 bottom-4" onClick={(e) => { e.stopPropagation(); setI(lines.length) }}>Skip</button></>
        : <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }} className="absolute inset-0 grid place-items-center overflow-y-auto p-3"><div className="panel w-full max-w-2xl p-6 sm:p-8">
          <h1 className="glitch-title w-fit text-5xl font-semibold" data-text={def.title} style={{ color: look.color }}>{def.title}</h1><p className="mt-2 font-prose text-lg">{def.epitaph}</p>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">{missionStats(pickData(g)).map(([k, v]) => <div key={k}><dt className="text-[14px] text-mute">{k}</dt><dd className="text-lg font-medium">{v}</dd></div>)}</dl>
          {memories(pickData(g)).length > 0 && <section className="mt-6"><h2 className="h-sec">What the ship remembers of you</h2><ul className="mt-1 grid gap-x-6 gap-y-1 font-prose sm:grid-cols-2">{memories(pickData(g)).map((x) => <li key={x} className="leading-snug">{x}</li>)}</ul></section>}
          <p className="mt-6 text-mute">Endings seen: {g.ending.seen.length} of 3</p>
          <div className="mt-4 flex flex-wrap gap-3"><button className="btn btn-main" onClick={g.rewind}>Return to the decision</button><button className="btn" onClick={() => { g.newGame(); resetTerminal(); goto('intro') }}>New game</button><button className="btn" onClick={() => goto('menu')}>Main menu</button></div>
        </div></motion.div>}
    </main>
  )
}
