import { Dialog } from '@/components/common/Dialog'
import { COLS, INLET, OUTLETS, ROWS, flow } from '@/game/puzzles/conduits'
import { useGame } from '@/store/gameStore'

const ARMS: [number, string][] = [[1, 'M50 50V0'], [2, 'M50 50H100'], [4, 'M50 50V100'], [8, 'M50 50H0']]
const NAMES: [number, string][] = [[1, 'up'], [2, 'right'], [4, 'down'], [8, 'left']]
export function Conduits() {
  const tiles = useGame((s) => s.puzzles.conduits), solvedFlag = useGame((s) => s.puzzles.conduitsSolved), turn = useGame((s) => s.rotateConduit), fix = useGame((s) => s.fixConduit)
  const { live, outlets } = flow(tiles)
  return (
    <Dialog title="Conduit lattice" width="max-w-3xl" fill={false} sub={solvedFlag ? 'Auxiliary power restored. You can close this.' : 'Turn the tiles so the inlet on the left feeds both outlets on the right.'}>
      <div className="mx-auto grid max-w-[620px] grid-cols-[34px_minmax(0,1fr)_34px] gap-2">
        <div className="grid" style={{ gridTemplateRows: `repeat(${ROWS},1fr)` }}>{Array.from({ length: ROWS }, (_, r) => <span key={r} className="flex items-center">{r === INLET.row && <i className="h-4 w-full bg-amber" title="Inlet" />}</span>)}</div>
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${COLS},1fr)` }}>{tiles.map((m, i) => (
          <button key={i} data-autofocus={i === 0 || undefined} disabled={solvedFlag} onClick={() => turn(i)} className="aspect-square bg-[#02080b] ring-1 ring-mute/20 hover:ring-signal disabled:opacity-100"
            aria-label={`Row ${Math.floor(i / COLS) + 1}, column ${(i % COLS) + 1}: open ${NAMES.filter(([b]) => m & b).map(([, n]) => n).join(' and ')}${live.has(i) ? ', powered' : ''}. Press to turn.`}>
            <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>{ARMS.filter(([b]) => m & b).map(([b, d]) => <g key={b} fill="none"><path d={d} stroke={live.has(i) ? '#8a5a1c' : '#22363f'} strokeWidth="26" /><path d={d} stroke={live.has(i) ? '#ffd08a' : '#3a5561'} strokeWidth="9" /></g>)}<circle cx="50" cy="50" r="16" fill={live.has(i) ? '#ffd08a' : '#3a5561'} /></svg>
          </button>))}</div>
        <div className="grid" style={{ gridTemplateRows: `repeat(${ROWS},1fr)` }}>{Array.from({ length: ROWS }, (_, r) => { const k = OUTLETS.findIndex((o) => o.row === r); return <span key={r} className="flex items-center">{k >= 0 && <i className="h-4 w-full" title="Outlet" style={{ background: outlets[k] ? '#20dccb' : '#3a5561' }} />}</span> })}</div>
      </div>
      <p className="mt-4 text-center" role="status">{outlets.filter(Boolean).length} of 2 outlets powered</p>
      {!solvedFlag && <div className="mt-3 flex flex-wrap items-center justify-center gap-4"><p className="max-w-sm font-prose text-mute">Click a tile to turn it. Pipes that carry power glow amber. Start at the left and follow the glow.</p><button className="btn" onClick={fix}>Fix one tile for me</button></div>}
    </Dialog>
  )
}
