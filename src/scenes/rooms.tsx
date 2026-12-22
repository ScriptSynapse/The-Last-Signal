import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { RoomId } from '@/types/game'
import type { Vec3 } from '@/data/rooms'
import { useGame } from '@/store/gameStore'
import { Box, Cables, Console, Cradle, Damage, Dust, Floor, Glow, GlowRing, Glyphs, Halo, Holo, Horn, Lamp, Plating, Screen, Spin, Vault, taperedTube, useMood } from '@/components/environment/kit'
import { Nebula, Planet, Plasma, Specimen, Stars } from '@/components/environment/shaders'

const arc = (r: number, a: number, y = 0, cz = 0): Vec3 => [Math.sin(a) * r, y, cz - Math.cos(a) * r]
const Metal = ({ color = '#1b262c', rough = 0.4 }: { color?: string; rough?: number }) => <meshStandardMaterial color={color} metalness={0.8} roughness={rough} />

function Bridge() {
  const seat = useMemo(() => taperedTube([[0, 0.1, 0.5], [0, 0.55, 0.45], [0, 0.65, -0.05], [0, 1.2, -0.35], [0, 2.3, -0.2], [0, 2.9, 0.35]], (t) => 0.42 - 0.34 * t + 0.05 * Math.sin(t * 40), 50, 10), [])
  return (
    <>
      <Nebula a="#0f5a66" b="#51308a" strength={1.5} /><Stars />
      <Planet position={[-19, 3, -52]} radius={13} sun={[1, 0.35, 0.35]} />
      <Halo position={[24, 15, -70]} color="#ffb27a" size={26} opacity={0.75} /><Halo position={[24, 15, -69]} color="#fff0dd" size={6} opacity={1} />
      <Vault radius={10.5} height={7} opening={2.1} ribs={16} glow="#20DCCB" />
      <Floor radius={10.5} />
      <mesh position={[0, 0.1, -3.4]}><cylinderGeometry args={[2, 2.3, 0.2, 40]} /><Plating color="#26343b" repeat={[6, 1]} /></mesh>
      <group position={[0, 0.2, -3.4]}><GlowRing radius={1.85} color="#20DCCB" /></group>
      <mesh geometry={seat} position={[0, 0.2, -3.2]} rotation={[0, Math.PI, 0]}><Metal color="#1d2a30" rough={0.35} /></mesh>
      {[-1, 1].map((s) => <Horn key={s} points={[[s * 0.35, 0.8, -3.4], [s * 0.95, 1.1, -3.6], [s * 1.15, 2, -3.7], [s * 0.7, 2.9, -3.4]]} r={0.13} tip={0.015} />)}
      <Spin position={[0, 3.6, -3.6]} speed={[0, 0.25, 0]}>
        <mesh><icosahedronGeometry args={[0.5, 2]} /><Glow color="#20DCCB" intensity={0.7} opacity={0.35} /></mesh>
        <mesh scale={1.01}><icosahedronGeometry args={[0.5, 1]} /><meshBasicMaterial color="#8ff5ec" wireframe transparent opacity={0.3} /></mesh>
        {[0.75, 0.95, 1.2].map((r, i) => <mesh key={r} rotation={[Math.PI / 2 + i * 0.3, i * 0.4, 0]}><torusGeometry args={[r, 0.006, 4, 60]} /><Glow color="#20DCCB" intensity={1.4} /></mesh>)}
      </Spin>
      {/* the survey team's consoles */}
      <Console position={[-1.5, 0, -1.5]} rotation={[0, 0.22, 0]} kind="graph" color="#E5A64D" seed={4} />
      <Console position={[1.6, 0, -1.5]} rotation={[0, -0.22, 0]} kind="text" seed={7} />
      <Console position={[-4.3, 0, -2.6]} rotation={[0, 0.7, 0]} kind="grid" color="#087F83" seed={9} />
      <Console position={[4.3, 0, -2.6]} rotation={[0, -0.7, 0]} kind="map" seed={12} />
      <Console position={[3.6, 0, 1.2]} rotation={[0, -0.55, 0]} kind="text" seed={15} w={1.35} />
      <Cradle position={[-3.5, 0, 1.5]} rotation={[0, 0.5, 0]} open />
      <Holo position={[-3.1, 2.7, -4.6]} rotation={[0, 0.45, 0]} size={[1.9, 1.2]} kind="map" color="#20DCCB" seed={3} />
      <Holo position={[3.1, 2.7, -4.6]} rotation={[0, -0.45, 0]} size={[1.9, 1.2]} kind="graph" color="#20DCCB" seed={5} />
      <Glyphs position={[-7.6, 3.4, -3.4]} rotation={[0, 1.05, 0]} seed={3} count={7} size={0.42} vertical color="#20DCCB" />
      <Glyphs position={[7.6, 3.4, -3.4]} rotation={[0, -1.05, 0]} seed={13} count={7} size={0.42} vertical color="#20DCCB" />
      <Cables from={[-5, 5.4, -4]} to={[-1, 6.2, -2]} n={5} sag={1.3} seed={2} />
      <Cables from={[2, 6.2, -1]} to={[6.4, 4.8, -2]} n={4} sag={1.8} seed={8} />
      <Damage position={[6.6, 3.6, 0.8]} rotation={[0, -1.3, 0.2]} />
      <Lamp position={[0, 5.4, 1]} color="#8fd6dc" intensity={46} dim={0.34} />
      <Lamp position={[-5.5, 2.6, -3]} color="#20DCCB" intensity={24} seed={2} />
      <Lamp position={[5.5, 2.6, -3]} color="#20DCCB" intensity={24} seed={4} />
      <pointLight position={[5, 6, -13]} color="#ffb98a" intensity={150} distance={26} decay={1.7} />
      <Dust center={[0, 3, 1]} />
    </>
  )
}

