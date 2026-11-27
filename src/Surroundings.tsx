import { useMemo } from 'react'
import { BackSide, BoxGeometry, CanvasTexture, DoubleSide, ExtrudeGeometry, Path, Shape, ShapeGeometry, Vector3, type Texture } from 'three'
import { curvePoint } from './geometry'
import { B, C } from './pieceKit'
import { Beams, canvasTex, rng, Scatter, speckle, type Item, type Seg } from './parts'
import { Vehicles, type Pose } from './Vehicles'
import { TOD, type Tod } from './lighting'
import { Plant } from './Plant'

// Layout around the stadium, from the news and photos: Troncal Murillo (calle 45) with the Transmetro platform in front,
// calle 46 behind with the car parks, the Circunvalar-side streets east and west, and a dense low-rise neighbourhood beyond.
// Orientation is approximate.
export const PLANT = new Vector3(-70, 0, 215)
const AV = { z0: 145, z1: 183, zc: 164 }
const EAST = { x0: 168, x1: 182 }
const NORTH = { z0: -160, z1: -146 }
const LOTS = [
  { x: -225, z: 0, w: 70, d: 150, rot: 0, seed: 21 },
  { x: 0, z: -210, w: 70, d: 150, rot: Math.PI / 2, seed: 33 },
]
const PALETTE = ['#d8d8d8', '#2b2b2f', '#a8322d', '#2f5d9c', '#e9e5da', '#6b6f73', '#f2c200', '#f2c200', '#1f6f4a']
const NAVY = '#16275e'
// Street rectangles [x, z, width, depth] that no house block may overlap.
const STREETS = [[0, 164, 680, 38], [175, -7.5, 14, 305], [-175, -7.5, 14, 305], [0, -153, 336, 14]]

// Flat plate between two offsets of the bowl curve (or out to a disc), lying on the ground.
function plate(oIn: number, outer: number | 'disc', radius = 340) {
  const trace = (path: Path, o: number) => {
    for (let i = 0; i < 160; i++) {
      const [x, z] = curvePoint((i / 160) * Math.PI * 2, o)
      i ? path.lineTo(x, -z) : path.moveTo(x, -z)
    }
  }
  const s = new Shape()
  if (outer === 'disc') s.absarc(0, 0, radius, 0, Math.PI * 2, false)
  else trace(s, outer)
  const hole = new Path()
  trace(hole, oIn)
  s.holes.push(hole)
  const g = new ShapeGeometry(s)
  g.rotateX(-Math.PI / 2)
  return g
}

function Plate({ oIn, outer, y, color, map }: { oIn: number; outer: number | 'disc'; y: number; color?: string; map?: Texture }) {
  const geo = useMemo(() => plate(oIn, outer), [oIn, outer])
  return (
    <mesh geometry={geo} position={[0, y, 0]} receiveShadow>
      <meshStandardMaterial color={color} map={map} side={DoubleSide} roughness={0.92} />
    </mesh>
  )
}

// Axis-aligned flat rectangle with UVs in meters, so textures keep their scale.
function Rect({ x, z, w, d, y, map, color }: { x: number; z: number; w: number; d: number; y: number; map?: Texture; color?: string }) {
  const geo = useMemo(() => {
    const s = new Shape()
    s.moveTo(-w / 2, -d / 2)
    s.lineTo(w / 2, -d / 2)
    s.lineTo(w / 2, d / 2)
    s.lineTo(-w / 2, d / 2)
    s.closePath()
    const g = new ShapeGeometry(s)
    g.rotateX(-Math.PI / 2)
    return g
  }, [w, d])
  return (
    <mesh geometry={geo} position={[x, y, z]} receiveShadow>
      <meshStandardMaterial color={color} map={map} side={DoubleSide} roughness={0.92} />
    </mesh>
  )
}

