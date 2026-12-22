import type { GameData, RoomId } from '@/types/game'
import type { Vec3 } from './rooms'

export interface EchoReply { id: string; text: string; answer: string; resonance: number }
export interface EchoDef {
  id: string
  name: string
  role: string
  room: RoomId
  /** Matches this person's light in the lattice. */
  color: string
  pos: Vec3
  turn: number
  height: number
  /** Arm angles in radians: left, right. */
  arms: [number, number]
  appears: (d: GameData) => boolean
  opening: string
  replies: [EchoReply, EchoReply]
}
/** Six people, replayed by the ship. They never quite say what the player is, but they all notice something familiar. */
export const ECHOES: EchoDef[] = [
  {
    id: 'echo-okoro', name: 'Okoro', role: 'Commander', room: 'bridge', color: '#9fc4ff', pos: [2.5, 0, -0.1], turn: -0.35, height: 1.02, arms: [0.12, 0.12],
    appears: (d) => d.ship.reactor !== 'dormant',
    opening: 'She stands with her hands behind her back, looking past you at the stars.\n\n"I gave an order I could not explain to anyone. I turned off the lights on five people I loved. Tell me something. If you had been here, would you have stopped me?"',
    replies: [
      { id: 'no', text: '"No. You were right to be afraid."', answer: 'She nods once, the way you nod when you agree with yourself.\n\n"Good. Stay afraid. Just do not let it do your thinking for you."', resonance: -1 },
      { id: 'yes', text: '"Yes. They were not finished talking."', answer: 'She turns and really looks at you.\n\n"That is what my mother would have said. In exactly that voice."', resonance: 1 },
    ],
  },
  {
    id: 'echo-reyes', name: 'Reyes', role: 'Reactor engineer', room: 'reactor', color: '#ffb574', pos: [-1.6, 0, -0.9], turn: 0.5, height: 1, arms: [0.2, 1.1],
    appears: (d) => d.puzzles.conduitsSolved,
    opening: 'He has one palm raised to the core, as if warming it at a fire. He is humming.\n\n"You did the conduits in the wrong order. So did I, the first time. Same tile and everything. Funny, no? Do you hum when you work?"',
    replies: [
      { id: 'hum', text: 'Hum the tune back to him', answer: 'You do not know the tune. You hum it anyway, all the way to the end.\n\nHe stops smiling. "I never recorded the ending," he says.', resonance: 1 },
      { id: 'quiet', text: '"I work in silence."', answer: '"Then who was that just now?" he asks, and flickers, and goes back to his humming.', resonance: 0 },
    ],
  },
  {
    id: 'echo-nair', name: 'Nair', role: 'Medic', room: 'quarters', color: '#8fe8d8', pos: [-1.35, 0, -1.8], turn: 0.3, height: 0.94, arms: [0.5, 0.5],
    appears: (d) => !!d.evidence.found['nair-journal'],
    opening: 'She is counting berths, and she counts you.\n\n"Pulse a little fast. Pupils fine. You are not sleeping, are you? When you do, there is a round room. Someone asks you a question. What do they ask?"',
    replies: [
      { id: 'tell', text: '"They ask who I am."', answer: '"Ah," she says, very gently. "They asked us that too. The difference is, I think they already knew our answer. I think they are hoping for yours."', resonance: 1 },
      { id: 'refuse', text: '"I do not dream."', answer: '"Everyone says that on day one." She writes something down. The page is blank, and the handwriting on the cover is yours.', resonance: -1 },
    ],
  },
  {
    id: 'echo-varga', name: 'Varga', role: 'Xenobiologist', room: 'lab', color: '#ff8a7a', pos: [-1.9, 0, -0.8], turn: 0.4, height: 0.98, arms: [0.9, 0.3],
    appears: (d) => !!d.evidence.found.antiphon,
    opening: 'She does not seem surprised to see you. She seems relieved.\n\n"Everyone who reads that file wants to know whether I am sorry. You read it. You are standing there because of it, more than you know. So ask me."',
    replies: [
      { id: 'sorry', text: '"Are you sorry?"', answer: '"I am sorry I did not ask them first. I am not sorry for the question." She reaches toward your face and stops short. "And I cannot be sorry for the answer. Look at it."', resonance: 0 },
      { id: 'why', text: '"What did it say, the first time?"', answer: '"It said: are you the only one?" Her outline shakes. "Sixty years of maths to reach another mind, and it was only lonely. Do not hurt it, if you can help it."', resonance: 1 },
    ],
  },
  {
    id: 'echo-yun', name: 'Yun', role: 'Communications', room: 'comms', color: '#e8d48a', pos: [1.9, 0, 0.7], turn: -0.4, height: 0.95, arms: [0.15, 1.3],
    appears: (d) => !!d.evidence.found['yun-audio'],
    opening: 'One hand is pressed to an earpiece that is not there.\n\n"Shh. It takes a breath before it speaks, did you notice? Only people do that. Machines do not need to. I used to talk to it on the night shift. Is that strange?"',
    replies: [
      { id: 'no', text: '"No. I have been talking to it too."', answer: '"And it answers more to you than it ever did to me." No jealousy in it, only wonder. "It must like your voice. It should. It worked on it for long enough."', resonance: 1 },
      { id: 'yes', text: '"You should have reported it."', answer: '"I did. I reported it to the only one listening." The earpiece hand drops. Every speaker in the room clicks off, one by one.', resonance: -1 },
    ],
  },
  {
    id: 'echo-dahl', name: 'Dahl', role: 'Security', room: 'containment', color: '#c9a0ff', pos: [-1.2, 0, -0.6], turn: 0.35, height: 1.06, arms: [0.1, 0.1],
    appears: (d) => !!d.events.resolved.security,
    opening: 'He blocks the walkway out of habit, then notices, and steps aside.\n\n"My job was keeping things out. Thirty years. Then a door opened, and I heard my brother on the other side, and he has been dead since I was twenty. What would you have done?"',
    replies: [
      { id: 'go', text: '"I would have gone in."', answer: 'He breathes out as if he had been holding it for sixty-one years.\n\n"Then I was not a fool." He looks at the scar on your thumb, then at his own. "Mind the edge. You always cut yourself on tins."', resonance: 1 },
      { id: 'stay', text: '"I would have closed the door."', answer: '"Then you are better at my job than I was." He salutes. Halfway through, you find that you are saluting too.', resonance: 0 },
    ],
  },
]
export const ECHO_BY_ID = Object.fromEntries(ECHOES.map((e) => [e.id, e])) as Record<string, EchoDef>
export const echoIn = (room: RoomId) => ECHOES.find((e) => e.room === room)!
export const echoesHeard = (d: GameData) => ECHOES.filter((e) => d.player.flags[`${e.id}-heard`]).length
