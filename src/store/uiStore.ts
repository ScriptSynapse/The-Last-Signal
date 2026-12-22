import { create } from 'zustand'
import { audio } from '@/services/audio'
import { readSettings, writeSettings } from '@/services/save'
import type { EvidenceId, Fx, RoomId, ScreenId, Severity } from '@/types/game'

export type Stage = 'menu' | 'intro' | 'game' | 'ending' | 'workshop'
export type Graphics = 'high' | 'low' | 'off'
export interface Settings { master: number; effects: number; ambience: number; muted: boolean; voice: boolean; graphics: Graphics; motion: boolean; relaxed: boolean; hinglish: boolean; guided: boolean }
export interface Card { title: string; text: string; evidence?: EvidenceId }
export interface Toast { id: number; text: string; sev: Severity }

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const hasWebGL = () => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } }

function loadSettings(): Settings {
  const s = readSettings()
  const n = (v: unknown, d: number) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : d)
  const b = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d)
  const small = typeof innerWidth === 'number' && innerWidth < 900
  return {
    master: n(s.master, 0.8), effects: n(s.effects, 0.8), ambience: n(s.ambience, 0.6), muted: b(s.muted, false), voice: b(s.voice, true),
    graphics: s.graphics === 'high' || s.graphics === 'low' || s.graphics === 'off' ? s.graphics : small ? 'low' : 'high',
    motion: b(s.motion, !reducedMotion()), relaxed: b(s.relaxed, true), hinglish: b(s.hinglish, false), guided: b(s.guided, true),
  }
}

interface UIStore {
  stage: Stage
  overlay: ScreenId | null
  /** Screen to return to when an overlay opened from another overlay closes. */
  back: ScreenId | null
  cards: Card[]
  toasts: Toast[]
  travel: RoomId | null
  focus: string | null
  shake: number
  /** Which line of the ending is on screen; the ending scene is staged from it. */
  beat: number
  saved: boolean | null
  webgl: boolean
  settings: Settings
  archiveItem: EvidenceId | null
  goto: (s: Stage) => void
  open: (s: ScreenId, back?: ScreenId | null) => void
  close: () => void
  dismissCard: () => void
  toast: (text: string, sev?: Severity) => void
  dropToast: (id: number) => void
  setTravel: (r: RoomId | null) => void
  setFocus: (id: string | null) => void
  setSaved: (ok: boolean) => void
  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void
  setArchiveItem: (id: EvidenceId | null) => void
  loseWebGL: () => void
}
let nextToast = 1
export const useUI = create<UIStore>()((set, get) => ({
  stage: 'menu', overlay: null, back: null, cards: [], toasts: [], travel: null, focus: null, shake: 0, beat: 0, saved: null,
  webgl: hasWebGL(), settings: loadSettings(), archiveItem: null,
  goto: (stage) => set({ stage, overlay: null, back: null, cards: [], toasts: [], travel: null, focus: null, beat: 0 }),
  open: (overlay, back = null) => { audio.play('click'); set({ overlay, back }) },
  close: () => { audio.play('click'); audio.stopSpeech(); set((s) => ({ overlay: s.back, back: null, focus: s.back ? s.focus : null })) },
  dismissCard: () => { audio.play('click'); audio.stopSpeech(); set((s) => ({ cards: s.cards.slice(1), focus: null })) },
  toast: (text, sev = 'info') => {
    const id = nextToast++
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, sev }] }))
    setTimeout(() => get().dropToast(id), 4200)
  },
  dropToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  setTravel: (travel) => set({ travel, focus: null }),
  setFocus: (focus) => set({ focus }),
  setSaved: (saved) => set({ saved }),
  setSetting: (k, v) => {
    const settings = { ...get().settings, [k]: v }
    set({ settings })
    writeSettings(settings)
    audio.configure(settings)
  },
  setArchiveItem: (archiveItem) => set({ archiveItem }),
  loseWebGL: () => set({ webgl: false }),
}))
audio.configure(useUI.getState().settings)

/** Carries out the engine's one-shot effects. */
export function performFx(fx: Fx[]) {
  const ui = useUI.getState()
  for (const f of fx) {
    if (f.kind === 'toast') ui.toast(f.text, f.sev)
    else if (f.kind === 'sound') audio.play(f.id)
    else if (f.kind === 'shake') useUI.setState((s) => ({ shake: s.shake + 1 }))
    else if (f.kind === 'card') useUI.setState((s) => ({ cards: [...s.cards, { title: f.title, text: f.text, evidence: f.evidence }] }))
    else useUI.setState({ overlay: f.screen, back: null })
  }
}
export const isPaused = () => { const s = useUI.getState(); return s.stage !== 'game' || !!s.overlay || s.cards.length > 0 || !!s.travel }
