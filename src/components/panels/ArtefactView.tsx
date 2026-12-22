import { useEffect, useRef } from 'react'
import { useUI } from '@/store/uiStore'

/** Turn an artefact over in your hands: a small software-rendered wire solid, so it costs no second WebGL context. */
export function ArtefactView({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const motion = useUI((s) => s.settings.motion)
  useEffect(() => {
    const c = ref.current, g = c?.getContext('2d')
    if (!c || !g) return
    const verts: number[][] = [], edges: [number, number][] = []
    if (id === 'shard') {
      verts.push([0, 1.5, 0], [0, -1.7, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.047, r = 0.42 + (i % 3) * 0.13; verts.push([Math.cos(a) * r, 0.35 + (i % 2) * 0.3, Math.sin(a) * r]) }
      for (let i = 0; i < 6; i++) edges.push([0, i + 2], [1, i + 2], [i + 2, ((i + 1) % 6) + 2])
    } else {
      const p = 1.618; for (const a of [-1, 1]) for (const b of [-p, p]) verts.push([0, a * 0.8, b * 0.8], [a * 0.8, b * 0.8, 0], [b * 0.8, 0, a * 0.8])
      verts.forEach((v, i) => verts.forEach((w, j) => { if (j > i && Math.hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2]) < 1.7) edges.push([i, j]) }))
    }
    let yaw = 0.5, pitch = 0.2, drag = false, px = 0, py = 0, raf = 0
    const draw = (t: number) => {
      const w = (c.width = c.clientWidth * devicePixelRatio), h = (c.height = c.clientHeight * devicePixelRatio), s = h * 0.24
      if (!drag && motion) yaw += 0.006
      const P = verts.map(([x, y, z]) => { const X = x * Math.cos(yaw) + z * Math.sin(yaw), Z = -x * Math.sin(yaw) + z * Math.cos(yaw), Y = y * Math.cos(pitch) - Z * Math.sin(pitch), D = y * Math.sin(pitch) + Z * Math.cos(pitch), k = 4.4 / (4.4 + D); return [w / 2 + X * s * k, h / 2 - Y * s * k, D] })
      g.lineWidth = 1.5 * devicePixelRatio
      for (const [a, b] of edges) { g.strokeStyle = `rgba(179,154,240,${0.75 - (P[a][2] + P[b][2]) * 0.17})`; g.beginPath(); g.moveTo(P[a][0], P[a][1]); g.lineTo(P[b][0], P[b][1]); g.stroke() }
      const glow = 0.5 + 0.5 * Math.pow(Math.max(0, Math.sin(t / 450)), 3), gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, s * 1.4)
      gr.addColorStop(0, `rgba(200,180,255,${motion ? glow * 0.7 : 0.4})`); gr.addColorStop(1, 'rgba(128,88,216,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h)
      raf = requestAnimationFrame(draw)
    }
    const down = (e: PointerEvent) => { drag = true; px = e.clientX; py = e.clientY; c.setPointerCapture(e.pointerId) }
    const move = (e: PointerEvent) => { if (drag) { yaw += (e.clientX - px) * 0.01; pitch += (e.clientY - py) * 0.01; px = e.clientX; py = e.clientY } }
    const up = () => { drag = false }
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up)
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up) }
  }, [id, motion])
  return <figure className="mb-4"><canvas ref={ref} className="panel-flat h-56 w-full cursor-grab touch-none" /><figcaption className="mt-1 text-[14px] text-mute">Drag to turn it over.</figcaption></figure>
}
