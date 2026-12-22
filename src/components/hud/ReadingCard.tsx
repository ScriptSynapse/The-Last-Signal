import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { Transcript } from '@/components/common/Transcript'
import { EVIDENCE } from '@/data/evidence'
import { useUI } from '@/store/uiStore'

/** Narrative card shown after inspecting something. */
export function ReadingCard() {
  const card = useUI((s) => s.cards[0]), dismiss = useUI((s) => s.dismissCard)
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => { btn.current?.focus() }, [card])
  if (!card) return null
  const ev = card.evidence && EVIDENCE[card.evidence]
  return (
    <div className="absolute inset-0 z-40 grid items-end justify-items-center p-2 pb-4 sm:items-center lg:items-end lg:pb-24">
      <motion.article key={card.title + card.text} role="dialog" aria-modal="true" aria-label={card.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="panel flex max-h-full w-full max-w-[660px] flex-col !bg-void/95 p-5 sm:p-6">
        {ev && <p className="text-amber">{ev.category}</p>}
        <h2 className="mb-3 text-2xl font-semibold">{card.title}</h2>
        <div className="min-h-0 overflow-y-auto pr-2">
          {ev?.audio ? <Transcript text={card.text} /> : <p className={`prose-game ${ev?.category === 'System log' || ev?.category === 'Biological sample' ? '!font-mono !text-[15px] text-signal' : ''}`}>{card.text}</p>}
          {ev && <p className="mt-4 border-l-2 border-unknown pl-3 font-prose text-violet select-text">{ev.significance}</p>}
        </div>
        <button ref={btn} className="btn btn-main mt-5 self-end" onClick={dismiss}>Continue</button>
      </motion.article>
    </div>
  )
}
