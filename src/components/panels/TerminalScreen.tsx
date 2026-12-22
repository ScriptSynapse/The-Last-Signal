import { useEffect, useRef, useState } from 'react'
import { Dialog } from '@/components/common/Dialog'
import { nextStep } from '@/game/missions/guide'
import { COMMANDS } from '@/game/systems/terminal'
import { audio } from '@/services/audio'
import { pickData, useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'

interface Line { kind: 'in' | 'out' | 'err'; text: string }
const WELCOME: Line[] = [{ kind: 'out', text: 'ERIDU MAINTENANCE SHELL. Survey team build 4.' }, { kind: 'out', text: 'Type HELP for commands.' }]
let session: Line[] = WELCOME, past: string[] = [] // survives closing the terminal
export const resetTerminal = () => { session = WELCOME; past = [] }

export function TerminalScreen() {
  const run = useGame((s) => s.command), close = useUI((s) => s.close)
  const game = useGame(), guided = useUI((s) => s.settings.guided), step = guided ? nextStep(pickData(game)) : null
  const [lines, setLines] = useState(session), [value, setValue] = useState('')
  const at = useRef(past.length), end = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null)
  useEffect(() => { session = lines; end.current?.scrollIntoView({ block: 'end' }) }, [lines])
  const submit = (raw: string) => {
    const text = raw.trim()
    if (!text) return
    past = [...past.slice(-40), text]; at.current = past.length
    const r = run(text)
    audio.play(r.ok ? 'click' : 'error')
    setValue('')
    if (r.exit) return close()
    setLines(r.clear ? [] : [...lines, { kind: 'in' as const, text }, ...r.lines.map((x) => ({ kind: r.ok ? ('out' as const) : ('err' as const), text: x }))].slice(-200))
    input.current?.focus()
  }
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); at.current = Math.min(past.length, Math.max(0, at.current + (e.key === 'ArrowUp' ? -1 : 1))); setValue(past[at.current] ?? '') }
    else if (e.key === 'Tab' && value && !value.includes(' ')) { const m = COMMANDS.find((c) => c.startsWith(value.toUpperCase())); if (m && m !== value.toUpperCase()) { e.preventDefault(); e.stopPropagation(); setValue(m) } }
    else if (e.key.length === 1) audio.play('key')
  }
  return (
    <Dialog title="System terminal" width="max-w-4xl">
      <div className="flex h-full min-h-[380px] flex-col">
      <div className="scan relative flex min-h-0 flex-1 flex-col bg-[#010507] font-mono text-[15px] text-signal" onClick={() => { if (!getSelection()?.toString()) input.current?.focus() }}>
        <div className="crt min-h-0 flex-1 overflow-y-auto p-4 select-text" role="log" aria-live="polite">
          {lines.map((l, i) => <p key={i} className={`min-h-[1.4em] break-words whitespace-pre-wrap ${l.kind === 'in' ? 'mt-3 text-ink' : l.kind === 'err' ? 'text-amber' : ''}`}>{l.kind === 'in' ? `> ${l.text}` : l.text}</p>)}<div ref={end} />
        </div>
        <form className="relative z-10 flex items-center gap-2 border-t border-plasma/50 px-4" onSubmit={(e) => { e.preventDefault(); submit(value) }}><label htmlFor="cmd" className="text-ink">&gt;</label><input id="cmd" ref={input} data-autofocus aria-label="Command" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={80} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={key} className="crt h-12 min-w-0 flex-1 bg-transparent text-[16px] uppercase caret-signal outline-none" /><button className="px-2 py-2 text-mute hover:text-signal">Run</button></form>
      </div>
      {step?.command ? <div className="mt-3 flex flex-wrap items-center gap-3 border-l-2 border-amber pl-3"><p className="font-prose">{step.text}. <span className="text-mute">{step.why}</span></p><button className="btn btn-main font-mono" onClick={() => submit(step.command!)}>{step.command}</button></div> : step && <p className="mt-3 font-prose text-mute">Nothing more to do here for now. Close the terminal, and the guide will show your next step.</p>}
      <div className="mt-3 flex flex-wrap gap-2">{['HELP', 'STATUS', 'SCAN', 'MAP', 'LOGS', 'REACTOR', 'COMMUNICATIONS', 'DECODE'].map((c) => <button key={c} className="btn !min-h-[38px] !px-3 font-mono !text-[14px]" onClick={() => submit(c)}>{c}</button>)}<button className="btn !min-h-[38px] !px-3 font-mono !text-[14px]" onClick={() => { setValue('ACCESS '); input.current?.focus() }}>ACCESS…</button></div>
      </div>
    </Dialog>
  )
}