function useTextures() {
  return useMemo(
    () => ({
      grass: canvasTex(256, (g, s) => speckle(g, s, '#6d8d4b', 2600, ['#5d7c3f', '#7a9a55', '#4f6e36', '#86a561']), 28),
      asphalt: canvasTex(256, (g, s) => speckle(g, s, '#3a3c40', 2400, ['#2f3134', '#45474b', '#505358']), 20),
      // the multicolour concrete pavers of the Transmetro sidewalks and the esplanade, 0.5 m each
      pavers: canvasTex(
        256,
        (g, s) => {
          const r = rng(4)
          const cols = ['#8f9a8d', '#a87c78', '#c9b27a', '#b8b8b2', '#9aa3a0']
          const n = 16
          for (let i = 0; i < n; i++)
            for (let j = 0; j < n; j++) {
              g.fillStyle = cols[Math.floor(r() * cols.length)]
              g.fillRect((i * s) / n, (j * s) / n, s / n, s / n)
            }
          g.strokeStyle = 'rgba(70,72,70,0.5)'
          g.lineWidth = 1
          for (let i = 0; i <= n; i++) {
            g.beginPath()
            g.moveTo((i * s) / n, 0)
            g.lineTo((i * s) / n, s)
            g.moveTo(0, (i * s) / n)
            g.lineTo(s, (i * s) / n)
            g.stroke()
          }
        },
        8,
      ),
    }),
    [],
  )
}

function Sky({ tod }: { tod: Tod }) {
  const tex = useMemo(() => {
    const t = canvasTex(256, (g, s) => {
      const grad = g.createLinearGradient(0, 0, 0, s)
      const [top, mid, hor] = TOD[tod].sky
      grad.addColorStop(0, top)
      grad.addColorStop(0.5, mid)
      grad.addColorStop(0.62, hor)
      grad.addColorStop(1, hor)
      g.fillStyle = grad
      g.fillRect(0, 0, s, s)
      if (tod !== 'noche') {
        const r = rng(9)
        for (let i = 0; i < 10; i++) {
          const rad = s * (0.05 + r() * 0.05)
          g.save()
          g.translate(r() * s, s * (0.26 + r() * 0.26))
          g.scale(2.8, 1)
          const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad)
          gr.addColorStop(0, tod === 'atardecer' ? 'rgba(255,215,185,0.75)' : 'rgba(255,255,255,0.8)')
          gr.addColorStop(1, 'rgba(255,255,255,0)')
          g.fillStyle = gr
          g.beginPath()
          g.arc(0, 0, rad, 0, Math.PI * 2)
          g.fill()
          g.restore()
        }
      }
    })
    t.repeat.set(1, 1)
    return t
  }, [tod])
  return (
    <mesh>
      <sphereGeometry args={[380, 24, 16]} />
      <meshBasicMaterial map={tex} side={BackSide} fog={false} depthWrite={false} userData={{ sky: true }} />
    </mesh>
  )
}

// Cobra-head street lamps on curved arms, both sides of a street.
function lampsAlong(points: [number, number, number][]) {
  const poles: Seg[] = []
  const heads: Item[] = []
  for (const [x, z, dir] of points) {
    poles.push([new Vector3(x, 0, z), new Vector3(x, 9.5, z)], [new Vector3(x, 9.5, z), new Vector3(x, 10.4, z + dir * 1.8)], [new Vector3(x, 10.4, z + dir * 1.8), new Vector3(x, 10.2, z + dir * 3.4)])
    heads.push({ p: [x, 10.1, z + dir * 3.4], s: [1.6, 0.25, 0.7] })
  }
  return { poles, heads }
}

function laneX(i: number, speed: number, time: number, dir: number, span = 640) {
  return ((((i * 0.173 + dir * time * speed) % 1) + 1) % 1) * span - span / 2
}

