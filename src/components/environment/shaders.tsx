import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '@/data/rooms'
import { useMood, useShader, Halo } from './kit'
import { glowSprite, rng } from './textures'

const NOISE = `
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}`
const VERT = 'varying vec3 vP,vN,vV; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }'

/** Living energy: used for the reactor core, specimens, and the lattice heart. `level` 0..1 wakes it. */
export function Plasma({ radius = 1, position, hot = '#ffe0b0', cool = '#c8501c', level = 1, speed = 1 }: { radius?: number; position?: Vec3; hot?: string; cool?: string; level?: number; speed?: number }) {
  const mood = useMood()
  const mat = useShader({
    uniforms: { t: { value: 0 }, k: { value: level }, hot: { value: new THREE.Color() }, cool: { value: new THREE.Color() } }, toneMapped: false, vertexShader: VERT,
    fragmentShader: `uniform float t,k; uniform vec3 hot,cool; varying vec3 vP,vN,vV; ${NOISE}
      void main(){ float f=fbm(vP*2.4+vec3(0,t*.35,t*.2)); float v=1.-abs(fbm(vP*4.+f*2.+t*.15)*2.-1.); float rim=pow(1.-max(dot(vN,vV),0.),2.2);
      vec3 c=mix(cool*.1,cool,smoothstep(.25,.7,f)); c=mix(c,hot,pow(v,6.)*k*.85); c*=mix(.35,2.1,k); c+=cool*rim*mix(.35,2.6,k); gl_FragColor=vec4(c,1.); }`,
  })
  const u = mat.uniforms
  u.hot.value.set(hot); u.cool.value.set(cool)
  useFrame((_, dt) => { if (mood.motion) u.t.value += dt * speed * (0.3 + level); u.k.value += (level - u.k.value) * Math.min(1, dt * 2) })
  return (
    <mesh position={position}>
      <icosahedronGeometry args={[radius, 5]} />
      <primitive object={mat} attach="material" />
    </mesh>
  )
}

export function Stars({ count = 1600, radius = 80 }: { count?: number; radius?: number }) {
  const [pos, col] = useMemo(() => {
    const r = rng(404), p = new Float32Array(count * 3), c = new Float32Array(count * 3), v = new THREE.Vector3()
    for (let i = 0; i < count; i++) {
      v.set(r() - 0.5, (r() - 0.5) * 0.9, r() - 0.5).normalize().multiplyScalar(radius * (0.8 + r() * 0.4))
      p.set([v.x, v.y, v.z], i * 3)
      const b = Math.pow(r(), 4) * 2 + 0.25, w = r()
      c.set(w > 0.85 ? [b, b * 0.75, b * 0.55] : w < 0.3 ? [b * 0.65, b * 0.85, b] : [b, b, b], i * 3)
    }
    return [p, c]
  }, [count, radius])
  return <points frustumCulled={false}><bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /><bufferAttribute attach="attributes-color" args={[col, 3]} /></bufferGeometry><pointsMaterial map={glowSprite()} size={0.75} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></points>
}
export function Nebula({ a = '#0b3b48', b = '#3a2360', strength = 1 }: { a?: string; b?: string; strength?: number }) {
  const u = useMemo(() => ({ a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, s: { value: strength } }), [a, b, strength])
  return <mesh><sphereGeometry args={[120, 32, 20]} /><shaderMaterial uniforms={u} side={THREE.BackSide} depthWrite={false} vertexShader={VERT} fragmentShader={`uniform vec3 a,b; uniform float s; varying vec3 vP; ${NOISE}
    void main(){ vec3 d=normalize(vP); float f=fbm(d*3.+2.); float g=fbm(d*5.+f*2.); vec3 c=mix(a,b,smoothstep(.35,.7,g))*pow(smoothstep(.34,.85,f),1.6)*s; c*=.55+.9*fbm(d*14.); gl_FragColor=vec4(c+vec3(.004,.009,.014),1.); }`} /></mesh>
}
export function Planet({ position, radius = 9, day = '#1c4a55', night = '#030a0e', rim = '#4fd6d0', sun = [1, 0.5, 0.2] }: { position: Vec3; radius?: number; day?: string; night?: string; rim?: string; sun?: Vec3 }) {
  const u = useMemo(() => ({ day: { value: new THREE.Color(day) }, night: { value: new THREE.Color(night) }, rim: { value: new THREE.Color(rim) }, sun: { value: new THREE.Vector3(...sun).normalize() } }), [])
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.004 })
  return (
    <group position={position}>
      <mesh ref={ref}><sphereGeometry args={[radius, 64, 40]} />
        <shaderMaterial uniforms={u} toneMapped={false} vertexShader="varying vec3 vP,vN,vV; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }"
          fragmentShader={`uniform vec3 day,night,rim,sun; varying vec3 vP,vN,vV; ${NOISE}
          void main(){ vec3 p=normalize(vP); float bands=fbm(vec3(p.x*2.,p.y*9.+fbm(p*4.)*2.,p.z*2.)); float l=smoothstep(-.15,.7,dot(vN,sun)); vec3 c=mix(night,day*(.4+1.1*bands),l); float f=pow(1.-max(dot(vN,vV),0.),3.); c+=rim*f*(.12+1.5*l); gl_FragColor=vec4(c,1.); }`} />
      </mesh>
      <Halo color={rim} size={radius * 3.1} opacity={0.16} />
    </group>
  )
}

