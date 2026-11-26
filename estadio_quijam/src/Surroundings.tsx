import { useMemo } from 'react'
import { BackSide, DoubleSide, ExtrudeGeometry, Path, Shape, ShapeGeometry, Vector3, type Texture } from 'three'
import { curvePoint, frameAt } from './geometry'
import { Beams, canvasTex, rng, Scatter, speckle, Steel, type Item, type Seg } from './parts'
import { Vehicles, type Pose } from './Vehicles'
import { TOD, type Tod } from './lighting'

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
    <mesh geometry={geo} position={[0, y, 0]}>
      <meshStandardMaterial color={color} map={map} side={DoubleSide} roughness={0.92} />
    </mesh>
  )
}

// Cold-water plant location (building + tanks); the cooling layer draws the pipes to it.
export const PLANT = new Vector3(-70, 0, 205)

const PALETTE = ['#d8d8d8', '#2b2b2f', '#a8322d', '#2f5d9c', '#e9e5da', '#6b6f73', '#f2c200', '#f2c200', '#1f6f4a']
const BUS_COLORS = ['#c8102e', '#f4f4f4', '#2f6fb5']

function useTextures() {
  return useMemo(
    () => ({
      grass: canvasTex(256, (g, s) => speckle(g, s, '#6d8d4b', 2600, ['#5d7c3f', '#7a9a55', '#4f6e36', '#86a561']), 28),
      asphalt: canvasTex(256, (g, s) => speckle(g, s, '#3a3c40', 2400, ['#2f3134', '#45474b', '#505358']), 20),
      paving: canvasTex(
        256,
        (g, s) => {
          speckle(g, s, '#d9d4c8', 900, ['#cfc9bb', '#e4dfd3'])
          g.strokeStyle = '#b9b3a4'
          g.lineWidth = 2
          g.strokeRect(0, 0, s / 2, s / 2)
          g.strokeRect(s / 2, s / 2, s / 2, s / 2)
          g.strokeRect(s / 2, 0, s / 2, s / 2)
          g.strokeRect(0, s / 2, s / 2, s / 2)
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

// Perimeter road: Transmetro-style buses and cars (yellow taxis included), inner lane one way and outer lane the other.
function Traffic() {
  const N = 24
  const isBus = (i: number) => i % 6 === 0
  const ids = useMemo(() => ({ car: Array.from({ length: N }, (_, i) => i).filter((i) => !isBus(i)), bus: Array.from({ length: N }, (_, i) => i).filter(isBus) }), [])
  const pose = (i: number, time: number): Pose => {
    const inner = i % 2 === 0
    const dir = inner ? 1 : -1
    const t = ((((((i * 0.37) % 1) + dir * time * 0.006) % 1) + 1) % 1) * Math.PI * 2
    const f = frameAt(t, inner ? 99 : 108)
    return { x: f.x, z: f.z, rot: f.rotY - (dir * Math.PI) / 2, color: isBus(i) ? BUS_COLORS[(i / 6) % 3 | 0] : PALETTE[i % PALETTE.length] }
  }
  return (
    <>
      <Vehicles kind="car" count={ids.car.length} pose={(k, t) => pose(ids.car[k], t)} animated />
      <Vehicles kind="bus" count={ids.bus.length} pose={(k, t) => pose(ids.bus[k], t)} animated />
    </>
  )
}

function ParkingLot() {
  const tex = useMemo(
    () =>
      canvasTex(1024, (g, sz) => {
        speckle(g, sz, '#47494d', 5000, ['#3d3f43', '#55575b'])
        g.strokeStyle = '#e8e8e8'
        g.lineWidth = 3
        for (const x0 of [sz * 0.1, sz * 0.62]) {
          for (let k = 0; k <= 4; k++) {
            g.beginPath()
            g.moveTo(x0 + k * sz * 0.065, sz * 0.04)
            g.lineTo(x0 + k * sz * 0.065, sz * 0.96)
            g.stroke()
          }
          for (let k = 0; k <= 19; k++) {
            g.beginPath()
            g.moveTo(x0, sz * 0.04 + k * sz * 0.046)
            g.lineTo(x0 + sz * 0.26, sz * 0.04 + k * sz * 0.046)
            g.stroke()
          }
        }
      }),
    [],
  )
  const poses = useMemo(() => {
    const r = rng(21)
    const list: Pose[] = []
    for (const cx of [212, 244])
      for (let k = 0; k < 18; k++)
        for (let c = 0; c < 3; c++)
          if (r() > 0.3)
            list.push({ x: cx + (c - 1) * 6.6 + (cx > 230 ? -2 : 2), z: -50 + k * 5.5, rot: r() > 0.5 ? 0 : Math.PI, color: PALETTE[Math.floor(r() * PALETTE.length)] })
    return list
  }, [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[230, -0.04, 0]}>
        <planeGeometry args={[58, 110]} />
        <meshStandardMaterial map={tex} />
      </mesh>
      <Vehicles kind="car" count={poses.length} pose={(i) => poses[i]} />
    </group>
  )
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

function useHouseTex(floors: number) {
  return useMemo(() => {
    const t = canvasTex(128, (g, sz) => {
      g.fillStyle = '#f1eee6'
      g.fillRect(0, 0, sz, sz)
      g.fillStyle = '#d6d0c2'
      g.fillRect(0, sz - 6, sz, 6)
      for (const x of [20, 78]) {
        g.fillStyle = '#d9d4c8'
        g.fillRect(x - 4, 76, 40, 5)
        g.fillStyle = '#26333f'
        g.fillRect(x, 30, 32, 46)
        g.fillStyle = '#6b7f90'
        g.fillRect(x + 2, 32, 28, 20)
      }
    })
    t.repeat.set(1, floors)
    return t
  }, [floors])
}

// Triangular prism for gable roofs: base 1 wide at y=0, apex at y=1, running 1 deep along z.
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

// Dense low-rise neighbourhood: attached houses in rows along each block, gable or flat roofs with water tanks,
// a few apartment blocks, street trees; the grid lies beyond the perimeter road.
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
    const walls = ['#f0e4cf', '#e3c9a8', '#f5f1e8', '#d9bfa0', '#e9c2a6', '#cfd8d2', '#f2d98a', '#e8b4a0']
    const tiles = ['#b5532f', '#a44a2a', '#8c8f92', '#c2663a', '#9aa0a3']
    const tankColors = ['#222428', '#2f5d9c', '#8a8d90']
    const S = 70
    const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
    for (let gx = -6; gx <= 6; gx++)
      for (let gz = -6; gz <= 6; gz++) {
        const cx = gx * S
        const cz = gz * S
        if ((Math.abs(cx) / 208) ** 2 + (Math.abs(cz) / 190) ** 2 < 1) continue
        if (Math.abs(cx - 230) < 70 && Math.abs(cz) < 75) continue
        if (Math.hypot(cx - PLANT.x, cz - PLANT.z) < 85 || Math.hypot(cx, cz) > 330) continue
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
  const { trees, palms, poles, heads } = useMemo(() => {
    const r = rng(7)
    const palms: Item[] = []
    for (let i = 0; i < 48; i++) {
      const [x, z] = curvePoint((i / 48) * Math.PI * 2, 80)
      palms.push({ p: [x, 0, z] })
    }
    const trees: Item[] = []
    while (trees.length < 120) {
      const [x, z] = curvePoint(r() * Math.PI * 2, 118 + r() * 55)
      if (Math.hypot(x - PLANT.x, z - PLANT.z) < 75 || Math.hypot(x - 230, z) < 60) continue
      const s = 0.8 + r() * 0.7
      trees.push({ p: [x, 0, z], s: [s, s, s] })
    }
    const poles: Seg[] = []
    const heads: Item[] = []
    for (let i = 0; i < 32; i++) {
      const [x, z] = curvePoint((i / 32) * Math.PI * 2, 84)
      poles.push([new Vector3(x, 0, z), new Vector3(x, 32, z)], [new Vector3(x - 1.5, 32, z), new Vector3(x + 1.5, 32, z)], [new Vector3(x, 32, z - 1.5), new Vector3(x, 32, z + 1.5)])
      for (const [dx, dz] of [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]]) heads.push({ p: [x + dx, 32.3, z + dz] })
    }
    return { trees, palms, poles, heads }
  }, [])

  const trunks = useMemo(() => trees.map((t) => ({ ...t, p: [t.p[0], 3, t.p[2]] as const })), [trees])
  const crowns = useMemo(() => trees.map((t) => ({ ...t, p: [t.p[0], 9.5, t.p[2]] as const })), [trees])
  const palmTrunks = useMemo(() => palms.map((t) => ({ ...t, p: [t.p[0], 5.5, t.p[2]] as const })), [palms])
  const palmCrowns = useMemo(() => palms.map((t, i) => ({ ...t, p: [t.p[0], 11.5, t.p[2]] as const, ry: i, s: [1, 0.3, 1] as const })), [palms])

  return (
    <group>
      <Sky tod={tod} />
      <Plate oIn={3} outer="disc" y={-0.3} map={tex.grass} />
      <Plate oIn={3} outer={88} y={-0.15} map={tex.paving} />
      <Plate oIn={95} outer={112} y={-0.05} map={tex.asphalt} />
      <Plate oIn={102.3} outer={102.7} y={0.02} color="#e2c15a" />
      <group visible={!focus}>
        <Traffic />
        <ParkingLot />
        <City />
      </group>

      <group visible={!focus}>
      <Scatter items={trunks}>
        <cylinderGeometry args={[0.4, 0.5, 6, 6]} />
        <meshStandardMaterial color="#6b4f35" />
      </Scatter>
      <Scatter items={crowns}>
        <sphereGeometry args={[4, 8, 6]} />
        <meshStandardMaterial color="#3f7a3a" roughness={0.9} />
      </Scatter>
      <Scatter items={palmTrunks}>
        <cylinderGeometry args={[0.25, 0.45, 11, 6]} />
        <meshStandardMaterial color="#8a7254" />
      </Scatter>
      <Scatter items={palmCrowns}>
        <sphereGeometry args={[5.5, 8, 5]} />
        <meshStandardMaterial color="#4c8a3c" roughness={0.85} />
      </Scatter>

      <Beams segs={poles} radius={0.35} />
      <Scatter items={heads}>
        <cylinderGeometry args={[0.9, 1.1, 0.6, 10]} />
        <meshBasicMaterial color="#fff4c2" toneMapped={false} />
      </Scatter>

      </group>

      <group position={[PLANT.x, 0, PLANT.z]}>
        <mesh position={[0, 13, 0]}>
          <boxGeometry args={[70, 26, 40]} />
          <meshStandardMaterial color="#b8b4aa" roughness={0.85} userData={{ keep: 0.2 }} />
        </mesh>
        {[5, 11, 17, 23].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <boxGeometry args={[73, 0.8, 43]} />
            <meshStandardMaterial color="#e9e6df" />
          </mesh>
        ))}
        {[-24, -8, 8, 24].map((x) => (
          <mesh key={x} position={[x, 28.5, 0]}>
            <boxGeometry args={[10, 5, 12]} />
            <Steel color="#a9b6bf" roughness={0.4} keep={0.6} />
          </mesh>
        ))}
        {[-14, 0, 14].map((z) => (
          <mesh key={z} position={[52, 13, z + 6]}>
            <cylinderGeometry args={[6.5, 6.5, 26, 24]} />
            <Steel color="#d3dade" roughness={0.28} keep={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