// Avenue traffic: mixed lanes with cars and taxis, and the articulated navy Transmetro buses in the centre lanes.
function AvenueTraffic() {
  const cars = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ i, z: [152.2, 156.7, 171.2, 175.7][i % 4], dir: i % 4 < 2 ? 1 : -1 })), [])
  const buses = useMemo(() => Array.from({ length: 6 }, (_, i) => ({ i, z: i % 2 ? 167.5 : 160.5, dir: i % 2 ? -1 : 1 })), [])
  const side = useMemo(() => Array.from({ length: 6 }, (_, i) => ({ i, x: i % 2 ? 175.3 : -175.3, dir: i % 4 < 2 ? 1 : -1 })), [])
  return (
    <>
      <Vehicles kind="car" count={cars.length} animated pose={(k, t): Pose => ({ x: laneX(cars[k].i, 0.011, t, cars[k].dir), z: cars[k].z, rot: (cars[k].dir * Math.PI) / 2, color: PALETTE[(cars[k].i * 3) % PALETTE.length] })} />
      <Vehicles kind="bus" count={buses.length} animated pose={(k, t): Pose => ({ x: laneX(buses[k].i + 1, 0.009, t, buses[k].dir), z: buses[k].z, rot: (buses[k].dir * Math.PI) / 2, color: NAVY })} />
      <Vehicles kind="car" count={side.length} animated pose={(k, t): Pose => ({ x: side[k].x + (side[k].dir > 0 ? 3.4 : -3.4), z: -160 + (((side[k].i * 0.31 + side[k].dir * t * 0.01 + 4) % 1) * 305), rot: side[k].dir > 0 ? 0 : Math.PI, color: PALETTE[(side[k].i * 2 + 1) % PALETTE.length] })} />
    </>
  )
}