/** Glass tube of lit fluid with something suspended in it. */
export function Specimen({ position, color, seed = 1, height = 2.9 }: { position: Vec3; color: string; seed?: number; height?: number }) {
  const mood = useMood()
  const body = useRef<THREE.Group>(null)
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.26, 4), p = g.attributes.position, r = rng(seed), a = r() * 9, b = r() * 9
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.35 * Math.sin(x * 14 + a) * Math.sin(y * 11 + b) + 0.2 * Math.sin(z * 19); p.setXYZ(i, x * k, y * k * 1.8, z * k) }
    g.computeVertexNormals()
    return g
  }, [seed])
  useFrame(({ clock }) => { if (body.current && mood.motion) { body.current.position.y = height / 2 + 0.3 + Math.sin(clock.elapsedTime * 0.5 + seed) * 0.12; body.current.rotation.y = clock.elapsedTime * 0.15 + seed } })
  return (
    <group position={position}>
      <mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.62, 0.78, 0.34, 20]} /><meshStandardMaterial color="#141b22" metalness={0.8} roughness={0.35} /></mesh>
      <mesh position={[0, height + 0.38, 0]}><cylinderGeometry args={[0.72, 0.58, 0.4, 20]} /><meshStandardMaterial color="#141b22" metalness={0.8} roughness={0.35} /></mesh>
      <group ref={body} position={[0, height / 2 + 0.3, 0]}>
        <mesh geometry={geo}><meshStandardMaterial color="#1a1026" roughness={0.3} emissive={color} emissiveIntensity={0.12} /></mesh>
        {[0, 1, 2, 3].map((i) => <mesh key={i} position={[Math.sin(i * 2) * 0.1, -0.65, Math.cos(i * 2) * 0.1]}><cylinderGeometry args={[0.02, 0.004, 0.9, 5]} /><meshStandardMaterial color="#1a1026" roughness={0.4} /></mesh>)}
      </group>
      <mesh position={[0, height / 2 + 0.3, 0]}><cylinderGeometry args={[0.52, 0.52, height, 28, 1, true]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={mood.lit ? 0.32 : 0.12} transparent opacity={0.24} roughness={0.05} metalness={0.1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <Halo position={[0, height / 2 + 0.3, 0]} color={color} size={3.4} opacity={0.2} />
    </group>
  )
}
