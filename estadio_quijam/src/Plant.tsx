import { useEffect, useMemo, useRef } from 'react'
import { type Group, type Material, type Mesh } from 'three'
import { Beams, Scatter, canvasTex, speckle, type Item, type Seg } from './parts'
import { B, C, Tor, Valve, X, v, type V3 } from './pieceKit'

// Chilled-water plant, a three-storey utility building with air-cooled chillers on the roof, thermal tanks, pumps and a transformer yard.
// Sizes follow typical equipment for the load; the layout is a proposal, not a survey.
const W = 70
const D = 40
const H = 26
const FLOOR = 8.5

function useTextures() {
  return useMemo(() => {
    const panel = canvasTex(256, (g, s) => {
      speckle(g, s, '#c9c6bd', 900, ['#bdbab1', '#d4d1c8', '#b5b2a9'])
      g.strokeStyle = 'rgba(80,80,76,0.45)'
      g.lineWidth = 2
      g.strokeRect(0, 0, s, s)
      g.beginPath()
      g.moveTo(s / 2, 0)
      g.lineTo(s / 2, s)
      g.stroke()
    })
    panel.repeat.set(W / 7, H / 7)
    const louver = canvasTex(128, (g, s) => {
      g.fillStyle = '#2b3036'
      g.fillRect(0, 0, s, s)
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i % 2 ? '#434b53' : '#1c2024'
        g.fillRect(0, (i * s) / 16, s, s / 32)
      }
    })
    louver.repeat.set(6, 3)
    const door = canvasTex(128, (g, s) => {
      g.fillStyle = '#d8d8d4'
      g.fillRect(0, 0, s, s)
      g.strokeStyle = 'rgba(90,90,90,0.7)'
      g.lineWidth = 2
      for (let i = 0; i < 12; i++) {
        g.beginPath()
        g.moveTo(0, (i * s) / 12)
        g.lineTo(s, (i * s) / 12)
        g.stroke()
      }
    })
    const shell = canvasTex(128, (g, s) => {
      speckle(g, s, '#dfe4e8', 500, ['#d2d8dd', '#eaeef1'])
      g.fillStyle = 'rgba(120,130,140,0.4)'
      g.fillRect(0, 0, s, 3)
    })
    shell.repeat.set(8, 4)
    return { panel, louver, door, shell }
  }, [])
}

function Fans({ items }: { items: Item[] }) {
  const blades = useMemo(() => items.flatMap((f, i) => Array.from({ length: 5 }, (_, k) => ({ p: [f.p[0], f.p[1] + 0.02, f.p[2]] as const, ry: (k / 5) * Math.PI * 2 + i, c: undefined }))), [items])
  return (
    <>
      <Scatter items={items.map((f) => ({ ...f, p: [f.p[0], f.p[1], f.p[2]] as const }))}>
        <cylinderGeometry args={[0.97, 0.97, 0.22, 16, 1, true]} />
        <meshStandardMaterial color="#59636d" metalness={0.7} roughness={0.4} side={2} />
      </Scatter>
      <Scatter items={blades}>
        <boxGeometry args={[0.9, 0.03, 0.2]} />
        <meshStandardMaterial color="#aab4bc" metalness={0.6} roughness={0.4} />
      </Scatter>
    </>
  )
}

// One air-cooled chiller: housing, V-coil banks, two rows of fans, control panel and pipe stubs.
function RoofChiller({ x, z }: { x: number; z: number }) {
  const fans: Item[] = useMemo(() => [-3.8, 0, 3.8].flatMap((dx) => [-1.15, 1.15].map((dz) => ({ p: [dx, 0.05, dz] as const, ry: 0 }))), [])
  return (
    <group position={[x, H + 0.4, z]}>
      <B p={[0, 1.2, 0]} s={[12.5, 2.4, 5.4]} c="#e3e7ea" m={0.5} r={0.4} />
      <B p={[0, 2.43, 0]} s={[12.6, 0.1, 5.5]} c="#59636d" m={0.6} />
      {[-1, 1].map((k) => <B key={k} p={[0, 1.4, k * 2.85]} s={[12.3, 2.3, 0.12]} c="#1c2024" m={0.3} r={0.8} rot={[k * 0.18, 0, 0]} />)}
      <group position={[0, 2.5, 0]}>
        <Fans items={fans} />
      </group>
      {[-3.8, 0, 3.8].flatMap((dx) => [-1.15, 1.15].map((dz) => <C key={`${dx}${dz}`} p={[dx, 2.47, dz]} r={0.98} h={0.04} c="#10161b" m={0.3} seg={16} />))}
      <B p={[6.4, 1.0, 0]} s={[0.5, 1.6, 1.2]} c="#10295c" m={0.3} />
      <B p={[6.66, 1.2, 0]} s={[0.04, 0.5, 0.7]} c="#0e8fe6" m={0} e="#0a5a9a" />
      {[-0.6, 0.6].map((dz) => <C key={dz} p={[-6.4, 0.9, dz]} r={0.2} h={0.6} rot={[0, 0, X]} c={dz < 0 ? '#2f7bff' : '#ff7a3d'} m={0.25} />)}
      {[-5.6, 5.6].flatMap((dx) => [-2, 2].map((dz) => <B key={`${dx}${dz}`} p={[dx, -0.15, dz]} s={[0.6, 0.3, 0.6]} c="#2b333b" />))}
    </group>
  )
}