function Avenue() {
  const tx = useTextures()
  const { dashes, stripes, lamps, trees, treeTrunks, marks } = useMemo(() => {
    const dashes: Item[] = []
    for (let x = -330; x < 330; x += 6) dashes.push({ p: [x, 0.03, 154.5], s: [3, 0.03, 0.25] }, { p: [x, 0.03, 173.5], s: [3, 0.03, 0.25] })
    for (let z = -150; z < 140; z += 6) dashes.push({ p: [175, 0.03, z], s: [0.25, 0.03, 3] }, { p: [-175, 0.03, z], s: [0.25, 0.03, 3] })
    for (let x = -150; x < 150; x += 6) dashes.push({ p: [x, 0.03, -153], s: [3, 0.03, 0.25] })
    const stripes: Item[] = []
    for (let x = -43; x <= -37; x += 1.1) stripes.push({ p: [x, 0.035, 164], s: [0.55, 0.03, 36] })
    const pts: [number, number, number][] = []
    for (let x = -322; x <= 322; x += 28) pts.push([x, 145.8, 1], [x, 182.2, -1])
    const lamps = lampsAlong(pts)
    const r = rng(15)
    const trees: Item[] = []
    const treeTrunks: Item[] = []
    const greens = ['#3f7a3a', '#4a8a3f', '#356b33', '#58994a']
    const addTree = (x: number, z: number) => {
      const k = 0.8 + r() * 0.5
      treeTrunks.push({ p: [x, 2.8 * k, z], s: [0.55 * k, 0.5 * k, 0.55 * k] })
      ;([[0, 8.5, 0, 1], [2.1, 7.4, 1.1, 0.72], [-2, 7.8, -1.2, 0.78]] as const).forEach(([dx, y, dz, m], j) => trees.push({ p: [x + dx * k, y * k, z + dz * k], s: [k * m, k * m, k * m], c: greens[(j + Math.floor(r() * 4)) % 4] }))
    }
    for (let x = -322; x <= 322; x += 15) {
      if (Math.abs(x + 110) < 8) continue
      addTree(x + (r() - 0.5) * 3, 147.2)
      addTree(x + (r() - 0.5) * 3, 180.8)
    }
    for (let z = -140; z <= 130; z += 16) {
      addTree(168 - 2.4, z)
      addTree(182 + 2.4, z)
      addTree(-168 + 2.4, z)
      addTree(-182 - 2.4, z)
    }
    const marks: Item[] = []
    return { dashes, stripes, lamps, trees, treeTrunks, marks }
  }, [])
  const ad = useMemo(
    () =>
      canvasTex(256, (g, s) => {
        const r = rng(8)
        const cols = ['#c8102e', '#10295c', '#f2c200', '#ffffff', '#16a34a']
        for (let i = 0; i < 6; i++) {
          g.fillStyle = cols[Math.floor(r() * cols.length)]
          g.fillRect(0, (i * s) / 6, s, s / 6)
        }
        g.fillStyle = 'rgba(255,255,255,0.4)'
        g.fillRect(s * 0.1, s * 0.4, s * 0.8, 14)
      }),
    [],
  )
  void marks
  return (
    <group>
      <Rect x={0} z={AV.zc} w={680} d={AV.z1 - AV.z0} y={-0.04} map={tx.asphalt} />
      <Rect x={0} z={147.5} w={680} d={5} y={0.02} map={tx.pavers} />
      <Rect x={0} z={180.5} w={680} d={5} y={0.02} map={tx.pavers} />
      <Rect x={0} z={160.5} w={680} d={3} y={-0.02} color="#8a9096" />
      <Rect x={0} z={167.5} w={680} d={3} y={-0.02} color="#8a9096" />
      <Rect x={0} z={159} w={680} d={0.25} y={0.0} color="#f2f2f2" />
      <Rect x={0} z={169} w={680} d={0.25} y={0.0} color="#f2f2f2" />
      <Rect x={EAST.x0 + 7} z={-7.5} w={14} d={305} y={-0.04} map={tx.asphalt} />
      <Rect x={-(EAST.x0 + 7)} z={-7.5} w={14} d={305} y={-0.04} map={tx.asphalt} />
      <Rect x={0} z={(NORTH.z0 + NORTH.z1) / 2} w={336} d={NORTH.z1 - NORTH.z0} y={-0.04} map={tx.asphalt} />
      {[-1, 1].map((k) => <Rect key={k} x={k * (EAST.x0 + 7 + 9)} z={-7.5} w={4} d={305} y={0.02} map={tx.pavers} />)}
      {[-1, 1].map((k) => <Rect key={k} x={k * (EAST.x0 + 7 - 9)} z={-7.5} w={4} d={305} y={0.02} map={tx.pavers} />)}

      <Scatter items={dashes}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#f2f2f2" roughness={0.8} /></Scatter>
      <Scatter items={stripes}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#f5f5f5" roughness={0.8} /></Scatter>

      {/* Transmetro station between the two bus lanes, in front of the main entrance */}
      <B p={[0, 0.22, AV.zc]} s={[64, 0.44, 4.4]} c="#c9c5ba" m={0} r={0.95} />
      <B p={[0, 4.0, AV.zc]} s={[66, 0.14, 7.2]} c="#dfe8ef" m={0.5} r={0.4} rot={[0.05, 0, 0]} />
      <B p={[0, 4.55, AV.zc]} s={[12, 0.7, 0.15]} c="#1f5fbf" m={0.3} />
      {Array.from({ length: 10 }, (_, i) => -30 + i * 6.67).flatMap((x) => [162.3, 165.7].map((z) => <C key={`${x}${z}`} p={[x, 2.2, z]} r={0.16} h={3.7} c="#2a6fd0" m={0.3} seg={12} />))}
      {[162.1, 165.9].map((z) => <B key={z} p={[0, 1.6, z]} s={[64, 2.4, 0.06]} c="#bfe0f2" m={0.1} r={0.1} o={0.3} />)}
      {[-1, 1].map((k) => <B key={k} p={[k * 38, 0.2, AV.zc]} s={[12, 0.3, 4.4]} c="#c9c5ba" m={0} rot={[0, 0, -k * 0.035]} />)}

      <Beams segs={lamps.poles} radius={0.16} color="#9aa3ab" />
      <Scatter items={lamps.heads}><boxGeometry args={[1, 1, 1]} /><meshBasicMaterial color="#fff4d0" toneMapped={false} /></Scatter>
      <Scatter items={treeTrunks}><cylinderGeometry args={[0.4, 0.5, 5.6, 6]} /><meshStandardMaterial color="#6b4f35" /></Scatter>
      <Scatter items={trees}><sphereGeometry args={[4, 7, 5]} /><meshStandardMaterial roughness={0.9} /></Scatter>

      {/* roadside billboard on two posts */}
      {[-8, 8].map((dx) => <C key={dx} p={[130 + dx, 6, 192]} r={0.5} h={12} c="#2b333b" m={0.4} />)}
      <B p={[130, 13, 191.6]} s={[22, 8, 0.5]} c="#ffffff" map={ad} m={0.1} r={0.6} />

      {/* footbridge over the avenue */}
      <B p={[-110, 6.5, AV.zc]} s={[3.2, 0.5, 50]} c="#aeb4ba" m={0.3} />
      <B p={[-110, 6.4, 125]} s={[3.2, 0.4, 25.5]} c="#aeb4ba" m={0.3} rot={[-0.255, 0, 0]} />
      <B p={[-110, 6.4, 203]} s={[3.2, 0.4, 25.5]} c="#aeb4ba" m={0.3} rot={[0.255, 0, 0]} />
      {[AV.z0 - 1, AV.zc, AV.z1 + 1].map((z) => <C key={z} p={[-110, 3.2, z]} r={0.5} h={6.4} c="#8d949a" m={0.2} />)}
      {[-1.5, 1.5].map((dx) => <B key={dx} p={[-110 + dx, 7.5, AV.zc]} s={[0.08, 1.2, 50]} c="#d9dee3" m={0.5} />)}
      <B p={[-110, 9.6, AV.zc]} s={[3.9, 0.1, 50]} c="#cfe6f2" m={0.2} o={0.45} />
    </group>
  )
}

