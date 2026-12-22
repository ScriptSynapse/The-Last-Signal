/* Shared building blocks for the alien interior. All geometry is generated; nothing is downloaded. */
import { useFrame } from '@react-three/fiber'
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '@/data/rooms'
import { floorHeight, glowSprite, glyphStrip, platingHeight, rng, screenTexture, type ScreenKind } from './textures'

/** What the room should look like right now, derived from game state. */
export interface Mood { lit: boolean; power: number; alarm: boolean; motion: boolean; high: boolean }
export const MoodContext = createContext<Mood>({ lit: false, power: 14, alarm: false, motion: true, high: true })
export const useMood = () => useContext(MoodContext)

const tiled = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c }

export function Plating({ color = '#2b3a42', repeat = [3, 3], rough = 0.62, metal = 0.7, bump = 2.2, side, emissive, emissiveIntensity }: { color?: string; repeat?: [number, number]; rough?: number; metal?: number; bump?: number; side?: THREE.Side; emissive?: string; emissiveIntensity?: number }) {
  const tex = useMemo(() => tiled(platingHeight(), repeat[0], repeat[1]), [repeat[0], repeat[1]])
  return <meshStandardMaterial color={color} bumpMap={tex} bumpScale={bump} roughnessMap={tex} roughness={rough * 1.5} metalness={metal} side={side} emissive={emissive} emissiveIntensity={emissiveIntensity} />
}

/** A tube whose thickness changes along its length: ribs, horns, roots, struts. */
export function taperedTube(points: Vec3[], radius: (t: number) => number, seg = 24, radial = 7, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed)
  const g = new THREE.TubeGeometry(curve, seg, 1, radial, closed)
  const pos = g.attributes.position as THREE.BufferAttribute
  const c = new THREE.Vector3(), v = new THREE.Vector3()
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c)
    const r = radius(i / seg)
    for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c); pos.setXYZ(k, v.x, v.y, v.z) }
  }
  g.computeVertexNormals()
  return g
}
export function Horn({ points, r = 0.12, tip = 0.02, color = '#1b262c', seg = 24, metal = 0.8, rough = 0.42 }: { points: Vec3[]; r?: number; tip?: number; color?: string; seg?: number; metal?: number; rough?: number }) {
  const g = useMemo(() => taperedTube(points, (t) => r + (tip - r) * t, seg), [JSON.stringify(points), r, tip, seg])
  return <mesh geometry={g}><meshStandardMaterial color={color} metalness={metal} roughness={rough} /></mesh>
}

