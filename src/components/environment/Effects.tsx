import { Bloom, ChromaticAberration, EffectComposer, Noise, SMAA, Vignette } from '@react-three/postprocessing'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Vector2 } from 'three'
import { useUI } from '@/store/uiStore'

/** Film look. The lens split jumps when something goes wrong, then settles. */
export function Effects({ motion }: { motion: boolean }) {
  const offset = useMemo(() => new Vector2(0.0005, 0.0003), [])
  const jolt = useRef(0)
  const shake = useUI((s) => s.shake), travel = useUI((s) => s.travel)
  useEffect(() => { if (motion && (shake || travel)) jolt.current = travel ? 0.5 : 1 }, [shake, travel, motion])
  useFrame(({ clock }, dt) => { jolt.current = Math.max(0, jolt.current - dt * 0.9); const j = jolt.current * jolt.current * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 50)); offset.set(0.0005 + j * 0.011, 0.0003 + j * 0.003) })
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur intensity={0.75} luminanceThreshold={0.72} luminanceSmoothing={0.25} radius={0.72} />
      <ChromaticAberration offset={offset} radialModulation={false} modulationOffset={0} />
      <Noise opacity={0.035} /><Vignette offset={0.22} darkness={0.72} /><SMAA />
    </EffectComposer>
  )
}