function Tank({ x, z, h = 22, r = 6.5 }: { x: number; z: number; h?: number; r?: number }) {
  const t = useTextures()
  const welds = useMemo(() => [0.2, 0.4, 0.6, 0.8].map((f) => f * h), [h])
  return (
    <group position={[x, 0, z]}>
      <C p={[0, 0.5, 0]} r={r + 0.7} h={1} c="#8d8c86" m={0} rg={0.95} />
      <C p={[0, h / 2 + 1, 0]} r={r} h={h} c="#ffffff" map={t.shell} m={0.5} rg={0.35} seg={36} />
      {welds.map((y) => <Tor key={y} p={[0, y + 1, 0]} R={r + 0.02} r={0.07} rot={[X, 0, 0]} c="#b9c1c7" m={0.5} />)}
      <C p={[0, h + 1.25, 0]} r={r * 0.99} h={0.5} c="#cfd6db" m={0.5} seg={36} />
      <mesh position={[0, h + 1.5, 0]} castShadow>
        <sphereGeometry args={[r * 0.99, 28, 6, 0, Math.PI * 2, 0, 0.42]} />
        <meshStandardMaterial color="#e8ecef" metalness={0.6} roughness={0.3} />
      </mesh>
      <C p={[1.5, h + 3.2, 0]} r={0.35} h={1} c="#59636d" seg={12} />
      <Tor p={[0, h + 1.9, 0]} R={r * 0.97} r={0.05} rot={[X, 0, 0]} c="#c8102e" m={0.3} />
      <B p={[r + 0.1, h / 2 + 1, 0]} s={[0.12, h, 0.7]} c="#c8102e" m={0.3} />
      {Array.from({ length: Math.floor(h / 0.9) }, (_, i) => <B key={i} p={[r + 0.22, 1.4 + i * 0.9, 0]} s={[0.04, 0.05, 0.6]} c="#d4d9dd" />)}
      <B p={[r * 0.5, h + 1.9, r * 0.55]} s={[0.4, 0.05, 0.4]} c="#59636d" />
      <C p={[-r - 0.3, 2.2, 0]} r={0.5} h={2.2} rot={[0, 0, X]} c="#2f7bff" m={0.25} />
      <Valve p={[-r - 1.9, 2.2, 0]} />
      <C p={[-r - 0.3, h * 0.78, 0]} r={0.4} h={2} rot={[0, 0, X]} c="#ff7a3d" m={0.25} />
    </group>
  )
}

function Transformers({ x, z }: { x: number; z: number }) {
  const fins = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ p: [-1.4 + i * 0.22, 1.5, 1.35] as const })), [])
  const fence: Seg[] = useMemo(() => {
    const out: Seg[] = []
    for (let i = 0; i <= 12; i++) out.push([v(-9 + i * 1.5, 0, -6), v(-9 + i * 1.5, 2.4, -6)], [v(-9 + i * 1.5, 0, 6), v(-9 + i * 1.5, 2.4, 6)])
    for (let i = 0; i <= 8; i++) out.push([v(-9, 0, -6 + i * 1.5), v(-9, 2.4, -6 + i * 1.5)], [v(9, 0, -6 + i * 1.5), v(9, 2.4, -6 + i * 1.5)])
    for (const y of [0.4, 1.4, 2.4]) out.push([v(-9, y, -6), v(9, y, -6)], [v(-9, y, 6), v(9, y, 6)], [v(-9, y, -6), v(-9, y, 6)], [v(9, y, -6), v(9, y, 6)])
    return out
  }, [])
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0.05, 0]} s={[18, 0.1, 12]} c="#7a7d80" m={0} r={0.95} />
      <Beams segs={fence} radius={0.04} color="#9aa3ab" />
      {[-4.5, 4.5].map((dx) => (
        <group key={dx} position={[dx, 0, 0]}>
          <B p={[0, 1.4, 0]} s={[3.4, 2.2, 2.4]} c="#6f8f6a" m={0.4} r={0.55} />
          <group position={[0, 0, 0]}>
            <Scatter items={fins}><boxGeometry args={[0.07, 2.0, 0.5]} /><meshStandardMaterial color="#5e7f5a" metalness={0.4} roughness={0.6} /></Scatter>
          </group>
          {[-1, 0, 1].map((k) => <C key={k} p={[k * 0.9, 3.0, 0]} r={0.14} h={1.1} c="#d9dee3" m={0.1} rg={0.5} seg={8} />)}
          <B p={[0, 2.55, 0]} s={[3.5, 0.15, 2.5]} c="#59636d" />
        </group>
      ))}
    </group>
  )
}