/** Vaulted round room: a squashed dome with an optional opening toward -Z, ribs running up to a crown. */
export function Vault({ radius = 10, height = 7, center = [0, 0, 0], opening = 0, ribs = 14, color = '#22313a', rib = '#141d22', glow }: { radius?: number; height?: number; center?: Vec3; opening?: number; ribs?: number; color?: string; rib?: string; glow?: string }) {
  const ribGeo = useMemo(() => {
    const pts: Vec3[] = []
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * (Math.PI / 2) * 0.94; const bulge = 1 - 0.035 * Math.sin(i * 1.9); pts.push([Math.cos(a) * radius * 0.965 * bulge, Math.sin(a) * height * 0.965, 0]) }
    return taperedTube(pts, (t) => 0.3 - 0.2 * t + 0.05 * Math.sin(t * 38), 60, 8)
  }, [radius, height])
  const angles = useMemo(() => Array.from({ length: ribs }, (_, i) => ((i + 0.5) / ribs) * Math.PI * 2), [ribs])
  const inst = useRef<THREE.InstancedMesh>(null)
  const setup = (m: THREE.InstancedMesh | null) => {
    inst.current = m
    if (!m) return
    const o = new THREE.Object3D()
    angles.forEach((a, i) => { o.rotation.set(0, a, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
    m.instanceMatrix.needsUpdate = true
  }
  const start = (Math.PI * 3) / 2 + opening / 2
  return (
    <group position={center}>
      <mesh scale={[1, height / radius, 1]}>
        <sphereGeometry args={[radius, 64, 24, start, Math.PI * 2 - opening, 0, Math.PI / 2]} />
        <Plating color={color} repeat={[7, 3]} side={THREE.BackSide} />
      </mesh>
      {opening > 0 && (
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[radius * 0.985, radius * 0.97, 1.1, 40, 1, true, Math.PI - opening / 2 - 0.1, opening + 0.2]} />
          <Plating color={color} repeat={[4, 1]} side={THREE.DoubleSide} />
        </mesh>
      )}
      <instancedMesh ref={setup} args={[ribGeo, undefined, ribs]}><meshStandardMaterial color={rib} metalness={0.85} roughness={0.38} /></instancedMesh>
      <mesh position={[0, height * 0.955, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[radius * 0.11, 0.17, 8, 28]} /><meshStandardMaterial color={rib} metalness={0.85} roughness={0.4} /></mesh>
      {glow && <GlowRing radius={radius * 0.945} y={0.12} color={glow} width={0.035} />}
    </group>
  )
}

export function Floor({ radius = 10, center = [0, 0, 0], inner = 0, color = '#1d2a31' }: { radius?: number; center?: Vec3; inner?: number; color?: string }) {
  const tex = useMemo(() => tiled(floorHeight(), 1, 1), [])
  const geo = useMemo(() => {
    const g = inner ? new THREE.RingGeometry(inner, radius, 64, 1) : new THREE.CircleGeometry(radius, 64)
    const p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5, p.getY(i) / 5) // world-space tiles, not stretched rings
    return g
  }, [radius, inner])
  return <mesh geometry={geo} position={center} rotation={[-Math.PI / 2, 0, 0]}><meshStandardMaterial color={color} bumpMap={tex} bumpScale={1.6} roughnessMap={tex} roughness={1.05} metalness={0.7} /></mesh>
}

/** Emissive material that dims with the ship and flickers when power is low. */
export function Glow({ color, intensity = 2, seed = 0, always = false, map, opacity = 1, side }: { color: string; intensity?: number; seed?: number; always?: boolean; map?: THREE.Texture; opacity?: number; side?: THREE.Side }) {
  const mood = useMood()
  const ref = useRef<THREE.MeshBasicMaterial>(null)
  const base = useMemo(() => new THREE.Color(color), [color])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    let k = always || mood.lit ? 1 : 0.16
    if (mood.motion && !always) {
      if (mood.power < 40 && Math.sin(t * 13 + seed * 5) * Math.sin(t * 3.1 + seed) > 0.86) k *= 0.25
      k *= 0.94 + 0.06 * Math.sin(t * 2 + seed)
    }
    ref.current?.color.copy(base).multiplyScalar(intensity * k)
  })
  return <meshBasicMaterial ref={ref} color={color} map={map} transparent={!!map || opacity < 1} opacity={opacity} toneMapped={false} depthWrite={!map && opacity === 1} side={side} />
}
export const GlowRing = ({ radius, y = 0.02, color, width = 0.03, intensity = 1.6, always }: { radius: number; y?: number; color: string; width?: number; intensity?: number; always?: boolean }) => (
  <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[radius - width, radius + width, 80]} /><Glow color={color} intensity={intensity} always={always} side={THREE.DoubleSide} /></mesh>
)
export const Halo = ({ position, color, size = 1, opacity = 0.6 }: { position?: Vec3; color: string; size?: number; opacity?: number }) => (
  <sprite position={position} scale={[size, size, size]}><spriteMaterial map={glowSprite()} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
)
export function Glyphs({ position, rotation, seed = 1, count = 6, size = 0.3, color, vertical = false, intensity = 1.8, always }: { position: Vec3; rotation?: Vec3; seed?: number; count?: number; size?: number; color: string; vertical?: boolean; intensity?: number; always?: boolean }) {
  return <mesh position={position} rotation={rotation}><planeGeometry args={vertical ? [size, size * count] : [size * count, size]} /><Glow map={glyphStrip(seed, count, vertical)} color={color} intensity={intensity} seed={seed} always={always} /></mesh>
}

