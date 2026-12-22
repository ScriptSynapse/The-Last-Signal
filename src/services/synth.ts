/** Procedural sound. Every effect is computed in code, so the game ships no audio files and none can go missing. */
import type { SoundId } from '@/types/game'

export type LoopId = 'ambience' | 'reactor' | 'alarm' | 'signal' | 'murmur'
const SR = 22050
const TAU = Math.PI * 2
type Voice = (t: number, i: number) => number

const env = (t: number, a: number, d: number) => (t < a ? t / a : Math.exp(-(t - a) / d))
const sine = (f: number, t: number) => Math.sin(TAU * f * t)
const noiseGen = (seed: number) => { let s = seed | 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 2147483648 - 1 } }
/** One-pole low-passed noise: rumble when k is small, hiss when it is large. */
const lowNoise = (seed: number, k: number) => { const n = noiseGen(seed); let v = 0; return () => (v += (n() - v) * k) }

function render(seconds: number, voice: Voice, loop = false): Float32Array {
  const n = Math.floor(SR * seconds)
  const fade = loop ? Math.floor(SR * 0.6) : 0
  const raw = new Float32Array(n + fade)
  for (let i = 0; i < raw.length; i++) raw[i] = voice(i / SR, i)
  if (loop) for (let i = 0; i < fade; i++) { const k = i / fade; raw[i] = raw[i] * k + raw[n + i] * (1 - k) } // cross-fade the seam
  else for (let i = 0; i < 200; i++) raw[n - 1 - i] *= i / 200
  return raw.subarray(0, n)
}

const LOOPS: Record<LoopId, () => Float32Array> = {
  ambience: () => { const r = lowNoise(7, 0.012), h = lowNoise(9, 0.2); return render(12, (t) => r() * 2.6 * (0.7 + 0.3 * sine(1 / 6, t)) + sine(41, t) * 0.16 + sine(41.5, t) * 0.14 + sine(82.25, t) * 0.05 * (1 + sine(0.25, t)) + h() * 0.02, true) },
  reactor: () => { const r = lowNoise(3, 0.05); return render(6, (t) => (sine(55, t) * 0.3 + sine(110.5, t) * 0.14 + sine(165, t) * 0.06) * (0.75 + 0.25 * sine(1.5, t)) + r() * 0.35, true) },
  alarm: () => render(2.4, (t) => { const p = t % 1.2; return p < 0.55 ? (sine(p < 0.27 ? 440 : 349, t) * 0.3 + sine(p < 0.27 ? 880 : 698, t) * 0.1) * Math.min(1, p * 40, (0.55 - p) * 40) : 0 }),
  signal: () => { const h = lowNoise(21, 0.5); return render(8, (t) => { const b = t % 2; return (sine(220 + 40 * Math.floor(b * 2), t) * 0.16 + sine(331, t) * 0.07 * sine(0.5, t)) * Math.max(0, sine(1, t)) + h() * 0.07 * (0.6 + 0.4 * sine(3, t)) }, true) },
  murmur: () => { const h = lowNoise(33, 0.45); return render(5, (t) => { const syl = Math.max(0, Math.sin(TAU * 3.7 * t) + 0.5 * Math.sin(TAU * 2.3 * t + 1)); const f = 118 + 16 * Math.sin(TAU * 0.7 * t); return syl * (sine(f, t) * 0.12 + sine(f * 4, t) * 0.05 + sine(f * 7, t) * 0.02) + h() * 0.09 }, true) },
}
const chord = (fs: number[], a: number, d: number, len: number) => render(len, (t) => fs.reduce((s, f, i) => s + sine(f, t) * env(Math.max(0, t - i * 0.07), a, d) * (t >= i * 0.07 ? 1 : 0), 0) * 0.2)

