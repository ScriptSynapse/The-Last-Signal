/* Optional security puzzles: audit log, cipher, permission table. */
import { useState } from 'react'
import { Dialog } from '@/components/common/Dialog'
import { ACCESS_POLICY, ACCESS_START, ACCESS_GOAL, AUDIT, AUDIT_STEPS, CIPHER_TEXT, RIGHTS, ROLES, auditStep, vigenere } from '@/game/puzzles/cyber'
import { useGame } from '@/store/gameStore'

const RealWorld = ({ children }: { children: string }) => <p className="mt-5 border-l-2 border-unknown pl-3 font-prose text-violet select-text"><b className="font-medium">In real security work: </b>{children}</p>

export function Audit() {
  const flags = useGame((s) => s.player.flags), audit = useGame((s) => s.audit), n = auditStep(flags)
  const [who, setWho] = useState('all'), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const proven = AUDIT_STEPS.slice(0, n).map((s) => s.answer), rows = AUDIT.filter((r) => who === 'all' || r.account === who)
  return (
    <Dialog title="Audit console" sub="Every sign-in and door on Day 112, the night the crew's neural scans were copied" width="max-w-4xl">
      <p className="font-prose text-lg">{n < 3 ? AUDIT_STEPS[n].ask : 'Solved. Varga guessed the medic’s password and copied the crew’s scans while everyone slept.'}</p>
      <p role="status" className={`mt-1 min-h-[3em] font-prose ${note?.ok ? 'text-signal' : 'text-amber'}`}>{note?.text}</p>
      <div className="mb-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Filter by account">{['all', 'nair', 'varga', 'dahl', 'reyes', 'yun'].map((a) => <button key={a} role="radio" aria-checked={who === a} onClick={() => setWho(a)} className={`btn !min-h-[36px] !px-3 !py-1 font-mono !text-[14px] ${who === a ? '!bg-plasma/70' : ''}`}>{a}</button>)}</div>
      <ul className="font-mono text-[14.5px]">{rows.map((r) => (
        <li key={r.id}><button disabled={n === 3} onClick={() => setNote(audit(r.id))} aria-label={`${r.time} ${r.account} ${r.place} ${r.action} ${r.result}`}
          className={`grid min-h-[36px] w-full grid-cols-[52px_62px_minmax(0,1fr)_72px] items-center gap-x-3 border-b border-mute/15 px-2 py-1 text-left sm:grid-cols-[52px_70px_130px_minmax(0,1fr)_80px] ${proven.includes(r.id) ? 'bg-signal/15 text-signal' : n < 3 ? 'hover:bg-steel' : ''}`}>
          <span className="text-mute">{r.time}</span><span>{r.account}</span><span className="hidden sm:block">{r.place}</span><span><span className="text-mute sm:hidden">{r.place}: </span>{r.action}</span><span className={r.result === 'FAILED' ? 'text-amber' : 'text-mute'}>{r.result}</span></button></li>))}</ul>
      {n === 3 && <RealWorld>Several failed sign-ins followed by a success point to password guessing. The same account active in two places at once is called impossible travel. Analysts hunt for both in sign-in logs.</RealWorld>}
    </Dialog>
  )
}
export function Cipher() {
  const solved = useGame((s) => !!s.player.flags['cipher-solved']), heard = useGame((s) => !!s.evidence.found['reyes-tape']), decipher = useGame((s) => s.decipher)
  const [key, setKey] = useState(solved ? 'LUCIA' : ''), [note, setNote] = useState('')
  const clean = key.toUpperCase().replace(/[^A-Z]/g, ''), out = vigenere(CIPHER_TEXT, clean, -1)
  let i = 0
  const cells = [...CIPHER_TEXT].map((c, k) => { const isL = /[A-Z]/.test(c); return { c, o: out[k], k: isL && clean ? clean[i++ % clean.length] : '' } })
  const words = cells.reduce<(typeof cells)[]>((w, c) => { if (c.c === ' ') w.push([]); else w[w.length - 1].push(c); return w }, [[]])
  return (
    <Dialog title="Locked notebook" sub="Varga's handwriting, but every letter has been shifted by a repeating key word" width="max-w-3xl" fill={false}>
      <p className="font-prose">On the cover: <i>“The key is the name Tomas sings to.”</i>{!heard && <span className="text-amber"> You do not know who that is yet. He left a tape in the Crew Quarters.</span>}</p>
      <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); setNote(decipher(key) ? '' : 'Still nonsense. The key word is a name, five letters, no accent.') }}>
        <label className="min-w-0 flex-1">Key word<input data-autofocus value={key} readOnly={solved} maxLength={12} autoComplete="off" spellCheck={false} onChange={(e) => { setKey(e.target.value); setNote('') }} className="mt-1 block h-11 w-full bg-void px-3 font-mono text-lg uppercase text-signal ring-1 ring-mute/40 outline-none focus:ring-2 focus:ring-signal" /></label>
        {!solved && <button className="btn btn-main" disabled={!clean}>Try this key</button>}
      </form>
      <p role="status" className="mt-2 min-h-[1.6em] font-prose text-amber">{note}</p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-3 bg-[#010507] p-4 font-mono select-text" aria-label={`Result: ${out}`}>{words.map((w, a) => <span key={a} className="flex" aria-hidden>{w.map((c, b) => <span key={b} className="grid w-[13px] text-center leading-tight"><span className="text-[12px] text-violet">{c.k || '\u00a0'}</span><span className="text-[13px] text-mute">{c.c}</span><span className={`text-[16px] ${solved ? 'text-signal' : 'text-ink'}`}>{c.o}</span></span>)}</span>)}</div>
      <p className="mt-2 text-[14px] text-mute">Top row: the key, repeated. Middle: what she wrote. Bottom: what your key makes of it.</p>
      {solved && <RealWorld>This is a Vigenère cipher. It looks random, but the key repeats, so patterns leak through and it can be broken without the key. Modern ciphers such as AES are built so that this does not happen.</RealWorld>}
    </Dialog>
  )
}
export function Access() {
  const solved = useGame((s) => !!s.player.flags['access-solved']), apply = useGame((s) => s.permissions)
  const [m, setM] = useState(() => (solved ? ACCESS_GOAL : ACCESS_START).map((r) => [...r])), [note, setNote] = useState('')
  const flip = (r: number, c: number) => { setM(m.map((row, i) => row.map((v, j) => (i === r && j === c ? !v : v)))); setNote('') }
  const submit = () => { const r = apply(m); setNote(r.ok ? '' : [r.extra && `${r.extra} ${r.extra === 1 ? 'right goes' : 'rights go'} further than the policy allows.`, r.missing && `${r.missing} ${r.missing === 1 ? 'right that somebody needs is' : 'rights that somebody needs are'} missing.`].filter(Boolean).join(' ')) }
  return (
    <Dialog title="Permission table" sub={solved ? 'Locked in. The lattice can be heard, but it can no longer act on its own.' : 'Right now the lattice can do anything. Set the table to match Okoro’s policy.'} width="max-w-4xl" fill={false}>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_260px]">
        <table className="w-full table-fixed text-center"><thead><tr><th className="w-[28%] text-left font-normal text-mute">Who</th>{RIGHTS.map((r) => <th key={r} scope="col" className="px-1 pb-2 align-bottom text-[12.5px] leading-tight sm:text-[14px] font-normal text-mute">{r}</th>)}</tr></thead>
          <tbody>{ROLES.map((role, r) => <tr key={role} className="border-t border-mute/20"><th scope="row" className={`text-left text-[14px] font-medium sm:text-base ${r === 3 ? 'text-violet' : ''}`}>{role}</th>{RIGHTS.map((right, c) => <td key={right} className="px-0.5 py-1.5"><button role="checkbox" aria-checked={m[r][c]} aria-label={`${role}: ${right}`} disabled={solved} onClick={() => flip(r, c)} className={`h-11 w-full max-w-[72px] ring-1 ${m[r][c] ? 'bg-plasma text-ink ring-signal' : 'bg-void text-mute ring-mute/30 hover:ring-signal'}`}>{m[r][c] ? 'Yes' : 'No'}</button></td>)}</tr>)}</tbody></table>
        <div><h3 className="h-sec mb-1">Okoro's policy</h3><ol className="space-y-2 font-prose leading-snug">{ACCESS_POLICY.map((p) => <li key={p}>{p}</li>)}</ol></div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">{!solved && <button className="btn btn-main" onClick={submit}>Apply</button>}<p role="status" className="font-prose text-amber">{note}</p></div>
      {solved && <RealWorld>This is the principle of least privilege: give each person or program only the rights it needs, so that one stolen account cannot take the whole system with it.</RealWorld>}
    </Dialog>
  )
}
