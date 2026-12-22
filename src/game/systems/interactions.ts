import type { GameData, RoomId } from '@/types/game'
import type { Ctx } from '@/game/engine/context'
import { POWER_CAP } from '@/game/engine/context'
import { canDecide } from '@/game/endings/endings'
import { ECHOES, ECHO_BY_ID } from '@/data/echoes'
import { ROOMS } from '@/data/rooms'
import { cold } from '@/game/narrative/memory'
import { rebalance } from './survival'
import { DECODER_POWER } from '@/game/puzzles/signal'

type Handler = (c: Ctx) => void
const lit = (c: Ctx) => c.d.ship.reactor !== 'dormant'

const HANDLERS: Record<string, Handler> = {
  // Bridge
  cradle: (c) => {
    const first = !c.has('saw-cradle')
    c.flag('saw-cradle')
    if (c.count('swab-kit')) {
      c.spend('swab-kit')
      c.give('residue')
      return c.card('Open cradle', 'The inside is still warm. You draw the swab along the rim and seal it. The smear is dark, and it is moving very slightly, in time with your pulse.')
    }
    c.card('Open cradle', first
      ? 'You climbed out of this less than an hour ago. You assumed it was a cryo pod.\n\nIt has no latches. It has no display, no straps and no maker’s plate. The inside is wet, and ribbed like the roof of a mouth. It was not opened. It split.'
      : 'A dark residue is drying along the rim. With something to collect it, a laboratory could tell you what it is.')
  },
  recorder: (c) => c.read('okoro-log'),
  helm: (c) => {
    if (!lit(c)) return c.card('Registry console', 'Dead glass. A sticker on the frame says REGISTRY, in human handwriting. It needs auxiliary power, and that means the Reactor Chamber.')
    c.read('manifest')
  },
  viewport: (c) => {
    c.flag('saw-viewport')
    c.card('Forward viewport', lit(c)
      ? 'With the lights on, you can find constellations in the glass. Orion’s shoulder is in the wrong place. Not by much. By about sixty years.'
      : 'A dying star and the thin bright edge of a planet no one has named. No Earth. No beacon. Your reflection looks at you a moment longer than it should.')
  },
  'bridge-terminal': (c) => c.fx.push({ kind: 'open', screen: 'terminal' }),
  audit: (c) => {
    if (!lit(c)) return c.card('Audit console', 'Dahl kept a record of every sign-in on the ship. The console needs auxiliary power.')
    c.fx.push({ kind: 'open', screen: 'audit' })
  },
  // Reactor
  conduits: (c) => {
    if (c.d.puzzles.conduitsSolved) return c.card('Conduit lattice', 'Light runs steadily from the inlet to both outlets. You did that.')
    c.fx.push({ kind: 'open', screen: 'conduits' })
  },
  firewall: (c) => {
    if (!lit(c)) return c.card('Control network', 'The console that guards the reactor controls. It needs auxiliary power.')
    c.fx.push({ kind: 'open', screen: 'firewall' })
  },
  core: (c) => {
    const { ship } = c.d
    if (ship.reactor === 'dormant') return c.card('Core cradle', 'A socket the size of your forearm, empty, with tool marks around it. Someone took out the regulator. Even so, the auxiliary conduits on the left might carry enough to wake the ship.')
    if (ship.reactor === 'auxiliary') {
      if (!c.count('regulator')) return c.card('Core cradle', `The regulator is missing, and without it the core will not go past ${POWER_CAP.auxiliary}%. Okoro would have hidden it somewhere Varga worked.\n\n${rebalance(c)}`)
      c.spend('regulator')
      ship.reactor = 'online'
      ship.power = POWER_CAP.online
      c.log('Main reactor online', 'good')
      c.toast('Main reactor online', 'good')
      c.sound('powerup')
      return
    }
    c.card('Core cradle', rebalance(c))
  },
  'reyes-log': (c) => c.read('reyes-log'),
  canister: (c) => {
    if (c.has('took-canister')) return c.card('Emergency locker', 'Empty hooks, and a laminated card that says BREATHE SLOWLY.')
    c.flag('took-canister')
    c.give('canister', 2)
    c.card('Emergency locker', 'Two oxygen canisters, still charged. Use them from your inventory (I) when the air gets thin.')
  },
  tap: (c) => {
    if (c.d.ship.reactor !== 'online') return c.card('Resonance tap', 'A listening post Reyes built out of a stethoscope and an amplifier. It is trained on the core, but the core is barely breathing. It would need the main reactor.')
    c.read('fragment-2')
  },
  // Quarters
  berths: (c) => {
    c.flag('saw-berths')
    c.card('Six berths', 'Six names on six strips of tape. Six mugs. Six pairs of boots, lined up as though everyone had gone to bed.\n\nYou look for yours. You look twice.')
  },
  phish: (c) => {
    if (!lit(c)) return c.card('Shared inbox', 'The crew’s shared message screen. It needs auxiliary power.')
    c.fx.push({ kind: 'open', screen: 'phish' })
  },
  'nair-journal': (c) => c.read('nair-journal'),
  locker: (c) => {
    if (!c.count('badge')) c.give('badge')
    if (!lit(c)) return c.card("Dahl's locker", "Marek Dahl's badge, and a camera unit with a note taped to it. The camera is dead. It needs auxiliary power.")
    c.read('dahl-footage')
  },
  'reyes-tape': (c) => c.read('reyes-tape'),
  scrubber: (c) => {
    if (c.d.ship.power < 20) return c.card('Air scrubber', 'The fan twitches and gives up. It needs 20% power.')
    if (c.d.ship.oxygen >= 90) return c.card('Air scrubber', 'The gauge is already in the green. The air smells faintly of coffee, which should not be possible.')
    c.power(-4)
    c.oxygen(40)
    c.log('Air scrubber run: oxygen +40%', 'good')
    c.sound('success')
    c.card('Air scrubber', 'It shudders, coughs out sixty-one years of dust, and starts to breathe. Oxygen is up by 40%.')
  },
  // Lab
  antiphon: (c) => c.read('antiphon'),
  artefact: (c) => {
    if (!c.count('shard')) c.give('shard')
    c.read('shard')
  },
  workbench: (c) => {
    if (c.has('searched-bench')) return c.card('Workbench', 'Burn marks, coffee rings, and a paper crane folded from a consent form nobody signed.')
    c.flag('searched-bench')
    c.give('swab-kit')
    c.give('sealant')
    c.card('Workbench', 'A sterile swab kit and a can of hull sealant.\n\nNext to them is a consent form with six names typed on it and no signatures. You think of the cradle on the Bridge, and what was drying on its rim.')
  },
  analyser: (c) => {
    if (c.d.evidence.found['cradle-sample']) return c.read('cradle-sample')
    if (!c.count('residue')) return c.card('Sample analyser', 'It is waiting for a sample tube. The last thing it was asked to compare was "all six, against each other".')
    c.spend('residue')
    c.read('cradle-sample')
  },
  regulator: (c) => {
    if (c.has('took-regulator')) return c.card('Hidden case', 'Foam cut to the shape of the regulator, and a note: "Ilse, if you found this, please think about what you are doing. A.O."')
    c.flag('took-regulator')
    c.give('regulator')
    c.card('Hidden case', 'The reactor regulator, wrapped in a commander’s jacket. Okoro hid it in the last place Varga would look: under her own desk.')
  },
  spectrograph: (c) => {
    if (c.d.evidence.found['fragment-1']) return c.read('fragment-1')
    if (!c.count('shard')) return c.card('Spectrograph', 'It is set up to read light from something about the size of a fist. The stage is empty.')
    c.read('fragment-1')
  },
  notebook: (c) => c.fx.push({ kind: 'open', screen: 'cipher' }),
  // Comms
  'yun-audio': (c) => c.read('yun-audio'),
  buffer: (c) => c.read('fragment-3'),
  decoder: (c) => c.fx.push({ kind: 'open', screen: 'decoder' }),
  permissions: (c) => c.fx.push({ kind: 'open', screen: 'access' }),
  antenna: (c) => {
    if (c.d.ship.comms >= 60) return c.card('Long-range antenna', 'Aligned on a yellow star you cannot see from here. The channel is open. Nothing has been sent yet.')
    if (c.d.ship.power < DECODER_POWER) return c.card('Long-range antenna', 'The petals strain and stall. It needs 60% power. The reactor could be rebalanced.')
    c.comms(82)
    c.log('Long-range antenna aligned on Earth', 'good')
    c.toast('Communications restored', 'good')
    c.sound('powerup')
    c.card('Long-range antenna', 'The petals open, turn, and stop. They are pointing at Earth.\n\nYou could send a message home now. You notice that the only carrier wave on offer is the one that was already here.')
  },
  // Containment
  'okoro-tape': (c) => c.read('okoro-tape'),
  imprints: (c) => c.read('imprints'),
  schematic: (c) => c.read('schematic'),
  response: (c) => c.fx.push({ kind: 'open', screen: 'response' }),
  membrane: (c) => {
    if (c.d.ship.oxygen >= 90) return c.card('Breathing membrane', 'It rises and falls in time with you. It has given you all the air you can hold.')
    if (cold(c.d)) {
      c.oxygen(25)
      c.sound('pulse')
      return c.card('Breathing membrane', 'It pulls away from your hand. After a while it gives you a short, grudging breath, the way you would feed an animal that had bitten you. Oxygen is up by 25%.')
    }
    c.oxygen(100)
    c.log('The membrane gave you air', 'signal')
    c.sound('pulse')
    c.card('Breathing membrane', 'It lifts under your palm and lets out a long breath. The air tastes of rain. Oxygen is full.')
  },
  lattice: (c) => {
    if (!canDecide(c.d)) return c.card('The empty place', 'A gap in the lattice, exactly your height. The strands around it lean in.\n\nNot yet. You do not know enough to be asked. Look at what is here, then put it together on the investigation board (B).')
    c.fx.push({ kind: 'open', screen: 'decision' })
  },
}
for (const e of ECHOES) HANDLERS[e.id] = (c) => c.fx.push({ kind: 'open', screen: 'echo' })
export const HANDLER_IDS = Object.keys(HANDLERS)
export function interact(c: Ctx, id: string) {
  const h = HANDLERS[id]
  if (!h) return
  c.sound('click')
  c.flag(`used-${id}`)
  h(c)
}

