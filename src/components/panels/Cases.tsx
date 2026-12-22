/* The six security cases. Each puzzle sits in the same shell: story, puzzle, hints, then what it teaches. */
import { ArrowDown, ArrowUp, Lightbulb, Paperclip } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Dialog } from '@/components/common/Dialog'
import { CASE_BY_ID, caseSolved } from '@/data/cases'
import { ACCESS_GOAL, ACCESS_POLICY, ACCESS_START, AUDIT, AUDIT_STEPS, CIPHER_TEXT, MAILS, FIREWALL_ANSWER, PACKETS, RIGHTS, ROLES, RULES, RULE_START, STEPS, STEP_START, accessColumns, auditStep, checkMail, firewallCoach, judge, vigenere, type Mail, type RuleSet, type Verdicts } from '@/game/puzzles/cyber'
import { LESSONS } from '@/data/lessons'
import { canReveal } from '@/game/systems/sidefiles'
import { Language } from './FieldNotes'
import { caseScore } from '@/game/systems/training'
import { pickData, useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'
import type { CaseId } from '@/types/game'

function QuickCheck({ id }: { id: CaseId }) {
  const picked = useGame((s) => s.training.cases[id].check), check = useGame((s) => s.check), q = CASE_BY_ID[id].check
  return (
    <section className="mt-6"><h3 className="h-sec">Quick check</h3><p className="mt-1 font-prose text-lg">{q.ask}</p>
      <div className="mt-3 grid gap-2">{q.options.map((o, i) => { const right = picked !== null && i === q.answer, wrong = picked === i && !right; return (
        <button key={o} disabled={picked !== null} onClick={() => check(id, i)} className={`btn !justify-start !text-left disabled:!opacity-100 ${right ? '!bg-plasma/70' : wrong ? '!bg-danger/25' : picked !== null ? '!text-mute' : ''}`}><span className="w-5 shrink-0 text-signal">{'ABCD'[i]}</span>{o}</button>) })}</div>
      {picked !== null && <p role="status" className="mt-3 font-prose"><b className={picked === q.answer ? 'text-signal' : 'text-amber'}>{picked === q.answer ? 'Right. ' : `Not quite. The answer is ${'ABCD'[q.answer]}. `}</b>{q.why}</p>}
    </section>
  )
}
/** Teach first, then play. One thing on screen at a time. */
export function CaseShell({ id, width = 'max-w-4xl', children }: { id: CaseId; width?: string; children: ReactNode }) {
  const g = useGame(), d = pickData(g), def = CASE_BY_ID[id], p = g.training.cases[id], solved = caseSolved(d, id), { open, close, settings, setSetting } = useUI()
  const [learning, setLearning] = useState(!solved && p.tries === 0 && p.hints === 0)
  const hi = settings.hinglish, base = LESSONS[id], l = hi ? base.hi : base
  if (learning && !solved) return (
    <Dialog title={def.title} sub={`Case ${def.n} of 6: ${def.topic}`} width="max-w-3xl" fill={false}>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="h-sec">Learn this first</p><Language hi={hi} set={(v) => setSetting('hinglish', v)} /></div>
      <p className="mt-2 font-prose text-xl leading-relaxed">{l.idea}</p>
      <p className="mt-3 border-l-2 border-amber pl-3 font-prose text-lg leading-relaxed text-amber">{l.like}</p>
      <h3 className="h-sec mt-6">What you will do</h3>
      <ol className="mt-2 grid gap-2">{l.steps.map((x, i) => <li key={x} className="flex gap-3 font-prose text-[17px] leading-snug"><span className="grid h-7 w-7 shrink-0 place-items-center bg-plasma font-ui text-base">{i + 1}</span><span className="pt-0.5">{x}</span></li>)}</ol>
      <button className="btn btn-main mt-7" data-autofocus onClick={() => setLearning(false)}>Start the case</button>
    </Dialog>
  )
  return (
    <Dialog title={def.title} sub={`Case ${def.n} of 6: ${def.topic}`} width={width}>
      <p className="font-prose text-[16.5px] leading-relaxed">{def.brief}</p>
      {!solved && <details className="mt-3 text-mute"><summary className="w-fit cursor-pointer py-1 text-signal">What do I do?</summary><ol className="mt-1 list-decimal space-y-0.5 pl-6 font-prose text-ink">{l.steps.map((x) => <li key={x}>{x}</li>)}</ol></details>}
      {g.training.workshop && def.exhibit && <p className="mt-3 border-l-2 border-amber pl-3 font-prose whitespace-pre-line text-ink/90">{def.exhibit}</p>}
      <div className="mt-5">{children}</div>
      {!solved && <section className="mt-6 border-t border-mute/20 pt-4" aria-live="polite">
        {def.hints.slice(0, p.hints).map((h) => <p key={h} className="mb-2 flex gap-2 font-prose text-amber"><Lightbulb size={18} className="mt-1 shrink-0" />{h}</p>)}
        <div className="flex flex-wrap items-center gap-3">
          {p.hints < def.hints.length && <button className="btn" onClick={() => g.hint(id)}><Lightbulb size={16} />{p.hints ? 'Second hint' : 'Give me a hint'}</button>}
          <button className="btn" onClick={() => setLearning(true)}>Read the lesson again</button>
          {canReveal(d, id) && <button className="btn" onClick={() => g.reveal(id)}>Show me the answer</button>}
          <span className="text-mute">Hints are free.</span></div>
      </section>}
      {solved && <section className="mt-6 border-t border-mute/20 pt-5">
        <p className="font-prose text-lg text-signal">{p.revealed && 'Here is the solution, marked above. '}{def.finding}</p>
        <p className="mt-3 border-l-2 border-unknown pl-3 font-prose text-violet select-text"><b className="font-medium">In the real world: </b>{def.real}</p>
        <QuickCheck id={id} />
        <div className="mt-6 flex flex-wrap items-center gap-3">{p.check !== null && <button className="btn btn-main" onClick={close}>{g.training.workshop ? 'Back to the cases' : 'Return to the ship'}</button>}<button className="btn" onClick={() => open('notes', id)}>Read the field note</button><span className="text-mute">{caseScore(d, id)} points</span></div>
      </section>}
    </Dialog>
  )
}

const ANSWERED: Verdicts = Object.fromEntries(MAILS.map((m) => [m.id, { fake: m.fake, reason: m.reason }]))
/** Points at where to look, without saying what is there. */
const mailNudge = (m: Mail, a: Verdicts[string]) => !m.fake ? 'Look again. What does this message want from you? If the answer is nothing, is it dangerous?' : a?.fake ? 'It is fake, but that is not what gives it away.' : m.link ? 'Something is wrong here. Read the link slowly, and look at the last part of its name.' : m.file ? 'Something is wrong here. Look at the very end of the file name.' : 'Something is wrong here. Look closely at the first character of the address.'
export function Phish() {
  const solved = useGame((s) => !!s.player.flags['phish-solved']), send = useGame((s) => s.sortMail)
  const [mine, setV] = useState<Verdicts>({}), v = solved ? ANSWERED : mine
  const [checked, setChecked] = useState<string[] | null>(null)
  const ready = MAILS.every((m) => v[m.id]?.fake !== undefined && (!v[m.id].fake || v[m.id].reason !== undefined))
  const set = (id: string, x: Verdicts[string]) => { setV({ ...v, [id]: { ...v[id], ...x } }); setChecked(checked ? checked.filter((y) => y !== id) : null) }
  return (
    <CaseShell id="phish">
      <ul className="grid gap-3 md:grid-cols-2">{MAILS.map((m) => { const a = v[m.id], bad = checked?.includes(m.id), good = solved || (checked && !bad && checkMail(m, a)); return (
        <li key={m.id} className={`panel-flat flex flex-col p-3 ${good ? '!border-signal/60' : bad ? '!border-amber' : ''}`} aria-label={m.subject}>
          <p className="text-mute select-text">{m.name} <span className="font-mono text-[14px] text-ink">&lt;{m.from}&gt;</span></p><p className="mt-1 font-medium">{m.subject}</p><p className="mt-1 font-prose">{m.body}</p>
          {m.link && <p className="mt-1 font-mono text-[13.5px] break-all text-[#6cc5f2] underline">{m.link}</p>}{m.file && <p className="mt-1 flex items-center gap-1.5 font-mono text-[14px]"><Paperclip size={14} />{m.file}</p>}
          {!good && <div className="mt-auto grid grid-cols-2 gap-2 pt-3" role="radiogroup" aria-label={`Verdict on ${m.subject}`}>{[false, true].map((f) => <button key={String(f)} role="radio" aria-checked={a?.fake === f} onClick={() => set(m.id, { fake: f, reason: undefined })} className={`btn !min-h-[38px] ${a?.fake === f ? '!bg-plasma/70' : ''}`}>{f ? 'Fake' : 'Genuine'}</button>)}</div>}
          {!good && a?.fake && <div className="mt-2 grid gap-1" role="radiogroup" aria-label={`Reason for ${m.subject}`}><p className="text-mute">What gives it away?</p>{(m.reasons ?? ['The address looks wrong', 'It puts pressure on you', 'It asks for a secret']).map((r, i) => <button key={r} role="radio" aria-checked={a.reason === i} onClick={() => set(m.id, { reason: i })} className={`px-2 py-1.5 text-left font-prose leading-snug ring-1 ${a.reason === i ? 'bg-plasma/50 ring-signal' : 'ring-mute/25 hover:ring-signal'}`}>{r}</button>)}</div>}
          {good && <p className="mt-2 font-prose text-signal"><b className="font-medium">{m.fake ? 'Fake. ' : 'Genuine. '}</b>{m.why}</p>}
          {bad && <p className="mt-2 font-prose text-amber">{mailNudge(m, a)}</p>}
        </li>) })}</ul>
      {!solved && <div className="mt-4 flex flex-wrap items-center gap-4"><button className="btn btn-main" disabled={!ready} onClick={() => setChecked(send(v))}>Check my answers</button><p role="status" className="font-prose text-amber">{checked?.length ? `${MAILS.length - checked.length} of 6 right.` : !ready ? 'Give a verdict on all six first, with a reason for each fake.' : ''}</p></div>}
    </CaseShell>
  )
}

function Mover({ at, last, move, label }: { at: number; last: number; move: (d: 1 | -1) => void; label: string }) {
  return <span className="flex shrink-0">{([[-1, ArrowUp, 'up'], [1, ArrowDown, 'down']] as const).map(([d, Icon, w]) => <button key={w} aria-label={`Move ${label} ${w}`} disabled={d < 0 ? at === 0 : at === last} onClick={() => move(d)} className="grid h-11 w-10 place-items-center text-mute hover:text-signal disabled:opacity-25"><Icon size={18} /></button>)}</span>
}
const swap = <T,>(a: T[], i: number, d: number) => { const b = [...a]; [b[i], b[i + d]] = [b[i + d], b[i]]; return b }

export function Firewall() {
  const solved = useGame((s) => !!s.player.flags['firewall-solved']), send = useGame((s) => s.setRules)
  const [mine, setRules] = useState<RuleSet>(RULE_START), [tested, setRan] = useState(false), rules = solved ? FIREWALL_ANSWER : mine, ran = solved || tested
  const edit = (r: RuleSet) => { setRules(r); setRan(false) }
  const name = (id: string) => { const n = rules.findIndex((r) => r.id === id); return n < 0 ? 'default' : `rule ${n + 1}` }
  return (
    <CaseShell id="firewall">
      <div className="grid gap-6 md:grid-cols-2">
        <section className="min-w-0"><h3 className="h-sec">Rules, read from the top</h3>
          <ol className="mt-2 grid gap-1.5">{rules.map((s, i) => { const r = RULES.find((x) => x.id === s.id)!, label = `${r.act.toLowerCase()} ${r.from} to ${r.to}`; return (
            <li key={s.id} className={`panel-flat flex items-center gap-2 pl-2 ${s.on ? '' : 'opacity-50'}`}><span className="w-4 text-mute">{i + 1}</span><span className="min-w-0 flex-1 py-1 leading-tight"><b className={`font-medium ${r.act === 'ALLOW' ? 'text-signal' : 'text-[#ff8f8c]'}`}>{r.act === 'ALLOW' ? 'Allow' : 'Block'}</b> {r.from} <span className="text-mute">to</span> {r.to}</span>
              {!solved && <><button role="switch" aria-checked={s.on} aria-label={`Use rule: ${label}`} onClick={() => edit(rules.map((x) => (x.id === s.id ? { ...x, on: !x.on } : x)))} className={`h-8 w-11 shrink-0 text-[13px] ring-1 ${s.on ? 'bg-plasma ring-signal' : 'bg-void ring-mute/40'}`}>{s.on ? 'On' : 'Off'}</button><Mover at={i} last={rules.length - 1} move={(d) => edit(swap(rules, i, d))} label={`rule ${label}`} /></>}</li>) })}
            <li className="px-2 py-2 text-mute">If nothing matches: block (default deny)</li></ol>
          {!solved && <button className="btn btn-main mt-3" onClick={() => { send(rules); setRan(true) }}>Test the rules</button>}
          {ran && !solved && <p role="status" className="mt-3 font-prose text-amber">{firewallCoach(rules)}</p>}</section>
        <section className="min-w-0"><h3 className="h-sec">Traffic</h3>
          <ul className="mt-2 grid gap-1.5" aria-live="polite">{PACKETS.map((p) => { const j = judge(p, rules), ok = j.act === p.want; return (
            <li key={p.from + p.to} className={`panel-flat px-3 py-1.5 leading-snug ${ran ? (ok ? '!border-signal/50' : '!border-amber') : ''}`}><span>{p.from} <span className="text-mute">to</span> {p.to}</span><span className="block text-[14px] text-mute">Should be {p.want === 'ALLOW' ? 'allowed' : 'blocked'}. {p.why}.</span>{ran && <span className={`block text-[14px] ${ok ? 'text-signal' : 'text-amber'}`}>{ok ? '✓' : '✗'} {j.act === 'ALLOW' ? 'Allowed' : 'Blocked'} by {name(j.by)}</span>}</li>) })}</ul></section>
      </div>
    </CaseShell>
  )
}

export function Response() {
  const solved = useGame((s) => !!s.player.flags['response-solved']), send = useGame((s) => s.orderSteps)
  const [mine, setOrder] = useState(STEP_START), [ran, setN] = useState<number | null>(null), order = solved ? STEPS.map((s) => s.id) : mine, n = solved ? 6 : ran
  return (
    <CaseShell id="response" width="max-w-3xl">
      <ol className="grid gap-1.5">{order.map((id, i) => { const s = STEPS.find((x) => x.id === id)!, ok = n !== null && i < n; return <li key={id} className={`panel-flat flex min-h-[48px] items-center gap-3 pl-3 ${ok ? '!border-signal/60' : ''}`}><span className="w-4 text-mute">{i + 1}</span><span className="flex-1 py-1.5 font-prose leading-snug">{s.text}{ok && <b className="ml-2 font-ui font-medium text-signal">{s.phase}</b>}</span>{!solved && <Mover at={i} last={5} move={(d) => { setOrder(swap(order, i, d)); setN(null) }} label={s.text} />}</li> })}</ol>
      {!solved && <div className="mt-4 flex flex-wrap items-center gap-4"><button className="btn btn-main" onClick={() => setN(send(order))}>Run this plan</button><p role="status" className="font-prose text-amber">{n !== null && `${n ? `The first ${n === 1 ? 'step is' : `${n} steps are`} right. ` : ''}${STEPS[n]?.nudge ?? ''}`}</p></div>}
    </CaseShell>
  )
}

export function Audit() {
  const flags = useGame((s) => s.player.flags), audit = useGame((s) => s.audit), n = auditStep(flags)
  const [who, setWho] = useState('all'), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const proven = AUDIT_STEPS.slice(0, n).map((s) => s.answer), rows = AUDIT.filter((r) => who === 'all' || r.account === who)
  return (
    <CaseShell id="audit">
      <p className="font-prose text-lg">{n < 3 ? AUDIT_STEPS[n].ask : 'Every entry you needed is marked below.'}</p>
      <p role="status" className={`mt-1 min-h-[3em] font-prose ${note?.ok ? 'text-signal' : 'text-amber'}`}>{note?.text}</p>
      <div className="mb-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Filter by account">{['all', 'nair', 'varga', 'dahl', 'reyes', 'yun'].map((a) => <button key={a} role="radio" aria-checked={who === a} onClick={() => setWho(a)} className={`btn !min-h-[36px] !px-3 !py-1 font-mono !text-[14px] ${who === a ? '!bg-plasma/70' : ''}`}>{a}</button>)}</div>
      <ul className="font-mono text-[14.5px]">{rows.map((r) => (
        <li key={r.id}><button disabled={n === 3} onClick={() => setNote(audit(r.id))} aria-label={`${r.time} ${r.account} ${r.place} ${r.action} ${r.result}`}
          className={`grid min-h-[36px] w-full grid-cols-[52px_62px_minmax(0,1fr)_72px] items-center gap-x-3 border-b border-mute/15 px-2 py-1 text-left sm:grid-cols-[52px_70px_130px_minmax(0,1fr)_80px] ${proven.includes(r.id) ? 'bg-signal/15 text-signal' : n < 3 ? 'hover:bg-steel' : ''}`}>
          <span className="text-mute">{r.time}</span><span>{r.account}</span><span className="hidden sm:block">{r.place}</span><span><span className="text-mute sm:hidden">{r.place}: </span>{r.action}</span><span className={r.result === 'FAILED' ? 'text-amber' : 'text-mute'}>{r.result}</span></button></li>))}</ul>
    </CaseShell>
  )
}
export function Cipher() {
  const solved = useGame((s) => !!s.player.flags['cipher-solved']), heard = useGame((s) => !!s.evidence.found['reyes-tape'] || s.training.workshop), decipher = useGame((s) => s.decipher)
  const [mine, setKey] = useState(''), key = solved ? 'LUCIA' : mine, [note, setNote] = useState('')
  const clean = key.toUpperCase().replace(/[^A-Z]/g, ''), out = vigenere(CIPHER_TEXT, clean, -1)
  let i = 0
  const cells = [...CIPHER_TEXT].map((c, k) => { const isL = /[A-Z]/.test(c); return { c, o: out[k], k: isL && clean ? clean[i++ % clean.length] : '' } })
  const words = cells.reduce<(typeof cells)[]>((w, c) => { if (c.c === ' ') w.push([]); else w[w.length - 1].push(c); return w }, [[]])
  return (
    <CaseShell id="cipher" width="max-w-3xl">
      <p className="font-prose">On the cover: <i>“The key is the name Tomas sings to.”</i>{!heard && <span className="text-amber"> You do not know who that is yet. He left a tape in the Crew Quarters.</span>}</p>
      <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); setNote(decipher(key) ? '' : 'Still nonsense. The key word is a name, five letters, no accent.') }}>
        <label className="min-w-0 flex-1">Key word<input data-autofocus value={key} readOnly={solved} maxLength={12} autoComplete="off" spellCheck={false} onChange={(e) => { setKey(e.target.value); setNote('') }} className="mt-1 block h-11 w-full bg-void px-3 font-mono text-lg uppercase text-signal ring-1 ring-mute/40 outline-none focus:ring-2 focus:ring-signal" /></label>
        {!solved && <button className="btn btn-main" disabled={!clean}>Try this key</button>}
      </form>
      <p role="status" className="mt-2 min-h-[1.6em] font-prose text-amber">{note}</p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-3 bg-[#010507] p-4 font-mono select-text" aria-label={`Result: ${out}`}>{words.map((w, a) => <span key={a} className="flex" aria-hidden>{w.map((c, b) => <span key={b} className="grid w-[13px] text-center leading-tight"><span className="text-[12px] text-violet">{c.k || '\u00a0'}</span><span className="text-[13px] text-mute">{c.c}</span><span className={`text-[16px] ${solved ? 'text-signal' : 'text-ink'}`}>{c.o}</span></span>)}</span>)}</div>
      <p className="mt-2 text-[14px] text-mute">Top row: the key, repeated. Middle: what she wrote. Bottom: what your key makes of it.</p>
    </CaseShell>
  )
}
export function Access() {
  const solved = useGame((s) => !!s.player.flags['access-solved']), apply = useGame((s) => s.permissions)
  const [mine, setM] = useState(() => ACCESS_START.map((r) => [...r])), m = solved ? ACCESS_GOAL : mine, [note, setNote] = useState(''), off = note ? accessColumns(m) : null
  const flip = (r: number, c: number) => { setM(m.map((row, i) => row.map((v, j) => (i === r && j === c ? !v : v)))); setNote('') }
  const submit = () => { const r = apply(m); setNote(r.ok ? '' : [r.extra && `${r.extra} ${r.extra === 1 ? 'right goes' : 'rights go'} further than the policy allows.`, r.missing && `${r.missing} ${r.missing === 1 ? 'right that somebody needs is' : 'rights that somebody needs are'} missing.`].filter(Boolean).join(' ')) }
  return (
    <CaseShell id="access">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_260px]">
        <table className="w-full table-fixed text-center"><thead><tr><th className="w-[28%] text-left font-normal text-mute">Who</th>{RIGHTS.map((r, i) => <th key={r} scope="col" className={`px-1 pb-2 align-bottom text-[12.5px] leading-tight font-normal sm:text-[14px] ${off?.[i] ? 'text-amber' : off ? 'text-signal' : 'text-mute'}`}>{r}{off && <span className="block">{off[i] ? `${off[i]} wrong` : '✓'}</span>}</th>)}</tr></thead>
          <tbody>{ROLES.map((role, r) => <tr key={role} className="border-t border-mute/20"><th scope="row" className={`text-left text-[14px] font-medium sm:text-base ${r === 3 ? 'text-violet' : ''}`}>{role}</th>{RIGHTS.map((right, c) => <td key={right} className="px-0.5 py-1.5"><button role="checkbox" aria-checked={m[r][c]} aria-label={`${role}: ${right}`} disabled={solved} onClick={() => flip(r, c)} className={`h-11 w-full max-w-[72px] ring-1 ${m[r][c] ? 'bg-plasma text-ink ring-signal' : 'bg-void text-mute ring-mute/30 hover:ring-signal'}`}>{m[r][c] ? 'Yes' : 'No'}</button></td>)}</tr>)}</tbody></table>
        <div><h3 className="h-sec mb-1">Okoro's policy</h3><ol className="space-y-2 font-prose leading-snug">{ACCESS_POLICY.map((p) => <li key={p}>{p}</li>)}</ol></div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">{!solved && <button className="btn btn-main" onClick={submit}>Apply</button>}<p role="status" className="font-prose text-amber">{note}</p></div>
    </CaseShell>
  )
}