function Reactor() {
  const stage = useGame((s) => s.ship.reactor)
  const power = useGame((s) => s.ship.power)
  const level = stage === 'online' ? 0.65 + power / 260 : stage === 'auxiliary' ? 0.35 : 0.04
  const hot = stage === 'online' ? '#e8fbff' : '#ffdca0', cool = stage === 'online' ? '#17a9b5' : '#d8631f'
  const light = useRef<THREE.PointLight>(null)
  useFrame(({ clock }, dt) => { if (light.current) light.current.intensity += ((8 + level * 230) * (1 + 0.08 * Math.sin(clock.elapsedTime * 5)) - light.current.intensity) * Math.min(1, dt * 2) })
  const c: Vec3 = [0, 0, -5]
  return (
    <>
      <Vault radius={14} height={12} center={c} ribs={20} color="#2a2d30" rib="#17191b" glow={cool} />
      <Floor radius={14} inner={3.1} center={c} color="#24282b" />
      {/* the shaft below the core */}
      <mesh position={[0, -3, -5]}><cylinderGeometry args={[3.1, 2.2, 6, 40, 1, true]} /><Plating color="#33302c" repeat={[8, 3]} side={THREE.BackSide} /></mesh>
      {[-0.4, -1.6, -2.8, -4].map((y, i) => <group key={y} position={[0, y, -5]}><GlowRing radius={3 - i * 0.14} color={cool} intensity={1.2} width={0.05} /></group>)}
      <Plasma position={[0, 3.6, -5]} radius={1.35} hot={hot} cool={cool} level={level} />
      <Halo position={[0, 3.6, -5]} color={cool} size={5 + level * 7} opacity={0.12 + level * 0.4} />
      <pointLight ref={light} position={[0, 3.6, -4.4]} color={cool} distance={26} decay={1.6} intensity={0} />
      {[0, 1, 2].map((i) => (
        <Spin key={i} position={[0, 3.6, -5]} speed={[level * (0.5 + i * 0.3), level * (0.9 - i * 0.2), i === 1 ? level * 0.6 : 0]}>
          <group rotation={[i * 1.1 + 0.4, 0, i * 0.8]}>
            <mesh><torusGeometry args={[1.95 + i * 0.36, 0.085, 10, 80]} /><Metal color="#6b5a48" rough={0.28} /></mesh>
            {[0, 1, 2, 3, 4, 5].map((k) => { const a = k * 1.047, r = 1.95 + i * 0.36; return <mesh key={k} position={[Math.cos(a) * r, Math.sin(a) * r, 0]} rotation={[0, 0, a]}><boxGeometry args={[0.2, 0.36, 0.26]} /><Metal color="#2b2723" /></mesh> })}
          </group>
        </Spin>
      ))}
      {/* pylons holding the core */}
      {[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047 + 0.52, s = Math.sin(a), k = Math.cos(a); return <Horn key={i} points={[[s * 3.5, -0.4, -5 + k * 3.5], [s * 3.7, 2.4, -5 + k * 3.7], [s * 3.1, 5.6, -5 + k * 3.1], [s * 1, 7.6, -5 + k]]} r={0.3} tip={0.1} color="#211f1e" seg={30} /> })}
      <mesh position={[0, 9, -5]}><cylinderGeometry args={[1.5, 0.75, 3, 24]} /><Plating color="#2c2a28" repeat={[4, 2]} /></mesh>
      <mesh position={[0, 7.4, -5]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.8, 0.05, 8, 40]} /><Glow color={cool} intensity={2} /></mesh>
      {/* railing */}
      <mesh position={[0, 1.02, -5]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[3.35, 0.035, 6, 80]} /><Metal color="#8a7a62" rough={0.35} /></mesh>
      {Array.from({ length: 18 }, (_, i) => { const p = arc(3.35, i * 0.349, 0.5, -5); return <mesh key={i} position={p}><cylinderGeometry args={[0.02, 0.02, 1.02, 6]} /><Metal color="#5a5044" /></mesh> })}
      {/* conduit lattice */}
      <group position={[-3.3, 0, 0.4]} rotation={[0, 0.45, 0]}>
        <Box position={[0, 1.35, -0.12]} size={[1.75, 1.5, 0.16]} color="#2b2f31" />
        <Box position={[0, 0.3, -0.12]} size={[0.5, 0.65, 0.3]} color="#202426" />
        <Screen position={[0, 1.38, -0.03]} size={[1.55, 1.25]} kind="grid" color={stage === 'dormant' ? '#E5A64D' : '#20DCCB'} seed={21} />
      </group>
      <Cables from={[-3.3, 0.7, 0.2]} to={[-4.8, 0.3, -3]} n={5} sag={0.4} seed={4} />
      {/* core cradle pedestal */}
      <group position={[0, 0, -1.55]}>
        <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.36, 0.55, 0.8, 8]} /><Plating color="#3a332c" repeat={[2, 1]} /></mesh>
        <mesh position={[0, 0.83, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.28, 0.06, 8, 24]} /><Glow color={cool} intensity={1.4} always /></mesh>
        {stage === 'online' && <Spin position={[0, 1.1, 0]} speed={[0, 2, 0]}><mesh><octahedronGeometry args={[0.18]} /><Glow color="#aef4ff" intensity={2.4} /></mesh></Spin>}
      </group>
      <Console position={[1.75, 0, -1.35]} rotation={[0, -0.25, 0]} kind="grid" color="#20DCCB" seed={61} w={0.95} />
      {/* engineer's perch */}
      <group position={[2.5, 0, 0.5]} rotation={[0, -0.4, 0]}>
        <Box position={[0, 0.45, 0]} size={[0.9, 0.9, 0.6]} color="#4a3d2a" /><Box position={[0, 0.93, 0]} size={[1, 0.05, 0.7]} color="#5b5244" />
        <Screen position={[0, 1.08, 0]} rotation={[-0.9, 0, 0]} size={[0.44, 0.3]} color="#E5A64D" seed={6} />
        <mesh position={[0.36, 1.03, 0.1]}><cylinderGeometry args={[0.05, 0.045, 0.13, 12]} /><meshStandardMaterial color="#c9c2b2" roughness={0.6} /></mesh>
      </group>
      <group position={[4.05, 0, 1.7]} rotation={[0, -0.8, 0]}>
        <Box position={[0, 1.1, 0]} size={[0.8, 2.1, 0.45]} color="#7a2f2a" metal={0.3} /><Box position={[0, 1.35, 0.23]} size={[0.6, 0.5, 0.02]} color="#d9d2c0" metal={0.1} /><Box position={[0.28, 0.9, 0.24]} size={[0.04, 0.3, 0.05]} color="#c9c9c9" />
      </group>
      {/* resonance tap */}
      <group position={[-4.8, 0, -2.8]}>
        <Horn points={[[0, 0, 0], [0.2, 1.2, 0.1], [0, 2.5, 0.2]]} r={0.26} tip={0.12} color="#2b2723" />
        <mesh position={[0, 2.7, 0.3]} rotation={[0.5, 0.6, 0]}><cylinderGeometry args={[0.42, 0.14, 0.3, 20, 1, true]} /><meshStandardMaterial color="#9a7b4c" metalness={0.9} roughness={0.25} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0.08, 2.72, 0.4]}><sphereGeometry args={[0.07, 12, 8]} /><Glow color="#20DCCB" intensity={2} /></mesh>
      </group>
      <Glyphs position={[-8.2, 4.4, -7]} rotation={[0, 0.85, 0]} seed={31} count={8} size={0.6} vertical color="#E5A64D" />
      <Glyphs position={[8.2, 4.4, -7]} rotation={[0, -0.85, 0]} seed={41} count={8} size={0.6} vertical color="#E5A64D" />
      <Damage position={[5.2, 3.4, -0.6]} rotation={[0, -1.1, 0]} seed={3} />
      <Lamp position={[-3.5, 4.5, 3]} color="#ffbd7a" intensity={34} dim={0.4} />
      <Lamp position={[3.5, 4.5, 3]} color="#ffbd7a" intensity={34} dim={0.4} seed={3} />
      <Dust count={340} center={[0, 3.5, -3]} box={[18, 9, 16]} color="#ffc48a" speed={0.35} />
    </>
  )
}