// Car park with painted bays and parked cars. Bays are 5 x 2.5 m in double rows with a 6 m aisle.
function Lot({ x, z, w, d, rot, seed }: (typeof LOTS)[number]) {
  const tex = useMemo(() => {
    const PXM = 6
    const c = document.createElement('canvas')
    c.width = w * PXM
    c.height = d * PXM
    const g = c.getContext('2d')!
    g.fillStyle = '#47494d'
    g.fillRect(0, 0, c.width, c.height)
    const r = rng(seed)
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = r() > 0.5 ? '#3e4044' : '#55575b'
      g.fillRect(r() * c.width, r() * c.height, 2, 2)
    }
    g.strokeStyle = '#e6e6e6'
    g.lineWidth = 2
    for (let x0 = 3; x0 + 16 <= w; x0 += 16)
      for (const bx of [x0, x0 + 11])
        for (let k = 0; k <= Math.floor(d / 2.5); k++) {
          g.beginPath()
          g.moveTo(bx * PXM, k * 2.5 * PXM)
          g.lineTo((bx + 5) * PXM, k * 2.5 * PXM)
          g.stroke()
        }
    const t = new CanvasTexture(c)
    t.needsUpdate = true
    return t
  }, [w, d, seed])
  const poses = useMemo(() => {
    const r = rng(seed + 1)
    const out: Pose[] = []
    const cos = Math.cos(rot)
    const sin = Math.sin(rot)
    for (let x0 = 3; x0 + 16 <= w; x0 += 16)
      for (const [bx, face] of [[x0 + 2.5, Math.PI / 2], [x0 + 13.5, -Math.PI / 2]] as const)
        for (let k = 0; k < Math.floor(d / 2.5); k++) {
          if (r() < 0.28) continue
          const lx = bx - w / 2
          const lz = k * 2.5 + 1.25 - d / 2
          out.push({ x: x + lx * cos + lz * sin, z: z - lx * sin + lz * cos, rot: face + rot, color: PALETTE[Math.floor(r() * PALETTE.length)] })
        }
    return out
  }, [w, d, rot, x, z, seed])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, rot]} position={[x, 0.0, z]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      <Vehicles kind="car" count={poses.length} pose={(i) => poses[i]} />
    </group>
  )
}

