import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { INTRO } from '@/game/narrative/intro'
import { audio } from '@/services/audio'
import { useUI } from '@/store/uiStore'

export function Intro() {
  const [i, setI] = useState(0), goto = useUI((s) => s.goto)
  const next = () => (i < INTRO.length - 1 ? setI(i + 1) : goto('game'))
  useEffect(() => {
    if (INTRO[i].sound) audio.play(INTRO[i].sound!)
    const id = setTimeout(next, INTRO[i].ms)
    return () => clearTimeout(id)
  }, [i])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') goto('game'); else if ((e.key === ' ' || e.key === 'Enter') && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); next() } }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [i])
  return (
    <main className="absolute inset-0" onClick={next}>
      <div className="absolute inset-x-0 top-0 h-[11vh] bg-black" /><div className="absolute inset-x-0 bottom-0 h-[24vh] bg-gradient-to-t from-black via-black/90 to-transparent" />
      <AnimatePresence mode="wait"><motion.p key={i} aria-live="polite" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} className="absolute inset-x-0 bottom-[12vh] mx-auto max-w-3xl px-6 text-center font-prose text-[clamp(19px,2.4vw,27px)] leading-snug whitespace-pre-line [text-shadow:0_2px_16px_#000]">{INTRO[i].text}</motion.p></AnimatePresence>
      <button className="btn absolute right-4 bottom-4" onClick={(e) => { e.stopPropagation(); goto('game') }}>Skip intro</button>
    </main>
  )
}
