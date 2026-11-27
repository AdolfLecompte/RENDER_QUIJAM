import { useMemo, type ReactNode } from 'react'
import { Beams, Scatter, type Item, type Seg } from './parts'
import { B, Bolts, C, Part, Tag, Tor, X, useXray, v, type V3 } from './pieceKit'
import { Vector3 } from 'three'

const YEL = '#e2b007'
const DARK = '#2b2d30'

// Crawler track: frame, track shoes around the loop, idler and drive wheels, and bottom rollers. Length runs along z.
function Track({ x }: { x: number }) {
  const L = 11
  const R = 0.95
  const shoes = useMemo<Item[]>(() => {
    const out: Item[] = []
    const n = Math.floor(L / 0.42)
    for (let i = 0; i <= n; i++) {
      const z = -L / 2 + (i * L) / n
      out.push({ p: [x, 2 * R + 0.06, z] as const }, { p: [x, 0.03, z] as const })
    }
    return out
  }, [x])
  return (
    <group>
      <B p={[x, R + 0.1, 0]} s={[1.2, 1.1, L - 1.6]} c={DARK} m={0.3} r={0.8} />
      <Scatter items={shoes}>
        <boxGeometry args={[2.3, 0.1, 0.36]} />
        <meshStandardMaterial color="#3a3d41" metalness={0.5} roughness={0.7} />
      </Scatter>
      {[-1, 1].map((k) => (
        <group key={k}>
          <C p={[x, R, (k * (L - 1.4)) / 2]} r={R} h={1.9} rot={[0, 0, X]} c="#3a3d41" m={0.5} seg={22} />
          <C p={[x, R, (k * (L - 1.4)) / 2]} r={0.45} h={2.1} rot={[0, 0, X]} c={YEL} m={0.3} seg={14} />
          <Bolts p={[x + 1.05, R, (k * (L - 1.4)) / 2]} r={0.32} n={8} axis="x" s={0.1} />
        </group>
      ))}
      {[-3.4, -1.7, 0, 1.7, 3.4].map((z) => <C key={z} p={[x, 0.45, z]} r={0.42} h={1.6} rot={[0, 0, X]} c="#4a5057" m={0.5} seg={14} />)}
      {[-2.2, 2.2].map((z) => <C key={z} p={[x, 2 * R - 0.15, z]} r={0.2} h={1.3} rot={[0, 0, X]} c="#4a5057" m={0.5} seg={10} />)}
      <B p={[x + (x > 0 ? 1.15 : -1.15), 1.2, 0]} s={[0.12, 1.7, L - 0.6]} c="#3a3d41" m={0.4} />
    </group>
  )
}

// Four-chord lattice boom from a to b with lacing and a tip with sheaves.
function useBoom() {
  return useMemo(() => {
    const a = v(0, 4.9, -2.2)
    const b = v(0, 33, -29)
    const dir = b.clone().sub(a)
    const len = dir.length()
    const n = dir.clone().normalize()
    const side = new Vector3(1, 0, 0)
    const up = new Vector3().crossVectors(n, side).normalize()
    const chords: Seg[] = []
    const diag: Seg[] = []
    const rings: Seg[] = []
    const st = 16
    const w = (k: number) => 1.15 - 0.7 * (k / st)
    const cn = (k: number, sx: number, sy: number) => a.clone().addScaledVector(n, (len * k) / st).addScaledVector(side, sx * w(k)).addScaledVector(up, sy * w(k))
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) chords.push([cn(0, sx, sy), cn(st, sx, sy)])
    for (let k = 0; k < st; k++) {
      diag.push([cn(k, -1, 1), cn(k + 1, 1, 1)], [cn(k, 1, -1), cn(k + 1, 1, 1)], [cn(k, -1, -1), cn(k + 1, -1, 1)], [cn(k, -1, -1), cn(k + 1, 1, -1)])
      rings.push([cn(k, -1, -1), cn(k, 1, -1)], [cn(k, -1, 1), cn(k, 1, 1)], [cn(k, -1, -1), cn(k, -1, 1)], [cn(k, 1, -1), cn(k, 1, 1)])
    }
    return { a, b, chords, diag, rings }
  }, [])
}

