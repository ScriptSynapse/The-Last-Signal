import { useEffect, useRef, useState } from 'react'
import { Dialog } from '@/components/common/Dialog'
import { Glyph } from '@/components/common/Glyph'
import { Transcript } from '@/components/common/Transcript'
import { EVIDENCE } from '@/data/evidence'
import { ECHO_AFTER_GAP, FINAL_LINE, SIGNAL, lockNeeded, lockStrength, waveAt } from '@/game/puzzles/signal'
import { decoderBlocker } from '@/game/systems/decoder'
import { audio } from '@/services/audio'
import { pickData, useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'
import { FRAGMENT_IDS, type FragmentId, type Tuning } from '@/types/game'

function Scope({ id, tuning, locked }: { id: FragmentId; tuning: Tuning; locked: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), live = useRef({ id, tuning, locked })
  live.current = { id, tuning, locked }
  const motion = useUI((s) => s.settings.motion)
  useEffect(() => {
    const c = ref.current, g = c?.getContext('2d')
    if (!c || !g) return
    let raf = 0
    const draw = (now: number) => {
      const { id, tuning, locked } = live.current, k = devicePixelRatio || 1
      const w = (c.width = c.clientWidth * k), h = (c.height = c.clientHeight * k), split = h * 0.7, mid = split / 2, t = motion ? now / 900 : 0
      const strength = lockStrength(id, tuning)
      g.fillStyle = '#010507'; g.fillRect(0, 0, w, h)
      g.strokeStyle = 'rgba(43,74,87,.45)'; g.lineWidth = 1
      for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo((w * i) / 12, 0); g.lineTo((w * i) / 12, split); g.stroke() } for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, (split * i) / 6); g.lineTo(w, (split * i) / 6); g.stroke() }
      const wave = (tu: Tuning, color: string, width: number, noise: number) => { g.strokeStyle = color; g.lineWidth = width * k; g.beginPath(); for (let x = 0; x <= w; x += 2 * k) { const y = mid - waveAt(tu, x / w, t) * mid * 0.86 + (motion ? (Math.random() - 0.5) * noise * mid : 0); if (x === 0) g.moveTo(x, y); else g.lineTo(x, y) } g.stroke() }
      wave(SIGNAL[id].target, 'rgba(128,88,216,.95)', 5, 0); wave(tuning, locked ? '#d9fffb' : '#20DCCB', 2, locked ? 0 : (1 - strength) * 0.22)
      // spectrum: target peaks behind, yours in front
      const bars = 72, bw = w / bars
      for (let i = 0; i < bars; i++) { const f = (i / bars) * 100, p = (tu: Tuning) => (Math.exp(-(((f - tu.freq * 0.5) / 3.2) ** 2)) + 0.42 * Math.exp(-(((f - tu.freq) / 3.2) ** 2))) * (0.25 + tu.gain / 130) + 0.03 * Math.abs(Math.sin(i * 7.7 + t * 5)); const H = h - split - 6 * k; g.fillStyle = 'rgba(128,88,216,.6)'; g.fillRect(i * bw, h - p(SIGNAL[id].target) * H, bw - 1, H); g.fillStyle = 'rgba(32,220,203,.75)'; g.fillRect(i * bw + bw * 0.25, h - p(tuning) * H, bw * 0.45, H) }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [motion])
  return <canvas ref={ref} className="block h-[230px] w-full sm:h-[270px]" role="img" aria-label={`Signal match ${Math.round(lockStrength(id, tuning) * 100)} percent`} />
}
/** Which way to move one dial, in plain words. */
function steer(id: FragmentId, t: Tuning, k: keyof Tuning): { text: string; ok: boolean } {
  let gap = SIGNAL[id].target[k] - t[k]
  if (k === 'phase' && Math.abs(gap) > 50) gap -= Math.sign(gap) * 100
  return Math.abs(gap) <= 2 ? { text: 'Good, leave it', ok: true } : { text: `${gap > 0 ? 'Move right' : 'Move left'}${Math.abs(gap) > 15 ? '' : ', just a little'}`, ok: false }
}
const DIALS: [keyof Tuning, string][] = [['freq', 'Frequency'], ['phase', 'Phase'], ['gain', 'Gain']]

