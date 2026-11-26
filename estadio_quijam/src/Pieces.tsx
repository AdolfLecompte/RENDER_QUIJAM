import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Html, useGLTF } from '@react-three/drei'
import { DoubleSide, Vector3 } from 'three'
import { Beams, type Seg } from './parts'
import { PIECES } from './pieces'

// Each piece is built in meters with its base at y=0; PieceScene scales it to a common size so small and huge pieces fit one view.
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
const COLD = '#2f7bff'
const HOT = '#ff7a3d'
const COND = '#20c997'
const AIR = '#38d0ff'
const STEEL = '#aeb8c2'

type BoxProps = { p: [number, number, number]; s: [number, number, number]; c?: string; m?: number; r?: number; rot?: [number, number, number]; o?: number }
function B({ p, s, c = STEEL, m = 0.6, r = 0.45, rot, o }: BoxProps) {
  return (
    <mesh position={p} rotation={rot} castShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} metalness={m} roughness={r} transparent={o !== undefined} opacity={o ?? 1} depthWrite={o === undefined} side={DoubleSide} />
    </mesh>
  )
}
type CylProps = { p: [number, number, number]; r: number; h: number; c?: string; m?: number; rg?: number; rot?: [number, number, number]; seg?: number; o?: number; rb?: number }
function C({ p, r, h, c = STEEL, m = 0.6, rg = 0.4, rot, seg = 24, o, rb }: CylProps) {
  return (
    <mesh position={p} rotation={rot} castShadow>
      <cylinderGeometry args={[r, rb ?? r, h, seg]} />
      <meshStandardMaterial color={c} metalness={m} roughness={rg} transparent={o !== undefined} opacity={o ?? 1} depthWrite={o === undefined} />
    </mesh>
  )
}
function Tag({ at, children }: { at: [number, number, number]; children: string }) {
  return (
    <Html position={at} center zIndexRange={[2, 0]} style={{ pointerEvents: 'none' }}>
      <div className="tag">{children}</div>
    </Html>
  )
}
const Rods = ({ segs, r, c }: { segs: Seg[]; r: number; c: string }) => <Beams segs={segs} radius={r} color={c} />
const X = Math.PI / 2

function Uma(): ReactNode {
  const fins = Array.from({ length: 36 }, (_, i) => -2.4 + i * 0.065)
  const pleats = Array.from({ length: 14 }, (_, i) => -4.35 + i * 0.14)
  const tubes = [0.7, 1.35, 2.0, 2.65, 3.3]
  return (
    <group>
      <B p={[0, 0.2, 0]} s={[9.2, 0.4, 5.2]} c="#59636d" />
      {[[-3.5, 2], [-1.25, 2.5], [1.5, 3], [3.75, 1.5]].map(([x, w]) => (
        <B key={x} p={[x, 2.2, 0]} s={[w, 3.6, 5]} c="#cfd8e0" m={0.3} o={0.22} />
      ))}
      {pleats.slice(0, 13).map((x) => <B key={x} p={[x, 2.2, 0]} s={[0.05, 3.2, 4.6]} c="#7c8794" m={0.1} r={0.9} />)}
      {fins.map((x) => <B key={x} p={[x + 1.2, 2.2, 0]} s={[0.012, 3.2, 4.6]} c="#9fb8d8" m={0.9} r={0.25} />)}
      {tubes.map((y) => <C key={y} p={[-0.1, y, 0]} r={0.045} h={4.7} rot={[X, 0, 0]} c="#c9773a" m={0.8} seg={8} />)}
      <C p={[1.5, 2.2, 0]} r={1.35} h={0.6} rot={[X, 0, 0]} c="#3e4a57" />
      {Array.from({ length: 12 }, (_, i) => (
        <B key={i} p={[1.5 + Math.cos((i / 12) * Math.PI * 2) * 0.85, 2.2 + Math.sin((i / 12) * Math.PI * 2) * 0.85, 0]} s={[0.55, 0.14, 0.5]} rot={[0, 0, (i / 12) * Math.PI * 2]} c="#d9dee3" />
      ))}
      <C p={[1.5, 2.2, 0]} r={0.28} h={0.9} rot={[X, 0, 0]} c="#2b333b" />
      <B p={[3.75, 2.2, 0]} s={[1.5, 3.2, 3]} c="#a6dff2" m={0.1} o={0.5} />
      <C p={[-0.1, 3.9, 2.8]} r={0.12} h={1.6} rot={[X, 0, 0]} c={COLD} m={0.2} />
      <C p={[-0.1, 0.9, 2.8]} r={0.12} h={1.6} rot={[X, 0, 0]} c={HOT} m={0.2} />
      <B p={[-0.1, 3.9, 3.7]} s={[0.35, 0.35, 0.3]} c="#d33" />
      <B p={[-0.1, 0.9, 3.7]} s={[0.35, 0.35, 0.3]} c="#d33" />
      <B p={[-0.1, 0.55, 0]} s={[2.6, 0.12, 4.6]} c="#8a96a3" />
      <Tag at={[-3.5, 4.4, 0]}>Filtros</Tag>
      <Tag at={[-0.1, 4.6, 0]}>Serpentín de agua helada</Tag>
      <Tag at={[1.5, 4.4, 0]}>Ventilador</Tag>
      <Tag at={[3.75, 4.2, 0]}>Aire frío a los ductos</Tag>
      <Tag at={[-0.1, 4.4, 3.8]}>Agua helada entra</Tag>
      <Tag at={[-0.1, 0.2, 3.9]}>Agua de retorno sale</Tag>
      <Tag at={[-0.1, 0.1, -2.6]}>Charola de condensado</Tag>
    </group>
  )
}

