import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { echoIn, type EchoDef } from '@/data/echoes'
import { pickData, useGame } from '@/store/gameStore'
import type { RoomId } from '@/types/game'
import { GlowRing, Halo, useMood, useShader } from './kit'

/** A standing person, simplified the way a bad recording simplifies someone: coat, shoulders, hands, no face. */
function figure([left, right]: [number, number]) {
  const parts: THREE.BufferGeometry[] = []
  const add = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, rz = 0) => { g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); parts.push(g) }
  const coat = [[0.001, 0.66], [0.2, 0.66], [0.215, 0.8], [0.18, 0.98], [0.165, 1.08], [0.19, 1.24], [0.205, 1.36], [0.17, 1.45], [0.075, 1.51], [0.06, 1.58], [0.001, 1.58]].map(([x, y]) => new THREE.Vector2(x, y))
  const torso = new THREE.LatheGeometry(coat, 28); torso.scale(1.12, 1, 0.68); parts.push(torso)
  const head = new THREE.SphereGeometry(0.112, 24, 18); head.scale(0.88, 1.16, 1); add(head, 0, 1.69, 0.012, 0.08)
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.074, 0.62, 6, 14), s * 0.095, 0.38, 0, 0, s * 0.02)
    const foot = new THREE.CapsuleGeometry(0.052, 0.13, 5, 10); add(foot, s * 0.105, 0.05, 0.045, Math.PI / 2)
    const lift = s < 0 ? left : right, bend = lift > 1.2 ? 1.5 : lift > 0.6 ? 0.75 : 0.25
    const sh = new THREE.Vector3(s * 0.235, 1.385, 0)
    const elbow = sh.clone().add(new THREE.Vector3(s * 0.05, -Math.cos(lift) * 0.29, Math.sin(lift) * 0.29))
    const hand = elbow.clone().add(new THREE.Vector3(-s * 0.02, -Math.cos(lift + bend) * 0.27, Math.sin(lift + bend) * 0.27))
    for (const [a, b, r] of [[sh, elbow, 0.053], [elbow, hand, 0.042]] as [THREE.Vector3, THREE.Vector3, number][]) {
      const g = new THREE.CapsuleGeometry(r, a.distanceTo(b), 5, 12)
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
      const mid = a.clone().add(b).multiplyScalar(0.5); g.translate(mid.x, mid.y, mid.z); parts.push(g)
    }
    const palm = new THREE.SphereGeometry(0.048, 12, 10); palm.scale(0.7, 1.25, 0.9); add(palm, hand.x, hand.y, hand.z)
  }
  return mergeGeometries(parts)
}
function Person({ def, heard }: { def: EchoDef; heard: boolean }) {
  const mood = useMood()
  const geo = useMemo(() => figure(def.arms), [def])
  const sway = useRef<THREE.Group>(null)
  const mat = useShader({
    uniforms: { t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Color(def.color) } }, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec3 n,v; varying float y; void main(){ y=position.y; n=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform float t,k; uniform vec3 c; varying vec3 n,v; varying float y; void main(){ float f=pow(1.-max(dot(n,v),0.),1.7); float s=.62+.38*sin(y*150.-t*6.); float band=smoothstep(.05,0.,abs(fract(t*.22)*2.3-.2-y)); float drop=step(.06,fract(sin(floor(y*26.)+floor(t*9.))*43.7)); float feet=smoothstep(0.,.5,y); vec3 q=c*(.16+f*1.35)*s*mix(.45,1.,drop)+c*band*.8; gl_FragColor=vec4(q*k*(.35+.65*feet),1.); }',
  })
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime, target = heard ? 0.42 : 1.05
    mat.uniforms.t.value = mood.motion ? t : 1
    mat.uniforms.k.value += (target - mat.uniforms.k.value) * Math.min(1, dt * 1.6)
    if (sway.current && mood.motion) { sway.current.rotation.y = Math.sin(t * 0.4 + def.height * 9) * 0.05; sway.current.position.x = Math.sin(t * 2.1) * Math.sin(t * 0.73) > 0.93 ? 0.04 : 0 }
  })
  return (
    <group position={def.pos} rotation={[0, def.turn, 0]} scale={def.height}>
      <group ref={sway}>
        {/* fills depth first, so only the nearest surface of the body shows through the light */}
        <mesh geometry={geo} renderOrder={5}><meshBasicMaterial colorWrite={false} /></mesh>
        <mesh geometry={geo} renderOrder={6}><primitive object={mat} attach="material" /></mesh>
      </group>
      <GlowRing radius={0.36} y={0.03} width={0.012} color={def.color} intensity={heard ? 0.7 : 1.8} always />
      <Halo position={[0, 1.1, -0.2]} color={def.color} size={2.6} opacity={heard ? 0.1 : 0.24} />
      <pointLight position={[0, 1.2, 0.5]} color={def.color} intensity={heard ? 0.8 : 2.4} distance={3.2} />
    </group>
  )
}
export function Echo({ room }: { room: RoomId }) {
  const def = echoIn(room)
  const here = useGame((s) => def.appears(pickData(s))), heard = useGame((s) => !!s.player.flags[`${def.id}-heard`])
  return here ? <Person def={def} heard={heard} /> : null
}
