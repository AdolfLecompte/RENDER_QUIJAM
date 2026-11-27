import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { Html } from '@react-three/drei'
import { DoubleSide, Vector3, type Texture } from 'three'
import { Beams, canvasTex, speckle, type Seg } from './parts'

// Shared building blocks for the equipment models. Everything is in meters with the base at y = 0.
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
export const COLD = '#2f7bff'
export const HOT = '#ff7a3d'
export const COND = '#20c997'
export const AIR = '#38d0ff'
export const STEEL = '#aeb8c2'
export const COPPER = '#c9773a'
export const X = Math.PI / 2
export type V3 = [number, number, number]

// Galvanized sheet metal: faint speckle and panel seams, so large casings do not read as flat gray.
export function useGalv(): Texture {
  return useMemo(() => {
    const t = canvasTex(128, (g, s) => {
      speckle(g, s, '#dde2e7', 700, ['#cfd5db', '#e8ecef', '#c4cbd2'])
      g.strokeStyle = 'rgba(105,115,128,0.55)'
      g.lineWidth = 2
      g.strokeRect(1, 1, s - 2, s - 2)
    })
    t.repeat.set(3, 2)
    return t
  }, [])
}

type BoxProps = { p: V3; s: V3; c?: string; m?: number; r?: number; rot?: V3; o?: number; map?: Texture; e?: string }
export function B({ p, s, c = STEEL, m = 0.6, r = 0.45, rot, o, map, e }: BoxProps) {
  return (
    <mesh position={p} rotation={rot} castShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} map={map} metalness={m} roughness={r} emissive={e ?? '#000'} transparent={o !== undefined} opacity={o ?? 1} depthWrite={o === undefined} side={DoubleSide} />
    </mesh>
  )
}

type CylProps = { p: V3; r: number; h: number; c?: string; m?: number; rg?: number; rot?: V3; seg?: number; o?: number; rb?: number; map?: Texture }
export function C({ p, r, h, c = STEEL, m = 0.6, rg = 0.4, rot, seg = 24, o, rb, map }: CylProps) {
  return (
    <mesh position={p} rotation={rot} castShadow>
      <cylinderGeometry args={[r, rb ?? r, h, seg]} />
      <meshStandardMaterial color={c} map={map} metalness={m} roughness={rg} transparent={o !== undefined} opacity={o ?? 1} depthWrite={o === undefined} />
    </mesh>
  )
}

// Partial torus: elbows, U-bends and handwheels.
export function Tor({ p, R, r, arc = Math.PI * 2, rot, c = STEEL, m = 0.6 }: { p: V3; R: number; r: number; arc?: number; rot?: V3; c?: string; m?: number }) {
  return (
    <mesh position={p} rotation={rot} castShadow>
      <torusGeometry args={[R, r, 10, 24, arc]} />
      <meshStandardMaterial color={c} metalness={m} roughness={0.4} />
    </mesh>
  )
}

export const Ctx = createContext({ e: 0, xray: false })
// Moves its children along d as the exploded view opens, so parts separate like in an anatomy drawing.
export function Part({ d, children }: { d: V3; children: ReactNode }) {
  const { e } = useContext(Ctx)
  return <group position={[d[0] * e, d[1] * e, d[2] * e]}>{children}</group>
}
export const useXray = () => useContext(Ctx).xray

export function Tag({ at, n, children }: { at: V3; n?: number; children: string }) {
  return (
    <Html position={at} center zIndexRange={[2, 0]} style={{ pointerEvents: 'none' }}>
      <div className="tag">{n !== undefined && <b className="num">{n}</b>}{children}</div>
    </Html>
  )
}

export const Rods = ({ segs, r, c }: { segs: Seg[]; r: number; c: string }) => <Beams segs={segs} radius={r} color={c} />

const AXIS: Record<'x' | 'y' | 'z', V3> = { x: [0, 0, X], y: [0, 0, 0], z: [X, 0, 0] }
export const axisRot = (a: 'x' | 'y' | 'z') => AXIS[a]

// Ring of bolt heads around an axis through p.
export function Bolts({ p, r, n = 12, axis = 'x', s = 0.1, c = '#59636d' }: { p: V3; r: number; n?: number; axis?: 'x' | 'y' | 'z'; s?: number; c?: string }) {
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        const o: V3 = axis === 'x' ? [0, Math.cos(a) * r, Math.sin(a) * r] : axis === 'y' ? [Math.cos(a) * r, 0, Math.sin(a) * r] : [Math.cos(a) * r, Math.sin(a) * r, 0]
        return <B key={i} p={[p[0] + o[0], p[1] + o[1], p[2] + o[2]]} s={[s, s, s]} c={c} />
      })}
    </group>
  )
}

// Pipe stub with a bolted flange at its end.
export function Flange({ p, axis = 'z', r = 0.2, len = 0.5, c = COLD, fr = 0.33 }: { p: V3; axis?: 'x' | 'y' | 'z'; r?: number; len?: number; c?: string; fr?: number }) {
  const d: V3 = axis === 'x' ? [len / 2, 0, 0] : axis === 'y' ? [0, len / 2, 0] : [0, 0, len / 2]
  const end: V3 = [p[0] + d[0] * 2, p[1] + d[1] * 2, p[2] + d[2] * 2]
  return (
    <group>
      <C p={[p[0] + d[0], p[1] + d[1], p[2] + d[2]]} r={r} h={Math.abs(len)} rot={axisRot(axis)} c={c} m={0.25} rg={0.45} />
      <C p={end} r={fr} h={0.07} rot={axisRot(axis)} c="#d9dee3" m={0.9} rg={0.3} />
      <Bolts p={end} r={fr * 0.78} n={8} axis={axis} s={r * 0.35} />
    </group>
  )
}

// Gate valve with a handwheel, for water lines running along x.
export function Valve({ p, c = COLD }: { p: V3; c?: string }) {
  return (
    <group position={p}>
      <C p={[0, 0, 0]} r={0.2} h={0.5} rot={[0, 0, X]} c={c} m={0.3} />
      <B p={[0, 0.05, 0]} s={[0.36, 0.42, 0.36]} c="#3b434b" m={0.5} />
      <C p={[0, 0.4, 0]} r={0.05} h={0.5} c="#aeb8c2" />
      <Tor p={[0, 0.66, 0]} R={0.2} r={0.025} rot={[X, 0, 0]} c="#c8102e" m={0.3} />
    </group>
  )
}

// Door handle with a latch plate.
export function Handle({ p, rot }: { p: V3; rot?: V3 }) {
  return (
    <group position={p} rotation={rot}>
      <B p={[0, 0, 0]} s={[0.08, 0.34, 0.03]} c="#2b333b" m={0.6} />
      <B p={[0, 0, 0.05]} s={[0.05, 0.26, 0.06]} c="#aeb8c2" />
    </group>
  )
}
