import { useEffect, useRef, useState, type RefObject } from 'react'
import { Group, Vector3 } from 'three'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import { XRSpace, useXR, useXRControllerLocomotion, useXRInputSourceState } from '@react-three/xr'
import type { Mode, UI } from './Hud'
import { PART_LABELS, type PartKey } from './partsDef'
import { PIECES } from './pieces'
import { POIS } from './pois'
import { TOUR } from './tour'

// Stand points for the walkable (1:1) mode, in stadium meters. Heights are estimates until the real sections are known.
const outside = (id: string, d: number) => {
  const p = POIS.find((x) => x.id === id)!.local
  const len = Math.hypot(p[0], p[2]) || 1
  const [ox, oz] = [p[0] / len, p[2] / len]
  return { pos: [p[0] + ox * d, 0, p[2] + oz * d] as const, yaw: Math.atan2(ox, oz) }
}
const SPOTS = {
  entrada: { pos: [0, 0, 135], yaw: 0 },
  cancha: { pos: [0, -4, 0], yaw: 0 },
  grada: { pos: [0, 16, 42], yaw: Math.PI },
  anillo: { pos: [0, 24, 38], yaw: Math.PI },
  fachada: outside('fachada', 30),
  frio: outside('frio', 30),
  pantalla: outside('pantalla', 30),
} as const
type Spot = keyof typeof SPOTS

const W = 0.64 // panel width and height in meters; origin is the top center
const H = 0.34
const CW = W / 4
const colX = (i: number) => -W / 2 + CW * (i + 0.5)
const rowY = (r: number) => -0.085 - r * 0.05
const TABS = ['Ir', 'Recorrido', 'Partes', 'Piezas', 'Ajustes'] as const
type Tab = (typeof TABS)[number]

function Btn({ x, y, w = CW - 0.01, label, on, onPress }: { x: number; y: number; w?: number; label: string; on?: boolean; onPress: () => void }) {
  const [hot, setHot] = useState(false)
  return (
    <group position={[x, y, 0]}>
      <mesh onClick={onPress} onPointerEnter={() => setHot(true)} onPointerLeave={() => setHot(false)}>
        <planeGeometry args={[w, 0.042]} />
        <meshBasicMaterial color={on ? '#c8102e' : hot ? '#2a4a8a' : '#10295c'} toneMapped={false} />
      </mesh>
      <Text position={[0, 0, 0.002]} fontSize={0.0125} color="#ffffff" anchorX="center" anchorY="middle" maxWidth={w - 0.01} textAlign="center">
        {label}
      </Text>
    </group>
  )
}

type PanelProps = {
  ui: UI
  patch: (p: Partial<UI>) => void
  tab: Tab
  setTab: (t: Tab) => void
  go: (s: Spot) => void
  toMaquette: () => void
  onStep: (i: number) => void
  onMode: (m: Mode) => void
  onExit: () => void
  bring: () => void
}

