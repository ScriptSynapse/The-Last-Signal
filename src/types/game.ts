export const ROOM_IDS = ['bridge', 'reactor', 'quarters', 'lab', 'comms', 'containment'] as const
export type RoomId = (typeof ROOM_IDS)[number]

export const EVIDENCE_IDS = [
  'okoro-log', 'manifest', 'ship-clock', 'reyes-log', 'nair-journal', 'dahl-footage', 'reyes-tape', 'antiphon',
  'shard', 'cradle-sample', 'yun-audio', 'fragment-1', 'fragment-2', 'fragment-3', 'transmission',
  'okoro-tape', 'imprints', 'schematic', 'audit-trail', 'varga-note',
] as const
export type EvidenceId = (typeof EVIDENCE_IDS)[number]
export type EvidenceCategory =
  | 'Crew log' | 'Audio recording' | 'Security footage' | 'Research document'
  | 'Alien artefact' | 'System log' | 'Biological sample' | 'Transmission fragment'
export type EvidenceStatus = 'new' | 'examined' | 'connected'

export const ITEM_IDS = ['badge', 'swab-kit', 'residue', 'sealant', 'regulator', 'canister', 'shard'] as const
export type ItemId = (typeof ITEM_IDS)[number]

export const DEDUCTION_IDS = ['nobody-left', 'starved', 'dream', 'inside', 'unlisted', 'made'] as const
export type DeductionId = (typeof DEDUCTION_IDS)[number]

export const FRAGMENT_IDS = ['fragment-1', 'fragment-2', 'fragment-3'] as const
export type FragmentId = (typeof FRAGMENT_IDS)[number]

export const EVENT_IDS = ['power-failure', 'oxygen-leak', 'movement', 'reactor-instability', 'incoming', 'security', 'breach'] as const
export type EventId = (typeof EVENT_IDS)[number]

export const CASE_IDS = ['phish', 'firewall', 'audit', 'cipher', 'access', 'response'] as const
export type CaseId = (typeof CASE_IDS)[number]

export const ENDING_IDS = ['transmission', 'termination', 'contact'] as const
export type EndingId = (typeof ENDING_IDS)[number]

export type ReactorStage = 'dormant' | 'auxiliary' | 'online'
export type Severity = 'info' | 'good' | 'warn' | 'danger' | 'signal'

export interface PlayerState {
  room: RoomId
  visited: RoomId[]
  unlocked: RoomId[]
  /** One-way story switches: things seen, done, or decided. */
  flags: Record<string, true>
  seconds: number
  blackouts: number
  /** How far the player has leaned toward the intelligence. Colours the endings. */
  resonance: number
}
export interface ShipState { power: number; oxygen: number; hull: number; comms: number; reactor: ReactorStage }
export interface MissionState { chapter: number; done: string[] }
export interface EvidenceState {
  found: Partial<Record<EvidenceId, { at: number; status: EvidenceStatus }>>
  deductions: DeductionId[]
  misses: number
  layout: Partial<Record<EvidenceId, [number, number]>>
}
export type InventoryState = Partial<Record<ItemId, number>>
export interface Tuning { freq: number; phase: number; gain: number }
export interface FragmentProgress extends Tuning { aligned: boolean; solved: boolean }
export interface PuzzleState {
  conduits: number[]
  conduitsSolved: boolean
  signal: Record<FragmentId, FragmentProgress>
  decoded: boolean
}
export interface LogEntry { t: number; msg: string; sev: Severity }
export interface EventState {
  active: { id: EventId; remaining: number } | null
  resolved: Partial<Record<EventId, string>>
  log: LogEntry[]
}
export interface EndingState { reached: EndingId | null; seen: EndingId[] }

export interface CaseProgress { tries: number; hints: number; /** First answer to the quick check. */ check: number | null; /** The answer was shown on request. */ revealed: boolean }
export interface TrainingState { workshop: boolean; team: string; cases: Record<CaseId, CaseProgress> }

export interface GameData {
  player: PlayerState
  ship: ShipState
  missions: MissionState
  evidence: EvidenceState
  inventory: InventoryState
  puzzles: PuzzleState
  events: EventState
  ending: EndingState
  training: TrainingState
}

export type ScreenId = 'archive' | 'board' | 'terminal' | 'decoder' | 'inventory' | 'map' | 'missions' | 'conduits' | 'decision' | 'echo' | 'notes' | CaseId | 'pause' | 'settings'

/** One-shot effects the engine asks the shell (UI/audio) to perform. Never saved. */
export type Fx =
  | { kind: 'toast'; text: string; sev: Severity }
  | { kind: 'sound'; id: SoundId }
  | { kind: 'shake' }
  | { kind: 'card'; title: string; text: string; evidence?: EvidenceId }
  | { kind: 'open'; screen: ScreenId }

export type SoundId =
  | 'click' | 'key' | 'door' | 'locked' | 'error' | 'success' | 'evidence' | 'static' | 'glitch' | 'boom'
  | 'pickup' | 'pulse' | 'powerup' | 'endTransmission' | 'endTermination' | 'endContact'
