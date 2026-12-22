import { useMemo, useRef, useState } from 'react'
import { Dialog } from '@/components/common/Dialog'
import { DEDUCTIONS, EVIDENCE } from '@/data/evidence'
import { nextStep } from '@/game/missions/guide'
import { openThreads } from '@/game/evidence/board'
import { pickData, useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'
import { EVIDENCE_IDS, type EvidenceId } from '@/types/game'

const TINT: Record<string, string> = { 'Crew log': '#E5A64D', 'Audio recording': '#3BB4E8', 'Security footage': '#EF5350', 'Research document': '#D9E8EC', 'Alien artefact': '#B39AF0', 'System log': '#20DCCB', 'Biological sample': '#8FCB6B', 'Transmission fragment': '#8058D8' }

/** Default pin-up, arranged so that a string never passes behind a card it does not belong to. */
const GRID: EvidenceId[][] = [
  ['okoro-log', 'ship-clock', 'manifest', 'nair-journal', 'reyes-tape'],
  ['reyes-log', 'cradle-sample', 'dahl-footage', 'shard', 'antiphon'],
  ['yun-audio', 'fragment-1', 'okoro-tape', 'imprints', 'transmission'],
  ['fragment-2', 'fragment-3', 'audit-trail', 'schematic', 'varga-note'],
]
const HOME = Object.fromEntries(GRID.flatMap((row, r) => row.map((id, c) => [id, [11 + c * 19.5 + ((r * 5) % 4) - 1, 13 + r * 24.5 + ((c * 7) % 5) - 2]]))) as Record<EvidenceId, [number, number]>

export function Board() {
  const g = useGame(), { connect, place } = g
  const open = useUI((s) => s.open), pick = useUI((s) => s.setArchiveItem)
  const ids = EVIDENCE_IDS.filter((id) => g.evidence.found[id])
  const threads = openThreads(pickData(g))
  const [sel, setSel] = useState<EvidenceId | null>(null)
  const [msg, setMsg] = useState<{ text: string; good?: boolean }>({ text: 'Choose two pieces of evidence that explain each other.' })
  const step = useUI((s) => s.settings.guided) ? nextStep(pickData(g)) : null
  const pair = step?.pair ?? threads[0]?.pair, [shown, setShown] = useState(false)
  const glow = (id: EvidenceId) => (shown || !!step?.pair) && !!pair?.includes(id)
  const area = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: EvidenceId; x: number; y: number; moved: boolean } | null>(null)
  const pos = useMemo(() => {
    const out = {} as Record<EvidenceId, [number, number]>
    EVIDENCE_IDS.forEach((id) => { out[id] = g.evidence.layout[id] ?? HOME[id] })
    return out
  }, [g.evidence.layout])
  const choose = (id: EvidenceId) => {
    if (!sel) { setSel(id); setMsg({ text: `${EVIDENCE[id].name}. What does it explain?` }); return }
    if (sel === id) { setSel(null); setMsg({ text: 'Choose two pieces of evidence that explain each other.' }); return }
    const r = connect(sel, id)
    const def = DEDUCTIONS.find((x) => x.pair.includes(sel) && x.pair.includes(id))
    setSel(null)
    if (r === 'made') setShown(false)
    if (r === 'made' && def) setMsg({ text: `${def.title}. ${def.text}`, good: true })
    else if (r === 'known') setMsg({ text: 'You have already worked that one out.' })
    else if (r === 'related') setMsg({ text: 'These do belong together, but they do not prove anything new on their own.' })
    else {
      const hint = useGame.getState().evidence.misses % 3 === 0 && threads[0]
      setMsg({ text: hint ? `No connection. You keep coming back to "${EVIDENCE[hint.pair[0]].name}".` : 'No connection you can prove.' })
    }
  }
  const down = (e: React.PointerEvent, id: EvidenceId) => { drag.current = { id, x: e.clientX, y: e.clientY, moved: false }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }
  const move = (e: React.PointerEvent) => {
    const d = drag.current, box = area.current?.getBoundingClientRect()
    if (!d || !box) return
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return
    d.moved = true
    place(d.id, [Math.min(93, Math.max(7, ((e.clientX - box.left) / box.width) * 100)), Math.min(94, Math.max(6, ((e.clientY - box.top) / box.height) * 100))])
  }
  return (
    <Dialog title="Investigation board" width="max-w-[1320px]" sub={threads.length ? `${threads.length} ${threads.length === 1 ? 'deduction is' : 'deductions are'} waiting in what you already have` : ids.length < 2 ? 'Recover more evidence to begin' : 'Nothing more to connect for now'}>
      <div className="grid gap-4 lg:h-full lg:grid-cols-[minmax(0,1fr)_290px]">
        <div className="flex min-w-0 flex-col">
          <p role="status" className={`mb-2 min-h-[3.2em] font-prose ${msg.good ? 'text-violet' : 'text-ink'}`}>{msg.text}</p>
          <div className="min-h-[440px] flex-1 overflow-auto">
            <div ref={area} className="panel-flat relative h-full min-h-[440px] min-w-[760px]" style={{ backgroundImage: 'radial-gradient(rgb(139 163 172 / .16) 1px, transparent 1px)', backgroundSize: '26px 26px' }}>
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>{DEDUCTIONS.filter((x) => g.evidence.deductions.includes(x.id)).map((x) => { const [a, b] = x.pair.map((p) => pos[p]); return <path key={x.id} d={`M${a[0]} ${a[1]} Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + 2} ${b[0]} ${b[1]}`} fill="none" stroke="#b39af0" strokeWidth="2" vectorEffect="non-scaling-stroke" /> })}</svg>
              {ids.map((id) => (
                <button key={id} aria-pressed={sel === id} onPointerDown={(e) => down(e, id)} onPointerMove={move} onPointerCancel={() => { drag.current = null }}
                  onClick={() => { const was = drag.current?.moved; drag.current = null; if (!was) choose(id) }}
                  onDoubleClick={() => { pick(id); open('archive', 'board') }}
                  className={`absolute w-[136px] -translate-x-1/2 -translate-y-1/2 touch-none bg-deep p-2 pl-3 text-left leading-tight shadow-lg shadow-black/50 transition-shadow ${sel === id ? 'z-10 ring-2 ring-signal' : glow(id) ? 'z-10 ring-2 ring-amber' : 'ring-1 ring-mute/25 hover:ring-signal/70'}`}
                  style={{ left: `${pos[id][0]}%`, top: `${pos[id][1]}%`, borderLeft: `3px solid ${TINT[EVIDENCE[id].category]}` }}>
                  <span className="block text-[13px]" style={{ color: TINT[EVIDENCE[id].category] }}>{EVIDENCE[id].category.replace('Transmission fragment', 'Transmission')}</span><span className="text-[14.5px] font-medium">{EVIDENCE[id].name}</span>
                </button>))}
            </div>
          </div>
          {pair && !step?.pair && !shown && <button className="btn mt-2 self-start" onClick={() => setShown(true)}>Show me a pair</button>}{(shown || step?.pair) && <p className="mt-2 font-prose text-amber">Click the two cards with an amber edge, one after the other.</p>}
          <p className="mt-2 text-[14px] text-mute">Click two cards to connect them. Drag to rearrange. Double-click to read one again.</p>
        </div>
        <section className="min-w-0 lg:overflow-y-auto"><h3 className="h-sec mb-2">Deductions</h3>
          <ul className="space-y-2">{DEDUCTIONS.map((x) => { const on = g.evidence.deductions.includes(x.id); return <li key={x.id} className={`panel-flat p-3 ${on ? '!border-unknown/60' : ''}`}>{on ? <><b className="font-medium text-violet">{x.title}</b><p className="mt-1 font-prose text-[15px] leading-snug select-text">{x.text}</p><p className="mt-1.5 text-[14px] text-amber">{x.enables}</p></> : <span className="text-mute">Unsolved. {x.pair.filter((p) => g.evidence.found[p]).length} of 2 pieces found.</span>}</li> })}</ul>
        </section>
      </div>
    </Dialog>
  )
}
