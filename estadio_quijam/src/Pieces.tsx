import { Component, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Html } from '@react-three/drei'
import type { Group, Mesh } from 'three'
import type { Seg } from './parts'
import { B, C, Ctx, Part, Rods, Tag, X, v } from './pieceKit'
import { PIECES } from './pieces'
import { Uma, Difusor, Boquilla, Hvls, Chiller, Tanque, Fancoil } from './PiecesCooling'
import { Arco, Cesped } from './PiecesPitch'
import { Grua, Modulo } from './PiecesAssembly'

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
      <Tag n={1} at={[0, 7.5, 0]}>Plataforma con baranda y rodapié</Tag>
      <Tag n={2} at={[-W / 2 - 0.1, 3, D / 2 + 0.7]}>Escalera interior</Tag>
      <Tag n={3} at={[0, 1.0, D / 2 + 0.6]}>Diagonales y base regulable</Tag>
      <Tag n={4} at={[W / 2 + 1.8, 7.6, 0]}>Amarre a la estructura</Tag>
    </group>
  )
}

// The retractable access tower: telescopic mast with a platform that extends and retracts instead of being taken apart.
function Retractil(): ReactNode {
  const N = 6
  const sec = useRef<(Mesh | null)[]>([])
  const deck = useRef<Group>(null)
  const tie = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const H = 4 + 24 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 0.55))
    const sh = H / N
    sec.current.forEach((m, i) => {
      if (!m) return
      m.position.y = (i + 0.5) * sh + 1
      m.scale.y = sh + 0.5
    })
    if (deck.current) deck.current.position.y = H + 1
    if (tie.current) tie.current.position.y = H - 0.2
  })
  return (
    <group>
      <B p={[0, 0.6, -3.4]} s={[1.2, 0.2, 1.2]} c="#59636d" />
      <B p={[0, 16, -3.4]} s={[0.35, 32, 0.35]} c="#cdd4da" />
      <B p={[-1.4, 0.5, 0]} s={[1.2, 1, 4.6]} c="#2b2d30" m={0.2} r={0.9} />
      <B p={[1.4, 0.5, 0]} s={[1.2, 1, 4.6]} c="#2b2d30" m={0.2} r={0.9} />
      <B p={[0, 0.8, 0]} s={[3.4, 0.5, 3.4]} c="#c8102e" m={0.3} />
      {[[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]].map(([x, z]) => (
        <group key={`${x}${z}`}>
          <B p={[x * 0.75, 0.4, z * 0.75]} s={[0.12, 0.12, 1.4]} c="#7d8791" rot={[0, Math.atan2(x, z), 0]} />
          <B p={[x, 0.08, z]} s={[0.7, 0.16, 0.7]} c="#59636d" />
        </group>
      ))}
      {Array.from({ length: N }, (_, i) => (
        <mesh key={i} ref={(m) => { sec.current[i] = m }} castShadow>
          <boxGeometry args={[1.5 - i * 0.18, 1, 1.5 - i * 0.18]} />
          <meshStandardMaterial color={i % 2 ? '#aab4c4' : '#c9d1dc'} metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
      <mesh ref={tie} position={[0, 10, -1.6]}>
        <boxGeometry args={[0.14, 0.14, 3.6]} />
        <meshStandardMaterial color="#e2b007" metalness={0.5} roughness={0.4} />
      </mesh>
      <group ref={deck}>
        <B p={[0, 0, 0]} s={[4, 0.12, 3]} c="#c8102e" m={0.3} />
        {[[0, 1.5, 4, 0.05], [0, -1.5, 4, 0.05]].map(([x, z, w]) => <B key={z} p={[x, 0.55, z]} s={[w, 0.06, 0.06]} c="#e9eef2" />)}
        {[[0, 1.5], [0, -1.5]].map(([x, z]) => <B key={`m${z}`} p={[x, 1.05, z]} s={[4, 0.06, 0.06]} c="#e9eef2" />)}
        {[-2, 2].flatMap((x) => [1.5, -1.5].map((z) => <B key={`p${x}${z}`} p={[x, 0.55, z]} s={[0.06, 1.1, 0.06]} c="#e9eef2" />))}
        {[-2, 2].map((x) => <B key={`s${x}`} p={[x, 0.55, 0]} s={[0.06, 0.06, 3]} c="#e9eef2" />)}
        {[-2, 2].map((x) => <B key={`t${x}`} p={[x, 1.05, 0]} s={[0.06, 0.06, 3]} c="#e9eef2" />)}
      </group>
      <Tag n={1} at={[0, 31, 0]}>Mástil telescópico de 6 tramos</Tag>
      <Tag n={2} at={[2.6, 4, 0]}>Plataforma con baranda (sube y baja)</Tag>
      <Tag n={3} at={[0, -1, 3.2]}>Base con orugas y estabilizadores</Tag>
      <Tag n={4} at={[0, 16, -4.6]}>Amarre al marco de acero</Tag>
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
      <Tag n={1} at={[0, 5.8, 0]}>Columna del marco</Tag>
      <Tag n={2} at={[3, 1.2, 2.8]}>Puntales inclinados</Tag>
      <Tag n={3} at={[-4.3, 1.1, -3.4]}>Cable de viento con tensor</Tag>
      <Tag n={4} at={[0, 1.7, 3.0]}>Arriostre cruzado</Tag>
    </group>
  )
}

function Dado(): ReactNode {
  return (
    <group>
      <B p={[0, -0.02, 0]} s={[6, 0.04, 6]} c="#8a7a62" m={0} r={1} o={0.35} />
      <B p={[0, 0.1, 0]} s={[2.6, 0.9, 2.6]} c="#a9a79f" m={0} r={0.95} />
      <Part d={[0, 1.4, 0]}>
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
      </Part>
      <Tag n={1} at={[0, 0.2, 1.7]}>Dado de concreto</Tag>
      <Tag n={2} at={[0.9, 1.2, 0.9]}>Pernos de anclaje</Tag>
      <Tag n={3} at={[0, 2.8, 0]}>Columna del marco</Tag>
      <Tag n={4} at={[0, 0.65, -1.5]}>Placa base</Tag>
    </group>
  )
}

function Cilindro(): ReactNode {
  return (
    <group rotation={[0, 0, 0.35]} position={[0, 0.8, 0]}>
      <C p={[-0.8, 1.4, 0]} r={0.16} h={2.3} rot={[0, 0, X]} c="#2f3a45" m={0.7} rg={0.35} />
      <Tag n={1} at={[-0.8, 2.3, 0]}>Cuerpo del cilindro</Tag>
      <Part d={[1.3, 0, 0]}>
        <C p={[0.9, 1.4, 0]} r={0.07} h={2.0} rot={[0, 0, X]} c="#e9eef2" m={1} rg={0.12} />
        <Tag n={2} at={[1.0, 2.3, 0]}>Vástago cromado</Tag>
      </Part>
      <Part d={[-1.1, 0, 0]}>
        <B p={[-2.0, 1.4, 0]} s={[0.25, 0.4, 0.5]} c="#c8102e" m={0.4} />
        <C p={[-2.0, 1.4, 0]} r={0.08} h={0.7} rot={[X, 0, 0]} c="#e9eef2" m={1} />
        <Tag n={3} at={[-2.0, 0.6, 0]}>Unión al brazo</Tag>
      </Part>
      <Part d={[1.8, 0, 0]}>
        <B p={[2.0, 1.4, 0]} s={[0.25, 0.4, 0.5]} c="#c8102e" m={0.4} />
        <C p={[2.0, 1.4, 0]} r={0.08} h={0.7} rot={[X, 0, 0]} c="#e9eef2" m={1} />
        <Tag n={4} at={[2.0, 0.6, 0]}>Unión al panel</Tag>
      </Part>
      <Part d={[0, -0.4, 1.5]}>
        <Rods segs={[[v(-1.4, 1.6, 0.18), v(-1.9, 0.8, 1.3)], [v(-0.4, 1.6, 0.18), v(-1.0, 0.6, 1.3)]]} r={0.025} c="#222" />
        <B p={[-1.5, 0.45, 1.4]} s={[1.2, 0.6, 0.6]} c="#59636d" />
        <Tag n={5} at={[-1.5, -0.2, 1.4]}>Bomba hidráulica y mangueras</Tag>
      </Part>
    </group>
  )
}

const BUILD: Record<string, () => ReactNode> = {
  uma: Uma, difusor: Difusor, boquilla: Boquilla, hvls: Hvls, chiller: Chiller, tanque: Tanque, fancoil: Fancoil,
  andamio: Andamio, retractil: Retractil, puntal: Puntal, grua: Grua, modulo: Modulo, dado: Dado, cilindro: Cilindro,
  arco: Arco, cesped: Cesped,
}

// A model that throws must not blank the whole viewer: show the message in the scene instead.
class Guard extends Component<{ children: ReactNode }, { err: string | null }> {
  state = { err: null as string | null }
  static getDerivedStateFromError(e: Error) {
    return { err: e.message }
  }
  render() {
    return this.state.err ? (
      <Html center>
        <div className="tag" style={{ background: '#c8102e' }}>Error en la pieza: {this.state.err}</div>
      </Html>
    ) : (
      this.props.children
    )
  }
}

export function PieceScene({ id, explode, xray }: { id: string; explode: number; xray: boolean }) {
  const piece = PIECES.find((p) => p.id === id) ?? PIECES[0]
  const Build = BUILD[piece.id]
  const k = 3.1 / piece.fit / (1 + 0.45 * explode)
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <circleGeometry args={[6, 64]} />
        <meshStandardMaterial color="#e6e9ee" roughness={0.9} />
      </mesh>
      <ContactShadows position={[0, 0.002, 0]} opacity={0.5} scale={14} blur={2.4} far={8} resolution={512} />
      <Ctx.Provider value={{ e: explode, xray }}>
        <group scale={k} position={[0, 0, 0]} key={piece.id}>
          <Guard key={piece.id}>
            <Build />
          </Guard>
        </group>
      </Ctx.Provider>
    </group>
  )
}