const SHOTS: Record<SoundId, () => Float32Array> = {
  click: () => render(0.07, (t) => sine(1300 - t * 6000, t) * env(t, 0.001, 0.014) * 0.35),
  key: () => { const n = noiseGen(5); return render(0.05, (t) => (n() * 0.25 + sine(2100, t) * 0.12) * env(t, 0.001, 0.008)) },
  door: () => { const n = lowNoise(11, 0.08); return render(1.1, (t) => n() * 2.4 * Math.min(1, t * 6) * Math.max(0, 1 - t / 1.1) + sine(62 - t * 14, t) * 0.4 * env(Math.max(0, t - 0.75), 0.005, 0.09) * (t > 0.75 ? 1 : 0)) },
  locked: () => render(0.35, (t) => Math.sign(sine(92, t)) * 0.16 * (t % 0.17 < 0.09 ? 1 : 0)),
  error: () => render(0.3, (t) => (sine(210 - t * 260, t) + sine(158, t)) * 0.2 * env(t, 0.004, 0.1)),
  success: () => chord([523, 659, 784], 0.005, 0.22, 0.9),
  evidence: () => chord([392, 494, 740, 988], 0.01, 0.4, 1.5),
  pickup: () => chord([660, 990], 0.003, 0.1, 0.4),
  static: () => { const n = noiseGen(13); return render(0.9, (t) => n() * 0.28 * (Math.sin(t * 61) > 0 ? 1 : 0.25) * Math.max(0, 1 - t / 0.9)) },
  glitch: () => { const n = noiseGen(17); return render(0.6, (t) => (Math.floor(t * 24) % 3 ? sine(90 + 700 * ((Math.floor(t * 24) * 7) % 5), t) * 0.18 : n() * 0.3) * Math.max(0, 1 - t / 0.6)) },
  boom: () => { const n = lowNoise(19, 0.04); return render(2, (t) => (n() * 4 + sine(48 - t * 12, t) * 0.7) * env(t, 0.004, 0.4) * 0.8) },
  pulse: () => render(1.6, (t) => sine(58, t) * 0.7 * (env(t, 0.01, 0.12) + (t > 0.32 ? env(t - 0.32, 0.01, 0.16) : 0))),
  powerup: () => render(2.2, (t) => (sine(50 + 55 * t * t * 0.5, t) * 0.32 + sine(100 + 70 * t * t * 0.5, t) * 0.14) * Math.min(1, t * 3) * Math.max(0, 1 - t / 2.2)),
  endTransmission: () => { const h = lowNoise(23, 0.4); return render(14, (t) => { const beat = t % 1.5; return (sine(660, t) * (beat < 0.12 || (beat > 0.25 && beat < 0.37) ? 0.12 : 0) + (sine(73.4, t) + sine(110, t) + sine(146.8, t) * 0.7) * 0.11 * Math.min(1, t / 4) + sine(77.8, t) * 0.18 * Math.max(0, (t - 8) / 6) + h() * 0.06) * Math.min(1, (14 - t) / 2) }) },
  endTermination: () => { const n = lowNoise(29, 0.03), h = lowNoise(31, 0.3); return render(14, (t) => (t < 1.2 ? sine(60 + t * t * 160, t) * 0.2 * t + h() * 0.2 * t : (n() * 5 + sine(38, t) * 0.7) * Math.exp(-(t - 1.2) / 2.2)) * Math.min(1, 14 - t)) },
  endContact: () => render(16, (t) => [130.8, 196, 261.6, 329.6, 392, 493.9, 587.3].reduce((s, f, i) => s + (t > i * 1.1 ? sine(f * (1 + 0.0015 * Math.sin(t * 3 + i)), t) * Math.min(1, (t - i * 1.1) / 2) : 0), 0) * 0.075 * Math.min(1, (16 - t) / 3)) ,
}

/** Encodes to a WAV data URI. Howler decodes these in place, with no network request to fail. */
export function wavUri(x: Float32Array): string {
  const bytes = new Uint8Array(44 + x.length * 2)
  const v = new DataView(bytes.buffer)
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) bytes[o + i] = s.charCodeAt(i) }
  str(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, x.length * 2, true)
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32000, true)
  let s = ''
  for (let i = 0; i < bytes.length; i += 8190) s += String.fromCharCode(...bytes.subarray(i, i + 8190))
  return `data:audio/wav;base64,${btoa(s)}`
}
export const synthLoop = (id: LoopId) => wavUri(LOOPS[id]())
export const synthShot = (id: SoundId) => wavUri(SHOTS[id]())
