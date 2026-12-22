import { AnimatePresence, motion } from 'framer-motion'
import { Archive, Backpack, GraduationCap, Lock, Map as MapIcon, Menu, Network, Radio, Save, Target, Terminal, TriangleAlert, Volume2, VolumeX, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { DEDUCTIONS, EVIDENCE } from '@/data/evidence'
import { CASES, casesDone } from '@/data/cases'
import { ROOMS } from '@/data/rooms'
import { EVENT_BY_ID } from '@/game/events/eventDefs'
import { openThreads } from '@/game/evidence/board'
import { CHAPTERS, currentChapter, nextObjective } from '@/game/missions/missions'
import { hotspotState, visibleHotspots } from '@/game/systems/interactions'
import { BOND_TEXT, bond } from '@/game/narrative/memory'
import { useGuideTarget } from './Guide'
import { useTravel } from '@/hooks/useTravel'
import { audio } from '@/services/audio'
import { pickData, useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'
import { ROOM_IDS, type ScreenId, type Severity } from '@/types/game'

const SEV: Record<Severity, string> = { info: '#8ba3ac', good: '#20dccb', warn: '#e5a64d', danger: '#ef5350', signal: '#b39af0' }
export const TOOLS: { id: ScreenId; key: string; label: string; icon: typeof Archive }[] = [
  { id: 'archive', key: 'E', label: 'Evidence', icon: Archive },
  { id: 'board', key: 'B', label: 'Board', icon: Network },
  { id: 'terminal', key: 'T', label: 'Terminal', icon: Terminal },
  { id: 'decoder', key: 'D', label: 'Decoder', icon: Radio },
  { id: 'notes', key: 'F', label: 'Field notes', icon: GraduationCap },
  { id: 'inventory', key: 'I', label: 'Inventory', icon: Backpack },
  { id: 'map', key: 'M', label: 'Deck plan', icon: MapIcon },
  { id: 'missions', key: 'O', label: 'Objectives', icon: Target },
]
const clock = (t: number) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`

function Meter({ label, value, limit, warn = 35 }: { label: string; value: number; limit?: number; warn?: number }) {
  const low = value < warn, color = low ? (value < warn * 0.6 ? '#ef5350' : '#e5a64d') : '#20dccb'
  return (
    <div role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className="flex justify-between leading-tight"><span className="text-mute">{label}</span><span className="tabular-nums" style={{ color }}>{Math.round(value)}%</span></div>
      <div className="relative mt-1 h-[7px] bg-void/80">
        <div className="h-full transition-[width] duration-500" style={{ width: `${value}%`, background: `repeating-linear-gradient(90deg, ${color} 0 5px, transparent 5px 7px)` }} />
        {limit !== undefined && limit < 100 && <i className="absolute -top-[2px] h-[11px] w-[2px] bg-amber" style={{ left: `${limit}%` }} title={`Limit ${limit}%`} />}
      </div>
    </div>
  )
}
const Section = ({ title, children }: { title: string; children: ReactNode }) => <section className="mt-4 first:mt-0"><h3 className="h-sec mb-1.5">{title}</h3>{children}</section>

function MissionPanel() {
  const g = useGame(), d = pickData(g), ch = currentChapter(d)
  const { travel } = useTravel()
  const open = useUI((s) => s.open)
  const found = Object.keys(g.evidence.found).length, threads = openThreads(d).length
  return (
    <>
      <Section title={`Chapter ${ch.n}: ${ch.title}`}>
        <ul className="space-y-1.5">{ch.objectives.map((o) => { const done = g.missions.done.includes(o.id); return (
          <li key={o.id} className={`flex gap-2 leading-snug ${done ? 'text-mute line-through' : ''}`}><i className={`mt-[7px] h-[7px] w-[7px] shrink-0 rotate-45 ${done ? 'bg-plasma' : 'border border-signal'}`} />{o.text}</li>) })}</ul>
        <button className="mt-2 py-1 text-signal hover:underline" onClick={() => open('missions')}>Hints and all chapters</button>
      </Section>
      <Section title="Locations">
        <ul>{ROOM_IDS.map((id) => {
          const here = g.player.room === id, unlocked = g.player.unlocked.includes(id), seen = g.player.visited.includes(id)
          return (
            <li key={id}><button onClick={() => travel(id)} disabled={here} aria-current={here ? 'location' : undefined}
              className={`flex min-h-[34px] w-full items-center gap-1.5 px-1.5 text-left transition-colors ${here ? 'bg-signal/15 text-signal' : unlocked ? 'hover:bg-steel' : 'text-mute hover:bg-steel/60'}`}>
              <span className="w-9 shrink-0 font-mono text-[12.5px] text-mute">{ROOMS[id].sector}</span><span className="flex-1 truncate">{ROOMS[id].name}</span>
              {!unlocked ? <Lock size={14} aria-label="Locked" /> : !seen && !here ? <span className="text-[13px] text-amber">New</span> : null}
            </button></li>)
        })}</ul>
      </Section>
      <Section title="Investigation">
        <div className="grid grid-cols-3 gap-1.5">
          <button className="panel-flat p-2 text-left hover:bg-steel" onClick={() => open('notes')}><b className="block text-lg font-medium whitespace-nowrap tabular-nums">{casesDone(d)}<span className="text-mute">/{CASES.length}</span></b><span className="text-mute">cases</span></button>
          <button className="panel-flat p-2 text-left hover:bg-steel" onClick={() => open('archive')}><b className="block text-lg font-medium whitespace-nowrap tabular-nums">{found}<span className="text-mute">/{Object.keys(EVIDENCE).length}</span></b><span className="text-mute">evidence</span></button>
          <button className="panel-flat p-2 text-left hover:bg-steel" onClick={() => open('board')}><b className="block text-lg font-medium whitespace-nowrap tabular-nums">{g.evidence.deductions.length}<span className="text-mute">/{DEDUCTIONS.length}</span></b><span className="text-mute">links</span></button>
        </div>
        {threads > 0 && <p className="mt-2 text-violet">{threads === 1 ? 'Two pieces of evidence belong together.' : `${threads} pairs of evidence belong together.`} Try the board.</p>}
      </Section>
    </>
  )
}
function ShipPanel() {
  const g = useGame(), d = pickData(g), room = ROOMS[g.player.room]
  const { use } = useTravel()
  const target = useGuideTarget()
  const cap = g.ship.reactor === 'dormant' ? 14 : g.ship.reactor === 'auxiliary' ? 45 : 90
  return (
    <>
      <Section title="Ship systems">
        <div className="space-y-2.5"><Meter label="Power" value={g.ship.power} limit={cap} /><Meter label="Oxygen" value={g.ship.oxygen} /><Meter label="Hull integrity" value={g.ship.hull} warn={40} /><Meter label="Communications" value={g.ship.comms} /></div>
        <p className="mt-2 flex justify-between"><span className="text-mute">Reactor</span><span className={g.ship.reactor === 'online' ? 'text-signal' : 'text-amber'}>{{ dormant: 'Dormant', auxiliary: 'Auxiliary only', online: 'Online' }[g.ship.reactor]}</span></p>
        {Object.keys(g.events.resolved).length > 0 && <p className="mt-1 text-violet">{BOND_TEXT[bond(d)]}.</p>}
      </Section>
      <Section title={`In this room`}>
        <ul>{visibleHotspots(d, room.id).map((h) => { const s = hotspotState(d, room.id, h.id); return (
          <li key={h.id}><button onClick={() => use(h.id)} className={`flex min-h-[34px] w-full items-center gap-2.5 px-2 text-left transition-colors hover:bg-steel ${h.id === target ? 'bg-amber/15 text-amber' : s === 'done' ? 'text-mute' : ''}`}>
            <i className={`h-[8px] w-[8px] shrink-0 rotate-45 border ${s === 'new' ? 'border-signal bg-signal' : s === 'blocked' ? 'border-amber' : 'border-mute/60'}`} /><span className="flex-1 truncate">{h.label}</span><span className="text-[13px] text-mute">{s === 'blocked' ? 'Not ready' : h.verb}</span>
          </button></li>) })}</ul>
      </Section>
      <Section title="Event log">
        <ol className="space-y-1 font-mono text-[13px] leading-snug" aria-live="off">{g.events.log.slice(-7).reverse().map((l, i) => <li key={`${l.t}-${i}-${l.msg}`} className="flex gap-2" style={{ opacity: 1 - i * 0.09 }}><span className="text-mute">{clock(l.t)}</span><span style={{ color: SEV[l.sev] }}>{l.msg}</span></li>)}</ol>
      </Section>
    </>
  )
}

export function EventPanel() {
  const active = useGame((s) => s.events.active), g = useGame(), respond = useGame((s) => s.respond)
  const relaxed = useUI((s) => s.settings.relaxed), hidden = useUI((s) => !!s.overlay || s.cards.length > 0 || !!s.travel)
  if (!active || hidden) return null
  const def = EVENT_BY_ID[active.id], color = SEV[def.severity]
  return (
    <motion.section role="alertdialog" aria-label={def.title} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="panel absolute bottom-[92px] left-1/2 z-30 w-[min(600px,calc(100%-16px))] -translate-x-1/2 p-4 sm:p-5 lg:bottom-[84px]">
      <div className="flex items-center gap-2.5"><TriangleAlert size={20} color={color} /><h2 className="flex-1 text-xl font-semibold" style={{ color }}>{def.title}</h2><span className="font-mono tabular-nums" style={{ color }}>{relaxed ? 'No time limit' : `${Math.ceil(active.remaining)} s`}</span></div>
      {!relaxed && <div className="mt-2 h-[3px] bg-void"><div className="h-full transition-[width] duration-1000 ease-linear" style={{ width: `${(active.remaining / def.duration) * 100}%`, background: color }} /></div>}
      <p className="prose-game mt-3 !text-base">{def.text}</p>
      <div className="mt-3 grid gap-2">{def.choices.map((c) => { const no = c.requires?.(pickData(g)); return (
        <button key={c.id} className="btn !justify-between !text-left" disabled={!!no} onClick={() => respond(c.id)}><span>{c.label}</span><span className="shrink-0 text-[14px] text-amber">{no ?? c.cost}</span></button>) })}</div>
      {def.drain > 0 && !relaxed && <p className="mt-2 text-[14px] text-mute">Oxygen is dropping while you decide.</p>}
    </motion.section>
  )
}
export function Toasts() {
  const toasts = useUI((s) => s.toasts), hide = useUI((s) => s.cards.length > 0)
  return (
    <div className={`pointer-events-none absolute left-1/2 z-50 flex w-[min(440px,calc(100%-16px))] -translate-x-1/2 flex-col items-center gap-1.5 ${hide ? 'top-3' : 'top-[68px]'}`} role="status" aria-live="polite">
      <AnimatePresence>{toasts.map((t) => <motion.p key={t.id} layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-void/90 px-4 py-2 text-center" style={{ borderBottom: `2px solid ${SEV[t.sev]}` }}>{t.text}</motion.p>)}</AnimatePresence>
    </div>
  )
}

/** Tools appear when there is a reason to use them, so the first minutes stay simple. Shortcuts always work. */
function useTools() {
  const g = useGame(), guided = useUI((s) => s.settings.guided)
  if (!guided) return TOOLS
  const e = g.evidence.found
  const ready: Partial<Record<ScreenId, boolean>> = { archive: Object.keys(e).length > 0, board: g.evidence.deductions.length > 0 || openThreads(pickData(g)).length > 0, decoder: g.player.visited.includes('comms'), notes: casesDone(pickData(g)) > 0, inventory: Object.keys(g.inventory).length > 0 }
  return TOOLS.filter((t) => ready[t.id] !== false)
}

export function Hud() {
  const tools = useTools()
  const g = useGame(), d = pickData(g), room = ROOMS[g.player.room]
  const { open, saved, settings, setSetting, setSaved, toast } = useUI()
  const [drawer, setDrawer] = useState<'mission' | 'ship' | null>(null)
  const next = useMemo(() => nextObjective(d), [g.missions])
  const danger = g.events.active && EVENT_BY_ID[g.events.active.id].severity === 'danger'
  const alerts = [g.ship.reactor === 'dormant' && 'Emergency power', g.ship.oxygen < 35 && 'Low oxygen', g.ship.hull < 40 && 'Hull damage', g.events.active && EVENT_BY_ID[g.events.active.id].title].filter(Boolean) as string[]
  const save = () => { const ok = g.save(); setSaved(ok); audio.play(ok ? 'success' : 'error'); toast(ok ? 'Game saved' : 'This browser is blocking storage. Progress lasts until you close the tab.', ok ? 'good' : 'warn') }
  return (
    <>
      {danger && settings.motion && <div className="alarm-edge" />}
      <header className="absolute inset-x-0 top-0 z-30 flex h-14 items-center gap-3 bg-gradient-to-b from-void/95 to-void/50 px-3 lg:gap-6 lg:px-5">
        <h1 className="text-lg font-semibold whitespace-nowrap">The Last Signal</h1>
        <p className="hidden whitespace-nowrap text-mute md:block">Vessel K-7 <span className="text-ink">Eridu</span></p>
        <p className="hidden whitespace-nowrap text-mute md:block">Sector <span className="text-ink">{room.sector}</span></p>
        <p className="hidden min-w-0 flex-1 truncate text-mute xl:block">Chapter {g.missions.chapter} of {CHAPTERS.length}: <span className="text-ink">{currentChapter(d).title}</span></p>
        <div className="ml-auto flex min-w-0 items-center gap-2" role="status">{alerts.slice(0, 2).map((a, i) => <span key={a} className={`items-center gap-1.5 truncate px-2 py-0.5 text-[14px] ${i ? 'hidden xl:flex' : 'flex'} ${danger ? 'bg-danger/20 text-[#ff8f8c]' : 'bg-amber/15 text-amber'}`}><TriangleAlert size={14} className="shrink-0" />{a}</span>)}</div>
        <button className="grid h-11 w-9 place-items-center text-mute hover:text-ink" onClick={save} aria-label="Save game" title={saved === false ? 'Saving is blocked by this browser' : 'Save game (K)'}><Save size={18} color={saved === false ? '#e5a64d' : undefined} /></button>
        <button className="grid h-11 w-9 place-items-center text-mute hover:text-ink" onClick={() => setSetting('muted', !settings.muted)} aria-label={settings.muted ? 'Turn sound on' : 'Mute sound'}>{settings.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
        <button className="grid h-11 w-9 place-items-center text-mute hover:text-ink" onClick={() => open('pause')} aria-label="Pause menu" title="Pause (Esc)"><Menu size={20} /></button>
      </header>

      <aside aria-label="Missions" className={`panel absolute top-16 z-30 max-h-[calc(100%-148px)] w-[272px] overflow-y-auto p-4 transition-transform lg:left-3 lg:translate-x-0 ${drawer === 'mission' ? 'left-2' : 'left-0 -translate-x-full invisible lg:visible'}`}><button className="absolute top-2 right-3 p-2 lg:hidden" onClick={() => setDrawer(null)} aria-label="Close missions"><X size={18} /></button><MissionPanel /></aside>
      <aside aria-label="Ship" className={`panel absolute top-16 z-30 max-h-[calc(100%-148px)] w-[272px] overflow-y-auto p-4 transition-transform lg:right-3 lg:translate-x-0 ${drawer === 'ship' ? 'right-2' : 'right-0 translate-x-full invisible lg:visible'}`}><button className="absolute top-2 right-3 p-2 lg:hidden" onClick={() => setDrawer(null)} aria-label="Close ship systems"><X size={18} /></button><ShipPanel /></aside>

      <div className="absolute inset-x-2 top-[60px] z-20 flex justify-between lg:hidden">
        <button className="btn !min-h-[40px] !px-3" onClick={() => setDrawer('mission')}><Target size={16} />Mission</button>
        <button className="btn !min-h-[40px] !px-3" onClick={() => setDrawer('ship')}><span className="tabular-nums" style={{ color: g.ship.oxygen < 35 ? '#ef5350' : undefined }}>O₂ {Math.round(g.ship.oxygen)}%</span><span className="tabular-nums">P {Math.round(g.ship.power)}%</span></button>
      </div>

      <footer className="absolute inset-x-0 bottom-0 z-30 flex flex-col bg-gradient-to-t from-void via-void/90 to-void/40 lg:h-[72px] lg:flex-row lg:items-center lg:gap-6 lg:px-5">
        <div className="min-w-0 flex-1 px-3 py-1 lg:p-0"><p className="truncate text-lg leading-tight font-medium" style={{ color: room.accent }}>{room.name}</p>
          <p className="truncate text-mute">{next && !settings.guided ? <>Next: <span className="text-ink">{next.text}</span></> : room.description}</p></div>
        <nav aria-label="Tools" className="flex overflow-x-auto">{tools.map(({ id, key, label, icon: Icon }) => (
          <button key={id} onClick={() => open(id)} title={`${label} (${key})`} className="flex h-[52px] min-w-[50px] flex-1 flex-col items-center justify-center gap-0.5 px-1 text-mute transition-colors hover:bg-steel hover:text-signal lg:min-w-[78px]"><Icon size={19} /><span className="hidden text-[13px] leading-none sm:block">{label}</span><span className="sr-only sm:hidden">{label}</span></button>))}</nav>
      </footer>
      <EventPanel />
    </>
  )
}
