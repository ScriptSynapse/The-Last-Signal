/* Smaller overlays: inventory, objectives, deck plan, pause, settings, final decision. */
import { Lock } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Dialog } from '@/components/common/Dialog'
import { ITEMS } from '@/data/items'
import { ROOMS } from '@/data/rooms'
import { ECHOES, echoesHeard } from '@/data/echoes'
import { memories } from '@/game/narrative/memory'
import { ENDINGS, endingAvailable } from '@/game/endings/endings'
import { CHAPTERS } from '@/game/missions/missions'
import { lockReason, route } from '@/game/systems/navigation'
import { useTravel } from '@/hooks/useTravel'
import { pickData, useGame } from '@/store/gameStore'
import { useUI, type Graphics, type Settings as S } from '@/store/uiStore'
import { ENDING_IDS, ITEM_IDS, ROOM_IDS, type EndingId, type RoomId } from '@/types/game'

export function Inventory() {
  const inv = useGame((s) => s.inventory), use = useGame((s) => s.use), ids = ITEM_IDS.filter((i) => inv[i])
  return (
    <Dialog title="Inventory" width="max-w-3xl" fill={false}>
      {!ids.length ? <p className="py-10 text-center text-mute">Your hands are empty. They look new.</p> : <ul className="grid gap-3 sm:grid-cols-2">{ids.map((i) => <li key={i} className="panel-flat flex flex-col p-4"><h3 className="text-lg font-medium">{ITEMS[i].name}{inv[i]! > 1 && <span className="text-mute"> × {inv[i]}</span>}</h3><p className="mt-1 font-prose">{ITEMS[i].description}</p><p className="mt-2 font-prose text-amber">{ITEMS[i].use}</p>{ITEMS[i].usable && <button className="btn mt-3 self-start" onClick={() => use(i)}>Use</button>}</li>)}</ul>}
    </Dialog>
  )
}
export function Missions() {
  const g = useGame(), m = g.missions, f = g.player.flags, echoes = echoesHeard(pickData(g)), [hint, setHint] = useState<string | null>(null)
  return (
    <Dialog title="Mission objectives" width="max-w-4xl">
      <ol className="space-y-5">{CHAPTERS.map((c) => { const locked = c.n > m.chapter; return (
        <li key={c.n} className={locked ? 'text-mute' : ''}><h3 className="text-xl font-medium">Chapter {c.n}: {locked ? 'not reached' : c.title}{c.n < m.chapter && <span className="ml-3 text-base text-signal">Complete</span>}</h3>
          {!locked && <><p className="font-prose text-mute">{c.brief}</p><ul className="mt-2 space-y-1">{c.objectives.map((o) => { const done = m.done.includes(o.id); return (
            <li key={o.id} className="panel-flat px-3 py-2"><div className="flex items-center gap-3"><i className={`h-2 w-2 shrink-0 rotate-45 ${done ? 'bg-signal' : 'border border-amber'}`} /><span className={`flex-1 ${done ? 'text-mute' : ''}`}>{o.text}</span>{!done && <button className="px-2 py-1 text-signal hover:underline" aria-expanded={hint === o.id} onClick={() => setHint(hint === o.id ? null : o.id)}>{hint === o.id ? 'Hide hint' : 'Hint'}</button>}</div>{hint === o.id && !done && <p className="mt-1 pl-5 font-prose text-amber select-text">{o.hint}</p>}</li>) })}</ul></>}
        </li>) })}</ol>
      <h3 className="mt-7 text-xl font-medium">Side files</h3><p className="font-prose text-mute">Not required. Each one changes something later.</p>
      <ul className="mt-2 grid gap-1 pb-2">{([['Find out who copied the scans', 'Bridge: the audit console.', !!f['audit-solved']], ["Decipher Varga's notebook", 'Laboratory: the locked notebook.', !!f['cipher-solved']], ['Take away the lattice’s permissions', 'Communications: the permission table.', !!f['access-solved']], [`Speak with every echo (${echoes} of ${ECHOES.length})`, 'One person in each room, once the ship is ready to show them.', echoes === ECHOES.length]] as [string, string, boolean][]).map(([t, where, done]) => <li key={t} className="panel-flat flex flex-wrap items-center gap-x-3 px-3 py-2"><i className={`h-2 w-2 shrink-0 rotate-45 ${done ? 'bg-violet' : 'border border-violet'}`} /><span className={done ? 'text-mute' : ''}>{t}</span><span className="text-mute sm:ml-auto">{done ? 'Done' : where}</span></li>)}</ul>
    </Dialog>
  )
}
export function DeckPlan() {
  const g = useGame(), d = pickData(g), { travel } = useTravel(), [sel, setSel] = useState<RoomId>(g.player.room)
  const links = ROOM_IDS.flatMap((a) => ROOMS[a].exits.filter((x) => a < x.to).map((x) => [a, x.to] as const))
  const reason = lockReason(d, sel), here = sel === g.player.room, r = ROOMS[sel]
  return (
    <Dialog title="Deck plan" width="max-w-5xl" fill={false}>
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="panel-flat relative h-[440px] md:h-[560px]">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d="M50 2C98 6 104 50 72 98 60 84 40 84 28 98-4 50 2 6 50 2Z" fill="#10212b" fillOpacity=".55" stroke="#2b4a57" vectorEffect="non-scaling-stroke" />{links.map(([a, b]) => { const open = g.player.unlocked.includes(a) && g.player.unlocked.includes(b); return <line key={a + b} x1={ROOMS[a].map[0]} y1={ROOMS[a].map[1]} x2={ROOMS[b].map[0]} y2={ROOMS[b].map[1]} stroke={open ? '#20dccb' : '#6b7f87'} strokeOpacity={open ? 0.7 : 0.4} strokeWidth="2" strokeDasharray={open ? undefined : '5 5'} vectorEffect="non-scaling-stroke" /> })}</svg>
          {ROOM_IDS.map((id) => { const lock = !g.player.unlocked.includes(id), at = id === g.player.room; return <button key={id} onClick={() => setSel(id)} aria-pressed={sel === id} className={`absolute w-[27%] max-w-[160px] -translate-x-1/2 -translate-y-1/2 bg-void px-1.5 py-2 text-center leading-tight ring-1 ${sel === id ? 'ring-2 ring-signal' : 'ring-mute/40 hover:ring-signal/70'}`} style={{ left: `${ROOMS[id].map[0]}%`, top: `${ROOMS[id].map[1]}%` }}><span className="block font-mono text-[13px]" style={{ color: ROOMS[id].accent }}>{ROOMS[id].sector}</span><span className="text-[14.5px]">{ROOMS[id].name}</span>{at && <span className="block text-[13px] text-signal">You are here</span>}{lock && <Lock size={13} className="mx-auto mt-1 text-amber" aria-label="Locked" />}</button> })}
        </div>
        <div><h3 className="text-xl font-medium" style={{ color: r.accent }}>{r.name}</h3><p className="mt-1 font-prose">{g.player.visited.includes(sel) || !reason ? r.description : 'No one has logged what is in here.'}</p>{reason && <p className="mt-3 text-amber">{reason}</p>}
          {!here && <button className="btn btn-main mt-4 w-full" disabled={!!reason || !route(d, sel)} onClick={() => travel(sel)}>Go to {r.name}</button>}</div>
      </div>
    </Dialog>
  )
}
export function Pause() {
  const { open, close, goto, toast } = useUI(), save = useGame((s) => s.save), newGame = useGame((s) => s.newGame), [ask, setAsk] = useState(false)
  return (
    <Dialog title="Paused" width="max-w-md" fill={false}>
      {ask ? <div><p className="font-prose text-lg">Reset all progress and start again from the cradle? Your current save will be replaced.</p><div className="mt-5 flex gap-3"><button className="btn btn-danger flex-1" onClick={() => { newGame(); goto('intro') }}>Reset and start over</button><button className="btn flex-1" data-autofocus onClick={() => setAsk(false)}>Keep playing</button></div></div>
        : <div className="grid gap-2.5"><button className="btn btn-main" data-autofocus onClick={close}>Resume</button><button className="btn" onClick={() => toast(save() ? 'Game saved' : 'This browser is blocking storage', 'good')}>Save game</button><button className="btn" onClick={() => open('settings', 'pause')}>Settings</button><button className="btn" onClick={() => { save(); goto('menu') }}>Save and quit to menu</button><button className="btn btn-danger" onClick={() => setAsk(true)}>Reset progress</button>
          <dl className="mt-3 grid grid-cols-[auto_1fr_auto_1fr] gap-x-3 gap-y-1 text-mute">{[['E', 'Evidence'], ['B', 'Board'], ['T', 'Terminal'], ['D', 'Decoder'], ['I', 'Inventory'], ['M', 'Deck plan'], ['O', 'Objectives'], ['K', 'Save'], ['1–6', 'Go to room'], ['Esc', 'Close or pause']].map(([k, v]) => <div key={k} className="contents"><dt className="font-mono text-signal">{k}</dt><dd>{v}</dd></div>)}</dl></div>}
    </Dialog>
  )
}
const Toggle = ({ label, note, on, set }: { label: string; note?: string; on: boolean; set: (v: boolean) => void }) => <button role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)} className="flex w-full items-center gap-4 py-2 text-left"><span className="flex-1">{label}{note && <span className="block text-[14px] text-mute">{note}</span>}</span><span className={`relative h-6 w-12 shrink-0 ring-1 ${on ? 'bg-plasma ring-signal' : 'bg-void ring-mute/50'}`}><i className={`absolute top-1 h-4 w-5 transition-[left] ${on ? 'left-6 bg-signal' : 'left-1 bg-mute'}`} /></span></button>
const Group = ({ title, children }: { title: string; children: ReactNode }) => <section className="mb-5"><h3 className="h-sec mb-1">{title}</h3>{children}</section>
export function Settings({ onClose }: { onClose?: () => void }) {
  const { settings: s, setSetting: set, webgl } = useUI()
  const vol = (k: 'master' | 'effects' | 'ambience', label: string) => <label className="grid grid-cols-[110px_minmax(0,1fr)_44px] items-center gap-3">{label}<input type="range" min={0} max={100} value={Math.round(s[k] * 100)} onChange={(e) => set(k, +e.target.value / 100)} /><span className="text-right tabular-nums">{Math.round(s[k] * 100)}%</span></label>
  return (
    <Dialog title="Settings" width="max-w-xl" fill={false} onClose={onClose}>
      <Group title="Sound">{vol('master', 'Master')}{vol('effects', 'Effects')}{vol('ambience', 'Ambience')}<Toggle label="Mute everything" on={s.muted} set={(v) => set('muted', v)} /><Toggle label="Spoken recordings" note="Uses your browser's built-in voice where it has one. The transcript always shows." on={s.voice} set={(v) => set('voice', v)} /></Group>
      <Group title="Picture"><div className="my-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="3D quality">{(['high', 'low', 'off'] as Graphics[]).map((q) => <button key={q} role="radio" aria-checked={s.graphics === q} onClick={() => set('graphics', q as S['graphics'])} className={`btn ${s.graphics === q ? '!bg-plasma/70' : ''}`}>{{ high: 'High', low: 'Low', off: '3D off' }[q]}</button>)}</div><p className="text-[14px] text-mute">{webgl ? 'Low removes bloom and lowers resolution. With 3D off, every room is still fully playable from the lists.' : 'This browser cannot show 3D right now, so the game is running from the lists.'}</p><Toggle label="Motion effects" note="Camera movement, screen shake, flicker and glitches." on={s.motion} set={(v) => set('motion', v)} /></Group>
      <Group title="Difficulty"><Toggle label="No time limits" note="Emergencies wait for you, and oxygen does not drain during them." on={s.relaxed} set={(v) => set('relaxed', v)} /></Group>
    </Dialog>
  )
}
const EDGE: Record<EndingId, string> = { transmission: '#20dccb', termination: '#ef5350', contact: '#b39af0' }
export function Decision() {
  const g = useGame(), d = pickData(g), [ask, setAsk] = useState<EndingId | null>(null), close = useUI((s) => s.close)
  return (
    <Dialog title="It is waiting for you to say something" sub="Everything on this ship has led to this choice." width="max-w-5xl" fill={false}>
      {memories(d).length > 0 && <p className="mb-4 font-prose text-violet">It remembers. {memories(d).slice(-2).join(' ')}</p>}
      <div className="grid gap-4 md:grid-cols-3">{ENDING_IDS.map((id) => { const e = ENDINGS[id], ok = endingAvailable(d, id); return (
        <section key={id} className="panel-flat flex flex-col p-4" style={{ borderTop: `3px solid ${EDGE[id]}` }}><h3 className="text-2xl font-semibold" style={{ color: EDGE[id] }}>{e.act}</h3><p className="mt-2 flex-1 font-prose">{e.pitch}</p>
          <ul className="my-4 space-y-1 text-[14.5px]">{e.requirements(d).map((r) => <li key={r.text} className={r.met ? 'text-mute' : 'text-amber'}>{r.met ? '✓' : '✗'} {r.text}</li>)}</ul>
          {ask === id ? <div className="grid gap-2"><p>There is no way back from this one.</p><button className="btn btn-main" onClick={() => g.decide(id)}>Do it</button><button className="btn" onClick={() => setAsk(null)}>Not yet</button></div> : <button className="btn" disabled={!ok} onClick={() => setAsk(id)}>{ok ? 'Choose this' : 'Not possible yet'}</button>}</section>) })}</div>
      <button className="btn mt-4" onClick={close}>Step back</button>
    </Dialog>
  )
}
