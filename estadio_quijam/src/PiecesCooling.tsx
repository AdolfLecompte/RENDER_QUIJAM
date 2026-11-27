import { useMemo, type ReactNode } from 'react'
import { ExtrudeGeometry, Shape, Vector3 } from 'three'
import { canvasTex, speckle, type Seg } from './parts'
import { AIR, B, Bolts, C, COLD, COND, COPPER, Flange, HOT, Handle, Part, Rods, Tag, Tor, Valve, X, useGalv, useXray, v } from './pieceKit'

const fins = (n: number, x0: number, dx: number, h: number, d: number, c = '#b9cde6') =>
  Array.from({ length: n }, (_, i) => <B key={i} p={[x0 + i * dx, 0, 0]} s={[0.012, h, d]} c={c} m={0.9} r={0.25} />)

// ---------------------------------------------------------------- Air handling unit
export function Uma(): ReactNode {
  const xr = useXray()
  const galv = useGalv()
  const o = xr ? 0.08 : 0.3
  const sec = (x: number, w: number) => (
    <group>
      <B p={[x, 2.2, 2.52]} s={[w, 3.6, 0.06]} c="#e3e8ec" map={galv} o={o} />
      <B p={[x, 2.2, -2.52]} s={[w, 3.6, 0.06]} c="#e3e8ec" map={galv} o={o} />
      <B p={[x, 4.02, 0]} s={[w, 0.06, 5.1]} c="#e3e8ec" map={galv} o={o} />
      {[x - w / 2, x + w / 2].flatMap((px) => [-2.5, 2.5].map((pz) => <B key={`${px}${pz}`} p={[px, 2.2, pz]} s={[0.1, 3.6, 0.1]} c="#59636d" m={0.6} />))}
      {[1.2, 3.2].map((y) => <B key={y} p={[x, y, 2.57]} s={[w - 0.1, 0.05, 0.04]} c="#9aa4ae" />)}
      {!xr && (
        <group>
          {[1.0, 2.2, 3.4].map((y) => <C key={y} p={[x - w / 2 + 0.12, y, 2.6]} r={0.045} h={0.18} c="#2b333b" seg={10} />)}
          <Handle p={[x + w / 2 - 0.3, 2.2, 2.6]} />
          <B p={[x, 2.8, 2.58]} s={[Math.min(0.6, w - 0.5), 0.45, 0.03]} c="#9fd3ff" m={0.1} o={0.55} />
        </group>
      )}
    </group>
  )
  return (
    <group>
      <B p={[0, 0.18, 0]} s={[9.2, 0.36, 5.2]} c="#3b434b" />
      {[[-4.5, -2.5], [4.5, -2.5], [-4.5, 2.5], [4.5, 2.5]].map(([x, z]) => (
        <group key={`${x}${z}`}>
          <B p={[x, 0.6, z]} s={[0.3, 0.45, 0.3]} c="#c8102e" m={0.3} />
          <Tor p={[x, 0.95, z]} R={0.14} r={0.035} rot={[0, X, 0]} c="#c8102e" />
        </group>
      ))}

      <Part d={[-2.6, 0, 0]}>
        {sec(-3.5, 2)}
        {Array.from({ length: 7 }, (_, i) => <B key={i} p={[-4.75, 0.9 + i * 0.5, 0]} s={[0.55, 0.05, 4.7]} c="#aeb8c2" rot={[0, 0, 0.7]} />)}
        {[-2.4, 2.4].map((z) => <B key={z} p={[-4.7, 2.2, z]} s={[0.5, 3.4, 0.05]} c="#aeb8c2" />)}
        {[-1.8, -0.6, 0.6, 1.8].flatMap((z) => [-1, 1].map((k) => <B key={`${z}${k}`} p={[-3.45, 2.2, z + k * 0.28]} s={[0.7, 3.0, 0.05]} c="#ece6d3" m={0.05} r={0.95} rot={[0, k * -0.55, 0]} />))}
        <Tag n={1} at={[-4.7, 4.5, 0]}>Toldo y compuerta de entrada</Tag>
        <Tag n={2} at={[-3.4, 5.1, 0]}>Filtros en V</Tag>
      </Part>

      <Part d={[-1.1, 0, 0]}>
        {sec(-1.25, 2.5)}
        <group position={[-1.25, 2.2, 0]}>
          {fins(28, -0.88, 0.065, 3.0, 4.4)}
          {[0.8, 1.4, 2.0, 2.6, 3.2].flatMap((y, i) => [-0.3, 0.3].map((dx) => <C key={`${y}${dx}`} p={[dx + (i % 2) * 0.15, y - 2.2, 0]} r={0.04} h={4.7} rot={[X, 0, 0]} c={COPPER} m={0.8} seg={8} />))}
          {[0.8, 2.0, 3.2].flatMap((y) => [-0.3, 0.3].map((dx) => (
            <group key={`${y}${dx}`}>
              <C p={[dx, y - 2.2 + 0.3, 2.4]} r={0.04} h={0.6} c={COPPER} m={0.8} seg={8} />
              <C p={[dx, y - 2.2 + 0.6, 2.2]} r={0.04} h={0.4} rot={[X, 0, 0]} c={COPPER} m={0.8} seg={8} />
              <C p={[dx, y - 2.2, 2.2]} r={0.04} h={0.4} rot={[X, 0, 0]} c={COPPER} m={0.8} seg={8} />
            </group>
          )))}
        </group>
        <C p={[-1.85, 2.0, -2.3]} r={0.1} h={3} c={COLD} m={0.3} seg={14} />
        <C p={[-0.65, 2.0, -2.3]} r={0.1} h={3} c={HOT} m={0.3} seg={14} />
        <Flange p={[-1.85, 3.3, -2.5]} axis="z" len={-1.2} c={COLD} />
        <Flange p={[-0.65, 0.7, -2.5]} axis="z" len={-1.2} c={HOT} />
        <group position={[-1.85, 3.3, -3.3]} rotation={[0, X, 0]}><Valve p={[0, 0, 0]} c={COLD} /></group>
        <B p={[-1.85, 3.95, -3.3]} s={[0.4, 0.3, 0.3]} c="#10295c" m={0.4} />
        <group position={[-0.65, 0.7, -3.3]} rotation={[0, X, 0]}><Valve p={[0, 0, 0]} c={HOT} /></group>
        <C p={[-1.25, 0.5, -0.2]} r={0.03} h={0.3} c="#d4a82c" seg={8} />
        <B p={[-1.25, 0.52, 0]} s={[2.4, 0.1, 4.6]} c="#d8dfe4" m={0.9} r={0.25} rot={[0.03, 0, 0]} />
        <C p={[-1.25, 0.32, 2.0]} r={0.06} h={0.4} c="#aeb8c2" />
        <C p={[-1.25, 0.12, 2.25]} r={0.06} h={0.5} rot={[X, 0, 0]} c="#aeb8c2" />
        <C p={[-1.25, 0.28, 2.5]} r={0.06} h={0.3} c="#aeb8c2" />
        <Tag n={3} at={[-1.25, 4.7, 0]}>Serpentín: aletas y tubos de cobre</Tag>
        <Tag n={4} at={[-1.25, 4.4, -3.4]}>Colectores y válvula de control</Tag>
        <Tag n={5} at={[-1.25, -0.2, 2.6]}>Charola y sifón de condensado</Tag>
      </Part>

      <Part d={[1.2, 0, 0]}>
        {sec(1.5, 3)}
        <C p={[0.35, 2.2, 0]} r={1.05} rb={0.45} h={0.6} rot={[0, 0, X]} c="#d9dee3" m={0.8} rg={0.3} />
        <C p={[1.1, 2.2, 0]} r={1.15} h={0.06} rot={[0, 0, X]} c="#2b333b" />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2
          return <B key={i} p={[1.0, 2.2 + Math.cos(a) * 0.72, Math.sin(a) * 0.72]} s={[0.4, 0.46, 0.04]} rot={[a + 0.5, 0, 0]} c="#cfd6dc" m={0.8} r={0.3} />
        })}
        <C p={[1.5, 2.2, 0]} r={0.28} h={0.6} rot={[0, 0, X]} c="#2b333b" />
        <C p={[2.55, 2.2, 0]} r={0.46} h={1.0} rot={[0, 0, X]} c="#10295c" m={0.5} rg={0.35} />
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2
          return <B key={i} p={[2.55, 2.2 + Math.cos(a) * 0.5, Math.sin(a) * 0.5]} s={[0.9, 0.05, 0.05]} rot={[a, 0, 0]} c="#0b1d44" />
        })}
        <B p={[2.55, 2.78, 0]} s={[0.4, 0.2, 0.3]} c="#c8102e" m={0.3} />
        <B p={[2.4, 0.95, -3.1]} s={[1.0, 1.6, 0.55]} c="#cfd6dc" m={0.4} />
        <B p={[2.4, 1.3, -3.4]} s={[0.5, 0.3, 0.02]} c="#10295c" e="#0a2a66" m={0.1} />
        {[-0.3, 0, 0.3].map((x, i) => <C key={x} p={[2.4 + x, 0.6, -3.4]} r={0.04} h={0.03} rot={[X, 0, 0]} c={['#2ecc71', '#f1c40f', '#e74c3c'][i]} m={0.1} seg={10} />)}
        <Rods segs={[[v(2.4, 1.8, -3.1), v(2.4, 2.4, -3.0)], [v(2.4, 2.4, -3.0), v(2.55, 2.5, -0.1)]]} r={0.05} c="#222" />
        {!xr && <B p={[2.6, 2.8, 2.6]} s={[0.5, 0.26, 0.03]} c="#d4a82c" m={0.8} />}
        <Tag n={6} at={[1.5, 4.6, 0]}>Ventilador de rueda libre</Tag>
        <Tag n={7} at={[2.9, 3.4, 0]}>Motor con aletas</Tag>
        <Tag n={8} at={[2.4, 2.3, -3.8]}>Variador de frecuencia</Tag>
      </Part>

      <Part d={[2.8, 0, 0]}>
        {sec(3.75, 1.5)}
        {[-1.8, -0.9, 0, 0.9, 1.8].map((z) => <B key={z} p={[3.75, 2.2, z]} s={[1.1, 3.2, 0.12]} c="#7c8794" m={0.05} r={0.95} />)}
        {Array.from({ length: 5 }, (_, i) => <B key={i} p={[3.1 + i * 0.03, 2.2, 0]} s={[0.04, 3.3, 4.7]} c="#2b333b" />)}
        <B p={[3.75, 4.55, 0]} s={[1.1, 1.0, 1.4]} c="#dbe4ea" m={0.7} r={0.3} />
        <B p={[3.75, 5.1, 0]} s={[1.3, 0.1, 1.6]} c="#aeb8c2" />
        <Bolts p={[3.75, 5.1, 0]} r={0.75} n={8} axis="y" s={0.08} />
        <C p={[4.2, 2.2, 0.8]} r={0.02} h={0.9} rot={[0, 0, X]} c="#d4a82c" seg={6} />
        <Tag n={9} at={[3.75, 5.9, 0]}>Silenciador y salida de aire</Tag>
      </Part>

      <Tag n={10} at={[-4.5, -0.5, 3.2]}>Base con orejas de izaje</Tag>
    </group>
  )
}