// Houses: stucco in pastel and white, one door at street level, grilled windows, balconies upstairs, terracotta or zinc roofs.
function useHouseTex(floors: number) {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 128
    c.height = 128 * floors
    const g = c.getContext('2d')!
    g.fillStyle = '#f3efe6'
    g.fillRect(0, 0, 128, c.height)
    for (let f = 0; f < floors; f++) {
      const y0 = (floors - 1 - f) * 128
      g.fillStyle = '#d6d0c2'
      g.fillRect(0, y0 + 122, 128, 6)
      const win = (x: number, w: number, h: number) => {
        g.fillStyle = '#e9e5d9'
        g.fillRect(x - 3, y0 + 26, w + 6, h + 6)
        g.fillStyle = '#26333f'
        g.fillRect(x, y0 + 29, w, h)
        g.strokeStyle = '#111'
        g.lineWidth = 1.5
        for (let k = 1; k < 4; k++) {
          g.beginPath()
          g.moveTo(x + (w * k) / 4, y0 + 29)
          g.lineTo(x + (w * k) / 4, y0 + 29 + h)
          g.stroke()
        }
      }
      if (f === 0) {
        win(12, 34, 52)
        g.fillStyle = '#5a3b22'
        g.beginPath()
        g.moveTo(70, y0 + 122)
        g.lineTo(70, y0 + 52)
        g.arc(86, y0 + 52, 16, Math.PI, 0)
        g.lineTo(102, y0 + 122)
        g.closePath()
        g.fill()
      } else {
        win(12, 34, 52)
        win(76, 34, 52)
        g.fillStyle = '#c9c3b4'
        g.fillRect(8, y0 + 100, 112, 8)
        g.strokeStyle = '#222'
        for (let k = 0; k < 12; k++) {
          g.beginPath()
          g.moveTo(10 + k * 9.5, y0 + 108)
          g.lineTo(10 + k * 9.5, y0 + 122)
          g.stroke()
        }
      }
    }
    const t = new CanvasTexture(c)
    t.needsUpdate = true
    t.colorSpace = 'srgb'
    return t
  }, [floors])
}

function useWindowTex(floors: number, base: string) {
  return useMemo(() => {
    const t = canvasTex(128, (g, sz) => {
      g.fillStyle = base
      g.fillRect(0, 0, sz, sz)
      g.fillStyle = '#2c3a47'
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) g.fillRect(8 + c * 30, 8 + r * 30, 18, 16)
    })
    t.repeat.set(3, floors / 4)
    return t
  }, [floors, base])
}

function useGableGeometry() {
  return useMemo(() => {
    const sh = new Shape()
    sh.moveTo(-0.5, 0)
    sh.lineTo(0.5, 0)
    sh.lineTo(0, 1)
    sh.closePath()
    const g = new ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false })
    g.translate(0, 0, -0.5)
    return g
  }, [])
}

const overlaps = (cx: number, cz: number, x0: number, x1: number, z0: number, z1: number) => cx + 30 > x0 && cx - 30 < x1 && cz + 30 > z0 && cz - 30 < z1

