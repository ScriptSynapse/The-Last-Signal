import type { EndingId, GameData } from '@/types/game'
import type { Ctx } from '@/game/engine/context'
import { DEDUCTIONS, EVIDENCE } from '@/data/evidence'
import { EVENTS } from '@/game/events/eventDefs'

export interface Requirement { text: string; met: boolean }
export interface EndingDef {
  id: EndingId
  title: string
  act: string
  pitch: string
  requirements: (d: GameData) => Requirement[]
  lines: (d: GameData) => string[]
  epitaph: string
}
const knows = (d: GameData, id: GameData['evidence']['deductions'][number]) => {
  const def = DEDUCTIONS.find((x) => x.id === id)!
  return { text: `Deduction: ${def.title}`, met: d.evidence.deductions.includes(id) }
}
export const ENDINGS: Record<EndingId, EndingDef> = {
  transmission: {
    id: 'transmission', title: 'Transmission', act: 'Warn Earth',
    pitch: 'Point the long-range antenna home and tell them never to come here. The only carrier you have is the signal itself.',
    requirements: (d) => [
      knows(d, 'inside'),
      { text: 'Long-range antenna aligned (Communications Room)', met: d.ship.comms >= 60 },
      { text: 'Power at 60% or more', met: d.ship.power >= 60 },
    ],
    lines: (d) => [
      'You say it plainly, the way Okoro would have. Six names. One warning. Do not come.',
      'The antenna swings, and for the first time in sixty-one years the ship points away from itself.',
      d.player.resonance >= 4
        ? 'Before the channel closes, the lattice adds something of its own. It sounds like gratitude.'
        : 'The lattice says nothing. It only leans toward the open channel, the way a plant leans toward a window.',
      'Four years later a technician in the Atacama hears your voice, and cries, and does not know why.',
      'She plays it for a friend. He hums it on the way home.',
      'Behind your message, exactly as fast as light, something is following the sound.',
    ],
    epitaph: 'The warning arrived. So did what it warned about.',
  },
  termination: {
    id: 'termination', title: 'Termination', act: 'Overload the reactor',
    pitch: 'Lock the regulator open and let the heart burst. The signal ends, and so does everything that carries it.',
    requirements: (d) => [
      knows(d, 'starved'),
      { text: 'Main reactor online', met: d.ship.reactor === 'online' },
    ],
    lines: (d) => [
      'You take the regulator out of its cradle and throw it as far down the shaft as you can.',
      'The rings go from a hum to a note, and from a note to a light.',
      d.player.resonance >= 4
        ? 'It does not fight you. It asks one question, very quietly, and you find that you do not mind answering.'
        : 'The doors try to close on you. You had already wedged them. Dahl taught you that, in a way.',
      'In the lattice, six people reach the end of a sentence.',
      'For eleven seconds there is a new star near nothing in particular. No one is looking.',
      'Then the dark closes, and for the first time in sixty-one years it is only dark.',
    ],
    epitaph: 'The signal has stopped. No one will ever know what it cost.',
  },
  contact: {
    id: 'contact', title: 'Contact', act: 'Answer it',
    pitch: 'Set the shard in the empty place, sit down among the six, and say something back.',
    requirements: (d) => [
      knows(d, 'dream'),
      { text: 'Six lights witnessed (Containment Chamber)', met: !!d.evidence.found.imprints },
      { text: 'Resonant shard in your possession', met: !!d.inventory.shard },
    ],
    lines: (d) => [
      'The shard slides home without a sound. Seven lights.',
      'You had prepared something to say. What comes out is: "Are you lonely too?"',
      'Every surface of the ship goes still.',
      d.player.resonance >= 4
        ? 'Then it laughs. You know the laugh. It is Reyes, and Nair, and your own.'
        : 'Then, with great care, like someone lifting a sleeping child, it begins to think with you.',
      'The hull opens like a hand. There are other rooms out there, more than there are stars, and in every one of them somebody has just looked up.',
      'WE HEARD YOU, says the dark. SAY MORE.',
    ],
    epitaph: 'Contact established. The conversation is still going.',
  },
}
export const endingAvailable = (d: GameData, id: EndingId) => ENDINGS[id].requirements(d).every((r) => r.met)
export const canDecide = (d: GameData) => d.missions.chapter >= 6

export function chooseEnding(c: Ctx, id: EndingId) {
  if (!canDecide(c.d) || !endingAvailable(c.d, id) || c.d.ending.reached) return
  c.d.ending.reached = id
  if (!c.d.ending.seen.includes(id)) c.d.ending.seen.push(id)
  c.d.events.active = null
  c.log(`Final decision: ${ENDINGS[id].title}`, 'signal')
  c.d.missions.done.push('decide')
}
export function missionStats(d: GameData): [string, string][] {
  const t = Math.floor(d.player.seconds)
  const r = d.player.resonance
  return [
    ['Time aboard', `${Math.floor(t / 60)} min ${t % 60} s`],
    ['Evidence recovered', `${Object.keys(d.evidence.found).length} of ${Object.keys(EVIDENCE).length}`],
    ['Deductions made', `${d.evidence.deductions.length} of ${DEDUCTIONS.length}`],
    ['Emergencies faced', `${Object.keys(d.events.resolved).length} of ${EVENTS.length}`],
    ['Blackouts', String(d.player.blackouts)],
    ['Hull at the end', `${Math.round(d.ship.hull)}%`],
    ['Oxygen at the end', `${Math.round(d.ship.oxygen)}%`],
    ['It thinks of you as', r >= 7 ? 'family' : r >= 4 ? 'a friend' : r >= 1 ? 'a guest' : 'a stranger'],
  ]
}
