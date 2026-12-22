import { Howl, Howler } from 'howler'
import type { SoundId } from '@/types/game'
import { synthLoop, synthShot, type LoopId } from './synth'

interface AudioSettings { master: number; effects: number; ambience: number; muted: boolean; voice: boolean }

/**
 * Nothing is created until the first click or key press, which is what browsers require before sound may play.
 * Every call is guarded: if audio is unavailable the game carries on in silence, and recordings still show their transcript.
 */
class AudioService {
  private shots = new Map<SoundId, Howl>()
  private loops = new Map<LoopId, Howl>()
  private wanted = new Map<LoopId, number>()
  private unlocked = false
  private s: AudioSettings = { master: 0.8, effects: 0.8, ambience: 0.6, muted: false, voice: true }

  unlock() {
    if (this.unlocked) return
    this.unlocked = true
    this.configure(this.s)
    this.wanted.forEach((v, id) => this.loop(id, v))
  }
  configure(s: AudioSettings) {
    this.s = { master: s.master, effects: s.effects, ambience: s.ambience, muted: s.muted, voice: s.voice }
    this.safe(() => {
      Howler.volume(s.muted ? 0 : s.master)
      this.loops.forEach((h, id) => h.volume((this.wanted.get(id) ?? 0) * s.ambience))
    })
  }
  play(id: SoundId) {
    if (!this.unlocked || this.s.muted) return
    this.safe(() => {
      let h = this.shots.get(id)
      if (!h) { h = new Howl({ src: [synthShot(id)], format: ['wav'] }); this.shots.set(id, h) }
      h.volume(this.s.effects)
      h.play()
    })
  }
  /** Sets the level of a loop; 0 fades it out. Requests made before unlock are remembered. */
  loop(id: LoopId, level: number) {
    this.wanted.set(id, level)
    if (!this.unlocked) return
    this.safe(() => {
      let h = this.loops.get(id)
      if (!h) {
        if (level === 0) return
        h = new Howl({ src: [synthLoop(id)], format: ['wav'], loop: true, volume: 0 })
        this.loops.set(id, h)
      }
      const target = level * this.s.ambience
      if (level > 0 && !h.playing()) h.play()
      h.fade(h.volume(), target, 900)
      if (level === 0) h.once('fade', () => { if (this.wanted.get(id) === 0) h.stop() })
    })
  }
  stopShots() { this.safe(() => this.shots.forEach((h) => h.stop())) }
  /** Plays a recording: radio murmur underneath, with the browser's own voice on top where it has one. */
  speak(text: string, seconds: number, onDone: () => void) {
    this.stopSpeech()
    this.loop('murmur', 0.5)
    const spoken = this.s.voice && !this.s.muted && 'speechSynthesis' in window && speechSynthesis.getVoices().length > 0
    if (spoken) this.safe(() => {
      const u = new SpeechSynthesisUtterance(text)
      u.rate = 0.92; u.pitch = 0.75; u.volume = this.s.master
      speechSynthesis.speak(u)
    })
    this.timer = setTimeout(() => { this.loop('murmur', 0); onDone() }, seconds * 1000)
  }
  private timer: ReturnType<typeof setTimeout> | undefined
  stopSpeech() {
    clearTimeout(this.timer)
    if (this.wanted.get('murmur')) this.loop('murmur', 0)
    this.safe(() => { if ('speechSynthesis' in window) speechSynthesis.cancel() })
  }
  private safe(fn: () => void) { try { fn() } catch (e) { console.warn('Audio unavailable:', e) } }
}
export const audio = new AudioService()