/** Room light that follows ship power: full when lit, a low emergency glow when not. */
export function Lamp({ position, color, intensity = 20, distance = 14, dim = 0.3, seed = 0 }: { position: Vec3; color: string; intensity?: number; distance?: number; dim?: number; seed?: number }) {
  const mood = useMood()
  const ref = useRef<THREE.PointLight>(null)
  useFrame(({ clock }, dt) => {
    if (!ref.current) return
    const t = clock.elapsedTime
    let k = mood.lit ? 0.75 + mood.power / 360 : dim
    if (mood.motion && (mood.power < 40 || mood.alarm) && Math.sin(t * 17 + seed * 9) * Math.sin(t * 2.3 + seed) > 0.8) k *= 0.35
    ref.current.intensity += (intensity * k - ref.current.intensity) * Math.min(1, dt * 12)
  })
  return <pointLight ref={ref} position={position} color={color} distance={distance} decay={1.7} intensity={0} />
}
export function AlarmLight() {
  const mood = useMood()
  const ref = useRef<THREE.PointLight>(null)
  useFrame(({ clock }) => { if (ref.current) ref.current.intensity = mood.alarm ? (mood.motion ? 26 + 24 * Math.sin(clock.elapsedTime * 4.5) : 26) : 0 })
  return <pointLight ref={ref} position={[0, 5, 2]} color="#EF5350" distance={20} decay={1.5} intensity={0} />
}

export function Dust({ count = 260, box = [16, 7, 16], center = [0, 3, 0], color = '#9fd8dd', size = 0.045, speed = 0.12, opacity = 0.5 }: { count?: number; box?: Vec3; center?: Vec3; color?: string; size?: number; speed?: number; opacity?: number }) {
  const mood = useMood()
  const n = mood.high ? count : Math.floor(count / 2)
  const ref = useRef<THREE.Points>(null)
  const pos = useMemo(() => { const r = rng(77 + n); const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (r() - 0.5) * box[0]; a[i * 3 + 1] = (r() - 0.5) * box[1]; a[i * 3 + 2] = (r() - 0.5) * box[2] } return a }, [n])
  useFrame(({ clock }, dt) => {
    if (!ref.current || !mood.motion) return
    const a = ref.current.geometry.attributes.position as THREE.BufferAttribute
    const t = clock.elapsedTime
    for (let i = 0; i < n; i++) {
      let y = a.getY(i) + dt * speed
      if (y > box[1] / 2) y -= box[1]
      a.setXYZ(i, a.getX(i) + Math.sin(t * 0.3 + i) * dt * 0.08, y, a.getZ(i))
    }
    a.needsUpdate = true
  })
  return <points ref={ref} position={center} frustumCulled={false}><bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry><pointsMaterial map={glowSprite()} color={color} size={size} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} /></points>
}

/** Floating holographic pane: scanlines, edge fade, slow roll. */
export function Holo({ position, rotation, size = [1.4, 0.9], kind = 'graph', color, seed = 1, always }: { position: Vec3; rotation?: Vec3; size?: [number, number]; kind?: ScreenKind; color: string; seed?: number; always?: boolean }) {
  const mood = useMood()
  const mat = useShader({
    uniforms: { map: { value: screenTexture(kind, color, seed) }, t: { value: 0 }, k: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float t,k; varying vec2 u; void main(){ vec2 p=u; p.x+=.004*sin(u.y*90.+t*7.)*step(.96,sin(t*1.7+u.y*4.)); vec3 c=texture2D(map,p).rgb; float s=.72+.28*sin(u.y*240.-t*5.); vec2 e=smoothstep(0.,.06,u)*smoothstep(0.,.06,1.-u); float roll=.25*smoothstep(.06,0.,abs(fract(t*.13)-u.y)); gl_FragColor=vec4(c*s*1.7+c*roll,(.25+length(c))*e.x*e.y*k); }',
  })
  const { uniforms } = mat
  useFrame(({ clock }) => { uniforms.t.value = mood.motion ? clock.elapsedTime : 0; uniforms.k.value += ((mood.lit || always ? 1 : 0.05) - uniforms.k.value) * 0.08 })
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={size} />
      <primitive object={mat} attach="material" />
    </mesh>
  )
}

/** Builds the material once and keeps the same uniforms object, so per-frame changes always reach the GPU. */
export function useShader(params: THREE.ShaderMaterialParameters) {
  const material = useMemo(() => new THREE.ShaderMaterial(params), [])
  useEffect(() => () => material.dispose(), [material])
  return material
}

