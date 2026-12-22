import { describe, expect, it } from 'vitest'
import { synthLoop, synthShot, type LoopId } from '@/services/synth'
import type { SoundId } from '@/types/game'

const samples = (uri: string) => { const b = Buffer.from(uri.split(',')[1], 'base64'); expect(b.toString('ascii', 0, 4)).toBe('RIFF'); return new Int16Array(b.buffer, b.byteOffset + 44, (b.length - 44) >> 1) }
const stats = (x: Int16Array) => { let peak = 0, clip = 0; for (const v of x) { const a = Math.abs(v); if (a > peak) peak = a; if (a >= 32000) clip++ } return { peak: peak / 32768, clipped: clip / x.length } }

describe('synthesised sound', () => {
  const shots: SoundId[] = ['click', 'key', 'door', 'locked', 'error', 'success', 'evidence', 'static', 'glitch', 'boom', 'pickup', 'pulse', 'powerup', 'endTransmission', 'endTermination', 'endContact']
  const loops: LoopId[] = ['ambience', 'reactor', 'alarm', 'signal', 'murmur']
  it.each(shots)('%s is audible and does not clip badly', (id) => { const s = stats(samples(synthShot(id))); expect(s.peak).toBeGreaterThan(0.08); expect(s.clipped).toBeLessThan(0.01) })
  it.each(loops)('%s loops without a click at the seam', (id) => { const x = samples(synthLoop(id)); const s = stats(x); expect(s.peak).toBeGreaterThan(0.08); expect(s.clipped).toBeLessThan(0.01); expect(Math.abs(x[0] - x[x.length - 1]) / 32768).toBeLessThan(0.12) })
})
