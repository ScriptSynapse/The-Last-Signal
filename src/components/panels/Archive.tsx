import { Dialog } from '@/components/common/Dialog'
import { Transcript } from '@/components/common/Transcript'
import { EVIDENCE } from '@/data/evidence'
import { ROOMS } from '@/data/rooms'
import { useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'
import { EVIDENCE_IDS, type EvidenceId } from '@/types/game'
import { ArtefactView } from './ArtefactView'

export function Archive() {
  const found = useGame((s) => s.evidence.found), picked = useUI((s) => s.archiveItem), pick = useUI((s) => s.setArchiveItem), open = useUI((s) => s.open)
  const ids = EVIDENCE_IDS.filter((id) => found[id])
  const id: EvidenceId | undefined = picked && found[picked] ? picked : ids[ids.length - 1]
  const ev = id && EVIDENCE[id]
  const cats = [...new Set(EVIDENCE_IDS.map((x) => EVIDENCE[x].category))]
  return (
    <Dialog title="Evidence archive" sub={`${ids.length} of ${EVIDENCE_IDS.length} items recovered`}>
      {!ev ? <div className="grid h-full place-items-center"><p className="max-w-sm text-center text-mute">Nothing recovered yet. Objects marked with a bright diamond in each room are worth a look.</p></div> : (
        <div className="grid gap-5 md:h-full md:grid-cols-[300px_minmax(0,1fr)]">
          <nav aria-label="Recovered evidence" className="max-h-56 overflow-y-auto md:max-h-none">{cats.filter((c) => ids.some((x) => EVIDENCE[x].category === c)).map((c) => (
            <section key={c} className="mb-3"><h3 className="h-sec px-2 pb-1">{c}</h3>{ids.filter((x) => EVIDENCE[x].category === c).map((x) => (
              <button key={x} onClick={() => pick(x)} aria-current={x === id} className={`flex min-h-[38px] w-full items-center gap-2 px-2 text-left ${x === id ? 'bg-signal/15 text-signal' : 'hover:bg-steel'}`}><span className="flex-1">{EVIDENCE[x].name}</span>{found[x]!.status === 'connected' && <span className="text-[13px] text-violet">Linked</span>}</button>))}</section>))}</nav>
          <article className="min-w-0 md:overflow-y-auto md:pr-3">
            <p className="text-amber">{ev.category}</p><h3 className="text-2xl font-semibold">{ev.name}</h3><p className="mt-1 mb-4 font-prose text-mute">{ev.summary}</p>
            {ev.category === 'Alien artefact' && <ArtefactView id={ev.id} />}
            {ev.audio ? <Transcript text={ev.body} /> : <p className={`prose-game ${ev.category === 'System log' || ev.category === 'Biological sample' ? '!font-mono !text-[15px] text-signal' : ''}`}>{ev.body}</p>}
            <p className="my-5 border-l-2 border-unknown pl-3 font-prose text-violet select-text">{ev.significance}</p>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1.5"><dt className="text-mute">Found in</dt><dd>{ROOMS[ev.room].name}</dd><dt className="text-mute">How</dt><dd>{ev.condition}</dd><dt className="text-mute">Status</dt><dd>{found[ev.id]!.status === 'connected' ? 'Part of a deduction' : 'Examined'}</dd>
              <dt className="text-mute">Related</dt><dd className="flex flex-wrap gap-x-3">{ev.related.map((r) => found[r] ? <button key={r} className="text-signal hover:underline" onClick={() => pick(r)}>{EVIDENCE[r].name}</button> : <span key={r} className="text-mute">Not found yet</span>)}</dd></dl>
            <button className="btn mt-5" onClick={() => open('board', 'archive')}>Connect clues on the board</button>
          </article>
        </div>)}
    </Dialog>
  )
}