export function Screen({ position, rotation, size = [0.8, 0.5], kind = 'text', color = '#20DCCB', seed = 1 }: { position?: Vec3; rotation?: Vec3; size?: [number, number]; kind?: ScreenKind; color?: string; seed?: number }) {
  return <mesh position={position} rotation={rotation}><planeGeometry args={size} /><Glow map={screenTexture(kind, color, seed)} color="#ffffff" intensity={1.25} seed={seed} /></mesh>
}

/** Earth-made console: squared off and painted, so it reads as brought aboard. */
export function Console({ position, rotation = [0, 0, 0], kind = 'text', color = '#20DCCB', seed = 1, w = 1.1 }: { position: Vec3; rotation?: Vec3; kind?: ScreenKind; color?: string; seed?: number; w?: number }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.42, 0]}><boxGeometry args={[w * 0.72, 0.84, 0.42]} /><meshStandardMaterial color="#39464c" metalness={0.5} roughness={0.55} /></mesh>
      <mesh position={[0, 0.9, 0.08]} rotation={[0.35, 0, 0]}><boxGeometry args={[w, 0.07, 0.62]} /><meshStandardMaterial color="#4b5a61" metalness={0.55} roughness={0.45} /></mesh>
      <mesh position={[0, 0.94, 0.1]} rotation={[0.35 - Math.PI / 2, 0, 0]}><planeGeometry args={[w * 0.8, 0.36]} /><Glow map={screenTexture('grid', color, seed + 3)} color="#ffffff" intensity={0.8} seed={seed} /></mesh>
      <mesh position={[0, 1.32, -0.16]} rotation={[-0.12, 0, 0]}><boxGeometry args={[w * 0.92, 0.62, 0.06]} /><meshStandardMaterial color="#1a2329" metalness={0.5} roughness={0.5} /></mesh>
      <Screen position={[0, 1.32, -0.122]} rotation={[-0.12, 0, 0]} size={[w * 0.84, 0.53]} kind={kind} color={color} seed={seed} />
      <mesh position={[-w * 0.3, 0.6, 0.215]}><planeGeometry args={[0.1, 0.05]} /><meshBasicMaterial color="#E5A64D" /></mesh>
    </group>
  )
}
export const Box = ({ position, size, color = '#39464c', rotation, metal = 0.45, rough = 0.6 }: { position: Vec3; size: Vec3; color?: string; rotation?: Vec3; metal?: number; rough?: number }) => (
  <mesh position={position} rotation={rotation}><boxGeometry args={size} /><meshStandardMaterial color={color} metalness={metal} roughness={rough} /></mesh>
)

export function Cables({ from, to, n = 4, sag = 1.1, spread = 0.5, color = '#0d1317', seed = 1 }: { from: Vec3; to: Vec3; n?: number; sag?: number; spread?: number; color?: string; seed?: number }) {
  const geos = useMemo(() => {
    const r = rng(seed)
    return Array.from({ length: n }, () => {
      const o = () => (r() - 0.5) * spread
      const a: Vec3 = [from[0] + o(), from[1], from[2] + o()], b: Vec3 = [to[0] + o(), to[1], to[2] + o()]
      return taperedTube([a, [(a[0] * 2 + b[0]) / 3, (a[1] * 2 + b[1]) / 3 - sag * (0.6 + r() * 0.5), (a[2] * 2 + b[2]) / 3], [(a[0] + b[0] * 2) / 3, (a[1] + b[1] * 2) / 3 - sag * (0.6 + r() * 0.5), (a[2] + b[2] * 2) / 3], b], () => 0.025 + r() * 0.0001 + 0.012, 20, 5)
    })
  }, [])
  return <>{geos.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color={color} roughness={0.7} metalness={0.3} /></mesh>)}</>
}