// Dense low-rise neighbourhood: attached houses in rows, gable or flat roofs with water tanks, a few apartment blocks.
function City() {
  const hi22 = useWindowTex(7, '#d6d0c4')
  const hi34 = useWindowTex(11, '#c9ccd0')
  const hi48 = useWindowTex(15, '#d9c9b8')
  const h1 = useHouseTex(1)
  const h2 = useHouseTex(2)
  const h3 = useHouseTex(3)
  const gable = useGableGeometry()
  const d = useMemo(() => {
    const r = rng(5)
    const houses: Record<1 | 2 | 3, Item[]> = { 1: [], 2: [], 3: [] }
    const gables: Item[] = []
    const flats: Item[] = []
    const tanks: Item[] = []
    const plots: Item[] = []
    const treeTrunks: Item[] = []
    const treeCrowns: Item[] = []
    const tall: Record<22 | 34 | 48, Item[]> = { 22: [], 34: [], 48: [] }
    const walls = ['#f6f2e9', '#f0e4cf', '#e3c9a8', '#efe9df', '#e9c2a6', '#cfd8d2', '#f2d98a', '#e8b4a0']
    const tiles = ['#b5532f', '#a44a2a', '#8c8f92', '#c2663a', '#9aa0a3']
    const tankColors = ['#222428', '#2f5d9c', '#8a8d90']
    const S = 70
    const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
    for (let gx = -6; gx <= 6; gx++)
      for (let gz = -6; gz <= 6; gz++) {
        const cx = gx * S
        const cz = gz * S + 15
        if ((cx / 225) ** 2 + (cz / 200) ** 2 < 1) continue
        if (STREETS.some(([rx, rz, rw, rd]) => Math.abs(cx - rx) < rw / 2 + 30 && Math.abs(cz - rz) < rd / 2 + 30)) continue
        if (LOTS.some((l) => (l.rot ? overlaps(cx, cz, l.x - l.d / 2 - 4, l.x + l.d / 2 + 4, l.z - l.w / 2 - 4, l.z + l.w / 2 + 4) : overlaps(cx, cz, l.x - l.w / 2 - 4, l.x + l.w / 2 + 4, l.z - l.d / 2 - 4, l.z + l.d / 2 + 4)))) continue
        if (Math.hypot(cx - PLANT.x, cz - PLANT.z) < 85 || Math.hypot(cx, cz) > 335) continue
        plots.push({ p: [cx, -0.15, cz], s: [56, 0.3, 56], c: '#b9ae97' })
        const rot = (gx + gz) % 2 !== 0
        const ry = rot ? Math.PI / 2 : 0
        const world = (lx: number, lz: number) => [cx + (rot ? lz : lx), cz + (rot ? -lx : lz)] as const
        for (const [cxs, czs] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
          const [tx, tz] = world(cxs * 28, czs * 28)
          const sc = 0.5 + r() * 0.3
          treeTrunks.push({ p: [tx, 1.6, tz], s: [0.6, 0.55, 0.6] })
          treeCrowns.push({ p: [tx, 5, tz], s: [sc, sc, sc] })
        }
        for (const z0 of [-14, 14]) {
          let x = -27
          while (x < 22) {
            if (r() < 0.1 && x < 12) {
              const h = ([22, 34, 48] as const)[Math.floor(r() * 3)]
              const [wx, wz] = world(x + 7, z0)
              tall[h].push({ p: [wx, h / 2, wz], s: [14, h, 16], ry, c: '#ffffff' })
              x += 14
              continue
            }
            const w = Math.min(7 + r() * 3, 27 - x)
            const fl = ([1, 2, 2, 3] as const)[Math.floor(r() * 4)]
            const h = 3.4 * fl
            const [wx, wz] = world(x + w / 2, z0)
            houses[fl].push({ p: [wx, h / 2, wz], s: [w, h, 14], ry, c: pick(walls) })
            if (r() < 0.5) {
              gables.push({ p: [wx, h, wz], s: [w + 0.6, 2.2, 15], ry, c: pick(tiles) })
            } else {
              flats.push({ p: [wx, h + 0.3, wz], s: [w + 0.3, 0.6, 14.3], ry, c: '#cfcac0' })
              if (r() < 0.6) {
                const [tkx, tkz] = world(x + w / 2 + (r() - 0.5) * w * 0.5, z0 + (r() - 0.5) * 6)
                tanks.push({ p: [tkx, h + 1.3, tkz], c: pick(tankColors) })
              }
            }
            x += w
          }
        }
      }
    return { houses, gables, flats, tanks, plots, treeTrunks, treeCrowns, tall }
  }, [])
  const box = <boxGeometry args={[1, 1, 1]} />
  return (
    <group>
      <Plate oIn={180} outer="disc" y={-0.25} color="#3c3e42" />
      <Scatter items={d.plots}>{box}<meshStandardMaterial roughness={1} /></Scatter>
      <Scatter items={d.houses[1]}>{box}<meshStandardMaterial map={h1} roughness={0.9} /></Scatter>
      <Scatter items={d.houses[2]}>{box}<meshStandardMaterial map={h2} roughness={0.9} /></Scatter>
      <Scatter items={d.houses[3]}>{box}<meshStandardMaterial map={h3} roughness={0.9} /></Scatter>
      <Scatter items={d.gables}><primitive object={gable} attach="geometry" /><meshStandardMaterial roughness={0.8} side={DoubleSide} /></Scatter>
      <Scatter items={d.flats}>{box}<meshStandardMaterial roughness={0.9} /></Scatter>
      <Scatter items={d.tanks}><cylinderGeometry args={[0.9, 0.9, 1.6, 10]} /><meshStandardMaterial roughness={0.6} metalness={0.3} /></Scatter>
      <Scatter items={d.treeTrunks}><cylinderGeometry args={[0.4, 0.5, 6, 6]} /><meshStandardMaterial color="#6b4f35" /></Scatter>
      <Scatter items={d.treeCrowns}><sphereGeometry args={[4, 8, 6]} /><meshStandardMaterial color="#3f7a3a" roughness={0.9} /></Scatter>
      <Scatter items={d.tall[22]}>{box}<meshStandardMaterial map={hi22} roughness={0.7} /></Scatter>
      <Scatter items={d.tall[34]}>{box}<meshStandardMaterial map={hi34} roughness={0.7} /></Scatter>
      <Scatter items={d.tall[48]}>{box}<meshStandardMaterial map={hi48} roughness={0.7} /></Scatter>
    </group>
  )
}

