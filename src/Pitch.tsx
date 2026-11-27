import { useMemo } from 'react'
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three'
import { Beams, rng, type Seg } from './parts'

// FIFA pitch 105 x 70 m with 4 m of grass around it. Everything is in meters, pitch centered at the origin, y = 0 on the grass.
export const PITCH_W = 105
export const PITCH_H = 70
const MARGIN = 4
const PX = 16

const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

// Mown checkerboard, fine grass grain, and every FIFA marking including the penalty arcs and corner arcs.
function usePitchTexture() {
  return useMemo(() => {
    const W = PITCH_W + MARGIN * 2
    const H = PITCH_H + MARGIN * 2
    const c = document.createElement('canvas')
    c.width = W * PX
    c.height = H * PX
    const g = c.getContext('2d')!
    g.fillStyle = '#2c8443'
    g.fillRect(0, 0, c.width, c.height)
    for (let i = 0; i < 21; i++)
      for (let j = 0; j < 14; j++) {
        g.fillStyle = i % 2 ? '#2f8c47' : '#3a9d55'
        g.fillRect((MARGIN + i * 5) * PX, (MARGIN + j * 5) * PX, 5 * PX, 5 * PX)
      }
    const r = rng(11)
    for (let i = 0; i < 90000; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(18,70,30,0.16)' : 'rgba(180,235,150,0.13)'
      const x = r() * c.width
      const y = r() * c.height
      g.fillRect(x, y, 1 + r() * 1.5, 3 + r() * 5)
    }
    const m = (x: number) => (x + MARGIN) * PX
    g.strokeStyle = '#f4f6f4'
    g.fillStyle = '#f4f6f4'
    g.lineWidth = 3.2
    g.strokeRect(m(0), m(0), PITCH_W * PX, PITCH_H * PX)
    g.beginPath()
    g.moveTo(m(52.5), m(0))
    g.lineTo(m(52.5), m(PITCH_H))
    g.stroke()
    g.beginPath()
    g.arc(m(52.5), m(35), 9.15 * PX, 0, Math.PI * 2)
    g.stroke()
    g.beginPath()
    g.arc(m(52.5), m(35), 0.3 * PX, 0, Math.PI * 2)
    g.fill()
    for (const dir of [1, -1]) {
      const x0 = dir > 0 ? 0 : PITCH_W
      const rect = (depth: number, half: number) => g.strokeRect(m(dir > 0 ? x0 : x0 - depth), m(35 - half), depth * PX, half * 2 * PX)
      rect(16.5, 20.16)
      rect(5.5, 9.16)
      g.beginPath()
      g.arc(m(x0 + dir * 11), m(35), 0.3 * PX, 0, Math.PI * 2)
      g.fill()
      const a = Math.acos(5.5 / 9.15)
      g.beginPath()
      if (dir > 0) g.arc(m(x0 + 11), m(35), 9.15 * PX, -a, a)
      else g.arc(m(x0 - 11), m(35), 9.15 * PX, Math.PI - a, Math.PI + a)
      g.stroke()
    }
    for (const [cx, cy, a0] of [[0, 0, 0], [PITCH_W, 0, Math.PI / 2], [PITCH_W, PITCH_H, Math.PI], [0, PITCH_H, (3 * Math.PI) / 2]] as const) {
      g.beginPath()
      g.arc(m(cx), m(cy), 1 * PX, a0, a0 + Math.PI / 2)
      g.stroke()
    }
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [])
}

function useNetTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const g = c.getContext('2d')!
    g.strokeStyle = 'rgba(255,255,255,0.95)'
    g.lineWidth = 3
    g.strokeRect(0, 0, 64, 64)
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(64, 64)
    g.moveTo(64, 0)
    g.lineTo(0, 64)
    g.lineWidth = 1.5
    g.stroke()
    const t = new CanvasTexture(c)
    t.wrapS = t.wrapT = RepeatWrapping
    return t
  }, [])
}