function Difusor(): ReactNode {
  return (
    <group>
      <B p={[0, 0.325, 0]} s={[1.8, 0.65, 0.9]} c="#b9b5ac" m={0} r={0.95} />
      <B p={[0, 0.65 + 0.325, 0.85]} s={[1.8, 0.65, 0.85]} c="#b9b5ac" m={0} r={0.95} />
      <B p={[0, 0.65 + 0.7, 0.85 - 0.4]} s={[1.8, 0.1, 0.9]} c="#a8a49b" m={0} r={0.95} />
      <B p={[0, 0.325, 0.46]} s={[1.5, 0.25, 0.05]} c="#e9eef2" m={0.8} r={0.25} />
      {Array.from({ length: 30 }, (_, i) => (
        <C key={i} p={[-0.68 + (i % 10) * 0.15, 0.27 + Math.floor(i / 10) * 0.07, 0.49]} r={0.022} h={0.03} rot={[X, 0, 0]} c="#1b2229" seg={8} />
      ))}
      <C p={[0, 0.12, 0.1]} r={0.2} h={1.9} rot={[0, 0, X]} c={AIR} m={0.3} />
      <B p={[0, 0.25, 0.3]} s={[0.5, 0.3, 0.3]} c={AIR} m={0.3} />
      {[-0.55, 0.55].map((x) => <B key={x} p={[x, 0.65 + 0.78, 1.0]} s={[0.45, 0.12, 0.42]} c="#c8102e" m={0.2} />)}
      {[-0.55, 0.55].map((x) => <B key={x} p={[x, 0.65 + 1.0, 1.28]} s={[0.45, 0.5, 0.08]} c="#c8102e" m={0.2} />)}
      <B p={[0, 0.8, 0.62]} s={[1.5, 0.6, 0.2]} c={AIR} m={0} o={0.28} />
      <Tag at={[0, 0.95, 0.55]}>Capa de aire frío</Tag>
      <Tag at={[0, 0.3, 0.9]}>Rejilla en la contrahuella</Tag>
      <Tag at={[0, -0.12, 0.1]}>Plénum de aire frío</Tag>
    </group>
  )
}

function Boquilla(): ReactNode {
  return (
    <group>
      <B p={[0, -0.02, 0]} s={[3.2, 0.04, 2.4]} c="#3a9d55" m={0} r={0.95} />
      <B p={[0, -0.6, 0]} s={[3.2, 1.1, 2.4]} c="#8a7a62" m={0} r={1} o={0.2} />
      <C p={[0, -0.7, 0]} r={0.2} h={3} rot={[0, 0, X]} c={AIR} m={0.3} />
      <C p={[0.8, -0.4, 0]} r={0.2} h={0.9} c={AIR} m={0.3} />
      <B p={[0.8, 0.02, 0]} s={[0.9, 0.12, 0.9]} c="#59636d" />
      <C p={[0.8, 0.28, 0]} r={0.45} rb={0.25} h={0.6} rot={[0, 0, 0.5]} c="#d6dde3" m={0.8} rg={0.3} />
      {[-0.28, -0.14, 0, 0.14, 0.28].map((z) => <B key={z} p={[0.98, 0.33, z]} s={[0.45, 0.4, 0.015]} rot={[0, 0, 0.5]} c="#2b333b" />)}
      <C p={[-0.2, 0.75, 0]} r={0.55} rb={0.18} h={1.9} rot={[0, 0, X + 0.35]} c={AIR} m={0} o={0.28} />
      <Tag at={[0.8, 0.9, 0]}>Boquilla con paletas orientables</Tag>
      <Tag at={[0, -1.1, 0]}>Ducto bajo la línea de banda</Tag>
      <Tag at={[-1.2, 1.3, 0]}>Chorro de aire frío sobre el césped</Tag>
    </group>
  )
}