function StringLights() {
  const pts = useMemo(() => Array.from({ length: 30 }, (_, i): Vec3 => { const t = i / 29; return [Math.sin(t * 9.4) * 2.7, 3.35 - Math.abs(Math.sin(t * 9.4 * 1.5)) * 0.4, 3.2 - t * 9.2] }), [])
  const wire = useMemo(() => taperedTube(pts, () => 0.008, 90, 4), [pts])
  return <><mesh geometry={wire}><meshStandardMaterial color="#1a1512" /></mesh>{pts.map((p, i) => <group key={i} position={[p[0], p[1] - 0.05, p[2]]}><mesh><sphereGeometry args={[0.035, 8, 6]} /><Glow color="#ffbe73" intensity={2.6} seed={i} /></mesh>{i % 3 === 0 && <Halo color="#ffb066" size={0.7} opacity={0.22} />}</group>)}</>
}
function Quarters() {
  const ribGeo = useMemo(() => taperedTube(Array.from({ length: 13 }, (_, i): Vec3 => { const a = -0.25 + (i / 12) * (Math.PI + 0.5); return [Math.cos(a) * 5, Math.sin(a) * 4.4, 0] }), (t) => 0.24 + 0.05 * Math.sin(t * 60), 60, 8), [])
  const blankets = ['#5b3b34', '#34505a', '#6a5a36', '#3d4a35', '#5a3550', '#444a55']
  return (
    <>
      <mesh position={[0, 0, -0.5]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.9]}><cylinderGeometry args={[5.05, 5.05, 20, 48, 1, true, Math.PI / 2 - 0.3, Math.PI + 0.6]} /><Plating color="#3a332f" repeat={[6, 7]} side={THREE.BackSide} /></mesh>
      <mesh position={[0, 2, -8.2]}><planeGeometry args={[12, 8]} /><Plating color="#332d2a" repeat={[3, 2]} /></mesh>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} geometry={ribGeo} position={[0, 0, 7 - i * 1.9]}><Metal color="#1f1a18" /></mesh>)}
      <Floor radius={12} color="#2c2724" />
      {/* a rug from home */}
      <mesh position={[0.3, 0.015, -0.9]} rotation={[-Math.PI / 2, 0, 0.06]}><planeGeometry args={[3.2, 2.5]} /><meshStandardMaterial color="#6d2f2a" roughness={1} /></mesh>
      <mesh position={[0.3, 0.02, -0.9]} rotation={[-Math.PI / 2, 0, 0.06]}><ringGeometry args={[0.7, 0.82, 4]} /><meshStandardMaterial color="#c9a26a" roughness={1} /></mesh>
      {/* six berths, two high */}
      {[0, 1, 2].flatMap((c) => [0, 1].map((r) => {
        const z = -0.9 - c * 2.05, y = 0.55 + r * 1.35, i = c * 2 + r
        return (
          <group key={i} position={[-3.75, y, z]}>
            <Box position={[0, 0, 0]} size={[1.3, 0.12, 1.95]} color="#4a4038" />
            <Box position={[0, 0.14, 0]} size={[1.15, 0.16, 1.8]} color="#cfc6b4" metal={0} rough={0.95} />
            <Box position={[0.02, 0.19, 0.3]} size={[1.18, 0.14, 1.2]} color={blankets[i]} metal={0} rough={1} />
            <Box position={[0, 0.27, -0.68]} size={[0.8, 0.14, 0.36]} color="#e6dfd0" metal={0} rough={1} />
            <Box position={[0.66, 0.02, 0]} size={[0.03, 0.1, 0.7]} color="#e8dcc0" metal={0} />
            <mesh position={[-0.3, 1.12, 0]}><boxGeometry args={[0.05, 0.03, 1.5]} /><Glow color="#ffb877" intensity={1.8} seed={i} /></mesh>
            {[-1, 1].map((s) => <Box key={s} position={[0.6, 0.6, s * 1]} size={[0.07, 1.4, 0.06]} color="#2c2622" />)}
          </group>
        )
      }))}
      {/* six pairs of boots */}
      {Array.from({ length: 6 }, (_, i) => <group key={i} position={[-2.75, 0.13, -0.4 - i * 0.95]}><Box position={[0, 0, -0.09]} size={[0.3, 0.26, 0.11]} color="#1c1815" metal={0} /><Box position={[0, 0, 0.09]} size={[0.3, 0.26, 0.11]} color="#1c1815" metal={0} /></group>)}
      <group position={[-2.6, 0, 0.7]}><Box position={[0, 0.35, 0]} size={[0.6, 0.7, 0.5]} color="#5b4632" metal={0.05} /><Box position={[0.02, 0.73, 0.02]} size={[0.3, 0.05, 0.22]} color="#7c3b34" metal={0} rotation={[0, 0.3, 0]} /><mesh position={[-0.18, 0.86, -0.1]}><cylinderGeometry args={[0.1, 0.06, 0.2, 14]} /><Glow color="#ffc891" intensity={1.6} /></mesh><Halo position={[-0.18, 0.95, 0]} color="#ffb066" size={1.2} opacity={0.35} /></group>
      {/* mess table */}
      <group position={[0.5, 0, -1.1]}>
        <mesh position={[0, 0.78, 0]}><cylinderGeometry args={[0.95, 0.95, 0.06, 32]} /><meshStandardMaterial color="#6a5138" roughness={0.6} /></mesh>
        <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.08, 0.3, 0.76, 12]} /><Metal color="#2f2a26" /></mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={arc(0.68, i * 1.047, 0.87)}><cylinderGeometry args={[0.055, 0.05, 0.12, 12]} /><meshStandardMaterial color={['#c9c2b2', '#8b3d33', '#3d6a72', '#c79a4e', '#5b6b4a', '#7b6a8a'][i]} roughness={0.5} /></mesh>)}
        <Box position={[0, 0.89, 0]} size={[0.42, 0.16, 0.26]} color="#2a2522" /><mesh position={[-0.09, 0.92, 0.135]}><circleGeometry args={[0.05, 14]} /><Glow color="#ffb877" intensity={1.2} /></mesh><mesh position={[0.09, 0.92, 0.135]}><circleGeometry args={[0.05, 14]} /><Glow color="#ffb877" intensity={1.2} /></mesh>
        {[0.3, 1.6, 2.9, 4.2, 5.4].map((a) => <mesh key={a} position={arc(1.4, a, 0.25)}><cylinderGeometry args={[0.2, 0.2, 0.5, 14]} /><meshStandardMaterial color="#3d3530" roughness={0.8} /></mesh>)}
      </group>
      <Console position={[-1.9, 0, 1.75]} rotation={[0, 0.35, 0]} kind="text" color="#E5A64D" seed={63} w={1} />
      {/* lockers */}
      {[0, 1, 2, 3].map((i) => <group key={i} position={[3.7, 0, -1.7 - i * 0.85]}><Box position={[0, 1.1, 0]} size={[0.7, 2.2, 0.78]} color={i === 1 ? '#4a5a55' : '#46423d'} /><Box position={[-0.36, 1.2, 0.25]} size={[0.03, 0.25, 0.05]} color="#b9b2a2" />{i === 1 && <mesh position={[-0.36, 1.75, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.35, 0.1]} /><meshStandardMaterial color="#e6d9b8" /></mesh>}</group>)}
      {/* scrubber */}
      <group position={[3.2, 0, 0.8]} rotation={[0, -0.7, 0]}><Box position={[0, 0.6, 0]} size={[0.9, 1.2, 0.6]} color="#5c6a68" /><Spin position={[0, 0.72, 0.32]} speed={[0, 0, 3]}>{[0, 1, 2, 3].map((i) => <mesh key={i} rotation={[0, 0, i * 0.785]}><planeGeometry args={[0.6, 0.07]} /><Metal color="#2a3332" /></mesh>)}</Spin><mesh position={[0, 0.72, 0.31]}><torusGeometry args={[0.32, 0.03, 8, 30]} /><Glow color="#20DCCB" intensity={1} /></mesh></group>
      <StringLights />
      <Glyphs position={[2.4, 2.6, -8.1]} seed={51} count={5} size={0.4} vertical color="#D9A878" /><Glyphs position={[-2.4, 2.6, -8.1]} seed={57} count={5} size={0.4} vertical color="#D9A878" />
      <Lamp position={[0.3, 3, -0.5]} color="#ffb574" intensity={40} distance={13} dim={0.42} />
      <Lamp position={[-1.6, 2.6, -4.4]} color="#ff9f5c" intensity={24} seed={5} dim={0.35} />
      <Lamp position={[1, 3, 4]} color="#ffd0a0" intensity={18} seed={7} dim={0.4} />
      <Dust count={160} box={[8, 4, 12]} center={[0, 2, 0]} color="#ffd9a8" speed={0.05} />
    </>
  )
}

