import { Play, Square } from 'lucide-react'
import { useEffect, useState } from 'react'
import { audio } from '@/services/audio'
import { useUI } from '@/store/uiStore'

/** A recording. The transcript is always there to read; playing it adds sound and follows along. */
export function Transcript({ text }: { text: string }) {
  const [at, setAt] = useState<number | null>(null)
  const still = useUI((s) => !s.settings.motion)
  const seconds = Math.max(6, text.length / 14)
  useEffect(() => { setAt(null); return () => audio.stopSpeech() }, [text])
  useEffect(() => {
    if (at === null) return
    const id = setInterval(() => setAt((v) => (v === null ? null : v + 0.1)), 100)
    return () => clearInterval(id)
  }, [at === null])
  const playing = at !== null
  const n = playing ? Math.floor((at / seconds) * text.length) : text.length
  const toggle = () => { if (playing) { audio.stopSpeech(); setAt(null) } else { setAt(0); audio.speak(text, seconds, () => setAt(null)) } }
  return (
    <div>
      <button className="btn mb-3" onClick={toggle}>{playing ? <Square size={15} /> : <Play size={15} />}{playing ? 'Stop' : 'Play recording'}
        <span className="flex h-5 items-end gap-[3px]" aria-hidden>{Array.from({ length: 16 }, (_, i) => <i key={i} className="w-[2px] bg-signal" style={{ height: playing && !still ? `${18 + 82 * Math.abs(Math.sin(at * 7 + i * 1.7) * Math.sin(at * 3 + i))}%` : `${20 + ((i * 37) % 50)}%`, opacity: playing ? 1 : 0.4 }} />)}</span>
      </button>
      <p className="prose-game">{text.slice(0, n)}<span className="opacity-30">{text.slice(n)}</span></p>
    </div>
  )
}