export function Surroundings({ focus, tod }: { focus: boolean; tod: Tod }) {
  const tex = useTextures()
  const { palms, poles, heads } = useMemo(() => {
    const palms: Item[] = []
    for (let i = 0; i < 48; i++) {
      const [x, z] = curvePoint((i / 48) * Math.PI * 2, 80)
      palms.push({ p: [x, 0, z] })
    }
    const poles: Seg[] = []
    const heads: Item[] = []
    for (let i = 0; i < 32; i++) {
      const [x, z] = curvePoint((i / 32) * Math.PI * 2, 84)
      poles.push([new Vector3(x, 0, z), new Vector3(x, 32, z)], [new Vector3(x - 1.5, 32, z), new Vector3(x + 1.5, 32, z)], [new Vector3(x, 32, z - 1.5), new Vector3(x, 32, z + 1.5)])
      for (const [dx, dz] of [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]]) heads.push({ p: [x + dx, 32.3, z + dz] })
    }
    return { palms, poles, heads }
  }, [])
  const palmTrunks = useMemo(() => palms.map((t) => ({ ...t, p: [t.p[0], 5.5, t.p[2]] as const })), [palms])
  const fronds = useMemo(() => {
    const greens = ['#3f8a3c', '#4c9a44', '#35782f']
    return palms.flatMap((t, i) => Array.from({ length: 9 }, (_, k) => ({ p: [t.p[0], 11.2, t.p[2]] as const, s: [5.2, 1, 1.5] as const, ry: (k / 9) * Math.PI * 2 + i * 0.37, c: greens[(i + k) % 3] })))
  }, [palms])
  const blade = useMemo(() => {
    const g = new BoxGeometry(1, 0.08, 0.4)
    g.translate(0.5, 0, 0)
    g.rotateZ(-0.34)
    return g
  }, [])
  const hedges = useMemo(() => {
    const r = rng(13)
    const greens = ['#3c7a36', '#4a8a3f', '#2f6a30']
    return Array.from({ length: 150 }, (_, i) => {
      const [x, z] = curvePoint((i / 150) * Math.PI * 2, 86.5)
      const [qx, qz] = curvePoint((i / 150) * Math.PI * 2 + 0.001, 86.5)
      return { p: [x, 0.7, z] as const, s: [3.6, 1.4 + r() * 0.3, 2.2] as const, ry: Math.atan2(-(qz - z), qx - x), c: greens[i % 3] }
    })
  }, [])

  return (
    <group>
      <Sky tod={tod} />
      <Plate oIn={3} outer="disc" y={-0.3} map={tex.grass} />
      <Plate oIn={3} outer={88} y={-0.15} map={tex.pavers} />
      <group visible={!focus}>
        <Avenue />
        <AvenueTraffic />
        {LOTS.map((l) => <Lot key={l.seed} {...l} />)}
        <City />
      </group>

      <group visible={!focus}>
        <Scatter items={palmTrunks}>
          <cylinderGeometry args={[0.25, 0.45, 11, 6]} />
          <meshStandardMaterial color="#8a7254" />
        </Scatter>
        <Scatter items={fronds}>
          <primitive object={blade} attach="geometry" />
          <meshStandardMaterial roughness={0.85} side={DoubleSide} />
        </Scatter>
        <Scatter items={hedges}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.95} />
        </Scatter>
        <Beams segs={poles} radius={0.35} />
        <Scatter items={heads}>
          <cylinderGeometry args={[0.9, 1.1, 0.6, 10]} />
          <meshBasicMaterial color="#fff4c2" toneMapped={false} />
        </Scatter>
      </group>

      <group position={[PLANT.x, 0, PLANT.z]}>
        <Plant />
      </group>
    </group>
  )
}