// ---------------------------------------------------------------- Under-seat diffuser
export function Difusor(): ReactNode {
  const xr = useXray()
  const conc = useMemo(() => {
    const t = canvasTex(128, (g, s) => speckle(g, s, '#b8b4aa', 900, ['#a9a59b', '#c6c2b8', '#9b978d']))
    t.repeat.set(2, 1)
    return t
  }, [])
  const galv = useGalv()
  return (
    <group>
      <B p={[0, 0.325, 0]} s={[1.8, 0.65, 0.9]} c="#c4c0b6" map={conc} m={0} r={0.95} />
      <B p={[0, 0.975, 0.85]} s={[1.8, 0.65, 0.85]} c="#c4c0b6" map={conc} m={0} r={0.95} />
      <B p={[0, 1.34, 0.45]} s={[1.8, 0.08, 0.95]} c="#aaa69c" map={conc} m={0} r={0.95} />
      <B p={[0, 0.66, 0.46]} s={[1.8, 0.03, 0.06]} c="#e8e4d8" m={0} />
      <B p={[0, 0.65, 0.03]} s={[0.02, 0.65, 0.95]} c="#8a867c" m={0} />

      <Part d={[0, 0, 0.9]}>
        <B p={[0, 0.325, 0.47]} s={[1.64, 0.36, 0.05]} c="#c8cfd6" m={0.8} r={0.3} />
        <B p={[0, 0.325, 0.5]} s={[1.5, 0.26, 0.03]} c="#f1f4f6" m={0.7} r={0.3} />
        {Array.from({ length: 6 }, (_, r) => Array.from({ length: 14 }, (_, c) => <C key={`${r}${c}`} p={[-0.65 + c * 0.1, 0.22 + r * 0.04, 0.52]} r={0.014} h={0.02} rot={[X, 0, 0]} c="#1b2229" seg={8} />))}
        {[[-0.78, 0.17], [0.78, 0.17], [-0.78, 0.47], [0.78, 0.47]].map(([x, y]) => <C key={`${x}${y}`} p={[x, y, 0.52]} r={0.02} h={0.03} rot={[X, 0, 0]} c="#59636d" seg={6} />)}
        <Tag n={1} at={[0, 0.3, 0.95]}>Rejilla perforada con marco</Tag>
      </Part>

      <Part d={[0, -0.95, 0]}>
        <B p={[0, 0.27, 0.1]} s={[1.6, 0.44, 0.62]} c="#dfe4e8" map={galv} m={0.6} r={0.4} o={xr ? 0.15 : undefined} />
        <B p={[0, 0.27, 0.1]} s={[1.5, 0.34, 0.52]} c="#1b1d20" m={0} r={0.95} o={xr ? 0.6 : 0.01} />
        <B p={[0, 0.3, 0.37]} s={[1.4, 0.24, 0.1]} c="#dfe4e8" map={galv} m={0.6} />
        <B p={[0.86, 0.45, 0.05]} s={[0.03, 0.26, 0.03]} c="#c8102e" m={0.3} />
        <C p={[0.84, 0.32, 0.05]} r={0.07} h={0.04} rot={[0, 0, X]} c="#aeb8c2" seg={12} />
        <Tag n={3} at={[0.9, 0.75, 0.05]}>Compuerta de balanceo</Tag>
        <C p={[0, 0.12, -0.45]} r={0.22} h={1.9} rot={[0, 0, X]} c="#dfe4e8" map={galv} m={0.6} />
        {Array.from({ length: 7 }, (_, i) => <Tor key={i} p={[-0.9 + i * 0.3, 0.12, -0.45]} R={0.22} r={0.012} rot={[0, X, 0]} c="#59636d" />)}
        <B p={[0, 0.2, -0.17]} s={[0.4, 0.2, 0.3]} c="#dfe4e8" map={galv} m={0.6} />
        {[-0.7, 0.7].map((x) => <B key={x} p={[x, 0.32, -0.45]} s={[0.05, 0.6, 0.03]} c="#59636d" />)}
        <Tag n={2} at={[0, -0.2, 0.1]}>Plénum aislado</Tag>
        <Tag n={4} at={[0, -0.25, -0.5]}>Ducto flexible</Tag>
      </Part>

      <B p={[0, 0.82, 0.62]} s={[1.5, 0.7, 0.22]} c={AIR} m={0} o={0.22} />
      {[-0.5, 0, 0.5].map((x) => <C key={x} p={[x, 1.05, 0.6]} r={0.001} rb={0.07} h={0.22} c={AIR} m={0.1} />)}
      <Tag n={5} at={[0, 1.2, 0.6]}>Capa de aire frío</Tag>
      <Tag n={6} at={[0, 0.9, -0.5]}>Escalón de concreto</Tag>

      <Part d={[0, 1.4, 0]}>
        {[-0.5, 0.5].map((x, i) => (
          <group key={x}>
            <B p={[x, 1.44, 1.1]} s={[0.46, 0.07, 0.44]} c={i ? '#f2f2f2' : '#c8102e'} m={0.1} r={0.6} />
            <B p={[x, 1.72, 1.34]} s={[0.46, 0.5, 0.06]} c={i ? '#f2f2f2' : '#c8102e'} m={0.1} r={0.6} rot={[-0.15, 0, 0]} />
            {[-0.25, 0.25].map((dx) => <B key={dx} p={[x + dx, 1.57, 1.1]} s={[0.035, 0.13, 0.36]} c="#10295c" m={0.3} />)}
            <B p={[x, 1.38, 0.95]} s={[0.05, 0.12, 0.05]} c="#59636d" />
            <B p={[x, 1.8, 1.31]} s={[0.1, 0.07, 0.01]} c="#ffffff" m={0} />
          </group>
        ))}
        <Tag n={7} at={[0, 2.2, 1.2]}>Asientos</Tag>
      </Part>
    </group>
  )
}

