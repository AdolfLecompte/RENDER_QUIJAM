import { useState, type RefObject } from 'react'
import { Group } from 'three'
import { Text } from '@react-three/drei'
import { XRSpace, useXRControllerLocomotion, useXRInputSourceState } from '@react-three/xr'
import type { UI } from './Hud'

// Stand points for the walkable (1:1) mode, in stadium meters. Heights are estimates until the real sections are known.
const SPOTS = {
  entrada: { pos: [0, 0, 135], yaw: 0 },
  cancha: { pos: [0, -4, 0], yaw: 0 },
  grada: { pos: [0, 16, 42], yaw: Math.PI },
  anillo: { pos: [0, 24, 38], yaw: Math.PI },
} as const

type Spot = keyof typeof SPOTS

function Btn({ x, y, w = 0.1, label, on, onPress }: { x: number; y: number; w?: number; label: string; on?: boolean; onPress: () => void }) {
  const [hot, setHot] = useState(false)
  return (
    <group position={[x, y, 0]}>
      <mesh onClick={onPress} onPointerEnter={() => setHot(true)} onPointerLeave={() => setHot(false)}>
        <planeGeometry args={[w, 0.036]} />
        <meshBasicMaterial color={on ? '#c8102e' : hot ? '#2a4a8a' : '#10295c'} toneMapped={false} />
      </mesh>
      <Text position={[0, 0, 0.002]} fontSize={0.012} color="#ffffff" anchorX="center" anchorY="middle" maxWidth={w - 0.01}>
        {label}
      </Text>
    </group>
  )
}

// Wrist panel on the left controller plus stick locomotion: left stick walks, right stick snap-turns, panel buttons teleport.
export function VrRig({ ui, patch, originRef }: { ui: UI; patch: (p: Partial<UI>) => void; originRef: RefObject<Group | null> }) {
  const left = useXRInputSourceState('controller', 'left')
  useXRControllerLocomotion(originRef, { speed: ui.walk ? 4 : 1.5 }, { type: 'snap', degrees: 30 })

  const go = (s: Spot) => {
    const o = originRef.current
    if (!o) return
    patch({ walk: true })
    o.position.fromArray(SPOTS[s].pos)
    o.rotation.set(0, SPOTS[s].yaw, 0)
  }
  const toMaquette = () => {
    const o = originRef.current
    patch({ walk: false })
    o?.position.set(0, 0, 3)
    o?.rotation.set(0, 0, 0)
  }
  const grip = left?.inputSource.gripSpace
  if (!grip) return null
  return (
    <XRSpace space={grip}>
      <group position={[0.03, 0.07, -0.06]} rotation={[-1.0, 0, 0]}>
        <mesh position={[0.1, -0.1, -0.003]}>
          <planeGeometry args={[0.46, 0.27]} />
          <meshBasicMaterial color="#f4f6f9" transparent opacity={0.92} toneMapped={false} />
        </mesh>
        <Text position={[0.1, 0.012, 0]} fontSize={0.013} color="#10295c" anchorX="center">
          EJE FRESCO 2034
        </Text>
        <Btn x={-0.04} y={-0.03} w={0.1} label="Maqueta" on={!ui.walk} onPress={toMaquette} />
        <Btn x={0.07} y={-0.03} w={0.1} label="Entrada" onPress={() => go('entrada')} />
        <Btn x={0.18} y={-0.03} w={0.1} label="Cancha" onPress={() => go('cancha')} />
        <Btn x={0.29} y={-0.03} w={0.1} label="Grada alta" onPress={() => go('grada')} />
        <Btn x={-0.04} y={-0.075} w={0.1} label="Armar anillo" on={ui.playing} onPress={() => patch({ ring: true, scrub: 0, playing: true, dir: 1, rate: 1 / 16, until: null })} />
        <Btn x={0.07} y={-0.075} w={0.1} label="Desarmar" onPress={() => patch({ ring: true, scrub: 1, playing: true, dir: -1, rate: 1 / 16, until: null })} />
        <Btn x={0.18} y={-0.075} w={0.1} label="Refrigeración" on={ui.cooling} onPress={() => patch({ cooling: !ui.cooling })} />
        <Btn x={0.29} y={-0.075} w={0.1} label="Capas" on={ui.layers} onPress={() => patch({ layers: !ui.layers })} />
        <Btn x={-0.04} y={-0.12} w={0.1} label="Día" on={ui.tod === 'dia'} onPress={() => patch({ tod: 'dia' })} />
        <Btn x={0.07} y={-0.12} w={0.1} label="Atardecer" on={ui.tod === 'atardecer'} onPress={() => patch({ tod: 'atardecer' })} />
        <Btn x={0.18} y={-0.12} w={0.1} label="Noche" on={ui.tod === 'noche'} onPress={() => patch({ tod: 'noche' })} />
        <Btn x={0.29} y={-0.12} w={0.1} label="Sobre el anillo" onPress={() => go('anillo')} />
      </group>
    </XRSpace>
  )
}
