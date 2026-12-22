import type { RoomId } from '@/types/game'
import { ROOM_IDS } from '@/types/game'
import type { Ctx } from '@/game/engine/context'
import { POWER_CAP } from '@/game/engine/context'
import { EVIDENCE } from '@/data/evidence'
import { ROOMS } from '@/data/rooms'
import { decoderBlocker } from './decoder'
import { hotspotState, visibleHotspots } from './interactions'
import { rebalance } from './survival'

export interface TerminalResult { lines: string[]; ok: boolean; clear?: boolean; exit?: boolean }
const ok = (...lines: string[]): TerminalResult => ({ lines, ok: true })
const err = (...lines: string[]): TerminalResult => ({ lines, ok: false })
const bar = (v: number) => '█'.repeat(Math.round(v / 10)).padEnd(10, '░') + ` ${Math.round(v)}%`

const CODES: Partial<Record<RoomId, { code: string; power: number; prompt: string }>> = {
  lab: { code: '096', power: 30, prompt: 'Three-digit security code required.' },
  comms: { code: 'ANTIPHON', power: 60, prompt: 'Commander override in place. Override word required.' },
  containment: { code: 'SEVENTH', power: 40, prompt: 'This lock does not take codes. It asks: WHO IS THERE?' },
}
const findRoom = (word?: string): RoomId | undefined =>
  word ? ROOM_IDS.find((r) => r.startsWith(word.toLowerCase()) || ROOMS[r].name.toLowerCase().startsWith(word.toLowerCase())) : undefined

export const COMMANDS = ['HELP', 'STATUS', 'SCAN', 'MAP', 'LOGS', 'ACCESS', 'DECODE', 'REACTOR', 'COMMUNICATIONS', 'CLEAR', 'EXIT']

