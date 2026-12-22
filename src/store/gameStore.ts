import { create } from 'zustand'
import { commit } from '@/game/engine/commit'
import type { Ctx } from '@/game/engine/context'
import { createInitialState } from '@/game/engine/initialState'
import { chooseEnding } from '@/game/endings/endings'
import { resolveEvent } from '@/game/events/eventEngine'
import { connectEvidence } from '@/game/evidence/board'
import { CONDUIT_SOLUTION, flow, rotate } from '@/game/puzzles/conduits'
import { answerPattern, lockFragment } from '@/game/systems/decoder'
import { answerEcho, applyAccess, flagAudit, reveal, tryKey } from '@/game/systems/sidefiles'
import type { Matrix, RuleSet, Verdicts } from '@/game/puzzles/cyber'
import { interact } from '@/game/systems/interactions'
import { enterRoom } from '@/game/systems/navigation'
import { tick, useItem } from '@/game/systems/survival'
import { runCommand, type TerminalResult } from '@/game/systems/terminal'
import { answerCheck, cleanTeam, createTraining, submitFirewall, submitPhish, submitResponse, takeHint } from '@/game/systems/training'
import { CHECKPOINT_KEY, SAVE_KEY, WORKSHOP_KEY, clearGame, loadGame, saveGame } from '@/services/save'
import type { CaseId, EndingId, EvidenceId, FragmentId, GameData, ItemId, RoomId, Tuning } from '@/types/game'
import { performFx, useUI } from './uiStore'

interface GameStore extends GameData {
  newGame: () => void
  newWorkshop: (team: string) => void
  hint: (id: CaseId) => void
  reveal: (id: CaseId) => void
  fixConduit: () => void
  check: (id: CaseId, option: number) => void
  sortMail: (v: Verdicts) => string[]
  setRules: (r: RuleSet) => boolean
  orderSteps: (o: string[]) => number
  load: (data: GameData) => void
  save: () => boolean
  tick: (dt: number) => void
  brief: () => void
  interact: (id: string) => void
  enter: (room: RoomId) => void
  command: (input: string) => TerminalResult
  rotateConduit: (i: number) => void
  lock: (id: FragmentId, t: Tuning) => boolean
  answer: (id: FragmentId, option: number) => boolean
  connect: (a: EvidenceId, b: EvidenceId) => ReturnType<typeof connectEvidence>
  place: (id: EvidenceId, pos: [number, number]) => void
  use: (id: ItemId) => void
  audit: (row: string) => ReturnType<typeof flagAudit>
  decipher: (key: string) => boolean
  permissions: (m: Matrix) => ReturnType<typeof applyAccess>
  speak: (echo: string, reply: string) => void
  respond: (choice: string) => void
  decide: (id: EndingId) => void
  rewind: () => void
}

export const pickData = ({ player, ship, missions, evidence, inventory, puzzles, events, ending, training }: GameData): GameData =>
  ({ player, ship, missions, evidence, inventory, puzzles, events, ending, training })