function Hvls(): ReactNode {
  return (
    <group>
      <B p={[0, 7.3, 0]} s={[0.8, 0.12, 0.8]} c="#59636d" />
      <C p={[0, 6.5, 0]} r={0.05} h={1.5} c="#8a96a3" />
      <C p={[0, 5.5, 0]} r={0.38} h={0.5} c="#2b333b" />
      <C p={[0, 5.5, 0]} r={0.45} h={0.1} c="#c8102e" m={0.3} />
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2
        return (
          <group key={i} position={[Math.cos(a) * 2.1, 5.45, Math.sin(a) * 2.1]} rotation={[0, -a, 0.06]}>
            <B p={[0, 0, 0]} s={[3.2, 0.05, 0.5]} c="#e9edf1" m={0.7} r={0.3} />
            <B p={[1.6, 0.08, 0]} s={[0.05, 0.22, 0.4]} c="#c8102e" m={0.2} />
          </group>
        )
      })}
      <Rods segs={[[v(0.3, 7.3, 0.3), v(0.3, 5.9, 0.2)], [v(-0.3, 7.3, -0.3), v(-0.3, 5.9, -0.2)]]} r={0.012} c="#222" />
      <Tag at={[2.6, 5.9, 0]}>Aspas de aluminio</Tag>
      <Tag at={[0, 4.9, 0]}>Motor y cubo</Tag>
      <Tag at={[0, 7.7, 0]}>Varilla y cables de seguridad</Tag>
    </group>
  )
}

function Chiller(): ReactNode {
  return (
    <group>
      <B p={[0, 0.2, 0]} s={[8.2, 0.4, 3.2]} c="#3b434b" />
      <C p={[0.4, 1.3, 0]} r={0.85} h={6.4} rot={[0, 0, X]} c="#2f7bff" m={0.5} rg={0.35} />
      <C p={[0.4, 2.95, 0]} r={0.8} h={6.4} rot={[0, 0, X]} c="#20c997" m={0.5} rg={0.35} />
      {[-2.8, 3.6].flatMap((x) => [1.3, 2.95].map((y) => <C key={`${x}${y}`} p={[x, y, 0]} r={0.92} h={0.18} rot={[0, 0, X]} c="#d9dee3" m={0.8} />))}
      <B p={[-4.0, 1.3, 0]} s={[1.6, 1.8, 1.8]} c="#c8102e" m={0.3} />
      <C p={[-4.0, 2.5, 0]} r={0.45} h={0.7} c="#2b333b" />
      <B p={[3.6, 0.95, 1.7]} s={[0.9, 1.1, 0.35]} c="#dfe4e8" m={0.3} />
      <Rods segs={[[v(3.6, 1.3, 0.9), v(3.6, 1.3, 1.7)], [v(-1.5, 2.1, 0.8), v(-1.5, 2.1, 1.5)]]} r={0.12} c={COLD} />
      <C p={[3.9, 1.3, 1.1]} r={0.2} h={1.4} rot={[X, 0, 0]} c={COLD} m={0.2} />
      <C p={[3.9, 2.95, 1.1]} r={0.2} h={1.4} rot={[X, 0, 0]} c={COND} m={0.2} />
      <C p={[-1.0, 2.95, 1.1]} r={0.2} h={1.4} rot={[X, 0, 0]} c={COND} m={0.2} />
      <C p={[-1.0, 1.3, 1.1]} r={0.2} h={1.4} rot={[X, 0, 0]} c={HOT} m={0.2} />
      <Tag at={[0.4, 0.4, 1.9]}>Evaporador: agua helada</Tag>
      <Tag at={[0.4, 4.1, 0]}>Condensador: agua hacia el río</Tag>
      <Tag at={[-4.0, 3.2, 0]}>Compresor y motor</Tag>
      <Tag at={[3.6, 2.1, 1.9]}>Panel de control</Tag>
    </group>
  )
}

