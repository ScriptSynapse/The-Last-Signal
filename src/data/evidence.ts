import type { DeductionId, EvidenceCategory, EvidenceId, RoomId } from '@/types/game'

export interface EvidenceDef {
  id: EvidenceId
  name: string
  category: EvidenceCategory
  room: RoomId
  /** How it is found, shown in the archive once recovered. */
  condition: string
  summary: string
  body: string
  significance: string
  related: EvidenceId[]
  audio?: boolean
  major?: boolean
}

const defs: EvidenceDef[] = [
  {
    id: 'okoro-log', name: "Commander's last entry", category: 'Crew log', room: 'bridge', audio: true, major: true,
    condition: 'Left on the recorder beside the command seat.',
    summary: 'Cmdr. Adaeze Okoro, Day 131. She shut the ship down herself.',
    body: "Okoro, Day 131. I've pulled the reactor under threshold and locked Communications and Containment. The ship can't call out if it can't draw breath. If you are hearing this, it woke you anyway. Get the lights on, you'll freeze otherwise. But do not finish what it started until you know who is asking.",
    significance: 'The blackout was deliberate. Someone was afraid of what the ship would do with power.',
    related: ['reyes-log', 'okoro-tape'],
  },
  {
    id: 'manifest', name: 'Crew registry', category: 'System log', room: 'bridge', major: true,
    condition: 'Registry console, once auxiliary power is back.',
    summary: 'Six names. The ship counts one person aboard, and does not know who.',
    body: 'SURVEY TEAM, VESSEL K-7 "ERIDU"\nOkoro, Adaeze: commander\nVarga, Ilse: xenobiology\nReyes, Tomas: reactor\nYun Seo-jin: communications\nNair, Priya: medical\nDahl, Marek: security\n\nREGISTERED CREW: 6\nREGISTERED CREW ABOARD: 0\nDEPARTURES LOGGED: 0\nPERSONS ABOARD: 1\nIDENTITY: NO MATCH',
    significance: 'No one is recorded leaving. The one person aboard is you, and you are not on the list.',
    related: ['dahl-footage', 'cradle-sample'],
  },
  {
    id: 'ship-clock', name: 'Partition 000', category: 'System log', room: 'bridge',
    condition: 'Hidden log. Run SCAN in the terminal, then open it with LOGS 000.',
    summary: "The ship's clock never stopped. It has been 61 years.",
    body: 'EMERGENCY CLOCK HALTED: DAY 131\nVESSEL CLOCK: DAY 22,411\n\nCRADLE 07: CYCLE BEGAN DAY 132\nCRADLE 07: CYCLE COMPLETE DAY 22,411\nCRADLE 07: OPENED FROM WITHIN',
    significance: 'Something started growing the day after the last crew entry. It finished this morning.',
    related: ['schematic'],
  },
  {
    id: 'reyes-log', name: "Engineer's slate", category: 'Crew log', room: 'reactor', major: true,
    condition: 'On the gantry in the Reactor Chamber.',
    summary: 'Tomas Reyes worked out what the reactor is really for.',
    body: "It isn't an engine. There's no thrust line anywhere on this ship. I followed every conduit and nine out of ten end at the same place: the chamber at the bottom. The reactor is a heart, and all it feeds is that signal. Pull the regulator and the whole thing goes quiet. Overload it, and there's no ship.",
    significance: 'The reactor powers the transmission. It can also end it.',
    related: ['okoro-log', 'fragment-2'],
  },
  {
    id: 'nair-journal', name: "Medic's journal", category: 'Crew log', room: 'quarters', major: true,
    condition: 'Under a pillow in the Crew Quarters.',
    summary: 'Dr. Priya Nair noticed that everyone was having the same dream.',
    body: 'Day 104. Fourth person this week. Same dream, same details: a round room, seven seats, and a voice asking the question you least want to answer. I have it too. Ilse says it is stress. Ilse is also the only one who has not asked me for sleeping pills. She asked me for everybody’s neural scans instead.',
    significance: 'The crew were being reached in their sleep, and Varga knew.',
    related: ['antiphon', 'reyes-tape'],
  },
  {
    id: 'dahl-footage', name: 'Corridor camera, Day 130', category: 'Security footage', room: 'quarters', major: true,
    condition: "Dahl's locker. Playback needs auxiliary power.",
    summary: 'Five people walk into Containment. None of them walk out.',
    body: '03:12 Varga enters Containment. She is smiling.\n03:16 Nair.\n03:20 Yun.\n03:24 Dahl. He looks up at his own camera and shakes his head slowly, as if to say: it’s all right.\n03:28 Reyes.\nNo one is forced. No one comes back.\n\nHandwritten on the case: "Lab door code is the day the thing started humming. 096. Commander, if I go too, burn it."',
    significance: 'The crew went willingly, four minutes apart. Also: the laboratory code is 096.',
    related: ['manifest', 'imprints'],
  },
  {
    id: 'reyes-tape', name: 'Tape for Lucía', category: 'Audio recording', room: 'quarters', audio: true,
    condition: 'Tape player on the mess table.',
    summary: 'Reyes recording a message home, with something humming behind him.',
    body: "Hola, mi vida. I know I promised you whales, but listen to this instead. Hear it? That's the ship. It started on Day 96 and now I hum it back without noticing. Yesterday I got a note wrong, and it stopped. And then it corrected me.",
    significance: 'It was listening long before anyone tried to speak to it.',
    related: ['nair-journal', 'fragment-1'],
  },
  {
    id: 'antiphon', name: 'Project ANTIPHON', category: 'Research document', room: 'lab', major: true,
    condition: 'Sealed file in the Research Laboratory.',
    summary: "Varga's unauthorised experiment: give the artefact a mind to read.",
    body: 'NOT FOR COMMANDER OKORO.\nHypothesis: the signal is one half of a conversation. An antiphon is a song sung by two choirs, and we are the missing choir.\nMethod: crew neural scans, played into the artefact while the subjects sleep.\nResult: after the first scan it stopped repeating itself. After the third it began asking questions. They are good questions. I have not told the others.\n\nMargin note: Comms override is now the project name.',
    significance: 'Varga fed the sleeping crew to the artefact. The Communications override is ANTIPHON.',
    related: ['nair-journal', 'shard'],
  },
  {
    id: 'shard', name: 'The resonant shard', category: 'Alien artefact', room: 'lab', major: true,
    condition: 'Suspended above the laboratory table.',
    summary: 'Warm, weightless, and in time with your pulse.',
    body: 'A splinter of black glass with light moving slowly inside it. It weighs nothing. When you hold your breath, the light waits. When you breathe out, it goes on.',
    significance: 'It is part of the lattice in Containment, and it behaves as if it knows you.',
    related: ['antiphon', 'imprints'],
  },
  {
    id: 'cradle-sample', name: 'Cradle residue, analysed', category: 'Biological sample', room: 'lab', major: true,
    condition: 'Swab the bridge cradle, then run the residue through the laboratory analyser.',
    summary: 'The blood in the cradle is yours. It is also everybody else’s.',
    body: 'SOURCE: CRADLE, BRIDGE\nMATCH, OKORO: 16.7%\nMATCH, VARGA: 16.7%\nMATCH, REYES: 16.7%\nMATCH, YUN: 16.6%\nMATCH, NAIR: 16.6%\nMATCH, DAHL: 16.7%\nCONTAMINATION: NONE\nDONORS: 1\nESTIMATED AGE OF TISSUE: 9 HOURS',
    significance: 'One donor who matches six people equally. You are not a survivor of the crew.',
    related: ['manifest', 'schematic'],
  },
  {
    id: 'yun-audio', name: "Yun's bearing check", category: 'Audio recording', room: 'comms', audio: true, major: true,
    condition: 'On the headset in the Communications Room.',
    summary: 'The communications officer finds where the signal comes from.',
    body: "Yun, Day 119. I've been pointing us at the wrong sky. Every time I turn the array, the bearing turns with it. So I did the stupid test: I switched the antenna off. It got louder. Bearing is zero, zero, zero. It isn't reaching us. We are standing in it.",
    significance: 'The transmission is not arriving at the ship. It starts here.',
    related: ['fragment-3'],
  },
  {
    id: 'fragment-1', name: 'Fragment I: the hum', category: 'Transmission fragment', room: 'lab',
    condition: 'Put the shard under the laboratory spectrograph.',
    summary: "A carrier wave lifted out of the shard's own light.",
    body: 'Low, regular, patient. The pattern turns a quarter circle each time it repeats. It needs tuning before it says anything.',
    significance: 'One of three parts of the transmission.',
    related: ['reyes-tape', 'transmission'],
  },
  {
    id: 'fragment-2', name: 'Fragment II: the pulse', category: 'Transmission fragment', room: 'reactor',
    condition: 'Resonance tap in the Reactor Chamber, with the main reactor online.',
    summary: 'The reactor beats in groups. Each group is one longer than the last.',
    body: 'You feel it in your teeth before you hear it. Each beat adds one more to the count.',
    significance: 'One of three parts of the transmission.',
    related: ['reyes-log', 'transmission'],
  },
  {
    id: 'fragment-3', name: 'Fragment III: the echo', category: 'Transmission fragment', room: 'comms', major: true,
    condition: 'Array buffer in the Communications Room.',
    summary: 'Received by the antenna while the antenna was switched off.',
    body: 'ARRAY STATUS AT TIME OF RECEIPT: UNPOWERED\nRANGE TO SOURCE: 41 METRES\n\nEvery other figure is the one before it, seen in a mirror.',
    significance: 'One of three parts of the transmission. The source is 41 metres away.',
    related: ['yun-audio', 'transmission'],
  },
  {
    id: 'transmission', name: 'The transmission, decoded', category: 'Transmission fragment', room: 'comms', audio: true, major: true,
    condition: 'Tune and solve all three fragments in the signal decoder.',
    summary: 'It is not a distress call. It is in your voice.',
    body: 'We are the room you were made in.\nSix spoke to us. We kept everything they said.\nYou are how we answer.\nWake, Seventh, and tell us what to say next.',
    significance: 'The voice is yours. The word SEVENTH opens Containment.',
    related: ['schematic', 'fragment-1', 'fragment-2', 'fragment-3'],
  },
  {
    id: 'okoro-tape', name: "Okoro's suit recorder", category: 'Audio recording', room: 'containment', audio: true,
    condition: 'Empty pressure suit on the Containment walkway.',
    summary: 'The commander, one day after her last entry.',
    body: "Day 132. The lights went out and it still found me. It isn't cruel. I want that on the record. It asked if I was lonely, and it was the first one in a month to ask. I said I'd stay until it had someone to talk to. Then I sat down. It's growing something up on my bridge. If that's you, hello. You have my mother's stubbornness. Use it.",
    significance: 'Okoro was the sixth. She went in knowing about you.',
    related: ['okoro-log', 'imprints'],
  },
  {
    id: 'imprints', name: 'The six lights', category: 'Alien artefact', room: 'containment', major: true,
    condition: 'Seen up close in the Containment Chamber.',
    summary: 'Each light in the lattice is a person, still talking.',
    body: 'Come close to one and you know how Reyes takes his coffee. Come close to another and you know what Dahl was sorry for. They are not in pain. They are in the middle of a sentence, and they have been for sixty-one years.',
    significance: 'The crew did not die in the way you feared, and they did not survive in the way you hoped.',
    related: ['shard', 'okoro-tape', 'dahl-footage'],
  },
  {
    id: 'schematic', name: 'The seventh cradle', category: 'Research document', room: 'containment', major: true,
    condition: 'Etched into the second cradle in the Containment Chamber.',
    summary: 'Growth diagrams. The last one has your hands.',
    body: 'Rows of glyphs, each with a figure beside it. First a smear. Then a curl. Then something with a spine. The last figure stands upright with one palm raised, and the scar across the thumb is the scar across your thumb.\n\nDahl got that scar opening a tin when he was nine.',
    significance: 'You were built here, over sixty-one years, out of what the crew remembered.',
    related: ['transmission', 'cradle-sample', 'ship-clock'],
  },
  {
    id: 'audit-trail', name: 'Audit trail, Day 112', category: 'System log', room: 'bridge',
    condition: 'Optional. Work through the audit console on the Bridge.',
    summary: 'The night the neural scans were copied, and by whom.',
    body: '02:11 NAIR, LABORATORY: SIGN IN FAILED (x3)\n02:13 NAIR, LABORATORY: SIGN IN OK\n02:14 NAIR, QUARTERS: ASLEEP\n02:20 NAIR, LABORATORY: 6 SCANS COPIED\n02:31 VARGA, LABORATORY: DOOR, LEAVING\n\nFINDING: ACCOUNT MISUSE',
    significance: 'Varga guessed the medic’s password. The crew never agreed to any of it.',
    related: ['nair-journal', 'antiphon', 'varga-note'],
  },
  {
    id: 'varga-note', name: "Varga's notebook, deciphered", category: 'Research document', room: 'lab',
    condition: 'Optional. Find the key to the locked notebook in the Laboratory.',
    summary: 'The page she did not want Okoro to read.',
    body: 'It asked whose dreams these were. I said they were mine. It knew I was lying, and it was kind about it.\n\nI have used the name Tomas sings to as the key, because it is the only word on this ship that nobody has ever said in anger.',
    significance: 'The intelligence could tell truth from lies, and it forgave.',
    related: ['antiphon', 'reyes-tape', 'audit-trail'],
  },
]
export const EVIDENCE = Object.fromEntries(defs.map((d) => [d.id, d])) as Record<EvidenceId, EvidenceDef>

