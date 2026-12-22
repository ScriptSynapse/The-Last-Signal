import type { EvidenceId, GameData, RoomId, ScreenId } from '@/types/game'
import { DEDUCTIONS, EVIDENCE } from '@/data/evidence'
import { ENDING_IDS } from '@/types/game'
import { endingAvailable } from '@/game/endings/endings'
import { nextObjective } from './missions'

/** One plain instruction: what to do now, and where. */
export interface Step {
  text: string
  why: string
  room?: RoomId
  spot?: string
  tool?: Extract<ScreenId, 'terminal' | 'board'>
  /** Exact terminal command, offered as a button. */
  command?: string
  /** Cards to join on the investigation board. */
  pair?: [EvidenceId, EvidenceId]
}
const at = (room: RoomId, spot: string, text: string, why: string): Step => ({ room, spot, text, why })
const type = (command: string, text: string, why: string): Step => ({ tool: 'terminal', command, text, why })
const morePower = (why: string) => type('REACTOR REBALANCE', 'Bring the power back up', why)

/** Where each piece of evidence is picked up, for when the player needs one they walked past. */
const SOURCE: Partial<Record<EvidenceId, [RoomId, string, string]>> = {
  manifest: ['bridge', 'helm', 'Read the registry console'], 'dahl-footage': ['quarters', 'locker', "Open Dahl's locker"],
  'nair-journal': ['quarters', 'nair-journal', "Read the medic's journal"], antiphon: ['lab', 'antiphon', 'Read the sealed file'],
  schematic: ['containment', 'schematic', 'Look at the second cradle'],
}
function join(d: GameData, id: (typeof DEDUCTIONS)[number]['id']): Step {
  const { pair } = DEDUCTIONS.find((x) => x.id === id)!
  const missing = pair.find((e) => !d.evidence.found[e] && SOURCE[e])
  if (missing) return at(...SOURCE[missing]!, 'You need this clue for the investigation board.')
  return { tool: 'board', pair, text: `Connect "${EVIDENCE[pair[0]].name}" with "${EVIDENCE[pair[1]].name}"`, why: 'On the board, click one card and then the other. Together they prove something.' }
}

/** Always returns something the player can do right now. A test plays the whole game by following it. */
export function nextStep(d: GameData): Step | null {
  const o = nextObjective(d), e = d.evidence.found, inv = d.inventory, p = d.ship.power
  switch (o?.id) {
    case 'cradle': return at('bridge', 'cradle', 'Look at the thing you woke up in', 'Click the bright diamond on it, or choose "Open cradle" in the list.')
    case 'first-log': return at('bridge', 'recorder', "Play the commander's recorder", 'It is the last message anyone left here.')
    case 'terminal': return type('STATUS', 'Check the ship from the terminal', 'The terminal is how you talk to the ship. Press the STATUS button below the screen to run your first command.')
    case 'aux': return at('reactor', 'conduits', 'Turn the lights back on', 'Turn the tiles until power flows from the left to both outlets on the right.')
    case 'case-phish': return at('quarters', 'phish', 'Open the shared inbox', 'Case 1. Learn how to spot a fake message.')
    case 'case-firewall': return at('reactor', 'firewall', 'Open the control network', 'Case 2. Learn how a firewall decides what gets in.')
    case 'footage': return at('quarters', 'locker', "Open Dahl's locker", 'He was head of security. He kept a camera, and a door code.')
    case 'lab': return p < 30 ? morePower('The laboratory door needs at least 30% power.') : type('ACCESS LAB 096', 'Unlock the laboratory', 'The code 096 was written on the camera case in the locker.')
    case 'antiphon': return at('lab', 'antiphon', 'Read the sealed file', "It is Dr. Varga's secret research.")
    case 'shard': return at('lab', 'artefact', 'Take the floating object', 'Everything on this ship seems to begin with it.')
    case 'sample':
      if (inv.residue) return at('lab', 'analyser', 'Test the sample in the analyser', 'It will tell you whose blood is in the cradle.')
      if (inv['swab-kit']) return at('bridge', 'cradle', 'Take a sample from your cradle', 'You are carrying a swab kit. Use it on the thing you woke up in.')
      return at('lab', 'workbench', 'Search the workbench', 'You need something to take a sample with.')
    case 'case-audit': return at('bridge', 'audit', 'Open the audit console', 'Case 3. Learn how to read a sign-in log.')
    case 'case-cipher': return e['reyes-tape'] ? at('lab', 'notebook', "Open Varga's locked notebook", 'Case 4. Learn how a cipher and its key work.') : at('quarters', 'reyes-tape', 'Play the tape on the table', 'The name on this tape is the key to a locked notebook.')
    case 'regulator': return at('lab', 'regulator', 'Open the hidden case', 'Somebody hid a part of the reactor under the desk.')
    case 'main': return at('reactor', 'core', 'Put the part back in the reactor', 'You are carrying the regulator. It belongs in the core cradle.')
    case 'comms': return p < 60 ? morePower('The next door needs at least 60% power.') : type('ACCESS COMMS ANTIPHON', 'Unlock the Communications Room', "The override word was in Varga's file.")
    case 'case-access': return at('comms', 'permissions', 'Open the permission table', 'Case 5. Learn who should be allowed to do what.')
    case 'fragments':
      if (!e['fragment-3']) return at('comms', 'buffer', 'Copy the signal from the array buffer', 'The signal is in three parts. This is one of them.')
      if (!e['fragment-1']) return at('lab', 'spectrograph', 'Put the shard under the spectrograph', 'It holds another part of the signal.')
      return at('reactor', 'tap', 'Listen at the resonance tap', 'The last part of the signal is in the heartbeat of the reactor.')
    case 'decode': return p < 60 ? morePower('The signal decoder needs at least 60% power.') : at('comms', 'decoder', 'Decode the signal', 'Match your wave to the violet one. The decoder tells you which way to move each slider.')
    case 'enter':
      if (d.player.unlocked.includes('containment')) return { room: 'containment', text: 'Go into the Containment Chamber', why: 'The door is open. Nobody has come out of there in sixty-one years.' }
      return p < 40 ? morePower('The last door needs at least 40% power.') : type('ACCESS CONTAINMENT SEVENTH', 'Unlock the last door', 'The signal called you "Seventh". The door wants to hear it.')
    case 'witness': return !e['okoro-tape'] ? at('containment', 'okoro-tape', 'Look at the pressure suit', 'Somebody sat down here and never got up.') : !e.imprints ? at('containment', 'imprints', 'Go closer to the six lights', 'There were six people in the crew.') : at('containment', 'schematic', 'Look at the second cradle', 'It is the same as yours.')
    case 'case-response': return at('containment', 'response', 'Open the breach console', 'Case 6. Learn the right order to handle an attack.')
    case 'd-crew': return join(d, 'nobody-left')
    case 'd-you': return join(d, 'unlisted')
    case 'd-signal': return join(d, 'made')
    case 'decide':
      if (ENDING_IDS.some((id) => endingAvailable(d, id)) || d.evidence.deductions.includes('dream')) return at('containment', 'lattice', 'Stand in the empty place and decide', 'This is the end of the story. You can come back and try the other endings.')
      return join(d, 'dream')
    default: return null
  }
}