function Tanque(): ReactNode {
  const grad = ['#2f7bff', '#3f8dff', '#58a6ff', '#8fb6ea', '#e9a98a', '#ff7a3d']
  return (
    <group>
      <C p={[0, 13, 0]} r={6.5} h={26} c="#cfd7de" m={0.85} rg={0.3} seg={48} />
      <mesh position={[0, 26, 0]} scale={[1, 0.22, 1]} castShadow>
        <sphereGeometry args={[6.5, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#cfd7de" metalness={0.85} roughness={0.3} />
      </mesh>
      {[4, 9, 14, 19, 24].map((y) => <C key={y} p={[0, y, 0]} r={6.58} h={0.25} c="#9aa6b2" seg={48} />)}
      {grad.map((c, i) => <B key={c} p={[0, 2 + i * 4, 6.55]} s={[2.6, 4, 0.1]} c={c} m={0.1} />)}
      <B p={[-4.2, 13, 5.1]} s={[0.1, 26, 0.5]} c="#59636d" />
      {Array.from({ length: 22 }, (_, i) => <B key={i} p={[-4.2, 1 + i * 1.15, 5.3]} s={[0.1, 0.06, 0.6]} c="#59636d" />)}
      <C p={[5.2, 1.4, 5.0]} r={0.55} h={4} rot={[X, 0, 0.5]} c={COLD} m={0.2} />
      <C p={[5.2, 24.5, 5.0]} r={0.55} h={4} rot={[X, 0, 0.5]} c={HOT} m={0.2} />
      <Tag at={[0, -1, 7.4]}>Agua fría (5 °C) abajo</Tag>
      <Tag at={[0, 27.6, 0]}>Agua tibia (17 °C) arriba</Tag>
      <Tag at={[-4.2, 8, 6]}>Escalera</Tag>
      <Tag at={[7.6, 13, 0]}>Chapa con aislamiento</Tag>
    </group>
  )
}

function Fancoil(): ReactNode {
  return (
    <group>
      <B p={[0, 1.0, 0]} s={[5, 1.6, 3]} c="#cfd8e0" m={0.4} o={0.28} />
      <B p={[-1.7, 1.0, 0]} s={[0.5, 1.4, 2.8]} c="#9fb8d8" m={0.9} r={0.25} />
      <C p={[0.4, 1.0, 0]} r={0.62} h={0.5} rot={[0, 0, X]} c="#3e4a57" />
      {Array.from({ length: 8 }, (_, i) => <B key={i} p={[0.4, 1.0 + Math.cos((i / 8) * Math.PI * 2) * 0.45, Math.sin((i / 8) * Math.PI * 2) * 0.45]} s={[0.4, 0.05, 0.3]} rot={[(i / 8) * Math.PI * 2, 0, 0]} c="#d9dee3" />)}
      <B p={[2.5, 1.0, 0]} s={[1, 0.9, 1.4]} c={AIR} m={0.3} o={0.7} />
      <Rods segs={[[v(3, 1.0, 0.5), v(4.6, 0.3, 1.1)], [v(3, 1.0, -0.5), v(4.6, 0.3, -1.1)]]} r={0.2} c={AIR} />
      <C p={[-2.8, 1.4, 1.0]} r={0.14} h={1.2} rot={[0, 0, X]} c={COLD} m={0.2} />
      <C p={[-2.8, 0.7, 1.0]} r={0.14} h={1.2} rot={[0, 0, X]} c={HOT} m={0.2} />
      <C p={[-3.4, 1.4, 1.0]} r={0.2} h={0.35} rot={[0, 0, X]} c="#d9dee3" m={0.9} />
      <C p={[-3.4, 0.7, 1.0]} r={0.2} h={0.35} rot={[0, 0, X]} c="#d9dee3" m={0.9} />
      <Tag at={[-1.7, 2.2, 0]}>Serpentín</Tag>
      <Tag at={[0.4, 2.2, 0]}>Ventilador</Tag>
      <Tag at={[-3.4, 2.2, 1]}>Acoples rápidos de agua</Tag>
      <Tag at={[4.6, 1.2, 0]}>Hacia los difusores</Tag>
    </group>
  )
}

function Andamio(): ReactNode {
  const W = 2.5
  const D = 1.8
  const H = 6
  const segs = useMemo(() => {
    const t: Seg[] = []
    for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) t.push([v(x, 0.3, z), v(x, H + 1, z)])
    for (const y of [0.6, 2, 4, 6]) {
      for (const z of [-D / 2, D / 2]) t.push([v(-W / 2, y, z), v(W / 2, y, z)])
      for (const x of [-W / 2, W / 2]) t.push([v(x, y, -D / 2), v(x, y, D / 2)])
    }
    for (const [y0, y1] of [[0.6, 2], [2, 4], [4, 6]]) {
      t.push([v(-W / 2, y0, D / 2), v(W / 2, y1, D / 2)], [v(W / 2, y0, D / 2), v(-W / 2, y1, D / 2)])
      t.push([v(-W / 2, y0, -D / 2), v(W / 2, y1, -D / 2)])
    }
    for (const y of [3.0, 5.0, 7.0]) {
      t.push([v(-W / 2, y, -D / 2), v(W / 2, y, -D / 2)], [v(-W / 2, y, D / 2), v(W / 2, y, D / 2)], [v(-W / 2, y, -D / 2), v(-W / 2, y, D / 2)], [v(W / 2, y, -D / 2), v(W / 2, y, D / 2)])
      t.push([v(-W / 2, y - 0.5, D / 2), v(W / 2, y - 0.5, D / 2)])
    }
    for (const x of [-W / 2 + 0.3, -W / 2 + 0.6]) t.push([v(x, 0.4, D / 2 + 0.35), v(x, 6.0, D / 2 + 0.35)])
    for (let y = 0.9; y < 6; y += 0.4) t.push([v(-W / 2 + 0.3, y, D / 2 + 0.35), v(-W / 2 + 0.6, y, D / 2 + 0.35)])
    t.push([v(W / 2, 4, -D / 2), v(W / 2 + 1.6, 4, -D / 2)], [v(W / 2, 4, D / 2), v(W / 2 + 1.6, 4, D / 2)])
    return t
  }, [])
  return (
    <group>
      <Rods segs={segs} r={0.05} c="#c9d0d6" />
      {[2, 4, 6].map((y) => <B key={y} p={[0, y + 0.03, 0]} s={[W, 0.06, D]} c="#b98a54" m={0} r={0.9} />)}
      {[-W / 2, W / 2].flatMap((x) => [-D / 2, D / 2].map((z) => (
        <group key={`${x}${z}`}>
          <C p={[x, 0.18, z]} r={0.04} h={0.3} c="#7d8791" seg={8} />
          <B p={[x, 0.02, z]} s={[0.3, 0.04, 0.3]} c="#59636d" />
        </group>
      )))}
      <B p={[W / 2 + 1.8, 3.5, 0]} s={[0.4, 7, 3.4]} c="#b9b5ac" m={0} r={0.95} />
      <Tag at={[0, 7.5, 0]}>Plataforma con baranda y rodapié</Tag>
      <Tag at={[-W / 2 - 0.1, 3, D / 2 + 0.7]}>Escalera interior</Tag>
      <Tag at={[0, 1.0, D / 2 + 0.6]}>Diagonales y base regulable</Tag>
      <Tag at={[W / 2 + 1.8, 7.6, 0]}>Amarre a la estructura</Tag>
    </group>
  )
}

function Puntal(): ReactNode {
  const segs = useMemo<Seg[]>(
    () => [
      [v(0.1, 3.8, 0.1), v(3, 0.2, 2.8)],
      [v(-0.1, 3.8, 0.1), v(-3, 0.2, 2.8)],
      [v(0.1, 3.8, -0.1), v(3, 0.2, -2.8)],
      [v(-3, 1.2, 2.8), v(3, 1.2, 2.8)],
      [v(-3, 0.5, 2.8), v(3, 2.2, 2.8)],
    ],
    [],
  )
  return (
    <group>
      <B p={[0, 0.05, 0]} s={[8, 0.1, 8]} c="#7b7365" m={0} r={1} />
      <B p={[0, 0.2, 0]} s={[1, 0.12, 1]} c="#59636d" />
      <B p={[0, 2.6, 0]} s={[0.12, 5.2, 0.35]} c="#cdd4da" />
      {[0.25, 5.2].map((y) => <B key={y} p={[0, y, 0]} s={[0.4, 0.08, 0.35]} c="#cdd4da" />)}
      <B p={[0, 2.6, 0]} s={[0.4, 5.2, 0.06]} c="#cdd4da" />
      <Rods segs={segs} r={0.07} c="#e2b007" />
      {[[3, 2.8], [-3, 2.8], [3, -2.8]].map(([x, z]) => <B key={`${x}${z}`} p={[x, 0.15, z]} s={[0.6, 0.1, 0.6]} c="#59636d" />)}
      <Rods segs={[[v(0, 5.0, 0), v(-4.2, 0.2, -3.3)]]} r={0.015} c="#222" />
      <B p={[-4.3, 0.3, -3.4]} s={[1, 0.6, 1]} c="#b9b5ac" m={0} r={0.95} />
      <C p={[-2.2, 2.6, -1.65]} r={0.06} h={0.5} rot={[0.9, 0, 0.75]} c="#c8102e" m={0.2} />
      <Tag at={[0, 5.8, 0]}>Columna del marco</Tag>
      <Tag at={[3, 1.2, 2.8]}>Puntales inclinados</Tag>
      <Tag at={[-4.3, 1.1, -3.4]}>Cable de viento con tensor</Tag>
      <Tag at={[0, 1.7, 3.0]}>Arriostre cruzado</Tag>
    </group>
  )
}

function Grua(): ReactNode {
  const { chords, diag } = useMemo(() => {
    const a = v(0, 4.8, -1.5)
    const b = v(0, 32, -28)
    const dir = b.clone().sub(a)
    const len = dir.length()
    const n = dir.clone().normalize()
    const side = new Vector3(1, 0, 0)
    const up = new Vector3().crossVectors(n, side).normalize()
    const chords: Seg[] = []
    const diag: Seg[] = []
    const st = 14
    const w = (k: number) => 0.9 - 0.55 * (k / st)
    const corner = (k: number, sx: number, sy: number) => a.clone().addScaledVector(n, (len * k) / st).addScaledVector(side, sx * w(k)).addScaledVector(up, sy * w(k))
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) chords.push([corner(0, sx, sy), corner(st, sx, sy)])
    for (let k = 0; k < st; k++) {
      diag.push([corner(k, -1, 1), corner(k + 1, 1, 1)], [corner(k, 1, -1), corner(k + 1, 1, 1)], [corner(k, -1, -1), corner(k + 1, -1, 1)])
      diag.push([corner(k, -1, -1), corner(k, 1, -1)], [corner(k, -1, 1), corner(k, 1, 1)])
    }
    return { chords, diag }
  }, [])
  return (
    <group>
      {[-3.2, 3.2].map((x) => <B key={x} p={[x, 0.8, 0]} s={[2.4, 1.6, 10.5]} c="#2b2d30" m={0.2} r={0.9} />)}
      <B p={[0, 3, 0]} s={[6.5, 2.6, 7]} c="#e2b007" m={0.3} />
      <B p={[1.9, 5, -1.8]} s={[2.2, 2, 2.4]} c="#e2b007" m={0.3} />
      <B p={[1.9, 5, -2.9]} s={[2, 1.2, 0.05]} c="#8fc6e8" m={0.9} r={0.1} />
      <B p={[0, 3.2, 5.8]} s={[5.5, 3, 3.4]} c="#4a5057" m={0.4} />
      <Rods segs={[[v(-1.5, 5, 0.5), v(-0.4, 17, 4)], [v(1.5, 5, 0.5), v(0.4, 17, 4)], [v(-1.5, 5, 2.5), v(-0.4, 17, 4)], [v(1.5, 5, 2.5), v(0.4, 17, 4)]]} r={0.25} c="#e2b007" />
      <Rods segs={[[v(0, 17, 4), v(0, 31.6, -27.4)], [v(0, 17, 4), v(0, 3.5, 9.5)]]} r={0.07} c="#222" />
      <Rods segs={chords} r={0.2} c="#e2b007" />
      <Rods segs={diag} r={0.07} c="#e8c64a" />
      <Rods segs={[[v(0, 32, -28), v(0, 14, -28)]]} r={0.04} c="#222" />
      <B p={[0, 13.6, -28]} s={[1, 0.8, 1]} c="#c8102e" m={0.3} />
      <B p={[0, 9.6, -28]} s={[9, 8, 4.5]} c="#e0752d" m={0.1} r={0.6} />
      <Tag at={[0, 33.5, -28]}>Pluma de celosía</Tag>
      <Tag at={[0, 6.2, -0.5]}>Cabina y motor</Tag>
      <Tag at={[0, 7, 8.4]}>Contrapeso</Tag>
      <Tag at={[4.6, 1, 0]}>Orugas</Tag>
      <Tag at={[0, 16, -28]}>Módulo en el gancho</Tag>
    </group>
  )
}

