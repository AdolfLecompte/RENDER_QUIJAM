import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Quaternion, type Group, type Mesh } from 'three'
import { Beams, Scatter, type Item, type Seg } from './parts'
import { B, Bolts, C, Part, Tag, Tor, X, useXray, v, type V3 } from './pieceKit'

const ZINC = '#c9d0d6'
const PAINT = '#e2b007'

// Traditional tube-and-coupler tower: sole boards and screw jacks, standards with rosette nodes, ledgers, braces, steel decks with a hatch,
// guardrails, ladder and a tie to the structure. Dimensions follow a 2.5 x 1.8 m bay with 2 m lifts.
export function Andamio(): ReactNode {
  const W = 2.5
  const D = 1.8
  const hx = W / 2
  const hz = D / 2
  const g = useMemo(() => {
    const stand: Seg[] = []
    const ledger: Seg[] = []
    const diag: Seg[] = []
    const rails: Seg[] = []
    const ladder: Seg[] = []
    const nodes: Item[] = []
    const clamps: Item[] = []
    const planks: Item[] = []
    const toes: Item[] = []
    for (const x of [-hx, hx])
      for (const z of [-hz, hz]) {
        stand.push([v(x, 0.35, z), v(x, 7.1, z)])
        for (let y = 0.5; y <= 7.01; y += 0.5) nodes.push({ p: [x, y, z] as const })
      }
    for (const y of [0.5, 2, 4, 6]) {
      for (const z of [-hz, hz]) ledger.push([v(-hx, y, z), v(hx, y, z)])
      for (const x of [-hx, hx]) ledger.push([v(x, y, -hz), v(x, y, hz)])
    }
    for (const y of [2, 4, 6]) {
      for (const dy of [0.5, 1.0]) {
        for (const z of [-hz, hz]) rails.push([v(-hx, y + dy, z), v(hx, y + dy, z)])
        for (const x of [-hx, hx]) rails.push([v(x, y + dy, -hz), v(x, y + dy, hz)])
      }
    }
    const lifts: [number, number][] = [[0.5, 2], [2, 4], [4, 6]]
    lifts.forEach(([y0, y1], i) => {
      for (const z of [-hz, hz]) {
        const a: [number, number] = i % 2 ? [hx, -hx] : [-hx, hx]
        diag.push([v(a[0], y0, z), v(a[1], y1, z)])
        clamps.push({ p: [a[0], y0, z] as const }, { p: [a[1], y1, z] as const })
      }
      const e = i % 2 ? [-hz, hz] : [hz, -hz]
      diag.push([v(-hx, y0, e[0]), v(-hx, y1, e[1])], [v(hx, y0, e[0]), v(hx, y1, e[1])])
    })
    for (const y of [2, 4, 6]) {
      for (let i = 0; i < 5; i++) planks.push({ p: [-hx + 0.25 + i * 0.5, y + 0.04, 0] as const, s: [1, 1, 1], c: i === 1 ? '#8e979f' : '#b9c1c8' })
      for (const z of [-hz, hz]) toes.push({ p: [0, y + 0.18, z] as const, s: [W, 1, 1] })
      for (const x of [-hx, hx]) toes.push({ p: [x, y + 0.18, 0] as const, s: [1, 1, D] })
    }
    for (const z of [-0.2, 0.2]) ladder.push([v(-0.85, 0.5, z), v(-0.85, 6.9, z)])
    for (let y = 0.7; y < 6.9; y += 0.3) ladder.push([v(-0.85, y, -0.2), v(-0.85, y, 0.2)])
    return { stand, ledger, diag, rails, ladder, nodes, clamps, planks, toes }
  }, [hx, hz])
  const ties: Seg[] = [[v(hx, 4, -hz), v(hx + 1.6, 4, -hz)], [v(hx, 4, hz), v(hx + 1.6, 4, hz)], [v(hx, 6, -hz), v(hx + 1.6, 6, -hz)], [v(hx, 6, hz), v(hx + 1.6, 6, hz)]]
  return (
    <group>
      <Part d={[0, -1.2, 0]}>
        {[-hx, hx].flatMap((x) => [-hz, hz].map((z) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <B p={[0, 0.02, 0]} s={[0.6, 0.04, 0.3]} c="#9b7b4f" m={0} r={0.95} />
            <B p={[0, 0.06, 0]} s={[0.16, 0.03, 0.16]} c="#59636d" />
            <C p={[0, 0.2, 0]} r={0.017} h={0.3} c="#7d8791" seg={8} />
            <C p={[0, 0.27, 0]} r={0.045} h={0.045} c="#c8102e" m={0.3} seg={6} />
            <C p={[0, 0.34, 0]} r={0.032} h={0.12} c={ZINC} seg={10} />
          </group>
        )))}
        <Tag n={1} at={[0, 0.3, hz + 0.5]}>Solera de madera y gato regulable</Tag>
      </Part>

      <Part d={[0, 0, 0]}>
        <Beams segs={g.stand} radius={0.024} color={ZINC} />
        <Scatter items={g.nodes}>
          <cylinderGeometry args={[0.052, 0.052, 0.025, 10]} />
          <meshStandardMaterial color="#8d969c" metalness={0.8} roughness={0.35} />
        </Scatter>
        <Tag n={2} at={[-hx - 0.3, 3.5, -hz]}>Pie derecho con nodos de rosetón</Tag>
      </Part>

      <Part d={[0, 0, 2.6]}>
        <Beams segs={g.ledger} radius={0.024} color={ZINC} />
        <Beams segs={g.diag} radius={0.022} color="#aab4ba" />
        <Scatter items={g.clamps}>
          <boxGeometry args={[0.09, 0.09, 0.09]} />
          <meshStandardMaterial color="#59636d" metalness={0.7} roughness={0.4} />
        </Scatter>
        <Tag n={3} at={[0, 3, hz + 0.1]}>Largueros y diagonales con acoples</Tag>
      </Part>

      <Part d={[0, 2.6, 0]}>
        <Scatter items={g.planks}>
          <boxGeometry args={[0.48, 0.05, D - 0.04]} />
          <meshStandardMaterial metalness={0.6} roughness={0.5} />
        </Scatter>
        <Scatter items={g.toes}>
          <boxGeometry args={[1, 0.15, 0.04]} />
          <meshStandardMaterial color={PAINT} metalness={0.3} roughness={0.6} />
        </Scatter>
        {[2, 4, 6].map((y) => <B key={y} p={[-hx + 0.75, y + 0.07, 0]} s={[0.46, 0.03, 0.6]} c="#2b333b" />)}
        <Tag n={4} at={[0.5, 6.3, 0]}>Plataforma de acero con trampilla y rodapié</Tag>
      </Part>

      <Part d={[0, 5, 0]}>
        <Beams segs={g.rails} radius={0.02} color="#e9eef2" />
        <Tag n={5} at={[hx, 7.6, hz]}>Barandas doble: pasamanos y barra media</Tag>
      </Part>

      <Part d={[-3.2, 0, 0]}>
        <Beams segs={g.ladder} radius={0.022} color="#cfd5da" />
        <Tag n={6} at={[-0.85, 7.2, 0]}>Escalera con paso por la trampilla</Tag>
      </Part>

      <Part d={[3.2, 0, 0]}>
        <B p={[hx + 1.8, 3.5, 0]} s={[0.4, 7, 3.4]} c="#b9b5ac" m={0} r={0.95} />
        <Beams segs={ties} radius={0.024} color={ZINC} />
        {[4, 6].flatMap((y) => [-hz, hz].map((z) => <B key={`${y}${z}`} p={[hx + 1.6, y, z]} s={[0.12, 0.16, 0.16]} c="#59636d" />))}
        <Tag n={7} at={[hx + 1.8, 7.5, 0]}>Amarre a la estructura con anclaje</Tag>
      </Part>
    </group>
  )
}