export function Plant() {
  const t = useTextures()
  const root = useRef<Group>(null)
  // keep the plant readable (not ghosted to near zero) in the cooling view, where it is a main actor
  useEffect(() => {
    root.current!.traverse((o) => {
      const m = (o as Mesh).material as Material | undefined
      if (m && m.userData.keep === undefined) m.userData.keep = 0.85
    })
  }, [])
  const roofRail: Seg[] = useMemo(() => {
    const out: Seg[] = []
    const x = W / 2 + 0.2
    const z = D / 2 + 0.2
    for (let i = -x; i <= x; i += 3.5) out.push([v(i, H, -z), v(i, H + 1.1, -z)], [v(i, H, z), v(i, H + 1.1, z)])
    for (let i = -z; i <= z; i += 3.5) out.push([v(-x, H, i), v(-x, H + 1.1, i)], [v(x, H, i), v(x, H + 1.1, i)])
    out.push([v(-x, H + 1.1, -z), v(x, H + 1.1, -z)], [v(-x, H + 1.1, z), v(x, H + 1.1, z)], [v(-x, H + 1.1, -z), v(-x, H + 1.1, z)], [v(x, H + 1.1, -z), v(x, H + 1.1, z)])
    return out
  }, [])
  // header pipes run along the roof and drop through it next to the chillers
  const roofPipes: { p: V3; len: number; c: string; z: number }[] = [
    { p: [0, H + 0.9, -14], len: 64, c: '#2f7bff', z: -14 },
    { p: [0, H + 0.9, -12.8], len: 64, c: '#ff7a3d', z: -12.8 },
  ]
  const winX = useMemo(() => Array.from({ length: 14 }, (_, i) => -31.5 + i * 4.85), [])
  return (
    <group ref={root}>
      <B p={[0, H / 2, 0]} s={[W, H, D]} c="#c9c6bd" map={t.panel} m={0} r={0.85} />
      {[1, 2].map((f) => <B key={f} p={[0, f * FLOOR, 0]} s={[W + 0.7, 0.55, D + 0.7]} c="#e9e6df" m={0} r={0.7} />)}
      <B p={[0, H + 0.35, 0]} s={[W + 0.9, 0.7, D + 0.9]} c="#d8d5cc" m={0} r={0.8} />
      <B p={[0, 0.3, 0]} s={[W + 0.5, 0.6, D + 0.5]} c="#8d8c86" m={0} r={0.9} />

      {/* front (toward the avenue): window ribbons, glazed entrance with canopy */}
      {[0, 1, 2].map((f) => (
        <group key={f}>
          <B p={[-6, f * FLOOR + 5.2, -D / 2 - 0.05]} s={[50, 2.6, 0.2]} c="#25384a" m={0.6} r={0.12} />
          {winX.map((x) => x > -30 && x < 19 && <B key={x} p={[x, f * FLOOR + 5.2, -D / 2 - 0.2]} s={[0.12, 2.7, 0.15]} c="#e9e6df" m={0.2} />)}
          <B p={[-6, f * FLOOR + 6.6, -D / 2 - 0.5]} s={[50, 0.14, 1.0]} c="#e9e6df" m={0.2} />
        </group>
      ))}
      <B p={[26, 4, -D / 2 - 0.05]} s={[12, 7, 0.2]} c="#2b3036" map={t.louver} m={0.2} r={0.6} />
      <B p={[-6, 3, -D / 2 - 0.6]} s={[10, 0.35, 3.2]} c="#10295c" m={0.3} />
      <B p={[-6, 1.5, -D / 2 - 0.05]} s={[7, 3, 0.2]} c="#2d4558" m={0.6} r={0.1} />
      <B p={[-6, 1.5, -D / 2 - 0.2]} s={[0.15, 3.1, 0.2]} c="#e9e6df" />
      <B p={[-6, 3.6, -D / 2 - 0.2]} s={[5, 0.5, 0.15]} c="#c8102e" m={0.1} e="#6a0a18" />

      {/* long side and back: ventilation louvers */}
      {[-1, 1].map((k) => <B key={k} p={[k * 20, 9, D / 2 + 0.05]} s={[16, 11, 0.2]} c="#2b3036" map={t.louver} m={0.2} r={0.6} />)}
      <B p={[0, 4.2, D / 2 + 0.05]} s={[10, 7.5, 0.2]} c="#d8d8d4" map={t.door} m={0.3} r={0.5} />

      {/* loading dock on the east end */}
      {[-12, 0, 12].map((z) => (
        <group key={z}>
          <B p={[W / 2 + 0.05, 3.2, z]} s={[0.2, 5.4, 7]} c="#d8d8d4" map={t.door} m={0.3} r={0.5} />
          <B p={[W / 2 + 0.5, 0.5, z]} s={[1, 1, 7.4]} c="#7a7d80" m={0} r={0.9} />
          <B p={[W / 2 + 0.7, 0.9, z - 3.4]} s={[0.4, 0.4, 0.4]} c="#10161b" />
          <B p={[W / 2 + 0.7, 0.9, z + 3.4]} s={[0.4, 0.4, 0.4]} c="#10161b" />
        </group>
      ))}
      <B p={[W / 2 + 2.8, 6.4, 0]} s={[5.6, 0.3, 36]} c="#10295c" m={0.3} />
      {[-17, 17].map((z) => <C key={z} p={[W / 2 + 5.4, 3.2, z]} r={0.2} h={6.4} c="#aeb8c2" seg={10} />)}

      {/* roof */}
      <Beams segs={roofRail} radius={0.05} color="#d9dee3" />
      {[[-24, -6], [-8, -6], [8, -6], [24, -6], [-24, 10], [-8, 10], [8, 10], [24, 10]].map(([x, z]) => <RoofChiller key={`${x}${z}`} x={x} z={z} />)}
      {roofPipes.map((p) => <C key={p.c} p={p.p} r={0.28} h={p.len} rot={[0, 0, X]} c={p.c} m={0.25} rg={0.45} />)}
      {[-24, -8, 8, 24].flatMap((x) => [-14, -12.8].map((z) => <B key={`${x}${z}`} p={[x, H + 0.4, z]} s={[0.4, 0.9, 0.4]} c="#59636d" />))}
      <B p={[-31, H + 2.5, 15]} s={[5, 4.2, 5]} c="#e9e6df" m={0} r={0.7} />
      <B p={[-31, H + 2.2, 12.45]} s={[1.3, 2.9, 0.1]} c="#2b333b" m={0.5} />
      {[-28, -16].map((x) => <C key={x} p={[x, H + 1.5, 16]} r={0.5} h={2.5} c="#9aa3ab" m={0.6} seg={14} />)}
      {[-28, -16].map((x) => <C key={`c${x}`} p={[x, H + 2.9, 16]} r={0.62} h={0.18} c="#59636d" seg={14} />)}

      {/* pipes leave through the front and go underground at a manhole */}
      <C p={[-6, 1.4, -D / 2 - 3]} r={0.55} h={2.8} c="#2f7bff" m={0.25} />
      <C p={[-3.6, 1.4, -D / 2 - 3]} r={0.5} h={2.8} c="#ff7a3d" m={0.25} />
      <C p={[-6, 2.5, -D / 2 - 1.5]} r={0.55} h={3} rot={[X, 0, 0]} c="#2f7bff" m={0.25} />
      <C p={[-3.6, 2.5, -D / 2 - 1.5]} r={0.5} h={3} rot={[X, 0, 0]} c="#ff7a3d" m={0.25} />
      {[-6, -3.6].map((x) => <Tor key={x} p={[x, 2.8, -D / 2 - 3]} R={0.35} r={0.5} arc={X} rot={[0, X, 0]} c={x < -5 ? '#2f7bff' : '#ff7a3d'} m={0.25} />)}
      {[-D / 2 - 8, -D / 2 - 12].map((z) => <C key={z} p={[-4.8, 0.03, z]} r={1.1} h={0.08} c="#3a3d40" m={0.5} seg={20} />)}

      {/* tanks, pump skid, transformers */}
      {[-14, 0, 14].map((z) => <Tank key={z} x={52} z={z + 6} />)}
      <group position={[38, 0, 24]}>
        <B p={[0, 0.2, 0]} s={[9, 0.4, 4]} c="#7a7d80" m={0} r={0.9} />
        {[-3, 0, 3].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <C p={[0, 1.1, 0]} r={0.55} h={1.4} rot={[0, 0, X]} c="#10295c" m={0.4} seg={16} />
            <C p={[-0.95, 1.1, 0]} r={0.7} h={0.8} rot={[0, 0, X]} c="#aeb8c2" seg={16} />
            <C p={[0.1, 1.9, 0]} r={0.22} h={1.4} c="#2f7bff" m={0.25} />
          </group>
        ))}
        <C p={[0, 2.6, 0]} r={0.3} h={9} rot={[0, 0, X]} c="#2f7bff" m={0.25} />
      </group>
      <Transformers x={-52} z={-34} />
    </group>
  )
}
