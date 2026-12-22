import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { EndingId } from '@/types/game'
import type { Vec3 } from '@/data/rooms'
import { Halo, Plating, taperedTube } from '@/components/environment/kit'
import { Nebula, Planet, Stars } from '@/components/environment/shaders'
import { glowSprite, rng } from '@/components/environment/textures'
import { useUI } from '@/store/uiStore'
import { Lattice } from './rooms'

/** The Eridu from outside: a broken crescent, ribbed like something that once swam. */
export function Vessel({ lights = 1 }: { lights?: number }) {
  const { spine, inner, fins, ports } = useMemo(() => {
    const path = Array.from({ length: 16 }, (_, i): Vec3 => { const a = -2.35 + (i / 15) * 4.3; return [Math.cos(a) * 5, Math.sin(a) * 3.4, Math.sin(a * 2) * 0.7] })
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)))
    const fat = (t: number) => 0.08 + 0.85 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.06)), 0.8) * (1 + 0.07 * Math.sin(t * 130))
    const fins = Array.from({ length: 26 }, (_, i) => {
      const t = 0.08 + (i / 25) * 0.84, p = curve.getPointAt(t), out = p.clone().setZ(0).normalize(), l = 0.6 + 1.5 * Math.sin(t * Math.PI) * (0.6 + 0.4 * Math.sin(i * 2.4)), s = i % 2 ? 1 : -1
      const a = p.clone().addScaledVector(out, fat(t) * 0.7), b = a.clone().addScaledVector(out, l * 0.6).add(new THREE.Vector3(0, 0, s * 0.35)), c = a.clone().addScaledVector(out, l).add(new THREE.Vector3(-out.y * 0.5, out.x * 0.5, s * 0.9))
      return taperedTube([a.toArray() as Vec3, b.toArray() as Vec3, c.toArray() as Vec3], (k) => 0.13 * (1 - k) + 0.008, 12, 5)
    })
    const r = rng(5)
    const ports = new Float32Array(Array.from({ length: 130 }, () => { const t = 0.12 + r() * 0.76, p = curve.getPointAt(t), a = r() * 6.28, q = fat(t) * 1.03; const out = p.clone().setZ(0).normalize(); return [p.x + out.x * Math.cos(a) * q, p.y + out.y * Math.cos(a) * q, p.z + Math.sin(a) * q] }).flat())
    return { spine: taperedTube(path, fat, 160, 18), inner: taperedTube(path.map(([x, y, z]): Vec3 => [x * 0.74, y * 0.74, z + 0.1]), (t) => 0.05 + 0.2 * Math.sin(t * Math.PI), 80, 8), fins, ports }
  }, [])
  return (
    <group>
      <mesh geometry={spine}><Plating color="#2b3840" repeat={[2, 22]} rough={0.5} bump={4} /></mesh>
      <mesh geometry={inner}><meshStandardMaterial color="#1a2329" metalness={0.8} roughness={0.35} /></mesh>
      {fins.map((f, i) => <mesh key={i} geometry={f}><meshStandardMaterial color="#1c262c" metalness={0.8} roughness={0.4} /></mesh>)}
      <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[ports, 3]} /></bufferGeometry><pointsMaterial map={glowSprite()} color="#7ff5e8" size={0.13 * lights} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></points>
      <Halo position={[4.4, -1.4, 1]} color="#20DCCB" size={1.8 * lights} opacity={0.8} />
    </group>
  )
}

/** The message: from the ship's bow to a small yellow star. */
const BEAM = (() => {
  const from = new THREE.Vector3(-0.5, 2.8, 0), to = new THREE.Vector3(-15, 8, -50), d = to.clone().sub(from)
  return { mid: from.clone().add(to).multiplyScalar(0.5), length: d.length(), turn: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()) }
})()