export function Decoder() {
  const guided = useUI((s) => s.settings.guided)
  const g = useGame(), { lock, answer } = g, block = decoderBlocker(pickData(g)), have = FRAGMENT_IDS.filter((id) => g.evidence.found[id])
  const [id, setId] = useState<FragmentId>(have.find((x) => !g.puzzles.signal[x].solved) ?? have[0] ?? 'fragment-1')
  const f = g.puzzles.signal[id]
  const [tune, setTune] = useState<Tuning>({ freq: f.freq, phase: f.phase, gain: f.gain })
  const [note, setNote] = useState('')
  useEffect(() => { setTune({ freq: f.freq, phase: f.phase, gain: f.gain }) }, [id, f.freq, f.phase, f.gain])
  useEffect(() => { audio.loop('signal', block ? 0 : 0.4); return () => audio.loop('signal', 0) }, [!block])
  const need = lockNeeded(g.player.resonance)
  const s = lockStrength(id, tune), solved = FRAGMENT_IDS.filter((x) => g.puzzles.signal[x].solved).length
  if (g.puzzles.decoded) return (
    <Dialog title="Transmission decoded" sub="Source: aboard this vessel. Speaker: you." width="max-w-3xl" fill={false}>
      <div className="scan relative mb-5 bg-[#010507] p-6"><div className="mb-5 flex gap-2">{FRAGMENT_IDS.map((x) => <Glyph key={x} bits={SIGNAL[x].options[SIGNAL[x].answer]} size={38} color="#b39af0" />)}</div><Transcript text={EVIDENCE.transmission.body} /></div>
      <p className="prose-game text-mute">{EVIDENCE.transmission.significance} In the terminal, tell the door your name.</p>
    </Dialog>)
  return (
    <Dialog title="Signal decoder" sub={`${solved} of 3 fragments decoded`}>
      {block ? <div className="grid h-full min-h-[240px] place-items-center"><p className="max-w-md text-center font-prose text-lg text-amber">{block}</p></div> : (
        <div className="mx-auto max-w-4xl">
          <div className="mb-3 grid grid-cols-3 gap-2" role="tablist" aria-label="Fragments">{FRAGMENT_IDS.map((x, i) => { const p = g.puzzles.signal[x], got = !!g.evidence.found[x]; return <button key={x} role="tab" aria-selected={x === id} disabled={!got} onClick={() => { setId(x); setNote('') }} className={`btn flex-col !gap-0 ${x === id ? '!bg-plasma/50' : ''}`}><span>Fragment {i + 1}</span><span className="text-[13px] text-mute">{!got ? 'Not found' : p.solved ? 'Decoded' : p.aligned ? 'Carrier locked' : 'Out of tune'}</span></button> })}</div>
          <Scope id={id} tuning={tune} locked={f.aligned} />
          <div className="mt-2 flex items-center gap-3"><span className="text-mute">Match</span><div className="relative h-2 flex-1 bg-void"><div className="h-full" style={{ width: `${s * 100}%`, background: s >= need ? '#20dccb' : '#8058d8' }} /><i className="absolute -top-1 h-4 w-[2px] bg-amber" style={{ left: `${need * 100}%` }} /></div><span className="w-12 text-right tabular-nums">{Math.round(s * 100)}%</span></div>
          {!f.aligned && !f.solved && <div className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-3">{DIALS.map(([k, label], i) => <label key={k} className="block"><span className="flex justify-between"><span>{label}</span><span className="tabular-nums text-signal">{tune[k]}</span></span><input type="range" min={0} max={100} value={tune[k]} data-autofocus={i === 0 || undefined} onChange={(e) => setTune({ ...tune, [k]: +e.target.value })} />{guided && (() => { const s = steer(id, tune, k); return <span className={`block text-[14px] ${s.ok ? 'text-signal' : 'text-amber'}`}>{s.text}</span> })()}</label>)}
            <div className="flex flex-wrap items-center gap-4 sm:col-span-3"><button className="btn btn-main" onClick={() => setNote(lock(id, tune) ? 'Carrier locked. Now finish the pattern.' : 'Too much drift. Bring your cyan wave onto the violet one.')}>Lock carrier</button><p role="status" className="font-prose text-mute">{note || (need < 0.93 ? 'Move your cyan wave onto the violet one. It seems to lean toward you.' : need > 0.93 ? 'Move your cyan wave onto the violet one. It keeps pulling away, so be exact.' : 'Move your cyan wave until it covers the violet one.')}</p></div></div>}
          {f.aligned && !f.solved && <div className="mt-5"><p className="font-prose">Which figure is missing? <span className="text-violet">{SIGNAL[id].rule}</span></p>
            <div className="my-4 flex flex-wrap items-center gap-2">{SIGNAL[id].sequence.map((b, i) => <Glyph key={i} bits={b} />)}<Glyph bits={null} />{ECHO_AFTER_GAP[id] && <Glyph bits={ECHO_AFTER_GAP[id]!} />}</div>
            <div className="flex flex-wrap gap-3">{SIGNAL[id].options.map((b, i) => <button key={b} className="p-1 ring-1 ring-mute/30 hover:ring-2 hover:ring-signal" aria-label={`Option ${i + 1}`} onClick={() => { const ok = answer(id, i); setNote(ok ? '' : 'That figure broke the pattern, and the carrier slipped.'); if (ok) { const nx = FRAGMENT_IDS.find((x) => x !== id && g.evidence.found[x] && !g.puzzles.signal[x].solved); if (nx) setTimeout(() => setId(nx), 1500) } }}><Glyph bits={b} size={64} /></button>)}</div></div>}
          <div className="mt-6 space-y-1.5 font-prose text-lg" aria-live="polite">{FRAGMENT_IDS.map((x) => <p key={x} className={g.puzzles.signal[x].solved ? 'text-ink' : 'font-mono text-base break-all text-mute/50'}>{g.puzzles.signal[x].solved ? SIGNAL[x].line : '▒'.repeat(SIGNAL[x].line.length)}</p>)}<p className="font-mono text-base break-all text-mute/50">{'▒'.repeat(FINAL_LINE.length)}</p></div>
        </div>)}
    </Dialog>
  )
}