// ---------------------------------------------------------------- Pitch-edge jet nozzle
export function Boquilla(): ReactNode {
  const xr = useXray()
  const galv = useGalv()
  const lo = xr ? 0.1 : 0.4
  return (
    <group>
      <B p={[0, 0.05, 0]} s={[3.2, 0.1, 2.4]} c="#3a9d55" m={0} r={1} o={lo} />
      <B p={[0, -0.15, 0]} s={[3.2, 0.3, 2.4]} c="#d9c58b" m={0} r={1} o={lo} />
      <B p={[0, -0.5, 0]} s={[3.2, 0.4, 2.4]} c="#9a9a96" m={0} r={1} o={lo} />
      <B p={[0, -0.87, 0]} s={[3.2, 0.35, 2.4]} c="#a9a79f" m={0} r={1} o={lo} />
      <Tag n={6} at={[-1.55, -0.3, 1.2]}>Capas del campo: césped, arena, grava y losa</Tag>

      <Part d={[0, -1.1, 0]}>
        <B p={[0, -0.75, 0]} s={[3.0, 0.5, 0.6]} c="#dfe4e8" map={galv} m={0.6} />
        {[-1.4, -0.45, 0.5, 1.4].map((x) => <B key={x} p={[x, -0.75, 0]} s={[0.07, 0.6, 0.7]} c="#aeb8c2" />)}
        <B p={[0.8, -0.35, 0]} s={[0.5, 0.7, 0.5]} c="#dfe4e8" map={galv} m={0.6} />
        <Bolts p={[0.8, -0.0, 0]} r={0.34} n={8} axis="y" s={0.06} />
        <B p={[-0.5, -0.75, 0.36]} s={[0.05, 0.3, 0.05]} c="#c8102e" />
        <Tag n={5} at={[-0.6, -1.4, 0]}>Ducto con bridas y compuerta</Tag>
      </Part>

      <Part d={[0, 0.6, 0]}>
        <B p={[0.8, 0.11, 0]} s={[1.1, 0.1, 1.1]} c="#59636d" />
        <B p={[0.8, 0.17, 0]} s={[1.0, 0.04, 1.0]} c="#aeb8c2" />
        <Bolts p={[0.8, 0.2, 0]} r={0.62} n={4} axis="y" s={0.07} />
        <C p={[0.25, 0.14, 0]} r={0.05} h={1.1} rot={[X, 0, 0]} c="#2b333b" seg={10} />
        <Tag n={1} at={[0.8, 0.9, 0.9]}>Tapa con bisagra al ras</Tag>
      </Part>

      <Part d={[0, 1.2, 0]}>
        <mesh position={[0.8, 0.3, 0]} castShadow>
          <sphereGeometry args={[0.34, 20, 14]} />
          <meshStandardMaterial color="#aeb8c2" metalness={0.8} roughness={0.3} />
        </mesh>
        <C p={[0.95, 0.58, 0]} r={0.46} rb={0.26} h={0.62} rot={[0, 0, 0.5]} c="#d6dde3" m={0.8} rg={0.3} />
        {[0.15, 0.3, 0.45].map((t) => <Tor key={t} p={[0.8 + 0.2 + t * 0.45, 0.4 + t * 0.25, 0]} R={0.2 + t * 0.18} r={0.015} rot={[0, X, 0.5]} c="#59636d" />)}
        <Tag n={2} at={[0.8, 1.2, 0]}>Boquilla de rótula</Tag>
      </Part>

      <Part d={[0.9, 0.6, 0]}>
        {[-0.28, -0.14, 0, 0.14, 0.28].map((z) => <B key={z} p={[1.05, 0.45, z]} s={[0.4, 0.4, 0.015]} rot={[0, 0, 0.5]} c="#2b333b" />)}
        <Tag n={3} at={[1.1, 0.95, 0.45]}>Paletas de dirección</Tag>
      </Part>

      <Part d={[0, 0.3, -0.9]}>
        <B p={[0.8, 0.3, -0.5]} s={[0.3, 0.26, 0.3]} c="#10295c" m={0.4} />
        <C p={[0.8, 0.3, -0.28]} r={0.03} h={0.3} rot={[X, 0, 0]} c="#aeb8c2" seg={8} />
        <Tag n={4} at={[0.8, 0.8, -0.5]}>Actuador de la rótula</Tag>
      </Part>

      <C p={[-0.2, 0.8, 0]} r={0.58} rb={0.18} h={2.0} rot={[0, 0, X + 0.35]} c={AIR} m={0} o={0.25} />
      <Tag n={7} at={[-1.3, 1.45, 0]}>Chorro de aire frío sobre el césped</Tag>
    </group>
  )
}