/** The thing the player woke up in. `open` splits it; closed, it holds a faint light. */
export function Cradle({ position, rotation, open, color = '#20DCCB' }: { position: Vec3; rotation?: Vec3; open: boolean; color?: string }) {
  const roots = useMemo(() => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283, r = 1 + (i % 3) * 0.25; return taperedTube([[Math.cos(a) * 0.35, 0.5, Math.sin(a) * 0.55], [Math.cos(a) * 0.75, 0.42, Math.sin(a) * 0.85], [Math.cos(a) * r * 1.1, 0.03, Math.sin(a) * r * 1.25]], (t) => 0.11 * (1 - t) + 0.015, 14, 6) }), [])
  const lip = useMemo(() => taperedTube(Array.from({ length: 12 }, (_, i): Vec3 => { const a = (i / 12) * 6.283; return [Math.cos(a) * 0.52, 0.82 + 0.05 * Math.sin(a * 5), Math.sin(a) * 1.06] }), (t) => 0.06 + 0.02 * Math.sin(t * 60), 60, 7, true), [])
  const shell = <Plating color="#33262e" repeat={[2, 2]} rough={0.32} metal={0.35} bump={3} side={THREE.DoubleSide} />
  return (
    <group position={position} rotation={rotation}>
      {roots.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color="#20191e" roughness={0.4} metalness={0.4} /></mesh>)}
      <mesh position={[0, 0.82, 0]} scale={[0.55, 0.42, 1.1]}><sphereGeometry args={[1, 28, 14, 0, 6.283, Math.PI / 2, Math.PI / 2]} />{shell}</mesh>
      <mesh geometry={lip}><meshStandardMaterial color="#4a323c" roughness={0.28} metalness={0.3} /></mesh>
      <mesh position={[0, 0.74, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.47, 0.98, 1]}><circleGeometry args={[1, 30]} /><meshStandardMaterial color="#0c2826" emissive={color} emissiveIntensity={open ? 0.35 : 1.1} roughness={0.12} metalness={0.2} /></mesh>
      {(open ? [-1, 1] : [0]).map((s) => (
        <group key={s} position={[s * 0.5, 0.84, 0]} rotation={[0, 0, s * -1.05]}>
          <mesh position={[s * -0.5, 0, 0]} scale={[0.55, open ? 0.6 : 0.5, 1.1]}>
            <sphereGeometry args={[1, 26, 12, s === 0 ? 0 : s > 0 ? Math.PI / 2 : -Math.PI / 2, s === 0 ? 6.283 : Math.PI, 0, Math.PI / 2]} />{shell}
          </mesh>
        </group>
      ))}
      <Halo position={[0, 1, 0]} color={color} size={2.6} opacity={0.22} />
      <pointLight position={[0, 1.3, 0]} color={color} intensity={2.6} distance={4} />
    </group>
  )
}

/** Damage: a torn plate with a spark that fires now and then. */
export function Damage({ position, rotation, seed = 1 }: { position: Vec3; rotation?: Vec3; seed?: number }) {
  const mood = useMood()
  const spark = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (spark.current) spark.current.visible = mood.motion && Math.sin(clock.elapsedTime * 1.3 + seed) > 0.9 && Math.sin(clock.elapsedTime * 41) > 0 })
  return (
    <group position={position} rotation={rotation}>
      <mesh rotation={[0.3, 0.2, 0.5]}><boxGeometry args={[1.1, 0.8, 0.05]} /><Plating color="#1c2529" repeat={[1, 1]} /></mesh>
      <mesh position={[0.4, -0.5, 0.15]} rotation={[-0.4, 0.4, -0.3]}><boxGeometry args={[0.6, 0.5, 0.04]} /><Plating color="#2a353a" repeat={[1, 1]} /></mesh>
      <group ref={spark} visible={false}><Halo color="#ffd9a0" size={1.3} opacity={0.9} /><pointLight color="#ffc27a" intensity={6} distance={4} /></group>
    </group>
  )
}
export const Spin = ({ children, speed = [0, 0.2, 0], position }: { children: ReactNode; speed?: Vec3; position?: Vec3 }) => {
  const ref = useRef<THREE.Group>(null)
  const mood = useMood()
  useFrame((_, dt) => { if (ref.current && mood.motion) { ref.current.rotation.x += speed[0] * dt; ref.current.rotation.y += speed[1] * dt; ref.current.rotation.z += speed[2] * dt } })
  return <group ref={ref} position={position}>{children}</group>
}
