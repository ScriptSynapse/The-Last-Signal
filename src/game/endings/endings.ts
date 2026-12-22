import type { EndingId, GameData } from '@/types/game'
import type { Ctx } from '@/game/engine/context'
import { ROOMS } from '@/data/rooms'
import { DEDUCTIONS, EVIDENCE } from '@/data/evidence'
import { echoesHeard, ECHOES } from '@/data/echoes'
import { bond, cold, warm, type Bond } from '@/game/narrative/memory'
import { CASES, casesDone } from '@/data/cases'
import { MAX_SCORE, totalScore } from '@/game/systems/training'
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
  const met = d.evidence.deductions.includes(id), [a, b] = def.pair.map((e) => `"${EVIDENCE[e].name}"${d.evidence.found[e] ? '' : ` (look in the ${ROOMS[EVIDENCE[e].room].name})`}`)
  return { text: met ? `You worked out: ${def.title}` : `On the board, connect ${a} with ${b}`, met }
}
/** Earned by speaking with every echo. */
const chorus = (d: GameData, line: string) => (echoesHeard(d) === ECHOES.length ? [line] : [])
const NOUN: Record<Bond, string> = { family: 'family', friend: 'a friend', guest: 'a guest', stranger: 'a stranger', threat: 'a threat' }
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
      warm(d)
        ? 'Before the channel closes, the lattice adds something of its own. It sounds like gratitude.'
        : cold(d)
          ? 'The lattice has gone dark. It has learned from you what an open channel is worth, and it is holding its breath.'
          : 'The lattice says nothing. It only leans toward the open channel, the way a plant leans toward a window.',
      'Four years later a technician in the Atacama hears your voice, and cries, and does not know why.',
      'She plays it for a friend. He hums it on the way home.',
      d.player.flags['access-solved']
        ? 'Something is following the sound. But you had shut the outbound channel to everyone else, and what reaches Earth finds a locked door. It knocks. It is still knocking.'
        : 'Behind your message, exactly as fast as light, something is following the sound.',
      ...chorus(d, 'Under your voice, if you slow the tape, there are six others. Each of them says its own name.'),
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
      warm(d)
        ? 'It does not fight you. It asks one question, very quietly, and you find that you do not mind answering.'
        : cold(d)
          ? 'It fights you for every metre of the corridor. You taught it to be afraid, and it learned well.'
          : 'The doors try to close on you. You had already wedged them. Dahl taught you that, in a way.',
      'In the lattice, six people reach the end of a sentence.',
      'For eleven seconds there is a new star near nothing in particular. No one is looking.',
      'Then the dark closes, and for the first time in sixty-one years it is only dark.',
      ...chorus(d, 'You had spoken to each of them before the end. Not one of them asked you to stop.'),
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
      warm(d)
        ? 'Then it laughs. You know the laugh. It is Reyes, and Nair, and your own.'
        : cold(d)
          ? 'It takes a long time to answer. You have hurt it before. Then, one strand at a time, it decides to believe you.'
          : 'Then, with great care, like someone lifting a sleeping child, it begins to think with you.',
      'The hull opens like a hand. There are other rooms out there, more than there are stars, and in every one of them somebody has just looked up.',
      ...chorus(d, 'Beside you six people finish the sentences they began sixty-one years ago, and turn to hear yours.'),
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
  return [
    ['Time aboard', `${Math.floor(t / 60)} min ${t % 60} s`],
    ['Evidence recovered', `${Object.keys(d.evidence.found).length} of ${Object.keys(EVIDENCE).length}`],
    ['Deductions made', `${d.evidence.deductions.length} of ${DEDUCTIONS.length}`],
    ['Emergencies faced', `${Object.keys(d.events.resolved).length} of ${EVENTS.length}`],
    ['It thinks of you as', NOUN[bond(d)]],
    ['Security cases', `${casesDone(d)} of ${CASES.length}`],
    ['Analyst score', `${totalScore(d)} of ${MAX_SCORE}`],
    ['Echoes heard', `${echoesHeard(d)} of ${ECHOES.length}`],
  ]
}
