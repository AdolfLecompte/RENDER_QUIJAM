import { Component, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Html } from '@react-three/drei'
import type { Group, Mesh } from 'three'
import { B, Ctx, Tag } from './pieceKit'
import { PIECES } from './pieces'
import { Uma, Difusor, Boquilla, Hvls, Chiller, Tanque, Fancoil } from './PiecesCooling'
import { Arco, Cesped } from './PiecesPitch'
import { Grua, Modulo } from './PiecesAssembly'
import { Andamio, Puntal, Dado, Cilindro } from './PiecesTemp'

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
