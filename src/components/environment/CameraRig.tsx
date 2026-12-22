import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { RoomDef } from '@/data/rooms'
import { useGuideTarget } from '@/components/hud/Guide'
import { useUI } from '@/store/uiStore'

export const HOME = new THREE.Vector3(0, 2, 8.2)
export const TRAVEL_MS = 1150
const LIMIT = { yaw: 1.35, up: 0.5, down: 0.32 }

/** Stands in one place per room. Drag (or arrow keys) to look, lean toward whatever is being inspected, walk to doors. */
export function CameraRig({ room, motion }: { room: RoomDef; motion: boolean }) {
  const { gl, camera, size } = useThree()
  const look = useRef({ yaw: 0, pitch: 0, x: 0, y: 0, dragging: false, px: 0, py: 0, enter: 0, trauma: 0 })
  const pos = useRef(HOME.clone())
  const shake = useUI((s) => s.shake)
  useEffect(() => { if (shake) look.current.trauma = 1 }, [shake])
  useEffect(() => { const l = look.current; l.yaw = l.pitch = 0; l.enter = motion ? 1 : 0; pos.current.copy(HOME) }, [room.id, motion])

  // Turn part of the way toward whatever the guide is pointing at, so it is never hidden behind a panel.
  const target = useGuideTarget()
  useEffect(() => {
    const spot = room.hotspots.find((h) => h.id === target)
    if (spot) { look.current.yaw = THREE.MathUtils.clamp(Math.atan2(-spot.pos[0], HOME.z - spot.pos[2]) * 0.6, -0.8, 0.8); look.current.pitch = 0 }
  }, [target, room])

  useEffect(() => {
    const el = gl.domElement, l = look.current
    const down = (e: PointerEvent) => { l.dragging = true; l.px = e.clientX; l.py = e.clientY }
    const move = (e: PointerEvent) => {
      l.x = (e.clientX / innerWidth) * 2 - 1; l.y = (e.clientY / innerHeight) * 2 - 1
      if (!l.dragging) return
      const k = e.pointerType === 'touch' ? 0.0055 : 0.0036
      l.yaw = THREE.MathUtils.clamp(l.yaw + (e.clientX - l.px) * k, -LIMIT.yaw, LIMIT.yaw)
      l.pitch = THREE.MathUtils.clamp(l.pitch + (e.clientY - l.py) * k, -LIMIT.down, LIMIT.up)
      l.px = e.clientX; l.py = e.clientY
    }
    const up = () => { l.dragging = false }
    const key = (e: KeyboardEvent) => {
      if (useUI.getState().overlay || (e.target as HTMLElement).closest?.('input,button,[role=slider]')) return
      const d = 0.16
      if (e.key === 'ArrowLeft') l.yaw = Math.min(LIMIT.yaw, l.yaw + d)
      else if (e.key === 'ArrowRight') l.yaw = Math.max(-LIMIT.yaw, l.yaw - d)
      else if (e.key === 'ArrowUp') l.pitch = Math.min(LIMIT.up, l.pitch + d / 2)
      else if (e.key === 'ArrowDown') l.pitch = Math.max(-LIMIT.down, l.pitch - d / 2)
    }
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('keydown', key)
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', key) }
  }, [gl])

  const tmp = useRef({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), t: new THREE.Vector3(), e: new THREE.Euler(0, 0, 0, 'YXZ'), p: new THREE.Vector3() })
  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.1), l = look.current, { m, q, t, e, p } = tmp.current
    const cam = camera as THREE.PerspectiveCamera
    const fov = size.width / size.height < 0.9 ? 78 : 60
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix() }
    const ui = useUI.getState()
    const exit = ui.travel && room.exits.find((x) => x.to === ui.travel)
    const spot = ui.focus && room.hotspots.find((h) => h.id === ui.focus)
    if (exit) {
      t.set(exit.pos[0], 1.7, exit.pos[2]); p.copy(HOME).lerp(t, 0.72)
    } else if (spot) {
      const person = spot.id.startsWith('echo-')
      t.set(...spot.pos); p.copy(HOME).lerp(t, person ? 0.52 : 0.42); p.y = person ? 1.75 : Math.max(1.5, p.y)
      if (person) t.y = 0.15 // aim low, so they stand above the conversation instead of behind it
    } else p.copy(HOME)
    l.enter = Math.max(0, l.enter - dt * 0.9)
    if (motion) pos.current.lerp(p, 1 - Math.exp(-dt * (exit ? 2.6 : 3.2))); else pos.current.copy(p)
    cam.position.copy(pos.current)
    cam.position.z += l.enter * l.enter * 2.2 * (room.id === 'containment' || room.id === 'quarters' ? 0.5 : 0.8)
    if (motion) cam.position.y += Math.sin(clock.elapsedTime * 0.7) * 0.018
    if (exit || spot) { m.lookAt(cam.position, t, cam.up); q.setFromRotationMatrix(m) }
    else { e.set(l.pitch - (motion ? l.y * 0.035 : 0) - 0.02, l.yaw - (motion ? l.x * 0.07 : 0), 0); q.setFromEuler(e) }
    if (motion) cam.quaternion.slerp(q, 1 - Math.exp(-dt * 5)); else cam.quaternion.copy(q)
    l.trauma = Math.max(0, l.trauma - dt * 0.8)
    if (motion && l.trauma > 0) { const k = l.trauma * l.trauma * 0.03, s = clock.elapsedTime * 38; cam.rotation.x += Math.sin(s) * k; cam.rotation.z += Math.sin(s * 1.3) * k }
  })
  return null
}