function Panel({ ui, patch, tab, setTab, go, toMaquette, onStep, onMode, onExit, bring }: PanelProps) {
  const cell = (i: number) => ({ x: colX(i % 4), y: rowY(Math.floor(i / 4)) })
  const B = (i: number, label: string, onPress: () => void, on?: boolean) => <Btn key={label} {...cell(i)} label={label} on={on} onPress={onPress} />
  const inTour = ui.mode === 'recorrido'
  const st = TOUR[ui.step]
  const armar = (dir: 1 | -1) => patch({ ring: true, scrub: dir > 0 ? 0 : 1, playing: true, dir, rate: 1 / 16, until: null })
  return (
    <group>
      <mesh position={[0, -H / 2, -0.004]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial color="#f4f6f9" transparent opacity={0.94} toneMapped={false} />
      </mesh>
      {TABS.map((t, i) => (
        <Btn key={t} x={-W / 2 + (W / 5) * (i + 0.5)} y={-0.03} w={W / 5 - 0.008} label={t} on={tab === t} onPress={() => setTab(t)} />
      ))}

      {tab === 'Ir' && (
        <>
          {B(0, 'Maqueta', toMaquette, !ui.walk)}
          {B(1, 'Entrada', () => go('entrada'))}
          {B(2, 'Cancha', () => go('cancha'))}
          {B(3, 'Grada alta', () => go('grada'))}
          {B(4, 'Sobre el anillo', () => go('anillo'))}
          {B(5, 'Fachada', () => go('fachada'))}
          {B(6, 'Central de frío', () => go('frio'))}
          {B(7, 'Pantallas LED', () => go('pantalla'))}
        </>
      )}

      {tab === 'Recorrido' &&
        (inTour ? (
          <>
            <Text position={[-W / 2 + 0.02, rowY(0) + 0.012, 0.002]} fontSize={0.0165} color="#10295c" anchorX="left" anchorY="middle" maxWidth={W - 0.04}>
              {`${ui.step + 1}/${TOUR.length} · ${st.title}`}
            </Text>
            <Text position={[-W / 2 + 0.02, rowY(0) - 0.016, 0.002]} fontSize={0.0115} color="#33405a" anchorX="left" anchorY="top" maxWidth={W - 0.04} lineHeight={1.3}>
              {st.text + (st.bullets ? '\n' + st.bullets.map((b) => '• ' + b).join('\n') : '')}
            </Text>
            <Btn x={colX(0)} y={-H + 0.03} label="Anterior" onPress={() => onStep(Math.max(0, ui.step - 1))} />
            <Btn x={colX(1)} y={-H + 0.03} label={ui.auto ? 'Pausar' : 'Reproducir'} on={ui.auto} onPress={() => patch({ auto: !ui.auto })} />
            <Btn x={colX(2)} y={-H + 0.03} label="Siguiente" onPress={() => onStep(Math.min(TOUR.length - 1, ui.step + 1))} />
            <Btn x={colX(3)} y={-H + 0.03} label="Terminar" onPress={() => onMode('inicio')} />
          </>
        ) : (
          <>
            <Text position={[0, rowY(0), 0.002]} fontSize={0.0125} color="#33405a" anchorX="center" maxWidth={W - 0.08} textAlign="center">
              Recorrido guiado: la cubierta, el montaje del anillo con grúas, las capas y la refrigeración, sobre la maqueta.
            </Text>
            <Btn x={0} y={rowY(2)} w={0.3} label="Iniciar recorrido" onPress={() => (toMaquette(), onStep(0), patch({ auto: true }))} />
          </>
        ))}

      {tab === 'Partes' && (
        <>
          {(Object.keys(PART_LABELS) as PartKey[]).map((k, i) => B(i, PART_LABELS[k], () => patch({ parts: { ...ui.parts, [k]: !ui.parts[k] } }), ui.parts[k]))}
          {B(9, 'Abrir por capas', () => patch({ layers: !ui.layers }), ui.layers)}
          {B(10, 'Refrigeración', () => patch({ cooling: !ui.cooling }), ui.cooling)}
          {B(11, 'Todo visible', () => patch({ parts: Object.fromEntries(Object.keys(PART_LABELS).map((k) => [k, true])) as UI['parts'], layers: false }))}
          {B(12, 'Armar anillo', () => armar(1), ui.playing && ui.dir > 0)}
          {B(13, 'Desarmar', () => armar(-1), ui.playing && ui.dir < 0)}
          {B(14, 'Anillo armado', () => patch({ ring: true, scrub: 1, playing: false, until: null }))}
          {B(15, 'Detener', () => patch({ playing: false }))}
        </>
      )}

      {tab === 'Piezas' && (
        <>
          {PIECES.map((p, i) => B(i, short(p.name), () => (toMaquette(), patch({ vrp: true, piece: p.id, pe: 0, px: false })), ui.vrp && ui.piece === p.id))}
          <Btn x={colX(0)} y={rowY(4)} label="Despiece" on={ui.pe > 0} onPress={() => patch({ pe: ui.pe > 0 ? 0 : 1 })} />
          <Btn x={colX(1)} y={rowY(4)} label="Rayos X" on={ui.px} onPress={() => patch({ px: !ui.px })} />
          <Btn x={colX(3)} y={rowY(4)} label="Cerrar pieza" onPress={() => patch({ vrp: false })} />
        </>
      )}

      {tab === 'Ajustes' && (
        <>
          {B(0, 'Día', () => patch({ tod: 'dia' }), ui.tod === 'dia')}
          {B(1, 'Atardecer', () => patch({ tod: 'atardecer' }), ui.tod === 'atardecer')}
          {B(2, 'Noche', () => patch({ tod: 'noche' }), ui.tod === 'noche')}
          {B(3, 'Traer el panel', bring)}
          {B(4, 'Salir de VR', onExit)}
          <Text position={[0, rowY(3), 0.002]} fontSize={0.0105} color="#33405a" anchorX="center" maxWidth={W - 0.06} textAlign="center">
            Palanca izquierda: caminar · derecha: girar 30°. Con las manos, pellizca para pulsar. Alturas y medidas del modelo son estimadas.
          </Text>
        </>
      )}
    </group>
  )
}

// whole words only, so a button label never breaks mid-word
const short = (n: string) => n.replace(/\s*\(.*\)/, '').split(' ').reduce((a, w) => (a.length + w.length < 24 ? (a ? a + ' ' : '') + w : a), '')

const q = new URLSearchParams(location.search)
const _head = new Vector3()
const _dir = new Vector3()

type Props = {
  ui: UI
  patch: (p: Partial<UI>) => void
  originRef: RefObject<Group | null>
  onStep: (i: number) => void
  onMode: (m: Mode) => void
  onExit: () => void
}

// Menu panel plus stick locomotion. With a left controller the panel rides on the wrist; with bare hands it floats in front
// of the head and the "Traer el panel" button puts it back there. ?vrpanel=1 shows it on the desktop to check the layout.
export function VrRig({ ui, patch, originRef, onStep, onMode, onExit }: Props) {
  const left = useXRInputSourceState('controller', 'left')
  const inXR = useXR((s) => !!s.session)
  const preview = !!q.get('vrpanel')
  const [tab, setTab] = useState<Tab>('Ir')
  const floatRef = useRef<Group>(null)
  const wait = useRef(0)
  useXRControllerLocomotion(originRef, { speed: ui.walk ? 4 : 1.5 }, { type: 'snap', degrees: 30 })

  const bring = () => {
    wait.current = 3
  }
  useEffect(bring, [inXR])
  // two frames after a move so the head pose is the new one
  useFrame(({ camera }) => {
    const g = floatRef.current
    if (!g || !inXR || wait.current <= 0 || --wait.current > 0) return
    camera.getWorldPosition(_head)
    camera.getWorldDirection(_dir)
    _dir.y = 0
    _dir.normalize()
    g.position.copy(_head).addScaledVector(_dir, 0.7)
    g.position.y = _head.y - 0.05
    g.rotation.set(-0.3, Math.atan2(-_dir.x, -_dir.z), 0, 'YXZ')
    g.scale.setScalar(1.1)
  })

  const go = (s: Spot) => {
    const o = originRef.current
    if (!o) return
    patch({ walk: true, vrp: false })
    o.position.fromArray(SPOTS[s].pos)
    o.rotation.set(0, SPOTS[s].yaw, 0)
    bring()
  }
  const toMaquette = () => {
    const o = originRef.current
    patch({ walk: false })
    o?.position.set(0, 0, 3)
    o?.rotation.set(0, 0, 0)
    bring()
  }
  const panel = <Panel {...{ ui, patch, tab, setTab, go, toMaquette, onStep, onMode, onExit, bring }} />
  const grip = left?.inputSource.gripSpace
  if (grip && !preview)
    return (
      <XRSpace space={grip}>
        <group position={[0.26, 0.07, -0.06]} rotation={[-1.0, 0, 0]} scale={0.7}>
          {panel}
        </group>
      </XRSpace>
    )
  if (!inXR && !preview) return null
  return (
    <group ref={floatRef} position={preview ? [0, 1.4, 0] : [0, -50, 0]}>
      {panel}
    </group>
  )
}