export function Grua(): ReactNode {
  const { b, chords, diag, rings } = useBoom()
  const slats = useMemo<Item[]>(() => Array.from({ length: 12 }, (_, i) => ({ p: [-2.2, 3.2 + i * 0.16, 3.0] as const })), [])
  const cw = useMemo(() => [0, 1, 2, 3, 4], [])
  return (
    <group>
      <Part d={[-4, 0, 0]}><Track x={-3.4} /></Part>
      <Part d={[4, 0, 0]}><Track x={3.4} /></Part>
      <Tag n={1} at={[5.2, 1.2, 0]}>Orugas con zapatas</Tag>

      <Part d={[0, -1.4, 0]}>
        <B p={[0, 1.6, 0]} s={[6, 1.1, 6.5]} c={DARK} m={0.3} r={0.8} />
        <Tor p={[0, 2.25, 0]} R={2.8} r={0.22} rot={[X, 0, 0]} c="#59636d" m={0.7} />
        <Bolts p={[0, 2.3, 0]} r={2.8} n={20} axis="y" s={0.18} c="#aeb8c2" />
        <Tag n={2} at={[3.6, 2.3, 2.6]}>Carro central y corona de giro</Tag>
      </Part>

      <Part d={[0, 5, 1.5]}>
        <B p={[0, 2.9, 0.4]} s={[6.6, 0.4, 9.2]} c={YEL} m={0.3} />
        <B p={[1.9, 4.9, -1.9]} s={[2.4, 2.8, 2.6]} c={YEL} m={0.3} />
        <B p={[1.9, 5.45, -3.25]} s={[2.0, 1.5, 0.06]} c="#9ccbe6" m={0.9} r={0.08} />
        <B p={[3.12, 5.2, -1.9]} s={[0.06, 1.4, 1.9]} c="#9ccbe6" m={0.9} r={0.08} />
        <B p={[1.9, 6.4, -1.9]} s={[2.5, 0.12, 2.7]} c={DARK} />
        <B p={[1.9, 6.6, -1.2]} s={[0.04, 0.04, 1.4]} c="#222" rot={[0, 0.4, 0]} />
        <B p={[-0.6, 4.4, 1.4]} s={[3.4, 3.0, 4.6]} c={YEL} m={0.3} />
        <Scatter items={slats}>
          <boxGeometry args={[0.06, 0.07, 3.2]} />
          <meshStandardMaterial color="#1c1f22" />
        </Scatter>
        <C p={[-1.6, 7.0, 0.2]} r={0.22} h={2.2} c="#2b2d30" m={0.5} seg={12} />
        <C p={[-1.6, 8.15, 0.2]} r={0.3} h={0.15} c="#59636d" seg={12} />
        {[-1.2, 0.3].map((z) => <C key={z} p={[1.0, 3.7, z]} r={0.5} h={1.4} rot={[0, 0, X]} c="#59636d" m={0.6} seg={14} />)}
        <Tor p={[1.0, 3.7, -0.5]} R={0.52} r={0.06} rot={[0, X, 0]} c="#aeb8c2" />
        <B p={[3.3, 3.9, 2.2]} s={[0.1, 0.05, 2.4]} c="#d9dee3" />
        <Tag n={3} at={[1.9, 7.4, -1.9]}>Cabina del operador</Tag>
        <Tag n={4} at={[-1.6, 8.8, 0.2]}>Motor diésel y escape</Tag>
      </Part>

      <Part d={[0, 2.5, 7]}>
        <B p={[0, 3.1, 5.3]} s={[5.8, 0.5, 3.8]} c={DARK} m={0.4} />
        {cw.map((i) => (
          <group key={i}>
            <B p={[0, 3.6 + i * 0.7, 5.3]} s={[5.4, 0.66, 3.4]} c="#454b52" m={0.2} r={0.85} />
            <B p={[0, 3.6 + i * 0.7, 3.58]} s={[2.4, 0.2, 0.05]} c={YEL} m={0.2} />
          </group>
        ))}
        {[-2.3, 2.3].map((x) => <C key={x} p={[x, 7.3, 5.3]} r={0.16} h={0.12} rot={[X, 0, 0]} c="#aeb8c2" />)}
        <Tag n={5} at={[0, 8.4, 5.3]}>Contrapeso en losas apiladas</Tag>
      </Part>

      <Part d={[0, 5, -1]}>
        <Beams segs={[[v(-1.7, 3.1, 0.2), v(-0.5, 17.5, 3.6)], [v(1.7, 3.1, 0.2), v(0.5, 17.5, 3.6)], [v(-1.7, 3.1, 2.6), v(-0.5, 17.5, 3.6)], [v(1.7, 3.1, 2.6), v(0.5, 17.5, 3.6)]]} radius={0.24} color={YEL} />
        <Beams segs={[[v(-1.2, 8, 0.9), v(1.2, 8, 0.9)], [v(-1.0, 12, 1.9), v(1.0, 12, 1.9)]]} radius={0.1} color="#e8c64a" />
        <C p={[0, 17.6, 3.6]} r={0.5} h={1.3} rot={[0, 0, X]} c="#59636d" m={0.7} seg={16} />
        <Beams segs={[[v(-0.4, 17.6, 3.6), v(-0.4, 32.7, -28.2)], [v(0.4, 17.6, 3.6), v(0.4, 32.7, -28.2)], [v(0, 17.6, 3.6), v(0, 3.4, 9.2)]]} radius={0.07} color="#1c1f22" />
        <Tag n={6} at={[0, 19, 3.6]}>Mástil en A y cables de retenida</Tag>
      </Part>

      <Part d={[0, 7, -7]}>
        <Beams segs={chords} radius={0.2} color={YEL} />
        <Beams segs={diag} radius={0.07} color="#e8c64a" />
        <Beams segs={rings} radius={0.06} color="#cfa91a" />
        <C p={[0, 4.9, -2.2]} r={0.4} h={2.6} rot={[0, 0, X]} c="#59636d" m={0.7} seg={14} />
        <C p={[b.x, b.y + 0.2, b.z]} r={0.55} h={1.6} rot={[0, 0, X]} c="#59636d" m={0.7} seg={16} />
        <C p={[b.x, b.y + 0.2, b.z]} r={0.2} h={1.9} rot={[0, 0, X]} c="#e9eef2" m={0.9} seg={10} />
        <Tag n={7} at={[0, 35, -29]}>Pluma de celosía con poleas en la punta</Tag>
      </Part>

      <Part d={[0, 2, 0]}>
        <Beams segs={[[v(-0.25, 33, -28.2), v(-0.25, 14.8, -28.2)], [v(0.25, 33, -28.2), v(0.25, 14.8, -28.2)]]} radius={0.04} color="#111" />
        <B p={[0, 14.2, -28.2]} s={[1.0, 1.2, 0.7]} c="#c8102e" m={0.3} />
        <C p={[0, 14.8, -28.2]} r={0.32} h={0.5} rot={[0, 0, X]} c="#aeb8c2" seg={14} />
        <Tor p={[0, 13.2, -28.2]} R={0.45} r={0.14} arc={Math.PI * 1.5} rot={[0, 0, Math.PI * 0.75]} c="#59636d" m={0.7} />
        <Beams segs={[[v(0, 12.8, -28.2), v(-3.6, 9.8, -28.2)], [v(0, 12.8, -28.2), v(3.6, 9.8, -28.2)]]} radius={0.05} color="#111" />
        <B p={[0, 9.7, -28.2]} s={[8.2, 0.35, 0.5]} c="#c8102e" m={0.4} />
        <B p={[0, 7.6, -28.2]} s={[8.6, 3.6, 4.2]} c="#c0602a" m={0.2} r={0.7} />
        <B p={[0, 9.45, -28.2]} s={[8.8, 0.12, 4.4]} c="#454b52" />
        <Tag n={8} at={[0, 16, -28.2]}>Gancho, balancín y módulo</Tag>
      </Part>
    </group>
  )
}