// Provisional prop: an H-section column on its base plate, two telescopic raking props with pinned heads, a wind cable to a ballast block,
// a cross brace with tensioners and a plumb check.
export function Puntal(): ReactNode {
  const xr = useXray()
  const props: [V3, V3][] = [[[0.15, 3.6, 0.2], [3.0, 0.1, 2.8]], [[-0.15, 3.6, 0.2], [-3.0, 0.1, 2.8]], [[0, 3.6, -0.2], [0, 0.1, -3.6]]]
  const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
  const strut = (a: V3, b: V3, key: string) => {
    const d = v(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const len = d.length()
    const mid = lerp(a, b, 0.5)
    const q = new Quaternion().setFromUnitVectors(v(0, 1, 0), d.clone().normalize())
    return (
      <group key={key} position={mid} quaternion={q}>
        <C p={[0, -len * 0.18, 0]} r={0.07} h={len * 0.64} c={PAINT} m={0.4} seg={14} />
        <C p={[0, len * 0.28, 0]} r={0.05} h={len * 0.46} c={ZINC} m={0.8} seg={12} />
        {[0, 1, 2, 3].map((i) => <C key={i} p={[0, len * 0.06 + i * 0.1, 0]} r={0.075} h={0.04} c="#2b333b" seg={12} />)}
        <C p={[0, len * 0.01, 0]} r={0.082} h={0.12} c="#59636d" m={0.7} seg={12} />
        <Tor p={[0, len * 0.01, 0]} R={0.11} r={0.012} rot={[X, 0, 0]} c="#c8102e" m={0.3} />
        <B p={[0, len / 2 + 0.03, 0]} s={[0.22, 0.06, 0.22]} c="#59636d" />
        <B p={[0, -len / 2 - 0.03, 0]} s={[0.4, 0.06, 0.4]} c="#59636d" />
      </group>
    )
  }
  return (
    <group>
      <B p={[0, -0.02, 0]} s={[9, 0.04, 9]} c="#7b7365" m={0} r={1} o={xr ? 0.4 : undefined} />
      <Part d={[0, 0, 0]}>
        <B p={[0, 0.16, 0]} s={[1.1, 0.14, 1.1]} c="#59636d" m={0.6} />
        <Bolts p={[0, 0.25, 0]} r={0.42} n={4} axis="y" s={0.12} c="#c8d0d6" />
        <B p={[0, 2.7, 0]} s={[0.1, 5.1, 0.34]} c="#cdd4da" m={0.7} />
        {[-0.14, 0.14].map((x) => <B key={x} p={[x * 1.4, 2.7, 0]} s={[0.05, 5.1, 0.34]} c="#cdd4da" m={0.7} />)}
        <B p={[0, 5.3, 0]} s={[0.4, 0.06, 0.4]} c="#59636d" />
        <Tag n={1} at={[0, 5.9, 0]}>Columna H sobre placa base</Tag>
      </Part>

      <Part d={[0, 0, 1.8]}>
        {props.map(([a, b], i) => strut(a, b, `s${i}`))}
        {[[3.0, 2.8], [-3.0, 2.8], [0, -3.6]].map(([x, z]) => <B key={`${x}${z}`} p={[x, 0.08, z]} s={[0.5, 0.06, 0.5]} c="#59636d" />)}
        <Tag n={2} at={[3, 1.5, 2.8]}>Puntal telescópico con pasador y tuerca</Tag>
      </Part>

      <Part d={[-1.6, 0.6, -1.6]}>
        <Beams segs={[[v(0, 4.9, 0), v(-4.3, 0.55, -3.5)]]} radius={0.012} color="#222" />
        <C p={[-2.2, 2.7, -1.8]} r={0.045} h={0.45} rot={[0.9, 0, 0.75]} c="#c8102e" m={0.3} seg={10} />
        {[0, 1].map((i) => <C key={i} p={[-2.2 + (i ? 0.17 : -0.17), 2.7 + (i ? -0.14 : 0.14), -1.8]} r={0.03} h={0.1} c="#aeb8c2" seg={8} />)}
        <B p={[-4.4, 0.35, -3.6]} s={[1.2, 0.7, 1.2]} c="#b9b5ac" m={0} r={0.95} />
        <Tor p={[-4.3, 0.75, -3.5]} R={0.1} r={0.02} rot={[X, 0, 0]} c="#59636d" />
        <Tag n={3} at={[-4.4, 1.3, -3.6]}>Cable de viento, tensor y bloque de lastre</Tag>
      </Part>

      <Part d={[0, 0.8, 0]}>
        <Beams segs={[[v(-1.5, 0.5, 1.9), v(1.5, 2.6, 1.9)], [v(1.5, 0.5, 1.9), v(-1.5, 2.6, 1.9)]]} radius={0.028} color="#aab4ba" />
        {[-1.5, 1.5].map((x) => <B key={x} p={[x, 1.5, 1.9]} s={[0.14, 2.3, 0.1]} c="#cdd4da" m={0.7} />)}
        <C p={[0, 1.55, 1.9]} r={0.05} h={0.3} rot={[0, 0, X]} c="#c8102e" m={0.3} seg={10} />
        <Tag n={4} at={[0, 2.8, 1.9]}>Arriostre cruzado con tensor</Tag>
      </Part>

      <Part d={[0, 1.4, 0]}>
        {[1.2, 3.2].map((y) => (
          <group key={y}>
            <B p={[0.28, y, 0]} s={[0.05, 0.4, 0.5]} c="#59636d" />
            <B p={[0.34, y, 0]} s={[0.02, 0.3, 0.4]} c="#2b333b" />
            <Bolts p={[0.31, y, 0]} r={0.14} n={4} axis="x" s={0.05} c="#c8d0d6" />
          </group>
        ))}
        <C p={[-0.4, 4.7, 0.25]} r={0.015} h={0.5} c="#222" seg={6} />
        <C p={[-0.4, 4.4, 0.25]} r={0.06} h={0.12} c="#c8102e" m={0.4} seg={10} />
        <B p={[-0.4, 4.1, 0.25]} s={[0.02, 0.02, 0.02]} c="#222" />
        <Tag n={5} at={[0.5, 2.2, 0]}>Placas de unión atornilladas y plomada</Tag>
      </Part>
    </group>
  )
}

// Foundation pad: lean-concrete bed, concrete pad with rebar cage, anchor bolts with double nuts, grout, stiffened base plate and a column stub.
export function Dado(): ReactNode {
  const rebar = useMemo(() => {
    const t: Seg[] = []
    for (let i = -5; i <= 5; i++) {
      t.push([v(-1.15, 0.12, i * 0.22), v(1.15, 0.12, i * 0.22)], [v(i * 0.22, 0.2, -1.15), v(i * 0.22, 0.2, 1.15)])
      t.push([v(-1.15, 0.62, i * 0.22), v(1.15, 0.62, i * 0.22)], [v(i * 0.22, 0.7, -1.15), v(i * 0.22, 0.7, 1.15)])
    }
    for (const x of [-1.15, 1.15]) for (const z of [-1.15, 1.15]) t.push([v(x, 0.12, z), v(x, 0.7, z)])
    return t
  }, [])
  const hole = 0.42
  return (
    <group>
      <Part d={[0, -0.7, 0]}>
        <B p={[0, -0.06, 0]} s={[3.4, 0.08, 3.4]} c="#9aa0a3" m={0} r={1} />
        <B p={[0, -0.3, 0]} s={[4.4, 0.4, 4.4]} c="#7a6f5c" m={0} r={1} o={0.5} />
        <Tag n={1} at={[0, -0.4, 2.4]}>Terreno compactado y concreto de limpieza</Tag>
      </Part>

      <Part d={[0, 0, 0]}>
        <B p={[0, 0.4, 0]} s={[2.6, 0.7, 2.6]} c="#aeaca4" m={0} r={0.95} o={0.42} />
        <Beams segs={rebar} radius={0.014} color="#8a5a3a" />
        <Tag n={2} at={[-1.4, 0.45, 1.4]}>Dado de concreto con acero de refuerzo</Tag>
      </Part>

      <Part d={[0, 0.9, 0]}>
        {[-hole, hole].flatMap((x) => [-hole, hole].map((z) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <C p={[0, 0.78, 0]} r={0.022} h={1.15} c="#8d969c" m={0.8} seg={10} />
            <C p={[0, 0.5, 0]} r={0.05} h={0.04} c="#59636d" seg={8} />
            <C p={[0, 1.31, 0]} r={0.04} h={0.035} c="#aeb8c2" m={0.8} seg={6} />
            <C p={[0, 1.37, 0]} r={0.04} h={0.035} c="#aeb8c2" m={0.8} seg={6} />
            <C p={[0, 0.78, 0]} r={0.042} h={0.035} c="#aeb8c2" m={0.8} seg={6} />
            <C p={[0, 0.74, 0]} r={0.042} h={0.035} c="#aeb8c2" m={0.8} seg={6} />
          </group>
        )))}
        <Tag n={3} at={[hole + 0.2, 1.5, hole]}>Pernos de anclaje con doble tuerca</Tag>
      </Part>

      <Part d={[0, 0.4, 0]}>
        <B p={[0, 0.79, 0]} s={[1.3, 0.05, 1.3]} c="#c9c6bd" m={0} r={0.9} />
        <Tag n={4} at={[0.9, 0.8, 0.9]}>Mortero de nivelación sin retracción</Tag>
      </Part>

      <Part d={[0, 1.5, 0]}>
        <B p={[0, 1.11, 0]} s={[1.2, 0.05, 1.2]} c="#59636d" m={0.6} />
        {[-hole, hole].flatMap((x) => [-hole, hole].map((z) => <C key={`h${x}${z}`} p={[x, 1.11, z]} r={0.05} h={0.06} c="#2b333b" seg={8} />))}
        {[-0.3, 0.3].map((z) => <B key={z} p={[0, 1.27, z]} s={[0.42, 0.28, 0.04]} c="#59636d" m={0.6} />)}
        {[-0.2, 0.2].map((x) => <B key={x} p={[x * 1.9, 1.27, 0]} s={[0.04, 0.28, 0.42]} c="#59636d" m={0.6} />)}
        <Tag n={5} at={[-0.9, 1.15, -0.9]}>Placa base con rigidizadores</Tag>
      </Part>

      <Part d={[0, 2.4, 0]}>
        <B p={[0, 2.5, 0]} s={[0.1, 2.5, 0.34]} c="#cdd4da" m={0.7} />
        {[-0.14, 0.14].map((x) => <B key={x} p={[x * 1.4, 2.5, 0]} s={[0.05, 2.5, 0.34]} c="#cdd4da" m={0.7} />)}
        <B p={[0, 3.78, 0]} s={[0.4, 0.06, 0.4]} c="#59636d" />
        <Tag n={6} at={[0, 4.1, 0]}>Columna del marco</Tag>
      </Part>
    </group>
  )
}

