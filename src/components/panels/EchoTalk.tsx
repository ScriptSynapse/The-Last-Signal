import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { echoIn } from '@/data/echoes'
import { useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'

/** A conversation held low on the screen, so the person stays in view above it. */
export function EchoTalk() {
  const def = echoIn(useGame((s) => s.player.room)), flags = useGame((s) => s.player.flags), speak = useGame((s) => s.speak), close = useUI((s) => s.close)
  const given = def.replies.find((r) => flags[`${def.id}-${r.id}`])
  const [again] = useState(!!given), ref = useRef<HTMLElement>(null)
  useEffect(() => { ref.current?.querySelector('button')?.focus() }, [given])
  return (
    <div className="absolute inset-0 z-40 grid items-end justify-items-center p-2 pb-4 lg:pb-20">
      <motion.article ref={ref} role="dialog" aria-modal="true" aria-label={`Echo of ${def.name}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="panel flex max-h-[72%] w-full max-w-[660px] flex-col !bg-void/90 p-5 sm:p-6" style={{ borderTop: `2px solid ${def.color}` }}>
        <h2 className="text-2xl font-semibold" style={{ color: def.color }}>{def.name}<span className="ml-3 text-base font-normal text-mute">{def.role}</span></h2>
        <div className="mt-2 min-h-0 overflow-y-auto pr-2" aria-live="polite">
          {given ? <>{!again && <p className="mb-3 font-prose text-mute">You: {given.text.replace(/^"|"$/g, '')}</p>}<p className="prose-game">{given.answer}</p></> : <p className="prose-game">{def.opening}</p>}
        </div>
        <div className="mt-4 grid gap-2">{given ? <button key="done" className="btn btn-main justify-self-end" onClick={close}>Leave {def.name} be</button> : def.replies.map((r) => <button key={r.id} className="btn !justify-start !text-left" onClick={() => speak(def.id, r.id)}>{r.text}</button>)}</div>
      </motion.article>
    </div>
  )
}