export function Shard({ scale = 1 }: { scale?: number }) {
  const geo = useMemo(() => { const g = new THREE.OctahedronGeometry(0.34, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.22 * Math.sin(p.getX(i) * 21 + p.getZ(i) * 13); p.setXYZ(i, p.getX(i) * k * 0.62, p.getY(i) * 1.75, p.getZ(i) * k * 0.62) } g.computeVertexNormals(); return g.toNonIndexed() }, [])
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(({ clock }) => { if (mat.current) mat.current.emissiveIntensity = 0.7 + 0.6 * Math.pow(Math.max(0, Math.sin(clock.elapsedTime * 2.2)), 3) })
  return <group scale={scale}><mesh geometry={geo}><meshStandardMaterial ref={mat} color="#120a24" emissive="#8058D8" metalness={0.5} roughness={0.08} flatShading /></mesh><mesh scale={0.4}><octahedronGeometry args={[0.4]} /><meshBasicMaterial color="#d9c4ff" toneMapped={false} /></mesh><Halo color="#8058D8" size={2.8} opacity={0.5} /></group>
}
function Lab() {
  const taken = useGame((s) => !!s.evidence.found.shard)
  const float = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (float.current) { float.current.position.y = 2 + Math.sin(clock.elapsedTime * 0.8) * 0.09; float.current.rotation.y = clock.elapsedTime * 0.3 } })
  return (
    <>
      <Vault radius={10} height={6.2} ribs={18} color="#28263a" rib="#15131f" glow="#8058D8" center={[0, 0, 0]} />
      <Floor radius={10} color="#232434" />
      {[-1.02, -0.6, -0.2, 0.2, 0.6, 1.02].map((a, i) => <Specimen key={a} position={arc(6.6, a, 0)} color={i % 2 ? '#8058D8' : '#2fae9f'} seed={i + 1} />)}
      {/* suspension table */}
      <mesh position={[0, 0.4, -1.6]}><cylinderGeometry args={[0.65, 1.1, 0.8, 10]} /><Plating color="#2b2a3d" repeat={[4, 1]} /></mesh>
      <mesh position={[0, 0.84, -1.6]}><cylinderGeometry args={[1.25, 1.05, 0.1, 40]} /><Metal color="#33324a" rough={0.25} /></mesh>
      <group position={[0, 0.9, -1.6]}><GlowRing radius={0.9} color="#8058D8" intensity={2} /><GlowRing radius={0.45} color="#8058D8" intensity={2} /></group>
      <mesh position={[0, 1.9, -1.6]}><cylinderGeometry args={[0.16, 0.8, 2, 30, 1, true]} /><meshBasicMaterial color="#8058D8" transparent opacity={0.08} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      {[0, 1, 2].map((i) => { const a = i * 2.094 + 0.5; return <Horn key={i} points={[[Math.sin(a) * 1.15, 0.85, -1.6 + Math.cos(a) * 1.15], [Math.sin(a) * 1.5, 1.7, -1.6 + Math.cos(a) * 1.5], [Math.sin(a) * 1.1, 2.8, -1.6 + Math.cos(a) * 1.1], [Math.sin(a) * 0.55, 2.95, -1.6 + Math.cos(a) * 0.55]]} r={0.1} tip={0.012} color="#1d1b2b" /> })}
      {!taken && <group ref={float} position={[0, 2, -1.6]}><Shard /></group>}
      <pointLight position={[0, 2, -1.2]} color="#a583ff" intensity={taken ? 4 : 16} distance={8} />
      {/* sealed file */}
      <group position={[-2.4, 0, 0.6]} rotation={[0, 0.5, 0]}><Box position={[0, 0.5, 0]} size={[0.9, 1, 0.55]} color="#40405a" /><Box position={[0, 1.03, 0]} size={[0.42, 0.05, 0.56]} color="#d8cdb4" metal={0} rough={1} rotation={[0, 0.2, 0]} /><Box position={[0.05, 1.065, 0]} size={[0.2, 0.012, 0.12]} color="#b5362f" metal={0} rotation={[0, 0.2, 0]} /></group>
      {/* Varga's locked notebook */}
      <group position={[1.5, 0, 1]} rotation={[0, -0.3, 0]}><Box position={[0, 0.48, 0]} size={[0.5, 0.96, 0.4]} color="#40405a" /><Box position={[0, 0.99, 0]} size={[0.34, 0.06, 0.26]} color="#3b1f4a" metal={0.1} /><Box position={[0, 1.025, 0]} size={[0.05, 0.012, 0.27]} color="#c79a4e" metal={0.8} rough={0.3} /></group>
      {/* workbench */}
      <group position={[-4.3, 0, -2.3]} rotation={[0, 1, 0]}>
        <Box position={[0, 0.95, 0]} size={[2.4, 0.08, 0.9]} color="#4d4f68" /><Box position={[-1, 0.47, 0]} size={[0.1, 0.94, 0.8]} color="#2a2b3c" /><Box position={[1, 0.47, 0]} size={[0.1, 0.94, 0.8]} color="#2a2b3c" />
        {[-0.8, -0.55, -0.3].map((x, i) => <mesh key={x} position={[x, 1.12, -0.15]}><cylinderGeometry args={[0.06, 0.08, 0.26, 12]} /><meshStandardMaterial color={['#2fae9f', '#8058D8', '#c79a4e'][i]} emissive={['#2fae9f', '#8058D8', '#c79a4e'][i]} emissiveIntensity={0.4} transparent opacity={0.75} roughness={0.1} /></mesh>)}
        <Box position={[0.35, 1.05, 0]} size={[0.4, 0.14, 0.3]} color="#d5dade" metal={0.1} /><mesh position={[0.85, 1.16, 0.1]}><cylinderGeometry args={[0.09, 0.09, 0.34, 14]} /><meshStandardMaterial color="#c7762f" roughness={0.5} /></mesh>
        <Holo position={[0, 1.95, -0.3]} size={[1.7, 0.95]} kind="text" color="#a583ff" seed={14} />
      </group>
      {/* analyser */}
      <group position={[3.1, 0, 0.1]} rotation={[0, -0.6, 0]}><Box position={[0, 0.55, 0]} size={[1.1, 1.1, 0.75]} color="#4a4b63" /><mesh position={[-0.22, 1.24, 0]}><cylinderGeometry args={[0.2, 0.2, 0.3, 20]} /><meshStandardMaterial color="#9fe6dc" transparent opacity={0.4} roughness={0.05} /></mesh><Spin position={[-0.22, 1.2, 0]} speed={[0, 4, 0]}><Box position={[0, 0, 0]} size={[0.28, 0.04, 0.05]} color="#dfe6ea" /></Spin><Box position={[0.3, 1.3, -0.05]} size={[0.46, 0.44, 0.08]} color="#1b1c2a" /><Screen position={[0.3, 1.3, 0]} size={[0.4, 0.36]} kind="graph" seed={18} /></group>
      {/* desk with the hidden case */}
      <group position={[4.2, 0, -2.6]} rotation={[0, -0.9, 0]}><Box position={[0, 0.98, 0]} size={[1.9, 0.07, 0.85]} color="#4d4f68" /><Box position={[-0.85, 0.48, 0]} size={[0.08, 0.96, 0.78]} color="#2a2b3c" /><Box position={[0.85, 0.48, 0]} size={[0.08, 0.96, 0.78]} color="#2a2b3c" /><Box position={[0.1, 0.24, 0.05]} size={[0.8, 0.45, 0.45]} color="#59643f" metal={0.2} /><Box position={[0.1, 0.33, 0.285]} size={[0.22, 0.05, 0.03]} color="#c9c9c9" /><Screen position={[0, 1.35, -0.15]} size={[0.9, 0.55]} kind="text" color="#a583ff" seed={25} /></group>
      {/* spectrograph */}
      <group position={[1.9, 0, -3.9]} rotation={[0, -0.3, 0]}><Horn points={[[0, 0, 0], [0.1, 0.8, 0], [0, 1.5, 0.1]]} r={0.3} tip={0.16} color="#26253a" /><mesh position={[0, 1.8, 0.1]}><torusGeometry args={[0.34, 0.06, 10, 40]} /><Metal color="#5a5880" rough={0.2} /></mesh><mesh position={[0, 1.8, 0.1]}><circleGeometry args={[0.3, 30]} /><Glow color="#8058D8" intensity={1.1} opacity={0.5} /></mesh></group>
      <Glyphs position={[-7.2, 2.9, -4.6]} rotation={[0, 0.95, 0]} seed={61} count={6} size={0.42} vertical color="#8058D8" /><Glyphs position={[7.2, 2.9, -4.6]} rotation={[0, -0.95, 0]} seed={71} count={6} size={0.42} vertical color="#8058D8" />
      <Cables from={[-3, 5.5, -3]} to={[3, 5.5, -3]} n={6} sag={0.9} seed={11} />
      <Lamp position={[0, 5, 2.5]} color="#b9b4e8" intensity={42} dim={0.4} /><Lamp position={[-4.5, 3, -4]} color="#2fae9f" intensity={26} seed={2} /><Lamp position={[4.5, 3, -4]} color="#8058D8" intensity={34} seed={6} />
      <Dust color="#c9b6ff" center={[0, 3, 0]} />
    </>
  )
}