// A quad whose UVs count net cells (one cell = 12 cm).
function quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute([a, b, c, a, c, d].flatMap((p) => [p.x, p.y, p.z]), 3))
  const u = a.distanceTo(b) / 0.12
  const w = b.distanceTo(c) / 0.12
  g.setAttribute('uv', new Float32BufferAttribute([0, 0, u, 0, u, w, 0, 0, u, w, 0, w], 2))
  return g
}

// Regulation goal: 7.32 x 2.44 m, round white posts, rear frame and a 12 cm mesh net. Opening faces -x, net extends to +x.
export const GOAL_HW = 3.66
export function useGoalParts() {
  const net = useNetTexture()
  const hw = GOAL_HW
  const tube: Seg[] = useMemo(
    () => [
      [v(0, 0, -hw), v(0, 2.44, -hw)], [v(0, 0, hw), v(0, 2.44, hw)], [v(0, 2.44, -hw), v(0, 2.44, hw)],
      [v(0, 2.44, -hw), v(1.9, 2.05, -hw)], [v(0, 2.44, hw), v(1.9, 2.05, hw)], [v(1.9, 2.05, -hw), v(1.9, 2.05, hw)],
      [v(1.9, 2.05, -hw), v(2.4, 0, -hw)], [v(1.9, 2.05, hw), v(2.4, 0, hw)],
      [v(0, 0.03, -hw), v(2.4, 0.03, -hw)], [v(0, 0.03, hw), v(2.4, 0.03, hw)], [v(2.4, 0.03, -hw), v(2.4, 0.03, hw)],
    ],
    [hw],
  )
  const geos = useMemo(
    () => [
      quad(v(1.9, 2.05, -hw), v(1.9, 2.05, hw), v(2.4, 0, hw), v(2.4, 0, -hw)),
      quad(v(0, 2.44, -hw), v(0, 2.44, hw), v(1.9, 2.05, hw), v(1.9, 2.05, -hw)),
      quad(v(0, 2.44, -hw), v(1.9, 2.05, -hw), v(2.4, 0, -hw), v(0, 0, -hw)),
      quad(v(0, 2.44, hw), v(1.9, 2.05, hw), v(2.4, 0, hw), v(0, 0, hw)),
    ],
    [hw],
  )
  return { tube, geos, net }
}

export function GoalNet({ geos, net }: { geos: BufferGeometry[]; net: CanvasTexture }) {
  return (
    <group>
      {geos.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshBasicMaterial map={net} transparent opacity={0.85} side={DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

export function Goal() {
  const { tube, geos, net } = useGoalParts()
  return (
    <group>
      <Beams segs={tube} radius={0.06} color="#f4f6f8" />
      {[-GOAL_HW, GOAL_HW].map((z) => (
        <mesh key={z} position={[0, 0.02, z]}>
          <cylinderGeometry args={[0.1, 0.1, 0.06, 12]} />
          <meshStandardMaterial color="#59636d" metalness={0.6} roughness={0.5} />
        </mesh>
      ))}
      <GoalNet geos={geos} net={net} />
    </group>
  )
}

function CornerFlag({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 1.5, 8]} />
        <meshStandardMaterial color="#f4f4f4" />
      </mesh>
      <mesh position={[0.17, 1.35, 0]}>
        <boxGeometry args={[0.34, 0.25, 0.01]} />
        <meshStandardMaterial color="#f2c200" side={DoubleSide} />
      </mesh>
    </group>
  )
}

function Bench({ x, z, flip }: { x: number; z: number; flip: boolean }) {
  return (
    <group position={[x, 0, z]} rotation={[0, flip ? Math.PI : 0, 0]}>
      <mesh position={[0, 0.9, -0.5]}>
        <boxGeometry args={[9, 1.8, 0.08]} />
        <meshStandardMaterial color="#10295c" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.0, 0.2]} rotation={[0.18, 0, 0]}>
        <boxGeometry args={[9.6, 0.07, 2.1]} />
        <meshStandardMaterial color="#cfe6f2" transparent opacity={0.4} roughness={0.2} />
      </mesh>
      {[-4.5, 4.5].map((px) => (
        <mesh key={px} position={[px, 1.0, 0.5]}>
          <boxGeometry args={[0.06, 2.0, 0.06]} />
          <meshStandardMaterial color="#aeb8c2" metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[-4 + i * 0.9, 0.45, 0]}>
          <boxGeometry args={[0.55, 0.9, 0.5]} />
          <meshStandardMaterial color={i % 5 === 4 ? '#c8102e' : '#1b1d20'} roughness={0.7} />
        </mesh>
      ))}
    </group>
  )
}

function useAdTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 96
    const g = c.getContext('2d')!
    const r = rng(5)
    const cols = ['#c8102e', '#10295c', '#ffffff', '#f2c200', '#2b78ff', '#16a34a']
    let x = 0
    while (x < c.width) {
      const w = 90 + r() * 120
      g.fillStyle = cols[Math.floor(r() * cols.length)]
      g.fillRect(x, 0, w, c.height)
      g.fillStyle = 'rgba(255,255,255,0.35)'
      g.fillRect(x + w * 0.15, 28, w * 0.7, 10)
      g.fillRect(x + w * 0.25, 52, w * 0.5, 8)
      x += w
    }
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    t.wrapS = RepeatWrapping
    return t
  }, [])
}

// Illuminated perimeter boards: long sides and behind the goals, kept inside the bowl.
function Boards() {
  const tex = useAdTexture()
  const board = (x: number, z: number, len: number, ry: number) => (
    <group position={[x, 0, z]} rotation={[0, ry, 0]}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[len, 0.9, 0.12]} />
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.02, 0.1]}>
        <boxGeometry args={[len, 0.05, 0.3]} />
        <meshStandardMaterial color="#2b333b" />
      </mesh>
    </group>
  )
  return (
    <group>
      {board(0, -37.4, 88, 0)}
      {board(0, 37.4, 88, Math.PI)}
      {board(-54.7, 0, 48, Math.PI / 2)}
      {board(54.7, 0, 48, -Math.PI / 2)}
    </group>
  )
}

function Ball() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 128
    c.height = 64
    const g = c.getContext('2d')!
    g.fillStyle = '#f7f7f7'
    g.fillRect(0, 0, 128, 64)
    g.fillStyle = '#1b1d20'
    for (let i = 0; i < 12; i++) {
      g.beginPath()
      const cx = (i % 6) * 22 + 10
      const cy = i < 6 ? 18 : 46
      for (let k = 0; k < 5; k++) g.lineTo(cx + Math.cos((k / 5) * 6.283) * 7, cy + Math.sin((k / 5) * 6.283) * 7)
      g.fill()
    }
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    return t
  }, [])
  return (
    <mesh position={[0, 0.11, 0]} castShadow>
      <sphereGeometry args={[0.11, 20, 14]} />
      <meshStandardMaterial map={tex} roughness={0.5} />
    </mesh>
  )
}

export function Pitch({ night }: { night: boolean }) {
  const tex = usePitchTexture()
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[PITCH_W + MARGIN * 2, PITCH_H + MARGIN * 2]} />
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive={night ? '#ffffff' : '#000000'} emissiveIntensity={0.55} roughness={0.95} userData={{ keep: 0.9 }} />
      </mesh>
      <group position={[PITCH_W / 2, 0, 0]}><Goal /></group>
      <group position={[-PITCH_W / 2, 0, 0]} rotation={[0, Math.PI, 0]}><Goal /></group>
      {[[-52.5, -35], [52.5, -35], [52.5, 35], [-52.5, 35]].map(([x, z]) => <CornerFlag key={`${x}${z}`} x={x} z={z} />)}
      <Bench x={-14} z={39.6} flip />
      <Bench x={14} z={39.6} flip />
      <mesh position={[0, 0.7, 38.6]}>
        <boxGeometry args={[1.4, 0.7, 0.1]} />
        <meshStandardMaterial color="#10295c" emissive="#1c4fd0" emissiveIntensity={0.6} />
      </mesh>
      <Boards />
      <Ball />
    </group>
  )
}