// ---------------------------------------------------------------- High-volume low-speed fan
export function Hvls(): ReactNode {
  const blade = useMemo(() => {
    const sh = new Shape()
    sh.moveTo(0, -0.27)
    sh.lineTo(2.8, -0.18)
    sh.quadraticCurveTo(2.98, 0, 2.8, 0.18)
    sh.lineTo(0, 0.27)
    sh.closePath()
    const g = new ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 })
    g.translate(0, 0, -0.025)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  return (
    <group>
      <Part d={[0, 1.6, 0]}>
        <B p={[0, 7.75, 0]} s={[3.4, 0.28, 0.3]} c="#59636d" />
        <B p={[0, 7.75, 0]} s={[3.4, 0.05, 0.2]} c="#59636d" />
        <B p={[0, 7.55, 0]} s={[1.0, 0.12, 0.9]} c="#8a96a3" />
        <Bolts p={[0, 7.62, 0]} r={0.42} n={4} axis="y" s={0.08} />
        <C p={[0, 7.0, 0]} r={0.06} h={1.1} c="#8a96a3" />
        <C p={[0, 7.3, 0]} r={0.1} h={0.12} c="#2b333b" />
        <C p={[0, 6.4, 0]} r={0.1} h={0.12} c="#2b333b" />
        <C p={[0, 6.8, 0]} r={0.06} h={1.0} c="#8a96a3" />
        <Rods segs={[[v(0.3, 7.5, 0.3), v(0.3, 5.9, 0.2)], [v(-0.3, 7.5, -0.3), v(-0.3, 5.9, -0.2)]]} r={0.012} c="#222" />
        <Tag n={5} at={[0, 6.7, 0.9]}>Varilla con acoples</Tag>
        <Tag n={6} at={[0, 8.3, 0]}>Cables de seguridad y viga</Tag>
      </Part>

      <C p={[0, 5.5, 0]} r={0.4} h={0.55} c="#2b333b" m={0.5} />
      <C p={[0, 5.83, 0]} r={0.46} h={0.08} c="#aeb8c2" />
      <C p={[0, 5.2, 0]} r={0.5} h={0.06} c="#c8102e" m={0.3} />
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2
        return <B key={i} p={[Math.cos(a) * 0.4, 5.5, Math.sin(a) * 0.4]} s={[0.04, 0.5, 0.05]} rot={[0, -a, 0]} c="#1c2228" />
      })}
      <Tag n={3} at={[0, 4.8, 0]}>Cubo y motor</Tag>

      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2
        return (
          <Part key={i} d={[Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4]}>
            <group rotation={[0, -a, 0]}>
              <B p={[0.55, 5.45, 0]} s={[0.4, 0.12, 0.18]} c="#8a96a3" />
              <B p={[0.8, 5.45, 0]} s={[0.36, 0.2, 0.46]} c="#59636d" />
              <Bolts p={[0.8, 5.56, 0]} r={0.15} n={4} axis="y" s={0.05} />
              <group position={[0.85, 5.43, 0]} rotation={[0.13, 0, 0]}>
                <mesh geometry={blade} castShadow>
                  <meshStandardMaterial color="#eef1f4" metalness={0.75} roughness={0.28} />
                </mesh>
              </group>
              <B p={[3.75, 5.62, 0]} s={[0.04, 0.35, 0.3]} c="#c8102e" m={0.2} rot={[0, 0, 0.5]} />
            </group>
            {i === 0 && <Tag n={1} at={[Math.cos(a) * 2.4, 5.95, Math.sin(a) * 2.4]}>Aspas con perfil de ala</Tag>}
            {i === 2 && <Tag n={4} at={[Math.cos(a) * 1.4, 5.1, Math.sin(a) * 1.4 + 0.2]}>Brazos y grapas de aspa</Tag>}
            {i === 3 && <Tag n={2} at={[Math.cos(a) * 3.75, 6.2, Math.sin(a) * 3.75]}>Puntas inclinadas</Tag>}
          </Part>
        )
      })}

      <Part d={[1.6, 0, 1.2]}>
        <C p={[4.2, 0.9, 0]} r={0.05} h={1.8} c="#59636d" />
        <B p={[4.2, 1.95, 0]} s={[0.4, 0.55, 0.16]} c="#dfe4e8" m={0.3} />
        <C p={[4.2, 2.1, 0.1]} r={0.08} h={0.05} rot={[X, 0, 0]} c="#10295c" />
        <B p={[4.2, 1.82, 0.09]} s={[0.22, 0.1, 0.01]} c="#10295c" e="#0a2a66" />
        <Tag n={7} at={[4.2, 2.7, 0]}>Controlador de velocidad</Tag>
      </Part>
    </group>
  )
}