export const useGame = create<GameStore>()((set, get) => {
  const run = <T>(change: (c: Ctx) => T): T => {
    let out!: T
    const r = commit(pickData(get()), (c) => { out = change(c) })
    set(r.data)
    performFx(r.fx)
    return out
  }
  return {
    ...createInitialState(),
    newGame: () => {
      const saved = loadGame()
      const seen = saved.status === 'ok' ? saved.data.ending.seen : get().ending.seen
      clearGame(CHECKPOINT_KEY)
      set(createInitialState(seen))
      get().save()
    },
    newWorkshop: (team) => { set({ ...createInitialState(), training: createTraining(true, cleanTeam(team) || 'Team') }); get().save() },
    reveal: (id) => run((c) => reveal(c, id)),
    fixConduit: () => {
      const i = get().puzzles.conduits.findIndex((m, k) => m !== CONDUIT_SOLUTION[k])
      while (i >= 0 && !get().puzzles.conduitsSolved && get().puzzles.conduits[i] !== CONDUIT_SOLUTION[i]) get().rotateConduit(i)
    },
    hint: (id) => run((c) => takeHint(c, id)),
    check: (id, option) => run((c) => answerCheck(c, id, option)),
    sortMail: (v) => run((c) => submitPhish(c, v)),
    setRules: (r) => run((c) => submitFirewall(c, r)),
    orderSteps: (o) => run((c) => submitResponse(c, o)),
    load: (data) => set(data),
    save: () => saveGame(pickData(get()), get().training.workshop ? WORKSHOP_KEY : SAVE_KEY),
    tick: (dt) => run((c) => get().training.workshop ? void (c.d.player.seconds += dt) : tick(c, dt, useUI.getState().settings.relaxed)),
    brief: () => run((c) => {
      if (c.has('briefed')) return
      c.flag('briefed')
      c.card('You are awake', 'Cold floor. Red light. A room built for someone taller.\n\nThree things to know:\n1. The guide at the bottom of the screen always tells you what to do next.\n2. Click a bright diamond to use something. Drag to look around.\n3. You cannot lose. Take as long as you like.')
    }),
    interact: (id) => run((c) => interact(c, id)),
    enter: (room) => run((c) => { enterRoom(c, room) }),
    command: (input) => run((c) => runCommand(c, input)),
    rotateConduit: (i) => run((c) => {
      const z = c.d.puzzles
      if (z.conduitsSolved) return
      z.conduits[i] = rotate(z.conduits[i])
      c.sound('click')
      if (flow(z.conduits).solved) {
        z.conduitsSolved = true
        c.d.ship.reactor = 'auxiliary'
        c.d.ship.power = 45
        c.log('Auxiliary power restored', 'good')
        c.toast('Auxiliary power restored', 'good')
        c.sound('powerup')
      }
    }),
    lock: (id, t) => run((c) => lockFragment(c, id, t)),
    answer: (id, option) => run((c) => answerPattern(c, id, option)),
    connect: (a, b) => run((c) => connectEvidence(c, a, b)),
    place: (id, pos) => set((s) => ({ evidence: { ...s.evidence, layout: { ...s.evidence.layout, [id]: pos } } })),
    use: (id) => run((c) => { if (id === 'canister' || id === 'sealant') useItem(c, id) }),
    audit: (row) => run((c) => flagAudit(c, row)),
    decipher: (key) => run((c) => tryKey(c, key)),
    permissions: (m) => run((c) => applyAccess(c, m)),
    speak: (echo, reply) => run((c) => answerEcho(c, echo, reply)),
    respond: (choice) => run((c) => resolveEvent(c, choice)),
    decide: (id) => {
      saveGame(pickData(get()), CHECKPOINT_KEY)
      run((c) => chooseEnding(c, id))
      if (!get().ending.reached) return
      get().save()
      useUI.getState().goto('ending')
    },
    rewind: () => {
      const cp = loadGame(CHECKPOINT_KEY)
      if (cp.status !== 'ok') return
      set({ ...cp.data, ending: { reached: null, seen: get().ending.seen } })
      get().save()
      useUI.getState().goto('game')
    },
  }
})

/** Autosave: any change to the game is written at most once every 1.5 seconds. */
/** Story and workshop keep separate saves, and each is only written from its own screen. */
const saving = () => { const s = useUI.getState().stage; return useGame.getState().training.workshop ? s === 'workshop' : s === 'game' }
let timer: ReturnType<typeof setTimeout> | undefined
export function startAutosave() {
  const flush = () => { clearTimeout(timer); timer = undefined; if (saving()) useUI.getState().setSaved(useGame.getState().save()) }
  const stop = useGame.subscribe(() => { if (saving()) timer ??= setTimeout(flush, 1500) })
  const onHide = () => { if (document.visibilityState === 'hidden' && timer) flush() }
  document.addEventListener('visibilitychange', onHide)
  return () => { stop(); clearTimeout(timer); timer = undefined; document.removeEventListener('visibilitychange', onHide) }
}
