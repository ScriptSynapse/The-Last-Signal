import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { RoomId } from '@/types/game'
import type { Vec3 } from '@/data/rooms'
import { ROOMS } from '@/data/rooms'
import { useUI } from '@/store/uiStore'
import { Glow, Glyphs, Halo, Plating, taperedTube } from './kit'

export function Door({ to, position, locked, onEnter }: { to: RoomId; position: Vec3; locked: boolean; onEnter: () => void }) {
  const [hover, setHover] = useState(false)
  const opening = useUI((s) => s.travel === to)
  const left = useRef<THREE.Mesh>(null), right = useRef<THREE.Mesh>(null)
  const arch = useMemo(() => taperedTube([[-1.15, 0, 0], [-1.35, 1.4, 0], [-1, 2.7, 0], [0, 3.35, 0], [1, 2.7, 0], [1.35, 1.4, 0], [1.15, 0, 0]], (t) => 0.2 + 0.05 * Math.sin(t * 50), 60, 8), [])
  const leaf = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.14, 0); s.bezierCurveTo(1.3, 1.4, 1, 2.6, 0, 3.2); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.4, p.getY(i) / 1.4); return g }, [])
  useFrame((_, dt) => {
    const target = opening ? 1.15 : hover && !locked ? 0.16 : 0, k = Math.min(1, dt * 6)
    if (left.current) left.current.position.x += (-target - left.current.position.x) * k
    if (right.current) right.current.position.x += (target - right.current.position.x) * k
  })
  const color = locked ? '#EF5350' : '#20DCCB'
  const yaw = Math.abs(position[0]) < 0.5 ? 0 : Math.atan2(-position[0], 4.5 - position[2])
  return (
    <group position={position} rotation={[0, yaw, 0]}
      onClick={(e) => { if (e.delta < 6) { e.stopPropagation(); onEnter() } }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }} onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}>
      <mesh position={[0, 1.6, -0.3]}><planeGeometry args={[2.3, 3.2]} /><meshBasicMaterial color={opening ? ROOMS[to].accent : '#010304'} /></mesh>
      <mesh geometry={arch}><meshStandardMaterial color="#18232a" metalness={0.85} roughness={0.35} /></mesh>
      <mesh ref={right} geometry={leaf} position={[0, 0, -0.12]}><Plating color="#34454e" repeat={[1, 1]} rough={0.45} /></mesh>
      <mesh ref={left} geometry={leaf} position={[0, 0, -0.02]} scale={[-1, 1, 1]}><Plating color="#34454e" repeat={[1, 1]} rough={0.45} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 1.5, 0.12]}><circleGeometry args={[0.13, 6]} /><Glow color={color} intensity={hover ? 3 : 1.8} always /></mesh>
      <Halo position={[0, 1.5, 0.2]} color={color} size={hover ? 1.6 : 1} opacity={0.5} />
      <Glyphs position={[0, 3.75, 0.1]} seed={ROOMS[to].index * 17} count={4} size={0.3} color={color} always />
      <pointLight position={[0, 2, 1]} color={color} intensity={3} distance={4.5} />
    </group>
  )
}
