import { useEffect, useState } from 'react'
import { CASES, caseSolved, casesDone } from '@/data/cases'
import { ROOMS } from '@/data/rooms'
import { MAX_SCORE, SCORING, caseScore, checksRight, rank, totalScore } from '@/game/systems/training'
import { WORKSHOP_KEY, loadGame } from '@/services/save'
import { pickData, startAutosave, useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function Join() {
  const [team, setTeam] = useState(''), [saved] = useState(() => loadGame(WORKSHOP_KEY)), { load, newWorkshop } = useGame(), goto = useUI((s) => s.goto)
  const old = saved.status === 'ok' && saved.data.training.workshop ? saved.data : null
  return (
    <main className="absolute inset-0 grid place-items-center overflow-y-auto bg-void/60 p-3"><div className="panel w-full max-w-2xl p-6 sm:p-8">
      <h1 className="text-4xl font-semibold">Workshop</h1>
      <p className="mt-3 font-prose text-lg">Six people vanished from this ship, and it began with a security mistake. Solve six short cases and learn six real security skills. Every case teaches you what you need first, so no experience is needed.</p>
      <form className="mt-6" onSubmit={(e) => { e.preventDefault(); newWorkshop(team) }}><label>Team name<input data-autofocus autoFocus value={team} maxLength={24} autoComplete="off" onChange={(e) => setTeam(e.target.value)} className="mt-1 block h-12 w-full bg-void px-3 text-lg ring-1 ring-mute/40 outline-none focus:ring-2 focus:ring-signal" /></label>
        <div className="mt-4 flex flex-wrap gap-3"><button className="btn btn-main" disabled={!team.trim()}>Start</button>{old && <button type="button" className="btn" onClick={() => load(old)}>Continue as {old.training.team}</button>}<button type="button" className="btn" onClick={() => goto('menu')}>Back</button></div></form>
      <p className="mt-6 font-prose text-mute">Hints are free, and you cannot fail. Each case is worth up to {SCORING.solve + SCORING.check} points.</p>
    </div></main>
  )
}
export function Workshop() {
  const g = useGame(), d = pickData(g), { overlay, open, goto } = useUI()
  const [quit, setQuit] = useState(false)
  const joined = g.training.workshop, finished = joined && CASES.every((c) => caseSolved(d, c.id) && g.training.cases[c.id].check !== null)
  useEffect(() => startAutosave(), [])
  useEffect(() => { if (!joined || finished) return; const id = setInterval(() => useGame.getState().tick(1), 1000); return () => clearInterval(id) }, [joined, finished])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && useUI.getState().overlay) useUI.getState().close() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  if (!joined) return <Join />
  const next = CASES.find((c) => !caseSolved(d, c.id) || g.training.cases[c.id].check === null)?.id
  const score = totalScore(d)
  return (
    <main className="absolute inset-0 overflow-y-auto bg-void/70 p-3 sm:p-6" aria-hidden={!!overlay || undefined}><div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end gap-x-8 gap-y-2"><h1 className="mr-auto text-4xl font-semibold break-words">{g.training.team}</h1>
        {[['Score', String(score)], ['Cases', `${casesDone(d)} of ${CASES.length}`], ['Time', clock(g.player.seconds)]].map(([k, v]) => <p key={k} className="text-mute">{k}<b className="ml-2 text-2xl font-medium tabular-nums text-ink">{v}</b></p>)}</header>
      {finished ? <section className="panel mt-5 p-5 sm:p-6"><h2 className="text-3xl font-semibold text-signal">{rank(score)}</h2><p className="mt-1 font-prose text-lg">All six cases closed with {score} of {MAX_SCORE} points, and {checksRight(d)} of 6 quick checks right.</p></section>
        : <p className="mt-4 max-w-3xl font-prose text-lg">Start with case 1. Each case has three parts: learn the idea, solve the puzzle, then answer one question. Playing as a team? Read it aloud and decide together.</p>}
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{CASES.map((c) => { const done = caseSolved(d, c.id), waiting = done && g.training.cases[c.id].check === null; return (
        <li key={c.id}><button onClick={() => open(c.id)} className="panel flex h-full min-h-[172px] w-full flex-col p-5 text-left hover:!bg-steel" style={{ borderTop: `3px solid ${c.id === next ? '#e5a64d' : ROOMS[c.room].accent}` }}>
          <span className="flex w-full justify-between text-mute"><span>Case {c.n}</span>{done && <span className={waiting ? 'text-amber' : 'text-signal'}>{waiting ? 'Quick check left' : `${caseScore(d, c.id)} points`}</span>}</span><b className="mt-1 text-xl leading-tight font-medium">{c.title}</b><span className="mt-1 text-mute">{c.topic}</span><span className={`mt-auto pt-3 ${c.id === next ? 'text-amber' : 'text-signal'}`}>{c.id === next ? (c.n === 1 && !done ? 'Start here' : waiting ? 'Answer the question' : 'Do this one next') : done ? 'Open again' : 'Open case'}</span></button></li>) })}</ul>
      <footer className="mt-5 flex flex-wrap gap-3 pb-6"><button className="btn" onClick={() => open('notes')}>Field notes</button><button className="btn" onClick={() => open('settings')}>Settings</button>
        {quit ? <><span className="self-center text-amber">Leave? Your team’s progress is saved on this device.</span><button className="btn" onClick={() => { g.save(); goto('menu') }}>Leave</button><button className="btn" onClick={() => setQuit(false)}>Stay</button></> : <button className="btn" onClick={() => setQuit(true)}>Main menu</button>}</footer>
    </div></main>
  )
}
