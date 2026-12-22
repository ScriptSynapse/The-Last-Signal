import type { EventId, GameData, Severity } from '@/types/game'
import type { Ctx } from '@/game/engine/context'

export interface EventChoice {
  id: string
  label: string
  /** What the player can see of the cost before choosing. */
  cost: string
  requires?: (d: GameData) => string | null
  apply: (c: Ctx) => void
  result: string
}
export interface EventDef {
  id: EventId
  title: string
  severity: Extract<Severity, 'warn' | 'danger' | 'signal'>
  text: string
  duration: number
  /** Oxygen lost per second while unresolved. */
  drain: number
  trigger: (d: GameData) => boolean
  choices: EventChoice[]
  timeout: { result: string; apply: (c: Ctx) => void }
}

export const EVENTS: EventDef[] = [
  {
    id: 'power-failure', title: 'Power failure', severity: 'warn', duration: 60, drain: 0.15,
    text: 'The lights die one ring at a time, from the far end of the corridor toward you. Auxiliary is overloading.',
    trigger: (d) => d.puzzles.conduitsSolved && d.player.room !== 'reactor',
    choices: [
      { id: 'reroute', label: 'Borrow from life support', cost: 'Oxygen -12', apply: (c) => c.oxygen(-12), result: 'The lights hold. The air tastes thinner.' },
      { id: 'dim', label: 'Let the lights go', cost: 'Power -10', apply: (c) => { c.power(-10); c.resonate(1) }, result: 'You wait in the dark. Something in the wall hums until the lights come back.' },
    ],
    timeout: { result: 'The breakers trip on their own. Power is down.', apply: (c) => c.power(-12) },
  },
  {
    id: 'oxygen-leak', title: 'Oxygen leak', severity: 'danger', duration: 75, drain: 0.35,
    text: 'A seam beside the laboratory door has opened to vacuum. Frost is crawling out from it.',
    trigger: (d) => d.player.room === 'lab',
    choices: [
      { id: 'hands', label: 'Hold the seam and patch it', cost: 'Oxygen -10', requires: (d) => (d.ship.oxygen < 25 ? 'Needs 25% oxygen' : null), apply: (c) => c.oxygen(-10), result: 'Your hands are blue, but the seam is closed.' },
      { id: 'vent', label: 'Blow the outer section', cost: 'Hull -12', apply: (c) => c.hull(-12), result: 'A bang, a long groan, then silence. The leak left with the wall.' },
      { id: 'sealant', label: 'Use hull sealant', cost: 'Uses 1 sealant', requires: (d) => (d.inventory.sealant ? null : 'No sealant'), apply: (c) => c.spend('sealant'), result: 'Foam roars into the gap and sets like stone.' },
    ],
    timeout: { result: 'An old bulkhead drops and pinches the leak shut, late.', apply: (c) => { c.oxygen(-12); c.hull(-4) } },
  },
  {
    id: 'movement', title: 'Movement detected', severity: 'warn', duration: 45, drain: 0,
    text: 'You take the shard and the motion sensors wake. One contact, behind you. It matches your steps exactly.',
    trigger: (d) => !!d.evidence.found.shard,
    choices: [
      { id: 'listen', label: 'Stand still and listen', cost: 'Nothing you can measure', apply: (c) => c.resonate(2), result: 'It stops when you stop. It breathes when you breathe. There is no one in the room.' },
      { id: 'lock', label: 'Seal the doors and flood the room with light', cost: 'Power -8', apply: (c) => { c.power(-8); c.resonate(-1) }, result: 'Every corner is empty. The contact is still on the screen, exactly where you are.' },
    ],
    timeout: { result: 'The contact fades. You were holding your breath.', apply: (c) => c.oxygen(-4) },
  },
  {
    id: 'reactor-instability', title: 'Reactor instability', severity: 'danger', duration: 60, drain: 0.1,
    text: 'The core takes the regulator like a gasp. The rings are spinning too fast and the floor is singing.',
    trigger: (d) => d.ship.reactor === 'online',
    choices: [
      { id: 'vent', label: 'Vent plasma through the hull', cost: 'Hull -14', apply: (c) => c.hull(-14), result: 'A white line burns down the side of the ship. The rings slow.' },
      { id: 'damp', label: 'Damp the core by hand', cost: 'Power -18', apply: (c) => c.power(-18), result: 'You lean on the brake until the note drops. Output is down, but steady.' },
      { id: 'shard', label: 'Hold up the shard', cost: 'It will notice you', requires: (d) => (d.inventory.shard ? null : 'Needs the resonant shard'), apply: (c) => c.resonate(2), result: 'The shard sings one note. The reactor finds it, and settles, like a child that has been hushed.' },
    ],
    timeout: { result: 'The core vents itself, badly.', apply: (c) => { c.hull(-10); c.power(-10) } },
  },
  {
    id: 'incoming', title: 'Unexpected transmission', severity: 'signal', duration: 45, drain: 0,
    text: 'Every speaker in the room opens at once. Static, then breathing, then someone about to speak.',
    trigger: (d) => d.player.room === 'comms',
    choices: [
      { id: 'speak', label: 'Say "I can hear you"', cost: 'It will remember', apply: (c) => c.resonate(2), result: 'The breathing stops. Then your own voice, a half-second late: "I can hear you."' },
      { id: 'mute', label: 'Cut the speakers', cost: 'Communications -10', apply: (c) => { c.comms(c.d.ship.comms - 10); c.resonate(-1) }, result: 'Silence. On the console the meters keep moving, as though it is still talking.' },
    ],
    timeout: { result: 'The channel closes with a small, disappointed click.', apply: () => {} },
  },
  {
    id: 'security', title: 'Security system activated', severity: 'danger', duration: 60, drain: 0.1,
    text: 'Red light. A flat voice: "Restricted area. State your name for the register."',
    trigger: (d) => d.player.room === 'containment',
    choices: [
      { id: 'badge', label: "Show Dahl's badge", cost: 'A lie, more or less', requires: (d) => (d.inventory.badge ? null : "Needs Dahl's badge"), apply: () => {}, result: '"Welcome back, Marek." A pause. "Welcome back, Priya. Welcome back, Tomas." It goes on until it has said all six.' },
      { id: 'honest', label: 'Say "I don\'t know"', cost: 'The truth', apply: (c) => c.resonate(2), result: '"Accepted," says the voice, and the red light softens. "Registered as: Seventh."' },
      { id: 'force', label: 'Rip out the panel', cost: 'Power -12, hull -5', apply: (c) => { c.power(-12); c.hull(-5); c.resonate(-2) }, result: 'The voice drags down to nothing. Somewhere below, something heavy shifts.' },
    ],
    timeout: { result: 'The system tires of waiting and shocks the floor.', apply: (c) => { c.power(-6); c.oxygen(-6) } },
  },
  {
    id: 'breach', title: 'Containment breach', severity: 'danger', duration: 70, drain: 0.4,
    text: 'The lattice leans toward you and the chamber wall splits. Air is rushing out past the six lights, and they are flickering.',
    trigger: (d) => !!d.evidence.found.imprints && !!d.evidence.found['okoro-tape'],
    choices: [
      { id: 'field', label: 'Throw all power to the field', cost: 'Power -20', requires: (d) => (d.ship.power < 35 ? 'Needs 35% power' : null), apply: (c) => { c.power(-20); c.resonate(1) }, result: 'The field snaps shut. Six lights steady, one after another.' },
      { id: 'bulkhead', label: 'Drop the bulkhead', cost: 'Hull -15', apply: (c) => { c.hull(-15); c.resonate(-1) }, result: 'Forty tonnes of wall comes down a metre from the walkway. The wind stops.' },
      { id: 'trust', label: 'Reach into the lattice', cost: 'Oxygen -8', apply: (c) => { c.oxygen(-8); c.resonate(3) }, result: 'Strands close over the tear, then, briefly, over your hand. They are warm.' },
    ],
    timeout: { result: 'The wall grows closed by itself. It seems to have been waiting to see what you would do.', apply: (c) => { c.oxygen(-12); c.hull(-6) } },
  },
]
export const EVENT_BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e])) as Record<EventId, EventDef>