function Modulo(): ReactNode {
  const ROWS = 11
  const deck = (o: number) => 21.1 + ((o - 35.7) / 0.85) * 0.65
  const base = 35.7
  const segs = useMemo<Seg[]>(() => {
    const t: Seg[] = []
    for (const x of [-8, 8]) for (const o of [41.5, 44.8]) t.push([v(x, 0, o - base), v(x, deck(o), o - base)])
    for (const o of [41.5, 44.8]) t.push([v(-8, 0, o - base), v(8, deck(o), o - base)], [v(8, 0, o - base), v(-8, deck(o), o - base)])
    for (const x of [-8, 8]) t.push([v(x, 0, 41.5 - base), v(x, deck(44.8), 44.8 - base)], [v(x, 0, 44.8 - base), v(x, deck(41.5), 41.5 - base)])
    for (const y of [7, 15]) for (const x of [-8, 8]) t.push([v(x, y, 41.5 - base), v(x, y, 44.8 - base)])
    for (const y of [7, 15]) for (const o of [41.5, 44.8]) t.push([v(-8, y, o - base), v(8, y, o - base)])
    return t
  }, [])
  const rows = Array.from({ length: ROWS }, (_, k) => k)
  return (
    <group>
      <Rods segs={segs} r={0.22} c="#9aa3a8" />
      {rows.map((k) => (
        <group key={k}>
          <B p={[0, 22.1 + 0.65 * k, 0.85 * k + 0.4]} s={[16, 0.12, 0.85]} c="#c8102e" m={0.1} r={0.7} />
          <B p={[0, 22.1 + 0.65 * k - 0.33, 0.85 * k]} s={[16, 0.65, 0.06]} c="#9aa3a8" />
          {Array.from({ length: 28 }, (_, i) => <B key={i} p={[-7.6 + i * 0.56 + (i > 13 ? 0.8 : 0), 22.1 + 0.65 * k + 0.25, 0.85 * k + 0.55]} s={[0.46, 0.4, 0.06]} c={k % 3 === 1 ? '#f2f2f2' : '#c8102e'} m={0.1} />)}
        </group>
      ))}
      <B p={[0, 21.3, 4.7]} s={[16, 0.5, 9.4]} c="#6b7378" rot={[-0.62, 0, 0]} />
      {[-0.3, 0.3].map((x) => <B key={x} p={[x + 0.4, 22.1 + 0.65 * 5 + 0.5, 0.85 * 5 + 0.2]} s={[0.04, 3.4, 0.04]} c="#e9eef2" />)}
      <Tag at={[0, 33, 6]}>11 filas de asientos</Tag>
      <Tag at={[-8, 14, 3]}>Columnas del marco</Tag>
      <Tag at={[0, 11, 4.5]}>Arriostres en X</Tag>
      <Tag at={[0.4, 27, 2]}>Pasillo y escalera central</Tag>
      <Tag at={[8, 7, 4]}>Vigas atornilladas</Tag>
    </group>
  )
}