/** Shared deep-space scene. Drives the menu, the intro and two of the endings. */
export function Exterior({ mode, motion }: { mode: 'menu' | 'intro' | EndingId; motion: boolean }) {
  const ship = useRef<THREE.Group>(null), beam = useRef<THREE.Mesh>(null), heart = useRef<THREE.Group>(null), shadow = useRef<THREE.Group>(null), burst = useRef<THREE.Group>(null), shock = useRef<THREE.Mesh>(null)
  const t0 = useRef<number | null>(null), blast = useRef<number | null>(null)
  const debris = useMemo(() => { const r = rng(9); return new Float32Array(Array.from({ length: 900 }, () => { const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.3 + r()); return v.toArray() }).flat()) }, [])
  useFrame(({ clock, camera }, dt) => {
    t0.current ??= clock.elapsedTime
    const t = clock.elapsedTime - t0.current
    const drift = motion ? t : 0
    if (ship.current) { ship.current.rotation.set(0.35 + Math.sin(drift * 0.05) * 0.08, 0.5 + drift * 0.012, 0.25); ship.current.position.y = 0.3 + Math.sin(drift * 0.2) * 0.12 }
    const k = motion ? Math.min(1, t / 26) : 1
    if (mode === 'menu') camera.position.set(-2.2 + Math.sin(drift * 0.06) * 0.6, 0.6, 13)
    if (mode === 'intro') camera.position.set(THREE.MathUtils.lerp(-7, 3.2, k), THREE.MathUtils.lerp(4, -0.6, k), THREE.MathUtils.lerp(30, 9, 1 - Math.pow(1 - k, 2)))
    if (mode === 'transmission') {
      camera.position.set(-3 + k * 2, 1.4, 15 + k * 3)
      if (beam.current) (beam.current.material as THREE.MeshBasicMaterial).opacity = 0.5 + 0.35 * Math.sin(t * 7)
      // it comes in from the dark along the same line the message took
      if (shadow.current) { const s = motion ? Math.min(1, t / 34) : 0.8; shadow.current.position.set(THREE.MathUtils.lerp(-58, -17, s), THREE.MathUtils.lerp(20, 9, s), THREE.MathUtils.lerp(-70, -36, s)); shadow.current.rotation.set(0.2, 2.5, -0.5 + s * 0.2) }
    }
    if (mode === 'termination') {
      camera.position.set(-1, 0.8, 14 + k * 9)
      const beat = useUI.getState().beat
      if (beat >= 4) blast.current ??= t; else blast.current = null
      const b = blast.current === null ? -99 : motion ? t - blast.current - 1.2 : 6
      if (heart.current) { const h = b > 0 ? 0 : 0.3 + beat * 0.45 + (blast.current === null ? 0 : (b + 1.2) * 2.5); heart.current.scale.setScalar(h * (1 + 0.1 * Math.sin(t * (4 + beat * 4)))) }
      if (ship.current) { ship.current.visible = b < 0.4; ship.current.position.x = 1.6 + (b < 0 && beat > 0 && motion ? Math.sin(t * 60) * 0.008 * beat : 0) }
      if (burst.current) { burst.current.visible = b > 0; const e = Math.max(0, b); burst.current.scale.setScalar(1 + 13 * (1 - Math.exp(-e * 0.35))); burst.current.children.forEach((c, i) => { if (i > 0) { const m = (c as THREE.Sprite).material as THREE.SpriteMaterial; m.opacity = Math.exp(-e * 0.2) * (i === 1 ? 1 : 0.7) } }) }
      if (shock.current) { const e = Math.max(0, b); shock.current.visible = b > 0; shock.current.scale.setScalar(1 + e * 5); (shock.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.7 - e * 0.09) }
    }
    if (mode === 'contact') { camera.position.set(Math.sin(drift * 0.07) * 2.4, 1.2, 13 - k * 5.5) }
    camera.lookAt(mode === 'menu' ? -2.8 : 0, mode === 'contact' ? 1 : 0, 0)
    void dt
  })
  if (mode === 'contact') return (
    <>
      <color attach="background" args={['#0a0614']} />
      <Nebula a="#3a1f6b" b="#0f6a72" strength={2} /><Stars count={2400} />
      <Lattice position={[0, 1, 0]} seventh />
      {Array.from({ length: 40 }, (_, i) => { const a = i * 2.399, r = 14 + (i % 9) * 4; return <group key={i} position={[Math.cos(a) * r, Math.sin(a) * r * 0.55, -16 - (i % 7) * 7]}><mesh><icosahedronGeometry args={[1.4, 1]} /><meshBasicMaterial color={i % 3 ? '#7f6ad0' : '#39b8b0'} wireframe transparent opacity={0.35} /></mesh><Halo color={i % 3 ? '#a583ff' : '#20DCCB'} size={4.5} opacity={0.6} /></group> })}
      <ambientLight intensity={0.5} color="#a58fe0" /><pointLight position={[0, 3, 6]} color="#d9c4ff" intensity={60} />
    </>
  )
  return (
    <>
      <color attach="background" args={['#03080D']} />
      <Nebula a={mode === 'termination' ? '#4a2416' : '#0f5a66'} b="#4a2c80" strength={1.6} /><Stars />
      {mode !== 'termination' && <Planet position={[17, -13, -30]} radius={15} sun={[0.9, 0.55, 0.35]} />}
      <Halo position={[30, 17, -60]} color="#ffb27a" size={28} opacity={0.7} /><Halo position={[30, 17, -59]} color="#fff2e0" size={6} opacity={1} />
      <group ref={ship} position={[1.6, 0.3, 0]}><Vessel lights={mode === 'transmission' ? 1.7 : 1} /></group>
      <ambientLight intensity={0.25} color="#5f8f9c" />
      <directionalLight position={[9, 6, -3]} intensity={3.4} color="#ffc79a" /><directionalLight position={[-6, 3, 6]} intensity={0.9} color="#4fd6d0" />
      {mode === 'transmission' && <>
        <mesh ref={beam} position={BEAM.mid} quaternion={BEAM.turn}><cylinderGeometry args={[0.16, 0.03, BEAM.length, 10, 1, true]} /><meshBasicMaterial color="#7ff5e8" transparent opacity={0.6} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
        <Halo position={[-15, 8, -50]} color="#ffe9b8" size={4} opacity={1} />
        <group ref={shadow} scale={2.6} position={[-58, 20, -70]}><Vessel lights={0.5} /></group>
      </>}
      {mode === 'termination' && <group position={[1.6, 0.3, 0]}>
        <group ref={heart} position={[2.4, 1.6, 0.6]}><Halo color="#ff9a4c" size={3.4} opacity={1} /><Halo color="#fff0dc" size={1.2} opacity={1} /></group>
        <group ref={burst} visible={false}><points><bufferGeometry><bufferAttribute attach="attributes-position" args={[debris, 3]} /></bufferGeometry><pointsMaterial map={glowSprite()} color="#ffcf9a" size={0.2} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></points><Halo color="#fff4e4" size={2.6} opacity={1} /><Halo color="#ff8a3c" size={4.6} opacity={0.7} /></group>
        <mesh ref={shock} visible={false} rotation={[1.2, 0.3, 0]}><ringGeometry args={[0.93, 1, 90]} /><meshBasicMaterial color="#9fe8ff" transparent side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
      </group>}
    </>
  )
}