// ---------------------------------------------------------------- Water-cooled chiller
export function Chiller(): ReactNode {
  const xr = useXray()
  const dome = (x: number, y: number, r: number, c: string, sign: number) => (
    <mesh position={[x, y, 0]} rotation={[0, 0, -X * sign]} scale={[1, 0.38, 1]} castShadow>
      <sphereGeometry args={[r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={c} metalness={0.5} roughness={0.35} />
    </mesh>
  )
  const shell = (y: number, r: number, c: string, insul: boolean) => (
    <group>
      <C p={[1.0, y, 0]} r={r} h={6.4} rot={[0, 0, X]} c={c} m={0.5} rg={0.35} o={xr ? 0.25 : undefined} />
      {insul && <C p={[1.0, y, 0]} r={r + 0.03} h={4.8} rot={[0, 0, X]} c="#1b1d20" m={0} rg={0.95} o={xr ? 0.25 : undefined} />}
      {[-2.2, 4.2].map((x) => <C key={x} p={[x, y, 0]} r={r + 0.1} h={0.14} rot={[0, 0, X]} c="#d9dee3" m={0.8} />)}
      {dome(-2.35, y, r, c, -1)}
      {dome(4.35, y, r, c, 1)}
      <Bolts p={[-2.2, y, 0]} r={r + 0.02} n={16} axis="x" s={0.12} />
      <Bolts p={[4.2, y, 0]} r={r + 0.02} n={16} axis="x" s={0.12} />
    </group>
  )
  return (
    <group>
      <B p={[0, 0.15, 0]} s={[9.8, 0.3, 3.4]} c="#3b434b" />
      {[-1.4, 1.4].map((z) => <B key={z} p={[0, 0.4, z]} s={[9.6, 0.2, 0.28]} c="#59636d" />)}
      {[-4.7, 4.7].flatMap((x) => [-1.5, 1.5].map((z) => <Tor key={`${x}${z}`} p={[x, 0.5, z]} R={0.16} r={0.035} rot={[0, X, 0]} c="#c8102e" />))}
      {[-1.2, 1.0, 3.2].map((x) => <B key={x} p={[x, 0.65, 0]} s={[0.3, 0.5, 1.5]} c="#59636d" />)}
      <Tag n={10} at={[-4.7, -0.3, 1.9]}>Bastidor con orejas de izaje</Tag>

      <Part d={[0, 0, 0]}>
        {shell(1.35, 0.85, '#2f7bff', true)}
        <Flange p={[4.0, 1.05, 0.9]} axis="z" len={0.8} c={COLD} />
        <Flange p={[4.0, 1.05, -0.9]} axis="z" len={-0.8} c={HOT} />
        <C p={[1.0, 1.35, 0.9]} r={0.08} h={0.05} rot={[X, 0, 0]} c="#9fd3ff" m={0.1} />
        <Tag n={1} at={[1.0, 0.1, 1.9]}>Evaporador aislado</Tag>
        <Tag n={3} at={[4.4, 0.4, 2.2]}>Cajas de agua con bridas</Tag>
      </Part>

      <Part d={[0, 2.7, 0]}>
        {shell(3.0, 0.8, '#20c997', false)}
        <Flange p={[4.0, 2.7, 0.9]} axis="z" len={0.8} c={COND} />
        <Flange p={[-1.8, 2.7, 0.9]} axis="z" len={0.8} c={COND} />
        {[-0.2, 2.2].map((x) => (
          <group key={x}>
            <C p={[x, 3.95, 0]} r={0.11} h={0.3} c="#aeb8c2" />
            <C p={[x, 4.2, 0]} r={0.15} h={0.2} c="#c8102e" m={0.3} />
            <C p={[x + 0.2, 4.35, 0]} r={0.05} h={0.4} rot={[0, 0, X]} c="#aeb8c2" />
          </group>
        ))}
        <Tag n={2} at={[1.0, 4.9, 0]}>Condensador</Tag>
        <Tag n={9} at={[1.0, 4.45, 0]}>Válvulas de seguridad</Tag>
      </Part>

      <Part d={[-3.2, 0.6, 0]}>
        <C p={[-3.0, 1.55, 0]} r={0.55} h={1.1} rot={[0, 0, X]} c="#aeb8c2" m={0.7} rg={0.35} />
        <B p={[-3.0, 2.2, 0]} s={[0.9, 0.3, 0.7]} c="#aeb8c2" m={0.7} />
        <C p={[-4.15, 1.55, 0]} r={0.5} h={1.25} rot={[0, 0, X]} c="#10295c" m={0.5} rg={0.35} />
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2
          return <B key={i} p={[-4.15, 1.55 + Math.cos(a) * 0.53, Math.sin(a) * 0.53]} s={[1.15, 0.05, 0.05]} rot={[a, 0, 0]} c="#0b1d44" />
        })}
        <B p={[-4.15, 2.12, 0]} s={[0.45, 0.22, 0.34]} c="#c8102e" m={0.3} />
        <C p={[-3.0, 1.0, 1.4]} r={0.36} h={1.5} c="#d9dee3" m={0.7} rg={0.35} />
        <C p={[-3.0, 1.2, 1.74]} r={0.09} h={0.04} rot={[X, 0, 0]} c="#9fd3ff" m={0.1} />
        <Tag n={4} at={[-3.0, 2.9, 0]}>Compresor de tornillo</Tag>
        <Tag n={5} at={[-4.15, 2.6, 0]}>Motor con aletas</Tag>
        <Tag n={6} at={[-3.0, 0.1, 1.9]}>Separador de aceite</Tag>
      </Part>

      <Part d={[0, 1.7, 2.4]}>
        <Rods segs={[[v(-3.0, 2.3, 0), v(-1.2, 3.75, 0.2)], [v(-1.5, 2.2, 0.5), v(1.0, 2.2, 1.45)], [v(1.0, 2.2, 1.45), v(1.0, 2.15, 0.75)], [v(-1.5, 2.2, 0.5), v(-2.9, 1.8, 0.3)]]} r={0.07} c={COPPER} />
        <B p={[1.0, 2.2, 1.45]} s={[0.4, 0.4, 0.4]} c="#d4a82c" m={0.7} />
        <C p={[1.0, 2.5, 1.45]} r={0.1} h={0.2} c="#10295c" />
        <Tag n={7} at={[1.0, 3.0, 1.45]}>Tubería de refrigerante y válvula de expansión</Tag>
      </Part>

      <Part d={[2.8, 0, 1.8]}>
        <B p={[4.6, 0.95, 1.9]} s={[1.0, 1.6, 0.45]} c="#dfe4e8" m={0.3} />
        <B p={[4.6, 1.3, 2.13]} s={[0.55, 0.36, 0.02]} c="#10295c" e="#0a2a66" m={0.1} />
        {[-0.2, 0, 0.2].map((x, i) => <C key={x} p={[4.6 + x, 1.0, 2.13]} r={0.04} h={0.03} rot={[X, 0, 0]} c={['#2ecc71', '#f1c40f', '#e74c3c'][i]} m={0.1} seg={10} />)}
        <Handle p={[5.0, 0.9, 2.15]} />
        <Tag n={8} at={[4.6, 2.2, 1.9]}>Variador y panel táctil</Tag>
      </Part>
    </group>
  )
}