function Dado(): ReactNode {
  return (
    <group>
      <B p={[0, -0.02, 0]} s={[6, 0.04, 6]} c="#8a7a62" m={0} r={1} o={0.35} />
      <B p={[0, 0.1, 0]} s={[2.6, 0.9, 2.6]} c="#a9a79f" m={0} r={0.95} />
      <B p={[0, 0.59, 0]} s={[1.2, 0.06, 1.2]} c="#59636d" />
      {[-0.4, 0.4].flatMap((x) => [-0.4, 0.4].map((z) => (
        <group key={`${x}${z}`}>
          <C p={[x, 0.95, z]} r={0.035} h={0.8} c="#c9d0d6" seg={8} />
          <C p={[x, 0.7, z]} r={0.07} h={0.07} c="#59636d" seg={6} />
          <C p={[x, 1.1, z]} r={0.07} h={0.07} c="#59636d" seg={6} />
        </group>
      )))}
      <B p={[0, 1.7, 0]} s={[0.06, 1.8, 0.4]} c="#cdd4da" />
      <B p={[0, 0.7, 0]} s={[0.4, 0.06, 0.4]} c="#cdd4da" />
      {[-0.45, 0.45].map((x) => <B key={x} p={[x, 0.7, 0]} s={[0.02, 0.02, 0.9]} c="#2b333b" />)}
      <Tag at={[0, 0.2, 1.7]}>Dado de concreto</Tag>
      <Tag at={[0.9, 1.2, 0.9]}>Pernos de anclaje</Tag>
      <Tag at={[0, 2.8, 0]}>Columna del marco</Tag>
      <Tag at={[0, 0.65, -1.5]}>Placa base</Tag>
    </group>
  )
}

