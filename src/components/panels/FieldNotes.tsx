import { Lock } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/common/Dialog'
import { CASES, caseSolved, casesDone } from '@/data/cases'
import { pickData, useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'
import type { CaseId } from '@/types/game'

export const Language = ({ hi, set }: { hi: boolean; set: (v: boolean) => void }) => <div className="flex" role="radiogroup" aria-label="Language">{[false, true].map((h) => <button key={String(h)} role="radio" aria-checked={hi === h} onClick={() => set(h)} className={`btn !min-h-[38px] !px-3 ${hi === h ? '!bg-plasma/70' : ''}`}>{h ? 'Hinglish' : 'English'}</button>)}</div>

/** What each case taught, written to be useful after the game is closed. */
export function FieldNotes() {
  const d = pickData(useGame()), { back, settings, setSetting } = useUI()
  const open = CASES.filter((c) => caseSolved(d, c.id))
  const [pick, setPick] = useState<CaseId | undefined>(open.find((c) => c.id === back)?.id ?? open[open.length - 1]?.id)
  const c = open.find((x) => x.id === pick), hi = settings.hinglish
  return (
    <Dialog title="Field notes" sub={`${casesDone(d)} of ${CASES.length} topics unlocked`} width="max-w-5xl">
      <div className="grid gap-5 md:grid-cols-[250px_minmax(0,1fr)]">
        <nav aria-label="Topics">{CASES.map((x) => { const on = open.includes(x); return <button key={x.id} disabled={!on} onClick={() => setPick(x.id)} aria-current={x.id === pick} className={`flex min-h-[44px] w-full items-center gap-2 px-2 text-left ${x.id === pick ? 'bg-signal/15 text-signal' : on ? 'hover:bg-steel' : 'text-mute'}`}><span className="flex-1">{x.topic}</span>{!on && <Lock size={14} aria-label="Solve this case to unlock" />}</button> })}</nav>
        {!c ? <p className="py-8 font-prose text-lg text-mute">Close a security case and its note appears here. Your first one is the shared inbox in the Crew Quarters.</p> : (
          <article className="min-w-0 font-prose select-text">
            <div className="flex flex-wrap items-start justify-between gap-3"><h3 className="font-ui text-2xl font-semibold">{c.topic}</h3>
              <Language hi={hi} set={(v) => setSetting('hinglish', v)} /></div>
            <p className="mt-2 text-lg text-signal">{c.note.line}</p>
            {hi ? <p className="mt-4 text-[17px] leading-relaxed">{c.note.hinglish}</p> : ([['How it works', c.note.how], ['How to spot it', c.note.spot], ['How to protect yourself', c.note.protect]] as const).map(([t, x]) => <section key={t} className="mt-4"><h4 className="h-sec">{t}</h4><p className="mt-0.5 leading-relaxed">{x}</p></section>)}
            <section className="mt-5"><h4 className="h-sec">Words to know</h4><dl className="mt-1 grid gap-x-5 gap-y-1.5 sm:grid-cols-[auto_minmax(0,1fr)]">{c.note.terms.map(([t, m]) => <div key={t} className="contents"><dt className="font-medium">{t}</dt><dd className="text-mute">{m}</dd></div>)}</dl></section>
            <p className="mt-5 text-mute">On the ship: {c.finding}</p>
          </article>)}
      </div>
    </Dialog>
  )
}