// ---------------------------------------------------------------- Thermal storage tank
export function Tanque(): ReactNode {
  const xr = useXray()
  const galv = useGalv()
  const stairs = useMemo(() => Array.from({ length: 56 }, (_, i) => ({ a: i * 0.11, y: 1.2 + i * 0.44 })), [])
  const rail = useMemo<Seg[]>(() => {
    const s: Seg[] = []
    for (let i = 0; i < stairs.length - 1; i++) {
      const p = stairs[i]
      const q = stairs[i + 1]
      s.push([new Vector3(Math.cos(p.a) * 7.55, p.y + 1.0, Math.sin(p.a) * 7.55), new Vector3(Math.cos(q.a) * 7.55, q.y + 1.0, Math.sin(q.a) * 7.55)])
    }
    return s
  }, [stairs])
  const roofRail = useMemo<Seg[]>(() => Array.from({ length: 24 }, (_, i) => [new Vector3(Math.cos((i / 24) * 6.283) * 6.3, 28.2, Math.sin((i / 24) * 6.283) * 6.3), new Vector3(Math.cos(((i + 1) / 24) * 6.283) * 6.3, 28.2, Math.sin(((i + 1) / 24) * 6.283) * 6.3)] as Seg), [])
  const o = xr ? 0.12 : undefined
  const grad = ['#2f7bff', '#3f8dff', '#58a6ff', '#8fb6ea', '#e9a98a', '#ff7a3d']
  return (
    <group>
      <C p={[0, 0.4, 0]} r={7.2} h={0.8} c="#a9a79f" m={0} rg={0.95} seg={48} />
      <Tag n={9} at={[0, -1, 7.6]}>Anillo de cimentación</Tag>
      <C p={[0, 14.2, 0]} r={6.5} h={26.8} c="#d6dde3" map={galv} m={0.85} rg={0.3} seg={48} o={o} />
      {Array.from({ length: 9 }, (_, i) => <C key={i} p={[0, 2.3 + i * 2.9, 0]} r={6.56} h={0.1} c="#8d99a5" seg={48} />)}
      {Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * Math.PI * 2
        return <B key={i} p={[Math.cos(a) * 6.54, 14.2, Math.sin(a) * 6.54]} s={[0.07, 26.6, 0.07]} rot={[0, -a, 0]} c="#a2adb8" />
      })}
      <Tag n={1} at={[-7.4, 12, 0]}>Chapa con aislamiento y juntas</Tag>

      {xr && grad.map((c, i) => <C key={c} p={[0, 2.5 + i * 4.3, 0]} r={6.3} h={4.2} c={c} m={0.1} o={0.5} seg={40} />)}
      {xr &&
        [26.2, 2.6].map((y) => (
          <group key={y}>
            <Tor p={[0, y, 0]} R={4.2} r={0.25} rot={[X, 0, 0]} c="#aeb8c2" />
            {Array.from({ length: 6 }, (_, i) => <B key={i} p={[Math.cos((i / 6) * 3.14159) * 2.1, y, Math.sin((i / 6) * 3.14159) * 2.1]} s={[4.2, 0.2, 0.2]} rot={[0, -(i / 6) * 3.14159, 0]} c="#aeb8c2" />)}
          </group>
        ))}
      <Tag n={4} at={[0, 26.2, 0]}>Difusores internos</Tag>
      <Tag n={5} at={[0, 13.5, 0]}>Capas de agua: fría abajo, tibia arriba</Tag>

      {stairs.map((s, i) => <B key={i} p={[Math.cos(s.a) * 7.0, s.y, Math.sin(s.a) * 7.0]} s={[1.1, 0.1, 0.5]} rot={[0, -s.a, 0]} c="#59636d" />)}
      <Rods segs={rail} r={0.04} c="#e9eef2" />
      <Tag n={2} at={[0, 8, 8.2]}>Escalera helicoidal</Tag>

      <Part d={[0, 7, 0]}>
        <mesh position={[0, 27.6, 0]} scale={[1, 0.2, 1]} castShadow>
          <sphereGeometry args={[6.5, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#d6dde3" metalness={0.85} roughness={0.3} />
        </mesh>
        <C p={[0, 29.1, 0]} r={0.35} h={1.2} c="#aeb8c2" />
        <C p={[0, 29.8, 0]} r={0.5} rb={0.1} h={0.35} c="#c8102e" m={0.3} />
        <C p={[2.8, 28.3, 0]} r={0.65} h={0.2} c="#59636d" />
        <Bolts p={[2.8, 28.45, 0]} r={0.5} n={8} axis="y" s={0.1} />
        <Rods segs={roofRail} r={0.05} c="#e9eef2" />
        {Array.from({ length: 12 }, (_, i) => <B key={i} p={[Math.cos((i / 12) * 6.283) * 6.3, 27.7, Math.sin((i / 12) * 6.283) * 6.3]} s={[0.07, 1.1, 0.07]} c="#e9eef2" />)}
        <Tag n={3} at={[0, 31.2, 0]}>Techo con venteo, escotilla y baranda</Tag>
      </Part>

      <Flange p={[6.5, 2.2, 0]} axis="x" len={1.6} c={COLD} r={0.3} fr={0.5} />
      <Flange p={[6.5, 26.0, 0]} axis="x" len={1.6} c={HOT} r={0.3} fr={0.5} />
      <group position={[7.4, 2.2, 0]}><Valve p={[0, 0, 0]} c={COLD} /></group>
      <group position={[7.4, 26.0, 0]}><Valve p={[0, 0, 0]} c={HOT} /></group>
      <Tag n={7} at={[8.6, 4.4, 0]}>Boquillas con bridas y válvulas</Tag>

      <C p={[6.9, 14, -2.2]} r={0.11} h={24} c="#e9f4ff" m={0.1} o={0.5} seg={10} />
      <C p={[6.9, 9, -2.2]} r={0.06} h={14} c={COLD} m={0.1} seg={10} />
      <Tag n={6} at={[7.4, 21, -2.4]}>Medidor de nivel</Tag>

      <Part d={[8, 0, 0]}>
        <B p={[12.5, 0.2, 0]} s={[4.4, 0.4, 3.0]} c="#3b434b" />
        {[-0.9, 0.9].map((z) => (
          <group key={z}>
            <C p={[12.0, 1.0, z]} r={0.5} h={1.3} rot={[0, 0, X]} c="#10295c" m={0.5} />
            <C p={[13.0, 1.0, z]} r={0.62} h={0.55} rot={[X, 0, 0]} c="#aeb8c2" m={0.7} />
            <C p={[13.0, 1.7, z]} r={0.18} h={0.8} c={COLD} m={0.3} />
          </group>
        ))}
        <C p={[13.0, 2.3, 0]} r={0.25} h={3.0} rot={[X, 0, 0]} c={COLD} m={0.3} />
        <Tag n={8} at={[12.5, 3.4, 0]}>Bombas de circulación</Tag>
      </Part>
    </group>
  )
}

