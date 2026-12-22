import type { FragmentId, FragmentProgress, Tuning } from '@/types/game'

/** Glyphs are 3x3 bitmaps, read left to right, top to bottom. */
export type Glyph = string
export interface FragmentPuzzle {
  target: Tuning
  /** Four shown glyphs; the fifth is chosen from `options`. */
  sequence: Glyph[]
  options: Glyph[]
  answer: number
  rule: string
  line: string
}
export const SIGNAL: Record<FragmentId, FragmentPuzzle> = {
  'fragment-1': {
    target: { freq: 37, phase: 64, gain: 58 },
    sequence: ['110100000', '011001000', '000001011', '000100110'],
    options: ['011001000', '110100000', '010111010', '000001011'], answer: 1,
    rule: 'It turns a quarter circle every time.',
    line: 'We are the room you were made in.',
  },
  'fragment-2': {
    target: { freq: 71, phase: 22, gain: 41 },
    sequence: ['100000000', '110000000', '111000000', '111100000'],
    options: ['111101000', '000001111', '111110000', '111111000'], answer: 2,
    rule: 'Each beat adds one more to the count.',
    line: 'Six spoke to us. We kept everything they said.',
  },
  'fragment-3': {
    target: { freq: 54, phase: 83, gain: 76 },
    sequence: ['100110100', '001011001', '110100010', '011001010'],
    options: ['100100111', '110010011', '011001010', '101100001'], answer: 3,
    rule: 'Every second figure is the one before it, seen in a mirror.',
    line: 'You are how we answer.',
  },
}
/** Fragment III also shows the glyph after the gap, so the missing one can be worked out rather than guessed. */
export const ECHO_AFTER_GAP: Partial<Record<FragmentId, Glyph>> = { 'fragment-3': '101001100' }
export const FINAL_LINE = 'Wake, Seventh, and tell us what to say next.'
export const LOCK_THRESHOLD = 0.93
/** A ship that trusts you meets you halfway; a wary one makes you be exact. */
export const lockNeeded = (resonance: number) => (resonance >= 4 ? 0.9 : resonance <= -2 ? 0.95 : LOCK_THRESHOLD)
export const DECODER_POWER = 60

const start = (freq: number, phase: number, gain: number): FragmentProgress => ({ freq, phase, gain, aligned: false, solved: false })
export const signalStart = (): Record<FragmentId, FragmentProgress> => ({
  'fragment-1': start(70, 20, 20), 'fragment-2': start(30, 70, 85), 'fragment-3': start(15, 40, 30),
})

/** 0..1 match between a tuning and its target. Phase wraps, because it is an angle. */
export function lockStrength(id: FragmentId, t: Tuning): number {
  const g = SIGNAL[id].target
  const dp = Math.abs(t.phase - g.phase)
  const err = (Math.abs(t.freq - g.freq) / 40 + Math.min(dp, 100 - dp) / 50 + Math.abs(t.gain - g.gain) / 60) / 3
  return Math.max(0, 1 - err * 1.6)
}
export const waveAt = (t: Tuning, x: number, time = 0): number => {
  const f = 1.5 + t.freq * 0.08, p = (t.phase / 100) * Math.PI * 2, a = 0.12 + t.gain * 0.0085
  return a * (Math.sin(x * f * 6.283 + p + time) * 0.72 + Math.sin(x * f * 12.566 + p * 2 + time * 1.6) * 0.28)
}