const rowY = (k: number) => 22.1 + 0.65 * k
const rowZ = (k: number) => 0.85 * k
const deck = (o: number) => 21.1 + ((o - 35.7) / 0.85) * 0.65
const BASE = 35.7

// Ring bay with its frame: raked stringers, H columns on base plates, X bracing with gussets, bolted splice plates, seats, aisle stair.
export function Modulo(): ReactNode {
  const xr = useXray()
  const seats = useMemo<Item[]>(() => {
    const out: Item[] = []
    for (let k = 0; k < 11; k++)
      for (let i = 0; i < 28; i++) out.push({ p: [-7.6 + i * 0.56 + (i > 13 ? 0.8 : 0), rowY(k) + 0.22, rowZ(k) + 0.5] as const, c: k % 3 === 1 ? '#f2f2f2' : '#c8102e' })
    return out
  }, [])
  const backs = useMemo<Item[]>(() => seats.map((s) => ({ p: [s.p[0], s.p[1] + 0.22, s.p[2] + 0.13] as const, c: s.c })), [seats])
  const stringers = useMemo<Seg[]>(() => [-8, -4, 0, 4, 8].map((x) => [v(x, 21.0, 0), v(x, deck(44.8) - 0.2, 44.8 - BASE)] as Seg), [])
  const brace = useMemo<Seg[]>(() => {
    const t: Seg[] = []
    for (const o of [41.5, 44.8]) t.push([v(-8, 0.5, o - BASE), v(8, deck(o) - 0.5, o - BASE)], [v(8, 0.5, o - BASE), v(-8, deck(o) - 0.5, o - BASE)])
    for (const x of [-8, 8]) t.push([v(x, 0.5, 41.5 - BASE), v(x, deck(44.8) - 0.5, 44.8 - BASE)], [v(x, 0.5, 44.8 - BASE), v(x, deck(41.5) - 0.5, 41.5 - BASE)])
    return t
  }, [])
  const beams = useMemo<Item[]>(() => {
    const out: Item[] = []
    for (const y of [7, 15]) {
      for (const x of [-8, 8]) out.push({ p: [x, y, (41.5 + 44.8) / 2 - BASE] as const, s: [0.34, 0.34, 3.3] as const })
      for (const o of [41.5, 44.8]) out.push({ p: [0, y, o - BASE] as const, s: [16, 0.34, 0.34] as const })
    }
    return out
  }, [])
  const rails = useMemo<Seg[]>(() => {
    const out: Seg[] = []
    for (const x of [-0.45, 0.45]) {
      out.push([v(x, rowY(0) + 0.2, 0.2), v(x, rowY(10) + 1.2, rowZ(10) + 0.2)])
      for (let k = 0; k <= 10; k += 2) out.push([v(x, rowY(k) + 0.1, rowZ(k) + 0.3), v(x, rowY(k) + 1.1, rowZ(k) + 0.3)])
    }
    const topY = rowY(10) + 1.0
    for (let x = -8; x <= 8; x += 2) out.push([v(x, rowY(10) + 0.1, rowZ(10) + 1.0), v(x, topY, rowZ(10) + 1.0)])
    out.push([v(-8, topY, rowZ(10) + 1.0), v(8, topY, rowZ(10) + 1.0)], [v(-8, topY - 0.5, rowZ(10) + 1.0), v(8, topY - 0.5, rowZ(10) + 1.0)])
    return out
  }, [])
  const glass = xr ? 0.35 : undefined
  return (
    <group>
      <Part d={[0, 0, 0]}>
        {[-8, 8].flatMap((x) => [41.5, 44.8].map((o) => (
          <group key={`${x}${o}`} position={[x, 0, o - BASE]}>
            <B p={[0, deck(o) / 2, 0]} s={[0.46, deck(o), 0.46]} c="#9aa3a8" m={0.7} r={0.4} />
            <B p={[0, deck(o) / 2, 0.27]} s={[0.5, deck(o), 0.07]} c="#aab4ba" m={0.7} r={0.4} />
            <B p={[0, 0.05, 0]} s={[1.3, 0.1, 1.3]} c="#59636d" m={0.6} />
            <Bolts p={[0, 0.12, 0]} r={0.5} n={4} axis="y" s={0.12} c="#c8d0d6" />
            {[3, 8, 14, 19].map((y) => y < deck(o) && <B key={y} p={[0, y, 0]} s={[0.7, 0.07, 0.7]} c="#59636d" m={0.6} />)}
          </group>
        )))}
        <Tag n={1} at={[-8.6, 12, 3]}>Columnas de acero con placa base</Tag>
      </Part>

      <Part d={[0, 0, 0]}>
        <Beams segs={brace} radius={0.09} color="#aab4ba" />
        {[41.5, 44.8].flatMap((o) => [8, -8].map((x) => <B key={`${o}${x}`} p={[x, deck(o) / 2, o - BASE]} s={[0.9, 0.06, 0.9]} c="#59636d" m={0.6} />))}
        <Tag n={2} at={[0, 11, 4.5]}>Arriostres en X con tensores</Tag>
      </Part>

      <Part d={[0, 2, 0]}>
        <Scatter items={beams}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#8d969c" metalness={0.7} roughness={0.4} />
        </Scatter>
        <Beams segs={stringers} radius={0.16} color="#7d878d" />
        {[-8, 8].map((x) => <B key={x} p={[x, 15, (41.5 + 44.8) / 2 - BASE]} s={[0.9, 0.06, 3.9]} c="#59636d" m={0.6} />)}
        <Tag n={3} at={[8.8, 7, 4]}>Vigas, largueros y placas de unión</Tag>
      </Part>

      <Part d={[0, 6, 0]}>
        {Array.from({ length: 11 }, (_, k) => (
          <group key={k}>
            <B p={[0, rowY(k), rowZ(k) + 0.4]} s={[16, 0.12, 0.85]} c="#6b7378" m={0.3} r={0.7} />
            <B p={[0, rowY(k) - 0.33, rowZ(k)]} s={[16, 0.65, 0.06]} c="#9aa3a8" m={0.5} />
            <B p={[0, rowY(k) + 0.07, rowZ(k) + 0.02]} s={[16, 0.03, 0.08]} c="#f2f2f2" m={0} />
          </group>
        ))}
        <B p={[0, 21.3, 4.7]} s={[16, 0.4, 9.4]} c="#a3acb2" m={0.2} r={0.6} rot={[-0.62, 0, 0]} o={glass} />
        <Tag n={4} at={[0, 25, 11]}>Gradas escalonadas de acero</Tag>
      </Part>

      <Part d={[0, 9, 2]}>
        <Scatter items={seats}>
          <boxGeometry args={[0.46, 0.06, 0.46]} />
          <meshStandardMaterial roughness={0.6} />
        </Scatter>
        <Scatter items={backs}>
          <boxGeometry args={[0.44, 0.34, 0.06]} />
          <meshStandardMaterial roughness={0.6} />
        </Scatter>
        <Tag n={5} at={[4, rowY(8) + 1.1, rowZ(8)]}>Asientos de polímero</Tag>
      </Part>

      <Part d={[0, 5, 0]}>
        <Beams segs={rails} radius={0.035} color="#e9eef2" />
        {Array.from({ length: 11 }, (_, k) => <B key={k} p={[0, rowY(k) + 0.1, rowZ(k) + 0.45]} s={[0.9, 0.03, 0.7]} c="#f2f2f2" m={0} />)}
        <Tag n={6} at={[0.5, 27.5, 3.5]}>Pasillo con escalera y barandas</Tag>
      </Part>

      <Part d={[0, -7, 0]}>
        <B p={[0, 19.2, 6.5]} s={[3.6, 0.9, 1.2]} c="#e9eef2" m={0.4} />
        <C p={[-1.4, 18.2, 6.5]} r={0.07} h={1.4} c="#2f7bff" m={0.2} seg={8} />
        <C p={[-0.9, 18.2, 6.5]} r={0.07} h={1.4} c="#ff7a3d" m={0.2} seg={8} />
        {[[-4, 21.3, 0.5], [4, 21.3, 0.5], [-4, 28.2, 9.2], [4, 28.2, 9.2]].map((p, i) => (
          <group key={i} position={p as V3}>
            <B p={[0, 0.25, 0]} s={[0.1, 0.5, 0.7]} c="#c8102e" m={0.3} />
            <Tor p={[0, 0.5, 0]} R={0.18} r={0.04} rot={[0, X, 0]} c="#c8102e" m={0.3} />
          </group>
        ))}
        <Tag n={7} at={[0, 17.5, 6.5]}>Fan-coil bajo la grada y ojales de izaje</Tag>
      </Part>
    </group>
  )
}
