import type { RoomId } from '@/types/game'

export type Vec3 = [number, number, number]
export interface HotspotDef {
  id: string
  label: string
  verb: string
  pos: Vec3
}
export interface RoomDef {
  id: RoomId
  index: number
  name: string
  sector: string
  description: string
  accent: string
  exits: { to: RoomId; pos: Vec3 }[]
  hotspots: HotspotDef[]
  /** Position on the 2D deck plan, 0-100. */
  map: [number, number]
}

/** Camera stands near [0, 1.7, 6] looking toward -Z in every room; doors and hotspots are placed around that. */
export const ROOMS: Record<RoomId, RoomDef> = {
  bridge: {
    id: 'bridge', index: 1, name: 'Bridge', sector: 'A-01', accent: '#20DCCB', map: [50, 14],
    description: 'A command deck built for hands that were not human. Six Earth-made consoles are bolted to the floor between the ribs.',
    exits: [
      { to: 'reactor', pos: [-6.1, 0, -1.2] },
      { to: 'quarters', pos: [6.1, 0, -1.2] },
      { to: 'comms', pos: [6.4, 0, 3] },
    ],
    hotspots: [
      { id: 'cradle', label: 'Open cradle', verb: 'Examine', pos: [-3.5, 1.1, 1.6] },
      { id: 'recorder', label: "Commander's recorder", verb: 'Play', pos: [-1.5, 1.25, -1.3] },
      { id: 'helm', label: 'Registry console', verb: 'Read', pos: [1.6, 1.25, -1.3] },
      { id: 'viewport', label: 'Forward viewport', verb: 'Look out', pos: [0, 3.1, -6.5] },
      { id: 'bridge-terminal', label: 'System terminal', verb: 'Use', pos: [3.6, 1.35, 1.4] },
      { id: 'audit', label: 'Audit console', verb: 'Analyse', pos: [-4.2, 1.35, -2.5] },
      { id: 'echo-okoro', label: 'Echo of Okoro', verb: 'Speak to', pos: [2.5, 2.05, -0.1] },
    ],
  },
  reactor: {
    id: 'reactor', index: 2, name: 'Reactor Chamber', sector: 'C-04', accent: '#E5A64D', map: [18, 42],
    description: 'A shaft around a caged ember. The rings should be turning. Someone made sure they stopped.',
    exits: [
      { to: 'bridge', pos: [6.1, 0, -1.2] },
      { to: 'quarters', pos: [6.4, 0, 3] },
    ],
    hotspots: [
      { id: 'conduits', label: 'Conduit lattice', verb: 'Route', pos: [-3.3, 1.4, 0.6] },
      { id: 'core', label: 'Core cradle', verb: 'Work on', pos: [0, 1.0, -1.9] },
      { id: 'reyes-log', label: "Engineer's slate", verb: 'Read', pos: [2.5, 1.15, 0.6] },
      { id: 'canister', label: 'Emergency locker', verb: 'Open', pos: [3.9, 1.5, 1.9] },
      { id: 'tap', label: 'Resonance tap', verb: 'Listen', pos: [-4.7, 2.7, -2.6] },
      { id: 'firewall', label: 'Control network', verb: 'Secure', pos: [1.75, 1.45, -1.25] },
      { id: 'echo-reyes', label: 'Echo of Reyes', verb: 'Speak to', pos: [-1.6, 2.05, -0.9] },
    ],
  },
  quarters: {
    id: 'quarters', index: 3, name: 'Crew Quarters', sector: 'B-02', accent: '#D9A878', map: [82, 42],
    description: 'Human warmth in an alien throat: string lights, a kettle, six berths made up with hospital corners.',
    exits: [
      { to: 'bridge', pos: [-4.6, 0, 3.1] },
      { to: 'reactor', pos: [4.6, 0, 3.1] },
      { to: 'lab', pos: [0, 0, -7.4] },
    ],
    hotspots: [
      { id: 'berths', label: 'Six berths', verb: 'Examine', pos: [-3.1, 2.4, -2.6] },
      { id: 'nair-journal', label: "Medic's journal", verb: 'Read', pos: [-2.5, 1.0, 0.7] },
      { id: 'locker', label: "Dahl's locker", verb: 'Open', pos: [3.1, 1.7, -2.4] },
      { id: 'reyes-tape', label: 'Tape player', verb: 'Play', pos: [0.5, 1.15, -1.1] },
      { id: 'scrubber', label: 'Air scrubber', verb: 'Run', pos: [2.9, 1.0, 0.9] },
      { id: 'phish', label: 'Shared inbox', verb: 'Read', pos: [-1.9, 1.45, 1.9] },
      { id: 'echo-nair', label: 'Echo of Nair', verb: 'Speak to', pos: [-1.35, 1.95, -1.8] },
    ],
  },
  lab: {
    id: 'lab', index: 4, name: 'Research Laboratory', sector: 'B-07', accent: '#8058D8', map: [82, 74],
    description: 'Specimen columns still glow. Something the size of a fist hangs over the table, and nothing is holding it up.',
    exits: [
      { to: 'quarters', pos: [-6.1, 0, -1.2] },
      { to: 'containment', pos: [6.1, 0, -1.2] },
    ],
    hotspots: [
      { id: 'antiphon', label: 'Sealed file', verb: 'Read', pos: [-2.4, 1.2, 0.7] },
      { id: 'artefact', label: 'Suspended artefact', verb: 'Take', pos: [0, 2.0, -1.6] },
      { id: 'workbench', label: 'Workbench', verb: 'Search', pos: [-3.9, 1.3, -2.1] },
      { id: 'analyser', label: 'Sample analyser', verb: 'Use', pos: [3.0, 1.35, 0.3] },
      { id: 'regulator', label: 'Hidden case', verb: 'Open', pos: [3.9, 0.7, -2.4] },
      { id: 'spectrograph', label: 'Spectrograph', verb: 'Use', pos: [1.8, 1.8, -3.6] },
      { id: 'notebook', label: 'Locked notebook', verb: 'Decipher', pos: [1.5, 1.1, 1.1] },
      { id: 'echo-varga', label: 'Echo of Varga', verb: 'Speak to', pos: [-1.9, 2, -0.8] },
    ],
  },
  comms: {
    id: 'comms', index: 5, name: 'Communications Room', sector: 'A-03', accent: '#3BB4E8', map: [50, 42],
    description: 'Petals of black metal lean toward a point in the middle of the room, as if the antenna were listening inward.',
    exits: [
      { to: 'bridge', pos: [-6.1, 0, -1.2] },
      { to: 'containment', pos: [6.1, 0, -1.2] },
    ],
    hotspots: [
      { id: 'yun-audio', label: "Yun's headset", verb: 'Listen', pos: [-2.2, 1.25, 0.9] },
      { id: 'buffer', label: 'Array buffer', verb: 'Extract', pos: [-3.3, 1.7, -2.6] },
      { id: 'decoder', label: 'Signal decoder', verb: 'Operate', pos: [0, 1.4, -0.4] },
      { id: 'antenna', label: 'Long-range antenna', verb: 'Align', pos: [2.8, 2.6, -2.8] },
      { id: 'permissions', label: 'Permission table', verb: 'Review', pos: [1.05, 1.62, -0.45] },
      { id: 'echo-yun', label: 'Echo of Yun', verb: 'Speak to', pos: [1.9, 1.98, 0.7] },
    ],
  },
  containment: {
    id: 'containment', index: 6, name: 'Containment Chamber', sector: 'X-00', accent: '#EF5350', map: [50, 86],
    description: 'There is no far wall. A lattice hangs in the dark with six lights in it, and one place where a light is missing.',
    exits: [
      { to: 'lab', pos: [5.2, 0, 2.6] },
      { to: 'comms', pos: [-5.2, 0, 2.6] },
    ],
    hotspots: [
      { id: 'okoro-tape', label: 'Pressure suit', verb: 'Examine', pos: [-2.5, 0.9, 0.6] },
      { id: 'imprints', label: 'Six lights', verb: 'Approach', pos: [-1.6, 3.9, -6] },
      { id: 'schematic', label: 'Second cradle', verb: 'Examine', pos: [2.6, 1.0, 0.2] },
      { id: 'membrane', label: 'Breathing membrane', verb: 'Touch', pos: [3.9, 2.4, -1.6] },
      { id: 'lattice', label: 'The empty place', verb: 'Stand before', pos: [0.6, 2.1, -4.6] },
      { id: 'response', label: 'Breach console', verb: 'Use', pos: [1.3, 1.45, 1.4] },
      { id: 'echo-dahl', label: 'Echo of Dahl', verb: 'Speak to', pos: [-1.2, 2.15, -0.6] },
    ],
  },
}