function WaveRing({ position, radius, color, k }: { position: Vec3; radius: number; color: string; k: number }) {
  const mood = useMood()
  const N = 220
  const line = useMemo(() => new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85, toneMapped: false })), [color])
  useFrame(({ clock }) => {
    const t = mood.motion ? clock.elapsedTime : 1, p = line.geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832; const w = Math.sin(a * 9 + t * 2 * k) * Math.sin(a * 4 - t * 1.3) * 0.28 * (0.6 + 0.4 * Math.sin(t * 0.9 + k)); p.setXYZ(i, Math.cos(a) * (radius + w * 0.4), w, Math.sin(a) * (radius + w * 0.4)) }
    p.needsUpdate = true
  })
  return <primitive object={line} position={position} frustumCulled={false} />
}
function Comms() {
  const aligned = useGame((s) => s.ship.comms >= 60)
  const petals = useMemo(() => taperedTube([[0, 0, 0], [0, 1.9, 0.5], [0, 3.9, 0.1], [0, 5.2, -1.5], [0, 5.3, -2.8]], (t) => 0.62 * Math.sin((0.12 + t * 0.88) * Math.PI) + 0.04, 34, 10), [])
  const c: Vec3 = [0, 0, -4]
  return (
    <>
      <Vault radius={12} height={8.5} center={[0, 0, -2]} ribs={16} color="#1c2c38" rib="#101a22" glow="#3BB4E8" />
      <Floor radius={12} center={[0, 0, -2]} color="#1c2932" />
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283; return Math.cos(a) < -0.8 ? null : <mesh key={i} geometry={petals} position={[Math.sin(a) * 4.6, 0, -4 - Math.cos(a) * 4.6]} rotation={[0, Math.PI - a, 0]}><Metal color="#131c22" rough={0.3} /></mesh> })}
      <mesh position={[0, 0.12, -4]}><cylinderGeometry args={[1.9, 2.2, 0.24, 40]} /><Plating color="#223340" repeat={[6, 1]} /></mesh>
      <group position={[0, 0.26, -4]}><GlowRing radius={1.7} color="#3BB4E8" intensity={2} /></group>
      <mesh position={[0, 2.7, -4]}><sphereGeometry args={[0.17, 20, 14]} /><Glow color="#bfeaff" intensity={2.6} always /></mesh>
      <Halo position={[0, 2.7, -4]} color="#3BB4E8" size={4.6} opacity={0.5} />
      <mesh position={[0, 1.5, -4]}><cylinderGeometry args={[0.02, 0.12, 2.3, 10]} /><Glow color="#3BB4E8" intensity={1.4} always /></mesh>
      {[0.75, 1.15, 1.6].map((r, i) => <WaveRing key={r} position={[c[0], 2.7, c[2]]} radius={r} color={i === 1 ? '#8058D8' : '#58c8f4'} k={i + 1} />)}
      {/* decoder console */}
      <group position={[0, 0, -0.5]}><Box position={[0, 0.5, 0]} size={[2.2, 1, 0.6]} color="#33424c" /><Box position={[0, 1.04, 0.05]} size={[2.4, 0.06, 0.8]} color="#475965" /><Screen position={[0, 1.42, -0.12]} rotation={[-0.12, 0, 0]} size={[1.5, 0.62]} kind="graph" color="#58c8f4" seed={33} /><Screen position={[-1.02, 1.36, -0.02]} rotation={[-0.1, 0.5, 0]} size={[0.5, 0.45]} seed={34} /><Screen position={[1.02, 1.36, -0.02]} rotation={[-0.1, -0.5, 0]} size={[0.5, 0.45]} kind="grid" color="#8058D8" seed={35} /></group>
      <group position={[-2.3, 0, 0.8]} rotation={[0, 0.5, 0]}><Box position={[0, 0.5, 0]} size={[0.8, 1, 0.55]} color="#33424c" /><mesh position={[0, 1.13, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.13, 0.022, 8, 24, Math.PI]} /><meshStandardMaterial color="#d5dade" roughness={0.5} /></mesh>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.13, 1.09, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.055, 0.055, 0.045, 14]} /><meshStandardMaterial color="#20262b" roughness={0.7} /></mesh>)}</group>
      {/* array buffer */}
      <group position={[-3.6, 0, -2.6]} rotation={[0, 0.7, 0]}><Box position={[0, 1.25, 0]} size={[1.2, 2.5, 0.7]} color="#26333c" />{[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[0, 0.5 + i * 0.4, 0.356]}><planeGeometry args={[0.95, 0.26]} /><meshStandardMaterial color="#0d151a" /></mesh>)}{Array.from({ length: 20 }, (_, i) => <mesh key={i} position={[-0.38 + (i % 4) * 0.12, 0.5 + Math.floor(i / 4) * 0.4, 0.362]}><circleGeometry args={[0.022, 8]} /><Glow color={i % 7 === 0 ? '#E5A64D' : '#58c8f4'} intensity={2.2} seed={i * 3} always /></mesh>)}</group>
      {/* antenna gimbal */}
      <group position={[3, 0, -3]}><Horn points={[[0, 0, 0], [0.25, 1, 0], [0, 2.1, 0]]} r={0.28} tip={0.12} color="#1c2830" /><group position={[0, 2.6, 0]} rotation={aligned ? [-0.9, 0.5, 0] : [0.8, -0.7, 0.3]}><mesh><sphereGeometry args={[0.95, 30, 10, 0, 6.283, 0, 0.85]} /><meshStandardMaterial color="#4a606e" metalness={0.8} roughness={0.3} side={THREE.DoubleSide} /></mesh><mesh position={[0, 0.35, 0]}><coneGeometry args={[0.05, 0.6, 10]} /><Glow color={aligned ? '#20DCCB' : '#E5A64D'} intensity={2} /></mesh></group></group>
      <Holo position={[-1.9, 3.4, -2.8]} rotation={[0, 0.35, 0]} size={[1.5, 0.95]} kind="graph" color="#58c8f4" seed={41} /><Holo position={[1.7, 3.7, -2.4]} rotation={[0, -0.35, 0]} size={[1.2, 0.75]} kind="grid" color="#8058D8" seed={43} />
      <Glyphs position={[-7.4, 3.3, -6]} rotation={[0, 0.85, 0]} seed={81} count={7} size={0.46} vertical color="#3BB4E8" /><Glyphs position={[7.4, 3.3, -6]} rotation={[0, -0.85, 0]} seed={91} count={7} size={0.46} vertical color="#3BB4E8" />
      <Lamp position={[0, 6, 2]} color="#a8d8ee" intensity={44} dim={0.4} /><Lamp position={[0, 2.9, -3.2]} color="#3BB4E8" intensity={48} dim={0.5} seed={1} /><Lamp position={[5, 3, 0]} color="#5a7be0" intensity={20} seed={3} /><Lamp position={[-5, 3, 0]} color="#3BB4E8" intensity={20} seed={8} />
      <Dust color="#a5e0ff" center={[0, 3, -1]} />
    </>
  )
}

