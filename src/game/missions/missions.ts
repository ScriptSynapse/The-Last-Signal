import type { GameData } from '@/types/game'
import type { Ctx } from '@/game/engine/context'

export interface Objective { id: string; text: string; hint: string; done: (d: GameData) => boolean }
export interface Chapter { n: number; title: string; brief: string; objectives: Objective[] }

const ev = (id: keyof GameData['evidence']['found']) => (d: GameData) => !!d.evidence.found[id]
const flag = (f: string) => (d: GameData) => !!d.player.flags[f]
const ded = (id: GameData['evidence']['deductions'][number]) => (d: GameData) => d.evidence.deductions.includes(id)

export const CHAPTERS: Chapter[] = [
  {
    n: 1, title: 'Awakening', brief: 'You are awake, and no one is here to tell you why.',
    objectives: [
      { id: 'cradle', text: 'Examine what you woke up in', hint: 'Bridge, on the left: the open cradle.', done: flag('saw-cradle') },
      { id: 'first-log', text: 'Recover the first crew log', hint: "Bridge: play the Commander's recorder.", done: ev('okoro-log') },
      { id: 'terminal', text: 'Check the ship from the terminal', hint: 'Open the terminal (T) and type STATUS.', done: flag('ran-status') },
    ],
  },
  {
    n: 2, title: 'The vessel', brief: 'The ship is starving. Feed it enough to see by.',
    objectives: [
      { id: 'aux', text: 'Restore auxiliary power', hint: 'Reactor Chamber: turn the conduit tiles until the inlet reaches both outlets.', done: (d) => d.puzzles.conduitsSolved },
      { id: 'case-phish', text: 'Case 1: find the fake messages', hint: 'Crew Quarters: the shared inbox. Check each sender, link and attachment.', done: flag('phish-solved') },
      { id: 'case-firewall', text: 'Case 2: secure the reactor network', hint: 'Reactor Chamber: the control network console. The first matching rule wins.', done: flag('firewall-solved') },
      { id: 'footage', text: 'Find out where the crew went', hint: "Crew Quarters: Dahl's locker. It needs auxiliary power.", done: ev('dahl-footage') },
      { id: 'lab', text: 'Unlock the Research Laboratory', hint: "The code is written on the case in Dahl's locker. In the terminal: ACCESS LAB 096", done: (d) => d.player.unlocked.includes('lab') },
    ],
  },
  {
    n: 3, title: 'The experiment', brief: 'Someone did something here that the commander did not sign.',
    objectives: [
      { id: 'antiphon', text: "Recover Varga's research", hint: 'Research Laboratory: the sealed file.', done: ev('antiphon') },
      { id: 'shard', text: 'Secure the artefact', hint: 'Research Laboratory: it is floating over the table.', done: ev('shard') },
      { id: 'sample', text: 'Analyse the cradle residue', hint: 'Take the swab kit from the Laboratory workbench, use it on the Bridge cradle, then bring the residue back to the analyser.', done: ev('cradle-sample') },
      { id: 'case-audit', text: 'Case 3: find out who copied the scans', hint: 'Bridge: the audit console. Compare who, where and when.', done: flag('audit-solved') },
      { id: 'case-cipher', text: 'Case 4: decipher Varga’s notebook', hint: 'Laboratory: the locked notebook. The key is a name you heard on a tape in the Crew Quarters.', done: flag('cipher-solved') },
      { id: 'regulator', text: 'Find the missing reactor part', hint: 'Research Laboratory: a hidden case on the right, near the floor.', done: flag('took-regulator') },
    ],
  },
  {
    n: 4, title: 'The transmission', brief: 'It has been speaking for sixty-one years. Hear it out.',
    objectives: [
      { id: 'main', text: 'Bring the main reactor online', hint: 'Reactor Chamber: seat the regulator in the core cradle.', done: (d) => d.ship.reactor === 'online' },
      { id: 'comms', text: 'Unlock the Communications Room', hint: 'With 60% power, use the terminal: ACCESS COMMS ANTIPHON', done: (d) => d.player.unlocked.includes('comms') },
      { id: 'case-access', text: 'Case 5: take back the permissions', hint: 'Communications Room: the permission table. Follow the policy line by line.', done: flag('access-solved') },
      { id: 'fragments', text: 'Collect all three signal fragments', hint: 'Laboratory spectrograph (needs the shard), Reactor resonance tap (needs the main reactor), Communications array buffer.', done: (d) => ev('fragment-1')(d) && ev('fragment-2')(d) && ev('fragment-3')(d) },
      { id: 'decode', text: 'Decode the transmission', hint: 'Signal decoder (D). Tune each fragment until the waves overlap, then finish its pattern.', done: (d) => d.puzzles.decoded },
    ],
  },
  {
    n: 5, title: 'The truth', brief: 'There is one door left, and it opens to your name.',
    objectives: [
      { id: 'enter', text: 'Enter the Containment Chamber', hint: 'Terminal: ACCESS CONTAINMENT SEVENTH. Then go through the Laboratory or Communications.', done: (d) => d.player.visited.includes('containment') },
      { id: 'witness', text: 'Learn what became of the crew', hint: 'Containment Chamber: the suit, the six lights and the second cradle.', done: (d) => ev('okoro-tape')(d) && ev('imprints')(d) && ev('schematic')(d) },
      { id: 'case-response', text: 'Case 6: respond to the breach', hint: 'Containment Chamber: the breach console. Confirm and contain before you clean.', done: flag('response-solved') },
      { id: 'd-crew', text: 'Prove that nobody left', hint: 'Investigation board (B): connect the crew registry with the corridor camera.', done: ded('nobody-left') },
      { id: 'd-you', text: 'Work out who you are', hint: 'Investigation board: connect the crew registry with the cradle residue.', done: ded('unlisted') },
      { id: 'd-signal', text: 'Work out who the signal was for', hint: 'Investigation board: connect the seventh cradle with the decoded transmission.', done: ded('made') },
    ],
  },
  {
    n: 6, title: 'The final decision', brief: 'It is waiting for you to say something.',
    objectives: [
      { id: 'decide', text: 'Stand in the empty place and decide', hint: 'Containment Chamber: the empty place in the lattice.', done: (d) => !!d.ending.reached },
    ],
  },
]
export const ALL_OBJECTIVES = CHAPTERS.flatMap((c) => c.objectives)
export const currentChapter = (d: GameData) => CHAPTERS[d.missions.chapter - 1]
export const nextObjective = (d: GameData) => currentChapter(d).objectives.find((o) => !d.missions.done.includes(o.id))

/** Objectives can be met early and out of order; a chapter closes when all of its own are met. */
export function settleMissions(c: Ctx) {
  const m = c.d.missions
  for (const o of ALL_OBJECTIVES) {
    if (m.done.includes(o.id) || !o.done(c.d)) continue
    m.done.push(o.id)
    if (CHAPTERS[m.chapter - 1].objectives.includes(o)) c.toast(`Objective complete: ${o.text}`, 'good')
  }
  while (m.chapter < CHAPTERS.length && CHAPTERS[m.chapter - 1].objectives.every((o) => m.done.includes(o.id))) {
    m.chapter++
    const ch = CHAPTERS[m.chapter - 1]
    c.log(`Chapter ${ch.n}: ${ch.title}`, 'signal')
    c.toast(`Chapter ${ch.n}: ${ch.title}`, 'signal')
  }
}