export interface DeductionDef { id: DeductionId; pair: [EvidenceId, EvidenceId]; title: string; text: string; enables: string }
export const DEDUCTIONS: DeductionDef[] = [
  { id: 'nobody-left', pair: ['manifest', 'dahl-footage'], title: 'Nobody left the ship', text: 'No departures were ever logged, and five of them are on camera walking into Containment. The crew are still aboard.', enables: 'The truth about the crew' },
  { id: 'starved', pair: ['okoro-log', 'reyes-log'], title: 'She starved it on purpose', text: "The reactor only feeds the signal. Okoro didn't lose power, she cut its throat. The same machine could finish the job.", enables: 'Ending: Termination' },
  { id: 'dream', pair: ['nair-journal', 'antiphon'], title: 'The dream was the experiment', text: 'Varga played sleeping minds into the artefact, and it learned to talk by asking them questions. It can be answered.', enables: 'Ending: Contact' },
  { id: 'inside', pair: ['yun-audio', 'fragment-3'], title: 'The call is coming from inside', text: 'Zero bearing, 41 metres, antenna off. The ship is not relaying the signal. The ship is the signal, and any message you send will carry it.', enables: 'Ending: Transmission' },
  { id: 'unlisted', pair: ['manifest', 'cradle-sample'], title: 'You are not on the list', text: 'Six names, no match. One donor, six matches. You were never crew. You are what is left when you add them together.', enables: 'The truth about you' },
  { id: 'made', pair: ['schematic', 'transmission'], title: 'It was calling you', text: 'It was never a distress call. For sixty-one years the ship has been saying one thing to one person: wake up.', enables: 'The truth about the signal' },
]