const LIGHTS: [Vec3, string][] = [[[-2.1, 1.1, 0.7], '#ffb574'], [[-1, 2.6, 1.3], '#8fe8d8'], [[1.3, 2.5, 1.1], '#ff8a7a'], [[2.3, 0.6, 0.9], '#9fc4ff'], [[1.2, -1.3, 2], '#e8d48a'], [[-1.4, -1.1, 1.9], '#c9a0ff']]
export function Lattice({ position = [0, 4, -8.5], seventh = false, scale = 1 }: { position?: Vec3; seventh?: boolean; scale?: number }) {
  const mood = useMood()
  const struts = useMemo(() => {
    const src = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(3.3, 1), 1), p = src.attributes.position, list: THREE.Matrix4[] = []
    const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion()
    const warp = (v: THREE.Vector3) => v.multiplyScalar(1 + 0.13 * Math.sin(v.x * 2.1 + v.y) + 0.09 * Math.sin(v.z * 3))
    for (let i = 0; i < p.count; i += 2) { warp(a.fromBufferAttribute(p, i)); warp(b.fromBufferAttribute(p, i + 1)); const len = a.distanceTo(b); q.setFromUnitVectors(up, b.clone().sub(a).normalize()); list.push(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, len, 1))) }
    return list
  }, [])
  const strands = useMemo(() => LIGHTS.map(([p], i) => taperedTube([[0, 0, 0], [p[0] * 0.4 + Math.sin(i) * 0.5, p[1] * 0.5 + 0.4, p[2] * 0.3], p], (t) => 0.02 + 0.03 * (1 - t), 18, 5)), [])
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (g.current && mood.motion) { const t = clock.elapsedTime; g.current.rotation.y = Math.sin(t * 0.13) * 0.16; g.current.scale.setScalar(scale * (1 + 0.012 * Math.sin(t * 1.1))) } })
  const fill = (m: THREE.InstancedMesh | null) => { if (m) { struts.forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true } }
  return (
    <group ref={g} position={position} scale={scale}>
      <instancedMesh ref={fill} args={[undefined, undefined, struts.length]} frustumCulled={false}><cylinderGeometry args={[0.028, 0.028, 1, 6]} /><meshStandardMaterial color="#1c1420" emissive="#6d2440" emissiveIntensity={0.5} metalness={0.6} roughness={0.25} /></instancedMesh>
      <Plasma radius={0.55} hot="#ffd6e4" cool={seventh ? '#8058D8' : '#9c2b45'} level={seventh ? 0.9 : 0.4} speed={0.6} /><Halo color={seventh ? '#a583ff' : '#EF5350'} size={5} opacity={0.4} />
      {strands.map((s, i) => <mesh key={i} geometry={s}><meshStandardMaterial color="#3a1c2a" emissive="#7a2f48" emissiveIntensity={0.5} /></mesh>)}
      {LIGHTS.map(([p, c], i) => <Person key={i} position={p} color={c} seed={i} />)}
      {seventh && <Person position={[0, 0.5, 2.7]} color="#ffffff" seed={6} big />}
    </group>
  )
}
function Person({ position, color, seed, big }: { position: Vec3; color: string; seed: number; big?: boolean }) {
  const s = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { s.current?.scale.setScalar((big ? 1.6 : 1) * (1 + 0.18 * Math.sin(clock.elapsedTime * (1.1 + seed * 0.13) + seed * 2))) })
  return <group position={position} ref={s}><mesh><sphereGeometry args={[0.13, 16, 12]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh><Halo color={color} size={1.7} opacity={0.75} /></group>
}
function Containment() {
  const mood = useMood()
  const membrane = useRef<THREE.Mesh>(null)
  const strands = useRef<THREE.InstancedMesh>(null)
  const place = (m: THREE.InstancedMesh | null) => {
    strands.current = m
    if (!m) return
    const o = new THREE.Object3D()
    for (let i = 0; i < 150; i++) { const a = i * 2.399, r = 4.2 + (i % 17) * 0.55, len = 3 + ((i * 7) % 11) * 0.7; o.position.set(Math.cos(a) * r, 11 - len / 2, -7 + Math.sin(a) * r); o.rotation.set(Math.sin(i) * 0.06, 0, Math.cos(i * 3) * 0.06); o.scale.set(1, len, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix) }
    m.instanceMatrix.needsUpdate = true
  }
  useFrame(({ clock }) => { if (membrane.current && mood.motion) { const b = Math.sin(clock.elapsedTime * 1.2); membrane.current.scale.set(1 + b * 0.05, 1 + b * 0.05, 0.32 + b * 0.16) } })
  const frame = useMemo(() => taperedTube(Array.from({ length: 14 }, (_, i): Vec3 => { const a = (i / 14) * 6.283; return [Math.cos(a) * 0.72, 1.35 + Math.sin(a) * 1.25, 0] }), (t) => 0.06 + 0.03 * Math.sin(t * 44), 70, 7, true), [])
  return (
    <>
      <mesh position={[0, 3, -5]}><sphereGeometry args={[19, 40, 24]} /><Plating color="#1a1216" repeat={[10, 6]} side={THREE.BackSide} bump={3} /></mesh>
      {/* still black fluid under the walkway */}
      <mesh position={[0, -1.4, -5]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[18, 50]} /><meshStandardMaterial color="#07060a" metalness={0.9} roughness={0.16} /></mesh>
      <Lattice />
      <pointLight position={[0, 4, -5.4]} color="#ff6a72" intensity={70} distance={22} decay={1.6} />
      <pointLight position={[-3, 5, -3.5]} color="#8058D8" intensity={34} distance={16} />
      {/* walkway */}
      <mesh position={[0, -0.1, 3]}><boxGeometry args={[11, 0.2, 8.6]} /><Plating color="#2a2227" repeat={[6, 5]} /></mesh>
      <mesh position={[0, -0.1, -3]}><boxGeometry args={[2.6, 0.2, 4]} /><Plating color="#2a2227" repeat={[2, 2]} /></mesh>
      {[-1.28, 1.28].map((x) => <mesh key={x} position={[x, 0.02, -3]}><boxGeometry args={[0.04, 0.03, 4]} /><Glow color="#EF5350" intensity={2} always /></mesh>)}
      {[-5.4, -1.35, 1.35, 5.4].map((x) => <mesh key={x} position={[x * 0.99, 0.02, -1.28]}><boxGeometry args={[0.03, 0.03, 0.03]} /><Glow color="#EF5350" intensity={2} always /></mesh>)}
      {[-3.4, 3.4].map((x) => <mesh key={x} position={[x, 0.02, -1.28]}><boxGeometry args={[4.1, 0.03, 0.04]} /><Glow color="#EF5350" intensity={2} always /></mesh>)}
      <instancedMesh ref={place} args={[undefined, undefined, 150]} frustumCulled={false}><cylinderGeometry args={[0.03, 0.006, 1, 5]} /><meshStandardMaterial color="#2a141c" emissive="#5a1f30" emissiveIntensity={0.35} roughness={0.35} /></instancedMesh>
      {/* the empty place */}
      <group position={[0, 0, -4.7]}><mesh geometry={frame}><meshStandardMaterial color="#241a26" emissive="#8058D8" emissiveIntensity={0.55} roughness={0.25} metalness={0.5} /></mesh><mesh position={[0, 1.35, -0.02]} scale={[0.66, 1.18, 1]}><circleGeometry args={[1, 40]} /><meshBasicMaterial color="#8058D8" transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh></group>
      {/* Okoro's suit, sitting down */}
      <group position={[-2.6, 0, 0.3]} rotation={[0, 0.7, 0]}>
        {([[[0, 0.62, -0.1], [0.24, 0.34], [0.15, 0, 0]], [[-0.15, 0.22, 0.28], [0.1, 0.5], [1.45, 0, 0.1]], [[0.17, 0.22, 0.28], [0.1, 0.5], [1.45, 0, -0.1]], [[-0.34, 0.5, 0.06], [0.075, 0.42], [0.5, 0, 0.25]], [[0.34, 0.5, 0.06], [0.075, 0.42], [0.5, 0, -0.25]]] as [Vec3, [number, number], Vec3][]).map(([p, [r, l], rot], i) => <mesh key={i} position={p} rotation={rot}><capsuleGeometry args={[r, l, 6, 14]} /><meshStandardMaterial color="#8f8a80" roughness={0.85} /></mesh>)}
        <mesh position={[0, 1.18, 0.02]} rotation={[0.35, 0, 0]}><sphereGeometry args={[0.22, 22, 16]} /><meshStandardMaterial color="#a39d91" roughness={0.7} /></mesh>
        <mesh position={[0, 1.17, 0.1]} rotation={[0.35, 0, 0]} scale={[1, 0.8, 1]}><sphereGeometry args={[0.18, 22, 16]} /><meshStandardMaterial color="#0c0f14" roughness={0.05} metalness={0.9} /></mesh>
        <Box position={[0, 0.68, -0.36]} size={[0.44, 0.6, 0.2]} color="#9a958a" metal={0.2} /><mesh position={[0.12, 0.76, 0.17]}><boxGeometry args={[0.09, 0.05, 0.03]} /><Glow color="#E5A64D" intensity={2.6} always /></mesh>
        <pointLight position={[0.3, 1.6, 1.2]} color="#ffd9b0" intensity={5} distance={4} />
      </group>
      <Cradle position={[2.7, 0, 0]} rotation={[0, -0.5, 0]} open={false} color="#8058D8" />
      <Console position={[1.3, 0, 1.25]} rotation={[0, -0.15, 0]} kind="graph" color="#EF5350" seed={65} w={0.95} />
      {/* breathing membrane */}
      <group position={[4.2, 0, -1.9]} rotation={[0, -0.6, 0]}><Horn points={[[-0.7, 0, 0], [-1, 1.6, 0], [-0.55, 3.1, 0], [0.1, 3.5, 0.1]]} r={0.2} tip={0.05} color="#2a1a22" /><Horn points={[[0.7, 0, 0], [1, 1.6, 0], [0.55, 3.1, 0], [-0.1, 3.5, 0.1]]} r={0.2} tip={0.05} color="#2a1a22" /><mesh ref={membrane} position={[0, 2.1, 0]} scale={[1, 1, 0.32]}><sphereGeometry args={[0.8, 34, 24]} /><Plating color="#5a2a3c" repeat={[2, 2]} rough={0.3} metal={0.25} bump={5} emissive="#7a2f4c" emissiveIntensity={0.16} /></mesh></group>
      <Glyphs position={[-6.2, 3.4, -5]} rotation={[0, 0.8, 0]} seed={101} count={9} size={0.5} vertical color="#EF5350" always intensity={1.2} /><Glyphs position={[6.8, 3.4, -5.4]} rotation={[0, -0.8, 0]} seed={117} count={9} size={0.5} vertical color="#EF5350" always intensity={1.2} />
      <Lamp position={[0, 5, 5]} color="#d8a8b0" intensity={30} dim={0.6} />
      <Dust count={420} color="#ff9aa8" box={[20, 12, 20]} center={[0, 3, -4]} speed={-0.08} />
    </>
  )
}

export const ROOM_SCENES: Record<RoomId, () => React.ReactNode> = { bridge: Bridge, reactor: Reactor, quarters: Quarters, lab: Lab, comms: Comms, containment: Containment }
export const ROOM_FOG: Record<RoomId, [string, number, number]> = {
  bridge: ['#071218', 14, 60], reactor: ['#120d0a', 12, 36], quarters: ['#140e0a', 9, 26], lab: ['#0d0a18', 11, 28], comms: ['#071019', 12, 32], containment: ['#0e060a', 10, 30],
}
