import type { EventId, GameData, RoomId } from '@/types/game'
import type { Ctx } from '@/game/engine/context'

export type Bond = 'family' | 'friend' | 'guest' | 'stranger' | 'threat'
/** What the ship makes of the player, from everything they have chosen so far. */
export const bond = (d: GameData): Bond => {
  const r = d.player.resonance
  return r >= 8 ? 'family' : r >= 4 ? 'friend' : r >= 1 ? 'guest' : r >= -1 ? 'stranger' : 'threat'
}
export const warm = (d: GameData) => d.player.resonance >= 4
export const cold = (d: GameData) => d.player.resonance <= -2
export const BOND_TEXT: Record<Bond, string> = { family: 'It trusts you', friend: 'It is fond of you', guest: 'It is curious about you', stranger: 'It is watching you', threat: 'It is wary of you' }

/** One line per choice, shown at the end: proof that somebody was paying attention. */
export const MEMORIES: Record<EventId, Record<string, string>> = {
  'power-failure': { reroute: 'You took air so you would not have to sit in the dark.', dim: 'You sat in the dark, and let it hum to you.', timeout: 'You let the lights fail, and waited to see who would fix them.' },
  'oxygen-leak': { hands: 'You held its wound shut with your bare hands.', vent: 'You cut away a part of it to save yourself.', sealant: 'You mended it and moved on, like someone who lives here.', timeout: 'It was bleeding, and you watched.' },
  movement: { listen: 'You stood still, and let it stand beside you.', lock: 'You turned every light on it, and it had nowhere to hide.', timeout: 'You held your breath and hoped it would leave.' },
  'reactor-instability': { vent: 'You burned its side to calm its heart.', damp: 'You slowed its heart with your own two hands.', shard: 'You sang it one note, and it went quiet.', timeout: 'Its heart raced, and you let it.' },
  incoming: { speak: 'It called, and you answered.', mute: 'It called, and you switched it off.', timeout: 'It called. You did not know what to say.' },
  security: { badge: "You gave it a dead man's name.", honest: 'You told it that you did not know who you were.', force: 'You tore out its voice.', timeout: 'It asked your name three times.' },
  breach: { field: 'You gave it all your light when it was coming apart.', bulkhead: 'You dropped a wall between you and them.', trust: 'You reached in, and it held your hand.', timeout: 'You let it heal alone.' },
}
export const memories = (d: GameData) => (Object.entries(d.events.resolved) as [EventId, string][]).map(([e, c]) => MEMORIES[e][c]).filter(Boolean)

interface Reaction { id: string; room: RoomId; when: (d: GameData) => boolean; title: string; text: string; effect?: (c: Ctx) => void }
const chose = (e: EventId, ...c: string[]) => (d: GameData) => c.includes(d.events.resolved[e] ?? '')

/** Consequences that come back later. At most one plays each time the player walks into a room. */
export const REACTIONS: Reaction[] = [
  { id: 'lights', room: 'bridge', when: chose('power-failure', 'dim'), title: 'Someone left a light on', text: 'The lamps ahead of you brighten before you reach them, one at a time, at walking pace.\n\nYou sat with it in the dark. It seems to have decided that you should not have to again.', effect: (c) => c.power(8) },
  { id: 'vents', room: 'bridge', when: chose('power-failure', 'reroute'), title: 'The vents close', text: 'The air grilles fold shut as you pass and open again behind you.\n\nYou took breath from the ship to keep the lamps lit. It noticed where the breath went.', effect: (c) => c.oxygen(-6) },
  { id: 'scar', room: 'lab', when: (d) => chose('oxygen-leak', 'vent')(d) && !!d.inventory.residue, title: 'A scar in the wall', text: 'The place where you blew out the section has closed over with something pale and new. It flinches when you walk by.' },
  { id: 'mended', room: 'lab', when: (d) => chose('oxygen-leak', 'hands', 'sealant')(d) && !!d.inventory.residue, title: 'The mended seam', text: 'The seam you closed has healed in the shape of two hands, pressed flat. They are your size.', effect: (c) => c.hull(6) },
  { id: 'steps', room: 'comms', when: chose('movement', 'listen'), title: 'Company', text: 'The footsteps are back, half a pace behind. When you slow down for a loose plate in the floor, a light comes on over it.', effect: (c) => c.oxygen(12) },
  { id: 'shy', room: 'comms', when: chose('movement', 'lock'), title: 'No footsteps', text: 'You listen for the thing that walked with you. Nothing. The motion tracker shows one contact, in the farthest corner of the ship, keeping very still.' },
  { id: 'reply', room: 'containment', when: chose('incoming', 'speak'), title: 'On the wall, in condensation', text: 'Letters form on the cold metal beside the door, slowly, by someone who has only ever seen writing from the other side:\n\nI CAN HEAR YOU TOO', effect: (c) => c.resonate(1) },
  { id: 'silence', room: 'containment', when: chose('incoming', 'mute'), title: 'It has stopped trying', text: 'Every speaker you pass is already off. Nobody switched them off but you, and you only did it once.' },
]
export function reactOnEntry(c: Ctx) {
  const r = REACTIONS.find((x) => x.room === c.d.player.room && !c.has(`memory-${x.id}`) && x.when(c.d))
  if (!r) return
  c.flag(`memory-${r.id}`)
  r.effect?.(c)
  c.log(r.title, 'signal')
  c.card(r.title, r.text)
  c.sound('pulse')
}
/** A ship that likes you will not let you suffocate. Once. */
export function rescue(c: Ctx) {
  if (c.has('memory-rescue') || !warm(c.d) || c.d.ship.oxygen > 18) return
  c.flag('memory-rescue')
  c.oxygen(35)
  c.log('The ship gave you air', 'signal')
  c.card('A breath that is not yours', 'Your knees go. Then the wall beside you swells, and sighs, and the air is suddenly thick and warm and smells of rain.\n\nYou did not ask. It has been keeping count for you.')
  c.sound('pulse')
}