function Cilindro(): ReactNode {
  return (
    <group rotation={[0, 0, 0.35]} position={[0, 0.8, 0]}>
      <C p={[-0.8, 1.4, 0]} r={0.16} h={2.3} rot={[0, 0, X]} c="#2f3a45" m={0.7} rg={0.35} />
      <C p={[0.9, 1.4, 0]} r={0.07} h={2.0} rot={[0, 0, X]} c="#e9eef2" m={1} rg={0.12} />
      <B p={[-2.0, 1.4, 0]} s={[0.25, 0.4, 0.5]} c="#c8102e" m={0.4} />
      <B p={[2.0, 1.4, 0]} s={[0.25, 0.4, 0.5]} c="#c8102e" m={0.4} />
      <C p={[-2.0, 1.4, 0]} r={0.08} h={0.7} rot={[X, 0, 0]} c="#e9eef2" m={1} />
      <C p={[2.0, 1.4, 0]} r={0.08} h={0.7} rot={[X, 0, 0]} c="#e9eef2" m={1} />
      <Rods segs={[[v(-1.4, 1.6, 0.18), v(-1.9, 0.8, 1.3)], [v(-0.4, 1.6, 0.18), v(-1.0, 0.6, 1.3)]]} r={0.025} c="#222" />
      <B p={[-1.5, 0.45, 1.4]} s={[1.2, 0.6, 0.6]} c="#59636d" />
      <Tag at={[-0.8, 2.3, 0]}>Cuerpo del cilindro</Tag>
      <Tag at={[1.0, 2.3, 0]}>Vástago cromado</Tag>
      <Tag at={[-2.0, 0.6, 0]}>Unión al brazo</Tag>
      <Tag at={[2.0, 0.6, 0]}>Unión al panel</Tag>
      <Tag at={[-1.5, -0.2, 1.4]}>Bomba hidráulica</Tag>
    </group>
  )
}

