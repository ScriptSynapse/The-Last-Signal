import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useUI } from '@/store/uiStore'

/** Full-screen game overlay. Takes focus, keeps Tab inside, and gives focus back when it closes. */
export function Dialog({ title, sub, children, onClose, width = 'max-w-6xl', fill = true }: { title: string; sub?: ReactNode; children: ReactNode; onClose?: () => void; width?: string; fill?: boolean }) {
  const close = useUI((s) => s.close)
  const still = useUI((s) => !s.settings.motion)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const auto = ref.current?.querySelector<HTMLElement>('[data-autofocus]') ?? ref.current
    auto?.focus()
    return () => before?.focus?.()
  }, [])
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return
    const items = [...(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,[tabindex="0"]') ?? [])]
    if (!items.length) return
    const first = items[0], last = items[items.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
  return (
    <motion.div className="absolute inset-0 z-40 grid place-items-center bg-void/70 p-2 sm:p-6" initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} onKeyDown={trap}
        initial={still ? false : { scaleY: 0.03, opacity: 0.4 }} animate={{ scaleY: 1, opacity: 1 }} transition={{ duration: 0.24, ease: [0.2, 0.9, 0.3, 1] }}
        className={`panel flex w-full flex-col outline-none ${width} ${fill ? 'h-full max-h-[860px]' : 'max-h-full'}`}>
        <header className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
          <div><h2 className="text-2xl font-semibold leading-tight">{title}</h2>{sub && <p className="mt-0.5 text-mute">{sub}</p>}</div>
          <button className="btn !px-3" onClick={onClose ?? close} aria-label={`Close ${title}`}><X size={18} /><span className="hidden sm:inline">Close</span></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">{children}</div>
      </motion.div>
    </motion.div>
  )
}
