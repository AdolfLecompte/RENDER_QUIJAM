import { Component, type ReactNode } from 'react'
import { ContactShadows, Html } from '@react-three/drei'
import { Ctx } from './pieceKit'
import { PIECES } from './pieces'
import { Uma, Difusor, Boquilla, Hvls, Chiller, Tanque, Fancoil } from './PiecesCooling'
import { Arco, Cesped } from './PiecesPitch'
import { Grua, Modulo } from './PiecesAssembly'
import { Andamio, Retractil, Puntal, Dado, Cilindro } from './PiecesTemp'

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