// Hydraulic cylinder of a roof panel: welded barrel, chrome rod with a bellows, clevis eyes with pins, a pilot check valve block, hoses,
// the panel hinge on the edge beam, and the power unit.
export function Cilindro(): ReactNode {
  const hoses: Seg[] = [[v(-1.55, 1.7, 0.2), v(-1.9, 1.3, 0.7)], [v(-1.9, 1.3, 0.7), v(-1.8, 0.6, 1.3)], [v(-0.7, 1.7, 0.2), v(-1.0, 1.3, 0.8)], [v(-1.0, 1.3, 0.8), v(-1.1, 0.6, 1.3)]]
  const ribs = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ p: [0.1 + i * 0.12, 1.4, 0] as const })), [])
  return (
    <group rotation={[0, 0, 0.3]} position={[0, 0.8, 0]}>
      <Part d={[-1.3, 0, 0]}>
        <B p={[-2.2, 1.4, 0]} s={[0.3, 0.55, 0.6]} c="#c8102e" m={0.4} />
        <C p={[-2.2, 1.4, 0]} r={0.085} h={0.8} rot={[X, 0, 0]} c="#e9eef2" m={1} rg={0.15} seg={16} />
        <C p={[-2.2, 1.4, 0.43]} r={0.13} h={0.04} rot={[X, 0, 0]} c="#59636d" seg={14} />
        <C p={[-2.2, 1.4, -0.43]} r={0.13} h={0.04} rot={[X, 0, 0]} c="#59636d" seg={14} />
        <C p={[-2.2, 1.65, 0]} r={0.015} h={0.08} c="#d4a82c" seg={6} />
        <B p={[-2.65, 1.4, 0]} s={[0.5, 0.9, 0.12]} c="#59636d" m={0.6} />
        <Tag n={1} at={[-2.2, 0.7, 0]}>Bisagra del panel: pasador, bujes y engrasador</Tag>
      </Part>

      <Part d={[0, 0, 0]}>
        <C p={[-0.2, 1.4, 0]} r={0.17} h={2.5} rot={[0, 0, X]} c="#2f3a45" m={0.7} rg={0.35} seg={28} />
        {[-1.4, 1.0].map((x) => <Tor key={x} p={[x, 1.4, 0]} R={0.175} r={0.018} rot={[0, X, 0]} c="#59636d" m={0.7} />)}
        <C p={[-1.5, 1.4, 0]} r={0.2} h={0.12} rot={[0, 0, X]} c="#59636d" m={0.7} seg={24} />
        <C p={[1.08, 1.4, 0]} r={0.2} h={0.14} rot={[0, 0, X]} c="#59636d" m={0.7} seg={24} />
        <Bolts p={[1.16, 1.4, 0]} r={0.15} n={8} axis="x" s={0.04} c="#c8d0d6" />
        {[-0.7, 0.55].map((x) => <B key={x} p={[x, 1.4, 0.28]} s={[0.2, 0.1, 0.3]} c="#59636d" m={0.6} />)}
        <Tag n={2} at={[-0.2, 2.1, 0]}>Camisa con tapas soldadas y bridas</Tag>
      </Part>

      <Part d={[1.2, 0, 0]}>
        <C p={[1.5, 1.4, 0]} r={0.07} h={1.8} rot={[0, 0, X]} c="#e9eef2" m={1} rg={0.1} seg={20} />
        <C p={[1.35, 1.4, 0]} r={0.11} h={0.7} rot={[0, 0, X]} c="#1b1d20" m={0.1} rg={0.9} seg={16} />
        {ribs.slice(0, 5).map((_, i) => <Tor key={i} p={[1.1 + i * 0.12, 1.4, 0]} R={0.11} r={0.012} rot={[0, X, 0]} c="#2b2d30" m={0.1} />)}
        <Tag n={3} at={[1.5, 2.0, 0]}>Vástago cromado con fuelle</Tag>
      </Part>

      <Part d={[2.2, 0, 0]}>
        <B p={[2.5, 1.4, 0]} s={[0.3, 0.5, 0.55]} c="#c8102e" m={0.4} />
        <C p={[2.5, 1.4, 0]} r={0.085} h={0.75} rot={[X, 0, 0]} c="#e9eef2" m={1} rg={0.15} seg={16} />
        <mesh position={[2.5, 1.4, 0]}>
          <sphereGeometry args={[0.1, 14, 10]} />
          <meshStandardMaterial color="#aeb8c2" metalness={0.9} roughness={0.2} />
        </mesh>
        <C p={[2.5, 1.4, 0.4]} r={0.12} h={0.04} rot={[X, 0, 0]} c="#59636d" seg={14} />
        <Tag n={4} at={[2.5, 0.7, 0]}>Horquilla con rótula al brazo</Tag>
      </Part>

      <Part d={[-0.4, 0.6, 1.8]}>
        <B p={[-1.45, 1.78, 0.18]} s={[0.4, 0.2, 0.2]} c="#e2b007" m={0.4} />
        <B p={[-0.75, 1.78, 0.18]} s={[0.4, 0.2, 0.2]} c="#e2b007" m={0.4} />
        <C p={[-1.1, 1.95, 0.18]} r={0.045} h={0.12} c="#aeb8c2" seg={10} />
        <Beams segs={hoses} radius={0.035} color="#1b1d20" matte />
        {[[-1.55, 1.7, 0.2], [-0.7, 1.7, 0.2], [-1.8, 0.6, 1.3], [-1.1, 0.6, 1.3]].map((p, i) => <C key={i} p={p as V3} r={0.05} h={0.1} c="#c9773a" m={0.8} seg={8} />)}
        <Tag n={5} at={[-1.1, 2.3, 0.2]}>Válvula de retención y mangueras</Tag>
      </Part>

      <Part d={[-0.6, -0.4, 2.8]}>
        <B p={[-1.5, 0.3, 1.5]} s={[1.8, 0.1, 1.0]} c="#2b333b" m={0.4} />
        <B p={[-1.9, 0.62, 1.5]} s={[0.6, 0.5, 0.8]} c="#e2b007" m={0.3} />
        <C p={[-1.3, 0.6, 1.5]} r={0.16} h={0.5} c="#10295c" m={0.4} seg={16} />
        <C p={[-0.95, 0.5, 1.5]} r={0.1} h={0.3} c="#aeb8c2" m={0.7} seg={12} />
        <B p={[-1.6, 0.9, 1.5]} s={[0.4, 0.04, 0.4]} c="#c8102e" />
        <C p={[-1.9, 1.0, 1.2]} r={0.05} h={0.04} rot={[X, 0, 0]} c="#e9eef2" seg={16} />
        <Tag n={6} at={[-1.5, 1.4, 1.5]}>Central hidráulica: motor, depósito y filtro</Tag>
      </Part>
    </group>
  )
}