// ---------------------------------------------------------------- Ring-module fan-coil
export function Fancoil(): ReactNode {
  const xr = useXray()
  const galv = useGalv()
  return (
    <group>
      <B p={[0, 4.85, 0]} s={[6, 0.12, 0.4]} c="#59636d" />
      {[[-2.3, -1.2], [2.3, -1.2], [-2.3, 1.2], [2.3, 1.2]].map(([x, z]) => (
        <group key={`${x}${z}`}>
          <C p={[x, 3.3, z]} r={0.03} h={3.1} c="#aeb8c2" seg={8} />
          <B p={[x, 1.85, z]} s={[0.2, 0.06, 0.2]} c="#59636d" />
          <C p={[x, 4.75, z]} r={0.06} h={0.08} c="#59636d" seg={6} />
        </group>
      ))}
      <B p={[0, 1.0, 0]} s={[5, 1.6, 3]} c="#dfe4e8" map={galv} m={0.6} o={xr ? 0.08 : 0.3} />
      <B p={[0, 1.0, 0]} s={[4.8, 1.4, 2.8]} c="#1b1d20" m={0} r={0.95} o={xr ? 0.35 : 0.02} />
      <B p={[-1.6, 1.62, 1.52]} s={[0.4, 0.2, 0.05]} c="#e8e4d8" m={0.1} />
      <Tag n={1} at={[0, 2.0, 1.6]}>Carcasa aislada y soportes colgantes</Tag>

      <Part d={[-3.4, 0, 0]}>
        <B p={[-2.35, 1.0, 0]} s={[0.1, 1.3, 2.7]} c="#ece6d3" m={0.05} r={0.95} />
        <B p={[-2.35, 1.0, 1.4]} s={[0.14, 1.4, 0.06]} c="#59636d" />
        <B p={[-2.35, 1.0, -1.4]} s={[0.14, 1.4, 0.06]} c="#59636d" />
        <Tag n={2} at={[-2.35, 2.1, 0]}>Filtro extraíble</Tag>
      </Part>

      <Part d={[-1.8, 0, 0]}>
        <group position={[-1.6, 1.0, 0]}>
          {fins(14, -0.45, 0.07, 1.3, 2.7)}
          {[-0.45, -0.15, 0.15, 0.45].map((y, i) => <C key={y} p={[(i % 2) * 0.12 - 0.05, y + 0.0, 0]} r={0.035} h={2.9} rot={[X, 0, 0]} c={COPPER} m={0.8} seg={8} />)}
          {[-0.45, 0.15].map((y) => (
            <group key={y}>
              <C p={[0, y + 0.15, 1.45]} r={0.035} h={0.3} c={COPPER} m={0.8} seg={8} />
              <C p={[0, y, 1.35]} r={0.035} h={0.2} rot={[X, 0, 0]} c={COPPER} m={0.8} seg={8} />
              <C p={[0, y + 0.3, 1.35]} r={0.035} h={0.2} rot={[X, 0, 0]} c={COPPER} m={0.8} seg={8} />
            </group>
          ))}
        </group>
        <Tag n={3} at={[-1.6, 2.1, 0]}>Serpentín</Tag>
      </Part>

      <Part d={[0.2, 1.8, 0]}>
        <B p={[0.5, 1.0, 0]} s={[1.5, 1.2, 1.6]} c="#aeb8c2" m={0.6} o={xr ? 0.2 : 0.6} />
        <C p={[0.4, 1.0, 0]} r={0.55} h={0.6} rot={[X, 0, 0]} c="#3e4a57" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2
          return <B key={i} p={[0.4 + Math.cos(a) * 0.42, 1.0 + Math.sin(a) * 0.42, 0]} s={[0.12, 0.05, 0.5]} rot={[0, 0, a + 0.5]} c="#d9dee3" />
        })}
        <C p={[0.4, 1.0, -0.55]} r={0.22} h={0.4} rot={[X, 0, 0]} c="#10295c" m={0.5} />
        <B p={[0.4, 1.0, -0.82]} s={[0.3, 0.2, 0.15]} c="#c8102e" m={0.3} />
        <Tag n={4} at={[0.4, 2.2, 0]}>Ventilador centrífugo de motor EC</Tag>
      </Part>

      <Part d={[0, -1.1, 0]}>
        <B p={[0, 0.22, 0]} s={[3.2, 0.07, 2.8]} c="#d8dfe4" m={0.9} r={0.25} rot={[0.03, 0, 0]} />
        <C p={[1.2, 0.08, 0.9]} r={0.05} h={0.3} c="#aeb8c2" />
        <C p={[1.2, -0.05, 1.05]} r={0.05} h={0.35} rot={[X, 0, 0]} c="#aeb8c2" />
        <Tag n={5} at={[0, -0.2, 1.7]}>Charola de condensado</Tag>
      </Part>

      <Part d={[-2.4, 0, 0.9]}>
        <C p={[-3.0, 1.4, 1.0]} r={0.14} h={1.2} rot={[0, 0, X]} c={COLD} m={0.2} />
        <C p={[-3.0, 0.7, 1.0]} r={0.14} h={1.2} rot={[0, 0, X]} c={HOT} m={0.2} />
        {[1.4, 0.7].map((y, i) => (
          <group key={y}>
            <C p={[-3.7, y, 1.0]} r={0.2} h={0.3} rot={[0, 0, X]} c="#d9dee3" m={0.9} />
            <C p={[-3.95, y, 1.0]} r={0.14} h={0.25} rot={[0, 0, X]} c={i ? HOT : COLD} m={0.3} />
            <group position={[-3.35, y, 1.0]}><Valve p={[0, 0, 0]} c={i ? HOT : COLD} /></group>
          </group>
        ))}
        <Tag n={6} at={[-3.7, 2.6, 1.0]}>Mangueras con acople rápido y válvulas</Tag>
      </Part>

      <Part d={[2.4, 0, 0]}>
        <B p={[2.9, 1.0, 0]} s={[1.1, 1.2, 1.5]} c={AIR} m={0.3} o={0.65} />
        {[-0.55, 0.55].map((z) => (
          <group key={z}>
            <C p={[3.7, 1.0, z]} r={0.26} h={0.5} rot={[0, 0, X]} c="#d9dee3" m={0.6} />
            <Rods segs={[[v(3.95, 1.0, z), v(4.8, 0.45, z * 1.8)]]} r={0.2} c="#dfe4e8" />
            <B p={[4.95, 0.3, z * 1.9]} s={[0.7, 0.14, 0.7]} c="#f1f4f6" m={0.6} />
          </group>
        ))}
        <Tag n={7} at={[4.8, 1.4, 0]}>Plénum y salidas a los difusores</Tag>
      </Part>
    </group>
  )
}