/** Echoes are only there once the ship has a reason to show them. */
export const visibleHotspots = (d: GameData, room: RoomId) => ROOMS[room].hotspots.filter((h) => !ECHO_BY_ID[h.id] || ECHO_BY_ID[h.id].appears(d))

/** Marker state: `new` draws attention, `blocked` needs something first, `done` has nothing more to give. */
export function hotspotState(d: GameData, room: RoomId, id: string): 'new' | 'blocked' | 'done' {
  const e = d.evidence.found, f = d.player.flags, inv = d.inventory, dark = d.ship.reactor === 'dormant'
  if (ECHO_BY_ID[id]) return f[`${id}-heard`] ? 'done' : 'new'
  void room
  switch (id) {
    case 'cradle': return !f['saw-cradle'] || inv['swab-kit'] ? 'new' : 'done'
    case 'recorder': return e['okoro-log'] ? 'done' : 'new'
    case 'helm': return e.manifest ? 'done' : dark ? 'blocked' : 'new'
    case 'viewport': return f['saw-viewport'] ? 'done' : 'new'
    case 'bridge-terminal': return f['ran-status'] ? 'done' : 'new'
    case 'conduits': return d.puzzles.conduitsSolved ? 'done' : 'new'
    case 'core': return d.ship.reactor === 'online' ? (d.ship.power < 85 ? 'new' : 'done') : inv.regulator ? 'new' : 'blocked'
    case 'reyes-log': case 'nair-journal': case 'reyes-tape': case 'antiphon': case 'yun-audio': case 'okoro-tape': case 'imprints': case 'schematic':
      return e[id] ? 'done' : 'new'
    case 'canister': return f['took-canister'] ? 'done' : 'new'
    case 'tap': return e['fragment-2'] ? 'done' : d.ship.reactor === 'online' ? 'new' : 'blocked'
    case 'berths': return f['saw-berths'] ? 'done' : 'new'
    case 'locker': return e['dahl-footage'] ? 'done' : dark && inv.badge ? 'blocked' : 'new'
    case 'scrubber': return d.ship.power < 20 ? 'blocked' : d.ship.oxygen < 60 ? 'new' : 'done'
    case 'artefact': return e.shard ? 'done' : 'new'
    case 'workbench': return f['searched-bench'] ? 'done' : 'new'
    case 'analyser': return e['cradle-sample'] ? 'done' : inv.residue ? 'new' : 'blocked'
    case 'regulator': return f['took-regulator'] ? 'done' : 'new'
    case 'spectrograph': return e['fragment-1'] ? 'done' : inv.shard ? 'new' : 'blocked'
    case 'buffer': return e['fragment-3'] ? 'done' : 'new'
    case 'decoder': return d.puzzles.decoded ? 'done' : 'new'
    case 'antenna': return d.ship.comms >= 60 ? 'done' : d.ship.power < 60 ? 'blocked' : 'new'
    case 'membrane': return d.ship.oxygen < 60 ? 'new' : 'done'
    case 'response': return f['response-solved'] ? 'done' : 'new'
    case 'audit': case 'phish': case 'firewall': return f[`${id}-solved`] ? 'done' : dark ? 'blocked' : 'new'
    case 'notebook': return f['cipher-solved'] ? 'done' : e['reyes-tape'] ? 'new' : 'blocked'
    case 'permissions': return f['access-solved'] ? 'done' : 'new'
    case 'lattice': return canDecide(d) ? 'new' : 'blocked'
    default: return 'done'
  }
}
