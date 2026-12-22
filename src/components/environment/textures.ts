import * as THREE from 'three'

const cache = new Map<string, THREE.Texture>()
export const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

function canvas(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, srgb: boolean) {
  const hit = cache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  cache.set(key, t)
  return t
}

/** Alien plating as a height map: long scales, pressed channels, rivet-like pores. Also drives roughness. */
export const platingHeight = () => canvas('plating', 512, 512, (g, w, h) => {
  const r = rng(11)
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h)
  for (let row = 0; row < 8; row++) for (let col = 0; col < 4; col++) {
    const x = col * 128 + (row % 2) * 64, y = row * 64
    for (const ox of [0, -w]) {
      const gr = g.createLinearGradient(x + ox, y, x + ox, y + 64)
      const top = 120 + r() * 70
      gr.addColorStop(0, `rgb(${top},${top},${top})`); gr.addColorStop(1, '#3c3c3c')
      g.fillStyle = gr
      g.beginPath(); g.moveTo(x + ox + 6, y + 4)
      g.bezierCurveTo(x + ox + 40, y - 2, x + ox + 88, y - 2, x + ox + 122, y + 4)
      g.bezierCurveTo(x + ox + 126, y + 40, x + ox + 92, y + 60, x + ox + 64, y + 61)
      g.bezierCurveTo(x + ox + 36, y + 60, x + ox + 2, y + 40, x + ox + 6, y + 4); g.fill()
    }
  }
  g.strokeStyle = 'rgba(20,20,20,.7)'; g.lineWidth = 3
  for (let i = 0; i < 5; i++) { const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 30, w * 0.7, y - 30, w, y); g.stroke() }
  for (let i = 0; i < 900; i++) { const v = r() * 90; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(r() * w, r() * h, 1 + r() * 14, 1) }
  for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(10,10,10,.6)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 2, 0, 7); g.fill() }
}, false)

/** Floor grating with worn walking lines. */
export const floorHeight = () => canvas('floor', 512, 512, (g, w, h) => {
  const r = rng(23)
  g.fillStyle = '#6e6e6e'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const v = 95 + r() * 50
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 128 + 4, j * 128 + 4, 120, 120)
    if ((i + j) % 2) { g.fillStyle = '#242424'; for (let k = 0; k < 9; k++) g.fillRect(i * 128 + 14, j * 128 + 14 + k * 12, 100, 6) }
  }
  g.fillStyle = '#161616'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 128 - 3, 0, 6, h); g.fillRect(0, i * 128 - 3, w, 6) }
  for (let i = 0; i < 700; i++) { const v = 60 + r() * 120; g.strokeStyle = `rgba(${v},${v},${v},.25)`; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 16); g.stroke() }
}, false)

/** One character of the ship's writing: nested arcs, stems and dots built from a seed. */
export function drawGlyph(g: CanvasRenderingContext2D, seed: number, cx: number, cy: number, s: number) {
  const r = rng(seed * 7919 + 3)
  g.lineWidth = s * 0.09; g.lineCap = 'round'
  const a0 = r() * 6.28
  g.beginPath(); g.arc(cx, cy, s * 0.42, a0, a0 + 2.4 + r() * 2.6); g.stroke()
  if (r() > 0.35) { g.beginPath(); g.arc(cx, cy, s * 0.24, a0 + 2, a0 + 3.5 + r() * 2); g.stroke() }
  const n = 1 + Math.floor(r() * 3)
  for (let i = 0; i < n; i++) { const a = r() * 6.28; g.beginPath(); g.moveTo(cx + Math.cos(a) * s * 0.12, cy + Math.sin(a) * s * 0.12); g.lineTo(cx + Math.cos(a) * s * 0.46, cy + Math.sin(a) * s * 0.46); g.stroke() }
  if (r() > 0.4) { g.beginPath(); g.arc(cx + (r() - 0.5) * s * 0.4, cy + (r() - 0.5) * s * 0.4, s * 0.06, 0, 7); g.fill() }
}
export const glyphStrip = (seed: number, count = 6, vertical = false) => canvas(`glyph${seed}-${count}-${vertical}`, vertical ? 64 : 64 * count, vertical ? 64 * count : 64, (g) => {
  g.strokeStyle = g.fillStyle = '#fff'
  for (let i = 0; i < count; i++) drawGlyph(g, seed + i, vertical ? 32 : 32 + i * 64, vertical ? 32 + i * 64 : 32, 50)
}, true)

export type ScreenKind = 'text' | 'graph' | 'grid' | 'dead' | 'map'
export const screenTexture = (kind: ScreenKind, color: string, seed = 1) => canvas(`screen-${kind}-${color}-${seed}`, 256, 160, (g, w, h) => {
  const r = rng(seed * 31 + 5)
  g.fillStyle = '#02080b'; g.fillRect(0, 0, w, h)
  g.fillStyle = g.strokeStyle = color; g.lineWidth = 1.5
  if (kind === 'dead') { g.globalAlpha = 0.1; g.fillRect(0, 0, w, h); return }
  g.globalAlpha = 0.9
  g.fillRect(10, 10, 40 + r() * 60, 5); g.globalAlpha = 0.25; g.strokeRect(5.5, 5.5, w - 11, h - 11)
  if (kind === 'text') for (let y = 28; y < h - 12; y += 9) { let x = 12; g.globalAlpha = 0.35 + r() * 0.5; while (x < w - 60 && r() > 0.12) { const l = 6 + r() * 34; g.fillRect(x, y, l, 3); x += l + 6 } }
  if (kind === 'graph') { for (let k = 0; k < 3; k++) { g.globalAlpha = 0.9 - k * 0.28; g.beginPath(); for (let x = 12; x < w - 12; x += 3) { const y = 90 + Math.sin(x * (0.05 + k * 0.03) + seed) * 26 * Math.sin(x * 0.017) + (r() - 0.5) * 6; if (x === 12) g.moveTo(x, y); else g.lineTo(x, y) } g.stroke() } }
  if (kind === 'grid') for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) { g.globalAlpha = r() > 0.7 ? 0.9 : 0.15; g.fillRect(14 + i * 19, 30 + j * 20, 14, 14) }
  if (kind === 'map') { for (let i = 0; i < 5; i++) { g.globalAlpha = 0.3; g.beginPath(); g.ellipse(w / 2, h / 2 + 6, 20 + i * 20, 10 + i * 11, 0.3, 0, 7); g.stroke() } for (let i = 0; i < 40; i++) { g.globalAlpha = r(); g.fillRect(r() * w, 24 + r() * (h - 40), 2, 2) } }
}, true)

/** Soft round sprite for halos and dust. */
export const glowSprite = () => canvas('glow', 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  // squared-off exponential: reaches zero with zero slope, so no visible disc edge
  for (let i = 0; i <= 24; i++) { const t = i / 24; gr.addColorStop(t, `rgba(255,255,255,${(Math.exp(-t * 6.5) * (1 - t) ** 2).toFixed(4)})`) }
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128)
}, true)
