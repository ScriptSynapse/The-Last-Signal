import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import type { RoomDef } from '@/data/rooms'
import { markerNodes } from './Markers'

/** Inside the canvas: projects each hotspot to the screen once per frame. */
export function MarkerProjector({ room }: { room: RoomDef }) {
  const size = useThree((s) => s.size)
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera }) => {
    for (const h of room.hotspots) {
      const el = markerNodes.get(h.id)
      if (!el) continue
      v.set(...h.pos).project(camera)
      const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1
      el.style.visibility = on ? 'visible' : 'hidden'
      if (on) el.style.transform = `translate(${((v.x + 1) / 2) * size.width - 22}px, ${((1 - v.y) / 2) * size.height - 22}px)`
    }
  })
  return null
}