export function runCommand(c: Ctx, input: string): TerminalResult {
  const [cmd = '', ...args] = input.trim().toUpperCase().split(/\s+/)
  const { d } = c
  switch (cmd) {
    case '': return ok()
    case 'HELP': return ok(
      'STATUS                  ship systems',
      'SCAN                    sweep the current room',
      'MAP                     decks and doors',
      'LOGS [number]           list system logs, or open one',
      'ACCESS <room> <code>    release a locked door',
      'DECODE                  signal decoder status',
      'REACTOR [REBALANCE]     reactor status, or restore full output',
      'COMMUNICATIONS          antenna and bearing',
      'CLEAR, EXIT')
    case 'STATUS':
      c.flag('ran-status')
      return ok(
        `POWER   ${bar(d.ship.power)}  (limit ${POWER_CAP[d.ship.reactor]}%)`,
        `OXYGEN  ${bar(d.ship.oxygen)}`,
        `HULL    ${bar(d.ship.hull)}`,
        `COMMS   ${bar(d.ship.comms)}`,
        `REACTOR ${d.ship.reactor.toUpperCase()}`,
        `EMERGENCY CLOCK: DAY 131 (HALTED)`,
        d.ship.reactor === 'dormant' ? 'ADVICE: restore auxiliary power in the Reactor Chamber.' : 'LIFE SUPPORT: 1 occupant.')
    case 'SCAN': {
      const room = ROOMS[d.player.room]
      const left = visibleHotspots(d, room.id).filter((h) => hotspotState(d, room.id, h.id) !== 'done')
      const lines = [`SWEEP: ${room.name.toUpperCase()}`, ...(left.length ? left.map((h) => `  - ${h.label}${hotspotState(d, room.id, h.id) === 'blocked' ? ' (not ready)' : ''}`) : ['  nothing further'])]
      if (d.ship.reactor !== 'dormant' && !c.has('partition')) {
        c.flag('partition')
        c.log('Hidden log partition found: 000', 'signal')
        lines.push('', 'ANOMALY: unlisted log partition found. Try LOGS 000.')
      } else if (d.ship.reactor === 'dormant') lines.push('Deep scan unavailable: insufficient power.')
      return ok(...lines)
    }
    case 'MAP': return ok(...ROOM_IDS.map((r) => {
      const state = d.player.room === r ? 'YOU ARE HERE' : d.player.unlocked.includes(r) ? 'open' : 'LOCKED'
      return `${ROOMS[r].sector}  ${ROOMS[r].name.padEnd(24)}${state}`
    }))
    case 'LOGS': {
      if (!args[0]) return ok(
        '001  Emergency protocol       open',
        '002  Life support             open',
        '003  Door register            open',
        ...(c.has('partition') ? ['000  [no title]               HIDDEN'] : []),
        'Open one with LOGS <number>.')
      switch (args[0]) {
        case '000':
          if (!c.has('partition')) return err('No such log.')
          c.find('ship-clock')
          return ok(...EVIDENCE['ship-clock'].body.split('\n'))
        case '001': return ok('Emergency protocol started DAY 131, 04:10.', 'Authorised by: OKORO.', 'Reason given: "It can\'t call out if it can\'t breathe."')
        case '002': return ok('Occupants breathing, DAY 130: 6', 'Occupants breathing, DAY 131: 1', 'Occupants breathing, DAY 132: 0', 'Occupants breathing, today: 1')
        case '003': return ok('OUTER AIRLOCK: last opened DAY 1.', 'It has not been opened since.')
        default: return err(`No log numbered ${args[0]}.`)
      }
    }
    case 'ACCESS': {
      const room = findRoom(args[0])
      if (!args[0]) return err('Usage: ACCESS <room> <code>')
      if (!room) return err(`Unknown room: ${args[0]}. Use MAP to list rooms.`)
      if (d.player.unlocked.includes(room)) return ok(`${ROOMS[room].name} is already open.`)
      const lock = CODES[room]!
      if (d.ship.power < lock.power) return err(`Door motors need ${lock.power}% power. Current: ${Math.round(d.ship.power)}%.`)
      if (!args[1]) return err(lock.prompt)
      if (args[1] !== lock.code) return err('Refused.', lock.prompt)
      if (room === 'containment' && !d.puzzles.decoded) return err('The lock hesitates. Then: "You have not listened yet."')
      c.unlock(room)
      return ok(room === 'containment' ? 'HELLO, SEVENTH.' : 'Accepted.', `${ROOMS[room].name} unlocked.`)
    }
    case 'DECODE': {
      const got = (['fragment-1', 'fragment-2', 'fragment-3'] as const).map((id, i) => `FRAGMENT ${i + 1}: ${!d.evidence.found[id] ? 'not recovered' : d.puzzles.signal[id].solved ? 'solved' : 'recovered'}`)
      if (d.puzzles.decoded) return ok('DECODED:', ...EVIDENCE.transmission.body.split('\n'))
      const block = decoderBlocker(d)
      if (block) return err(...got, block)
      c.fx.push({ kind: 'open', screen: 'decoder' })
      return ok(...got, 'Opening decoder.')
    }
    case 'REACTOR':
      if (args[0] === 'REBALANCE') return d.ship.reactor === 'dormant' ? err(rebalance(c)) : ok(rebalance(c))
      if (args[0]) return err('Usage: REACTOR or REACTOR REBALANCE')
      return ok(`STAGE   ${d.ship.reactor.toUpperCase()}`, `OUTPUT  ${bar(d.ship.power)}`,
        d.ship.reactor === 'dormant' ? 'Conduit lattice is out of alignment.' : d.ship.reactor === 'auxiliary' ? 'Regulator missing. Main output unavailable.' : 'Regulator seated. All rings turning.')
    case 'COMMUNICATIONS': case 'COMMS':
      if (d.ship.power < 60) return err(`Array offline. Needs 60% power. Current: ${Math.round(d.ship.power)}%.`, 'Note: a transmission is being received anyway.')
      return ok(`ANTENNA  ${d.ship.comms >= 60 ? 'aligned on Earth' : 'not aligned'}`, `CHANNEL  ${bar(d.ship.comms)}`,
        d.evidence.found['yun-audio'] ? 'BEARING  000 000 000' : 'BEARING  turns with the array')
    case 'CLEAR': return { lines: [], ok: true, clear: true }
    case 'EXIT': return { lines: [], ok: true, exit: true }
    case 'WHOAMI': return ok(d.evidence.deductions.includes('unlisted') ? 'ALL OF THEM.' : 'NO MATCH.')
    case 'HELLO': c.resonate(1); return ok('HELLO.', '(This response was not generated by the terminal.)')
    default: {
      const near = COMMANDS.find((x) => x.startsWith(cmd.slice(0, 3)))
      return err(`Unknown command: ${cmd}.`, near ? `Did you mean ${near}?` : 'Type HELP for a list.')
    }
  }
}
