import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Component, useEffect, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { ROOMS } from '@/data/rooms'
import type { EndingId } from '@/types/game'
import { CameraRig } from '@/components/environment/CameraRig'
import { Door } from '@/components/environment/Door'
import { Echo } from '@/components/environment/Echo'
import { Effects } from '@/components/environment/Effects'
import { AlarmLight, MoodContext, type Mood } from '@/components/environment/kit'
import { MarkerProjector } from '@/components/environment/MarkerProjector'
import { useTravel } from '@/hooks/useTravel'
import { EVENT_BY_ID } from '@/game/events/eventDefs'
import { useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'
import { Exterior } from './Exterior'
import { ROOM_FOG, ROOM_SCENES } from './rooms'

/** If the GPU context fails, the game drops to its 2D mode instead of a blank screen. */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: unknown) { console.warn('3D view unavailable:', e); useUI.getState().loseWebGL() }
  render() { return this.state.failed ? null : this.props.children }
}
function ContextWatch() {
  const gl = useThree((s) => s.gl)
  useEffect(() => { const el = gl.domElement; const lost = () => { if (el.isConnected) useUI.getState().loseWebGL() }; el.addEventListener('webglcontextlost', lost); return () => el.removeEventListener('webglcontextlost', lost) }, [gl])
  return null
}

function Interior() {
  const roomId = useGame((s) => s.player.room)
  const lit = useGame((s) => s.ship.reactor !== 'dormant')
  const power = useGame((s) => Math.round(s.ship.power / 5) * 5)
  const active = useGame((s) => s.events.active?.id)
  const unlocked = useGame((s) => s.player.unlocked)
  const { motion, graphics } = useUI((s) => s.settings)
  const { travel } = useTravel()
  const room = ROOMS[roomId], Scene = ROOM_SCENES[roomId], [fog, near, far] = ROOM_FOG[roomId]
  const mood = useMemo<Mood>(() => ({ lit, power, alarm: !!active && EVENT_BY_ID[active].severity === 'danger', motion, high: graphics === 'high' }), [lit, power, active, motion, graphics])
  return (
    <MoodContext.Provider value={mood}>
      <color attach="background" args={[fog]} />
      {roomId !== 'bridge' && <fog attach="fog" args={[fog, near, far]} />}
      <hemisphereLight args={[room.accent, '#05080a', lit ? 0.42 : 0.24]} />
      <Environment key={roomId} resolution={64} frames={1} environmentIntensity={lit ? 0.75 : 0.4}>
        <color attach="background" args={['#05090c']} />
        <Lightformer intensity={2.4} color={room.accent} position={[0, 5, -6]} scale={[12, 2, 1]} />
        <Lightformer intensity={1.4} color="#cfe6ea" position={[0, 9, 3]} rotation={[Math.PI / 2, 0, 0]} scale={[7, 3, 1]} />
        <Lightformer intensity={1.2} color={room.accent} position={[-9, 3, 1]} rotation={[0, Math.PI / 2, 0]} scale={[2, 5, 1]} /><Lightformer intensity={0.9} color="#7a8f98" position={[9, 3, 1]} rotation={[0, -Math.PI / 2, 0]} scale={[2, 5, 1]} />
      </Environment>
      <group key={roomId}><Scene /><Echo room={roomId} />{room.exits.map((x) => <Door key={x.to} to={x.to} position={x.pos} locked={!unlocked.includes(x.to)} onEnter={() => travel(x.to)} />)}</group>
      <AlarmLight />
      <CameraRig room={room} motion={motion} />
      <MarkerProjector room={room} />
    </MoodContext.Provider>
  )
}

export default function World({ view }: { view: 'ship' | 'menu' | 'intro' | EndingId }) {
  const { graphics, motion } = useUI((s) => s.settings)
  const high = graphics === 'high'
  return (
    <Guard>
      <Canvas className="world" dpr={high ? [1, 1.75] : [0.7, 1]} gl={{ antialias: !high, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.25 }} camera={{ fov: 60, near: 0.1, far: 260, position: [0, 2, 8.2] }}>
        <ContextWatch />
        {view === 'ship' ? <Interior /> : <Exterior key={view} mode={view} motion={motion} />}
        {high && <Effects motion={motion} />}
      </Canvas>
    </Guard>
  )
}