// Retractable access tower: tracked base with four outriggers, hydraulic power pack and control cabinet, a six-section telescopic mast with guide rollers
// and lock pins, a gated platform, a wind sensor with beacon, and a clamp that ties the mast to the steel frame. The mast extends and retracts on a loop.
export function Retractil(): ReactNode {
  const N = 6
  const tubes = useRef<(Mesh | null)[]>([])
  const heads = useRef<(Group | null)[]>([])
  const deck = useRef<Group>(null)
  const clamp = useRef<Group>(null)
  const cups = useRef<Group>(null)
  useFrame(({ clock }) => {
    const H = 4 + 24 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 0.55))
    const sh = H / N
    tubes.current.forEach((m, i) => {
      if (!m) return
      m.position.y = (i + 0.5) * sh + 1.2
      m.scale.y = sh + 0.5
    })
    heads.current.forEach((g, i) => g && (g.position.y = (i + 1) * sh + 1.2 + 0.25))
    if (deck.current) deck.current.position.y = H + 1.2
    if (clamp.current) clamp.current.position.y = H - 0.4
    if (cups.current) cups.current.rotation.y = clock.elapsedTime * 3
  })
  const shoes = useMemo<Item[]>(() => Array.from({ length: 2 * 14 }, (_, i) => ({ p: [i < 14 ? -1.9 : 1.9, i < 14 ? 0.03 : 0.03, -2.4 + (i % 14) * 0.37] as const })), [])
  const rails: Seg[] = useMemo(() => {
    const t: Seg[] = []
    const x = 2
    const z = 1.5
    for (const [a, b] of [[-x, -z], [x, -z], [-x, z], [x, z]]) t.push([v(a, 0, b), v(a, 1.1, b)])
    for (const y of [0.55, 1.1]) t.push([v(-x, y, z), v(x, y, z)], [v(-x, y, -z), v(x, y, -z)], [v(-x, y, -z), v(-x, y, z)], [v(x, y, -z), v(x, y, z)])
    return t
  }, [])
  return (
    <group>
      <B p={[0, 16.4, -3.4]} s={[0.12, 32, 0.34]} c="#cdd4da" m={0.7} />
      {[-0.14, 0.14].map((x) => <B key={x} p={[x * 1.4, 16.4, -3.4]} s={[0.05, 32, 0.34]} c="#cdd4da" m={0.7} />)}
      <B p={[0, 0.6, -3.4]} s={[1.2, 0.2, 1.2]} c="#59636d" />

      <Part d={[0, -5, 0]}>
        {[-1.9, 1.9].map((x) => (
          <group key={x}>
            <B p={[x, 0.45, 0]} s={[1.2, 0.8, 5.6]} c="#2b2d30" m={0.2} r={0.9} />
            {[-2.8, 2.8].map((z) => <C key={z} p={[x, 0.45, z]} r={0.45} h={1.3} rot={[0, 0, X]} c="#3a3d41" m={0.5} seg={20} />)}
            {[-1.6, 0, 1.6].map((z) => <C key={z} p={[x, 0.3, z]} r={0.28} h={1.2} rot={[0, 0, X]} c="#4a5057" m={0.5} seg={12} />)}
          </group>
        ))}
        <Scatter items={shoes}>
          <boxGeometry args={[1.3, 0.06, 0.3]} />
          <meshStandardMaterial color="#3a3d41" metalness={0.5} roughness={0.7} />
        </Scatter>
        <B p={[0, 0.95, 0]} s={[3.6, 0.5, 5]} c="#c8102e" m={0.3} />
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
          <group key={`${sx}${sz}`}>
            <B p={[sx * 2.4, 0.75, sz * 1.8]} s={[1.6, 0.18, 0.18]} c="#7d8791" m={0.6} />
            <C p={[sx * 3.15, 0.5, sz * 1.8]} r={0.09} h={0.9} c="#e9eef2" m={1} seg={12} />
            <C p={[sx * 3.15, 0.95, sz * 1.8]} r={0.14} h={0.35} c="#2f3a45" m={0.6} seg={12} />
            <B p={[sx * 3.15, 0.04, sz * 1.8]} s={[0.7, 0.08, 0.7]} c="#59636d" />
          </group>
        ))}
        <Tag n={1} at={[3.2, 0.4, 0]}>Base con orugas y cuatro estabilizadores</Tag>
      </Part>

      <Part d={[0, 4, 14]}>
        <B p={[-1.1, 1.7, 1.2]} s={[1.0, 0.9, 1.6]} c="#e2b007" m={0.3} />
        <C p={[-0.4, 1.55, 1.5]} r={0.22} h={0.6} c="#10295c" m={0.4} seg={16} />
        <B p={[0.9, 1.75, 1.7]} s={[0.9, 1.0, 0.4]} c="#e9eef2" m={0.3} />
        <B p={[0.9, 1.9, 1.92]} s={[0.5, 0.3, 0.03]} c="#0e8fe6" m={0} e="#0a5a9a" />
        <C p={[0.9, 1.45, 1.92]} r={0.04} h={0.05} rot={[X, 0, 0]} c="#c8102e" m={0.3} seg={10} />
        <Beams segs={[[v(-0.2, 1.8, 0.4), v(-1.2, 1.4, -1.0)], [v(0, 2.0, -1.4), v(0, 2.6, -2.2)]]} radius={0.035} color="#1b1d20" matte />
        <Tag n={2} at={[0, 2.8, 1.9]}>Central hidráulica y armario de control</Tag>
      </Part>

      <Part d={[11, 0, 0]}>
        {Array.from({ length: N }, (_, i) => (
          <mesh key={i} ref={(m) => { tubes.current[i] = m }} castShadow>
            <boxGeometry args={[1.5 - i * 0.18, 1, 1.5 - i * 0.18]} />
            <meshStandardMaterial color={i % 2 ? '#aab4c4' : '#c9d1dc'} metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        {Array.from({ length: N }, (_, i) => (
          <group key={i} ref={(g) => { heads.current[i] = g }}>
            <B p={[0, 0, 0]} s={[1.58 - i * 0.18, 0.1, 1.58 - i * 0.18]} c="#59636d" m={0.7} />
            {[-1, 1].map((k) => <C key={k} p={[k * (0.74 - i * 0.09), -0.1, 0]} r={0.05} h={0.14} rot={[X, 0, 0]} c="#2b333b" seg={8} />)}
            <C p={[0, -0.12, 0.74 - i * 0.09]} r={0.03} h={0.3} rot={[0, 0, X]} c="#c8102e" m={0.4} seg={8} />
          </group>
        ))}
        <Tag n={3} at={[0, 31, 0]}>Mástil telescópico: 6 tramos con rodillos y pasadores</Tag>
      </Part>

      <Part d={[-12, 0, 0]}>
        <group ref={deck}>
          <B p={[0, 0, 0]} s={[4, 0.12, 3]} c="#c8102e" m={0.3} />
          <B p={[0, 0.07, 0]} s={[3.8, 0.03, 2.8]} c="#2b333b" m={0.5} r={0.6} />
          {[-1.5, 1.5].map((z) => <B key={z} p={[0, 0.17, z]} s={[4, 0.15, 0.04]} c="#e2b007" />)}
          {[-2, 2].map((x) => <B key={x} p={[x, 0.17, 0]} s={[0.04, 0.15, 3]} c="#e2b007" />)}
          <Beams segs={rails} radius={0.02} color="#e9eef2" />
          <B p={[0, 0.55, 1.5]} s={[1.1, 0.9, 0.05]} c="#c8102e" m={0.3} o={0.6} />
          <B p={[1.6, 0.9, -1.2]} s={[0.5, 0.35, 0.3]} c="#10295c" m={0.3} />
          <C p={[1.6, 1.2, -1.2]} r={0.015} h={0.2} c="#aeb8c2" seg={6} />
          {[-1.6, 1.6].map((x) => <B key={x} p={[x, -0.3, 1.2]} s={[0.4, 0.14, 0.2]} c="#fff4d0" m={0} e="#fff4d0" />)}
          <Tag n={4} at={[0, 1.7, 1.6]}>Plataforma con baranda, portón y rodapié</Tag>
        </group>
      </Part>

      <Part d={[0, 9, 0]}>
        <group ref={clamp}>
          <B p={[0, 0.9, 0]} s={[0.1, 1.8, 0.1]} c="#aeb8c2" m={0.7} />
          <group ref={cups}>
            {[0, 1, 2].map((i) => (
              <group key={i} rotation={[0, (i / 3) * Math.PI * 2, 0]}>
                <B p={[0.28, 1.85, 0]} s={[0.56, 0.03, 0.03]} c="#aeb8c2" />
                <mesh position={[0.58, 1.85, 0]}><sphereGeometry args={[0.1, 10, 8, 0, Math.PI]} /><meshStandardMaterial color="#e9eef2" side={2} /></mesh>
              </group>
            ))}
          </group>
          <C p={[0, 1.95, 0]} r={0.09} h={0.16} c="#c8102e" m={0.1} seg={10} />
          <mesh position={[0, 2.08, 0]}><sphereGeometry args={[0.09, 10, 8]} /><meshStandardMaterial color="#ff2a1a" emissive="#ff2a1a" emissiveIntensity={1.4} /></mesh>
        </group>
        <Tag n={5} at={[0, 31.5, 0.6]}>Anemómetro y baliza: alarma de viento</Tag>
      </Part>

      <Part d={[0, 0, -12]}>
        <B p={[0, 14, -2.4]} s={[0.1, 0.1, 1.9]} c="#e2b007" m={0.5} />
        <B p={[0, 14, -3.4]} s={[0.55, 0.5, 0.55]} c="#59636d" m={0.7} />
        {[-0.35, 0.35].map((x) => <B key={x} p={[x, 14, -3.7]} s={[0.1, 0.45, 0.35]} c="#aeb8c2" m={0.8} />)}
        <C p={[0, 14, -3.1]} r={0.06} h={0.6} rot={[0, 0, X]} c="#2f3a45" m={0.7} seg={10} />
        <Bolts p={[0, 14, -3.7]} r={0.18} n={4} axis="z" s={0.05} c="#c8d0d6" />
        <Tag n={6} at={[0, 15.2, -3.4]}>Amarre al marco con mordazas hidráulicas</Tag>
      </Part>
    </group>
  )
}