const MODEL_URL = '/models/roof-module-v01.glb'

function Prueba(): ReactNode {
  const [hasGlb, setHasGlb] = useState<boolean | null>(null)
  // Vite serves index.html for missing files, so check the content type too
  useEffect(() => {
    fetch(MODEL_URL, { method: 'HEAD' })
      .then((r) => setHasGlb(r.ok && !(r.headers.get('content-type') ?? '').includes('text/html')))
      .catch(() => setHasGlb(false))
  }, [])
  if (hasGlb === null) return null
  if (hasGlb) return <Glb />
  const span = 6
  const height = 5
  return (
    <group>
      {[-span / 2, span / 2].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <C p={[0, height / 2, 0]} r={0.12} rb={0.18} h={height} seg={12} />
          <B p={[0, 0.03, 0]} s={[0.8, 0.06, 0.8]} c="#6b7378" />
        </group>
      ))}
      <mesh position={[0, height - 0.4, 0]} rotation={[-Math.PI / 2 + 0.15, 0, 0]}>
        <planeGeometry args={[span, 4]} />
        <meshStandardMaterial color="white" transparent opacity={0.75} side={DoubleSide} />
      </mesh>
      <Tag at={[0, height + 0.8, 0]}>Membrana translúcida</Tag>
      <Tag at={[-span / 2, 1, 0.6]}>Pilona</Tag>
    </group>
  )
}

function Glb() {
  const { scene } = useGLTF(MODEL_URL)
  return <primitive object={scene} />
}

const BUILD: Record<string, () => ReactNode> = {
  uma: Uma, difusor: Difusor, boquilla: Boquilla, hvls: Hvls, chiller: Chiller, tanque: Tanque, fancoil: Fancoil,
  andamio: Andamio, puntal: Puntal, grua: Grua, modulo: Modulo, dado: Dado, cilindro: Cilindro, prueba: Prueba,
}

export function PieceScene({ id }: { id: string }) {
  const piece = PIECES.find((p) => p.id === id) ?? PIECES[0]
  const Build = BUILD[piece.id]
  const k = 3.1 / piece.fit
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <circleGeometry args={[6, 64]} />
        <meshStandardMaterial color="#e6e9ee" roughness={0.9} />
      </mesh>
      <group scale={k} position={[0, 0, 0]} key={piece.id}>
        <Build />
      </group>
    </group>
  )
}
