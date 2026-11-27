import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { CatmullRomCurve3, DoubleSide, type InstancedMesh, Object3D, Vector3 } from 'three'
import { canvasTex, Beams, Scatter, type Item, type Seg } from './parts'
import { BAYS, TIER_O, TIER_Y, bayAngles, curvePoint, deckY, frameAt, slotU, sweep } from './geometry'
import { PLANT } from './Surroundings'

// Schematic of the Sprint 2 idea, in the order the air and water actually travel. Sizes and positions are
// "por validar", not engineering:
//  1 plant chills water to ~5 C (night / solar charged tanks)  2 underground ring main  3 air handlers under the stands
//  dehumidify and cool the air  4 displacement diffusers under the seats (only the occupied layer is conditioned)
//  5 warm air rises and leaves at the roof eaves  6 upper stands: radiant panels + high-volume fans, no misting
//  7 chiller heat goes to the Magdalena river through water-cooled condensers.
const PITCH_Y = -4
const N_AHU = 12
const C = { supply: '#2f7bff', ret: '#ff7a3d', cond: '#20c997', air: '#38d0ff', warm: '#ff9a3d', creek: '#4a86ff' }

const lowerY = (k: number) => -2 + 0.7 * k
const upperY = (k: number) => 7.8 + 0.65 * k
const upperYAt = (o: number) => upperY(Math.ceil((o - 17) / 0.85))

// One diffuser/plenum row per entry: offset from the bowl curve, seat height, and plenum height just below it.
const ROWS = [
  ...[3, 7, 11].map((k) => ({ o: k - 0.5, y: lowerY(k) })),
  ...[3, 9, 15, 21].map((k) => ({ o: 17 + 0.85 * (k - 0.5), y: upperY(k) })),
].map((r) => ({ ...r, yp: r.y - 1.1 }))

const vec = (t: number, o: number, y: number) => {
  const [x, z] = curvePoint(t, o)
  return new Vector3(x, y, z)
}
const angle = (i: number, n: number, off = 0) => (((i + off) / n) * Math.PI * 2) % (Math.PI * 2)
const ringPts = (o: number, y: number) => Array.from({ length: 120 }, (_, i) => vec(angle(i, 120), o, y))

function Tube({ points, radius, color, closed = false }: { points: Vector3[]; radius: number; color: string; closed?: boolean }) {
  const args = useMemo(() => [new CatmullRomCurve3(points, closed), closed ? 240 : 90, radius, 8, closed] as const, [points, radius, closed])
  return (
    <mesh>
      <tubeGeometry args={args} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} userData={{ cool: true }} />
    </mesh>
  )
}

type At = (i: number, time: number) => readonly [number, number, number]

function Particles({ count, color, size = 0.7, at }: { count: number; color: string; size?: number; at: At }) {
  const ref = useRef<InstancedMesh>(null)
  const d = useMemo(() => new Object3D(), [])
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m) return
    for (let i = 0; i < count; i++) {
      d.position.set(...at(i, clock.elapsedTime))
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[size, 8, 6]} />
      <meshBasicMaterial color={color} userData={{ cool: true }} />
    </instancedMesh>
  )
}

// High-volume fans on poles at the back of the upper stand.
function Fans() {
  const a = useRef<InstancedMesh>(null)
  const b = useRef<InstancedMesh>(null)
  const spots = useMemo(() => Array.from({ length: 40 }, (_, i) => vec(angle(i, 40, 0.5), 34.6, 26.8)), [])
  const poles = useMemo<Seg[]>(() => spots.map((v) => [new Vector3(v.x, 21.6, v.z), v.clone()]), [spots])
  const d = useMemo(() => new Object3D(), [])
  useFrame(({ clock }) => {
    spots.forEach((v, i) => {
      for (const [m, off] of [[a.current, 0], [b.current, Math.PI / 2]] as const) {
        d.position.copy(v)
        d.rotation.set(0, clock.elapsedTime * 3 + off + i, 0)
        d.updateMatrix()
        m!.setMatrixAt(i, d.matrix)
      }
    })
    a.current!.instanceMatrix.needsUpdate = true
    b.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <Beams segs={poles} radius={0.18} emissive="#9fb3c1" />
      {[a, b].map((r, k) => (
        <instancedMesh key={k} ref={r} args={[undefined, undefined, 40]} frustumCulled={false}>
          <boxGeometry args={[7, 0.15, 0.7]} />
          <meshBasicMaterial color="#d8f6ff" userData={{ cool: true }} />
        </instancedMesh>
      ))}
    </group>
  )
}

function Label({ at, children }: { at: readonly [number, number, number]; children: string }) {
  return (
    <Html position={[...at]} center zIndexRange={[0, 0]} style={{ pointerEvents: 'none' }}>
      <div style={{ background: 'rgba(12,24,40,0.82)', color: 'white', font: '12px system-ui', padding: '3px 8px', borderRadius: 10, whiteSpace: 'nowrap' }}>
        {children}
      </div>
    </Html>
  )
}

export function Cooling({ p }: { p: number }) {
  const grille = useMemo(
    () =>
      canvasTex(128, (g, sz) => {
        g.fillStyle = '#d9f6ff'
        g.fillRect(0, 0, sz, sz)
        g.fillStyle = '#1b3f55'
        for (let i = 0; i < 6; i++) g.fillRect(14, 12 + i * 17, sz - 28, 8)
      }),
    [],
  )
  const g = useMemo(() => {
    // air handlers: one per sector in the concourse under the upper stand
    const ahuAngles = Array.from({ length: N_AHU }, (_, i) => angle(i, N_AHU, 0.5))
    const ahus: Item[] = ahuAngles.map((t) => {
      const f = frameAt(t, 27)
      return { p: [f.x, 3.5, f.z], s: [9, 4, 5], ry: f.rotY }
    })
    const coils: Item[] = ahuAngles.map((t) => {
      const f = frameAt(t, 27)
      return { p: [f.x, 5.7, f.z], s: [9.2, 0.5, 5.2], ry: f.rotY }
    })
    // supply-air mains from every handler to every plenum row, so the whole bowl is fed
    const ducts: Seg[] = ahuAngles.flatMap((t) => ROWS.map((r) => [vec(t, 27, 5.6), vec(t, r.o, r.yp)] as Seg))
    // chilled-water branches: supply from the outer ring main, return back to the deeper ring
    const supplyBr: Seg[] = ahuAngles.map((t) => [vec(t - 0.012, 59, -3), vec(t - 0.012, 29.5, 1.6)])
    const returnBr: Seg[] = ahuAngles.map((t) => [vec(t + 0.012, 29.5, 0.9), vec(t + 0.012, 56, -5)])
    const diffusers: Item[] = ROWS.flatMap((r) =>
      Array.from({ length: 160 }, (_, i) => {
        const f = frameAt(angle(i, 160), r.o)
        return { p: [f.x, r.y + 0.12, f.z] as const, s: [1.5, 0.25, 0.8] as const, ry: f.rotY }
      }),
    )
    // pitch-edge ring main and jet nozzles
    const nozzles: (Item & { dir: readonly [number, number] })[] = []
    for (let x = -52; x <= 52; x += 5) nozzles.push({ p: [x, PITCH_Y + 0.4, -36.5], dir: [0, 1] }, { p: [x, PITCH_Y + 0.4, 36.5], dir: [0, -1] })
    for (let z = -30; z <= 30; z += 5) nozzles.push({ p: [-54, PITCH_Y + 0.4, z], dir: [1, 0] }, { p: [54, PITCH_Y + 0.4, z], dir: [-1, 0] })
    const Y = PITCH_Y - 0.7
    const corners = [new Vector3(-54, Y, -36.5), new Vector3(54, Y, -36.5), new Vector3(54, Y, 36.5), new Vector3(-54, Y, 36.5)]
    const pitchRing: Seg[] = corners.map((c, i) => [c, corners[(i + 1) % 4]])
    const risers: Seg[] = nozzles.map((n) => [new Vector3(n.p[0], Y, n.p[2]), new Vector3(n.p[0], n.p[1], n.p[2])])
    const feeds: Seg[] = [
      [vec(0, ROWS[0].o, ROWS[0].yp), new Vector3(54, Y, 0)],
      [vec(Math.PI, ROWS[0].o, ROWS[0].yp), new Vector3(-54, Y, 0)],
      [vec(Math.PI / 2, ROWS[0].o, ROWS[0].yp), new Vector3(0, Y, 36.5)],
      [vec((3 * Math.PI) / 2, ROWS[0].o, ROWS[0].yp), new Vector3(0, Y, -36.5)],
    ]
    // thin cold layer hugging the seats (displacement ventilation keeps it low)
    const layerLow = sweep([[0, lowerY(0) + 2.4], [14, lowerY(14) + 2.4]])
    const layerUp = sweep([[17, upperY(0) + 2.4], [35.7, upperY(22) + 2.4]])
    const radiant = sweep([[34.9, 22.2], [34.9, 25.2]])
    const mainSupply = [new Vector3(PLANT.x + 10, -3, PLANT.z - 22), new Vector3(-40, -3, 160), new Vector3(-10, -3, 118), vec(Math.PI / 2, 59, -3)]
    const mainReturn = [new Vector3(PLANT.x + 18, -5, PLANT.z - 22), new Vector3(-34, -5, 160), new Vector3(-6, -5, 114), vec(Math.PI / 2, 56, -5)]
    const intake = [new Vector3(0, -6, 112), new Vector3(-30, -6, 150), new Vector3(PLANT.x + 24, -6, PLANT.z - 22)]
    const toRiver = [new Vector3(PLANT.x - 14, -3, PLANT.z + 22), new Vector3(PLANT.x - 16, -3, 252), new Vector3(PLANT.x - 18, -2, 268)]
    const heat = canvasTex(512, (c, s) => {
      const grad = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
      grad.addColorStop(0, 'rgba(40,120,255,0.55)')
      grad.addColorStop(0.36, 'rgba(60,180,255,0.5)')
      grad.addColorStop(0.5, 'rgba(120,230,170,0.4)')
      grad.addColorStop(0.62, 'rgba(255,220,90,0.4)')
      grad.addColorStop(0.8, 'rgba(255,120,50,0.38)')
      grad.addColorStop(1, 'rgba(255,60,40,0)')
      c.fillStyle = grad
      c.fillRect(0, 0, s, s)
    })
    heat.repeat.set(1, 1)
    const plumes: Item[] = diffusers.filter((_, i) => i % 3 === 0).map((d) => ({ p: [d.p[0], d.p[1] + 0.95, d.p[2]] as const, ry: d.ry }))
    return { ahus, coils, ducts, supplyBr, returnBr, diffusers, plumes, nozzles, pitchRing, risers, feeds, layerLow, layerUp, radiant, mainSupply, mainReturn, intake, toRiver, heat }
  }, [])

  // Each ring module brings its own fan-coil, plugged into the chilled-water trench with quick couplings, so no
  // ducts cross the old structure. Parts appear as each bay is landed.
  const landedKey = Array.from({ length: BAYS }, (_, i) => (slotU(p, i) >= 0.88 ? '1' : '0')).join('')
  const ringCool = useMemo(() => {
    const ts = bayAngles(BAYS)
    const fan: Item[] = []
    const diff: Item[] = []
    const water: Seg[] = []
    const waterBack: Seg[] = []
    const air: Seg[] = []
    ts.forEach((t, i) => {
      if (landedKey[i] !== '1') return
      const next = i < BAYS - 1 ? ts[i + 1] : ts[0] + Math.PI * 2
      const tm = (t + next) / 2
      const f = frameAt(tm, 40)
      const fy = deckY(40) - 1.8
      fan.push({ p: [f.x, fy, f.z], s: [5, 1.6, 3], ry: f.rotY })
      water.push([vec(tm - 0.006, 59, -3), vec(tm - 0.006, 41, fy)])
      waterBack.push([vec(tm + 0.006, 41.5, fy - 0.4), vec(tm + 0.006, 56, -5)])
      for (const k of [3, 8]) {
        const o = TIER_O + 0.85 * (k - 0.5)
        const y = TIER_Y + 0.65 * k
        air.push([vec(tm, 40, fy), vec(tm, o, y - 1.1)])
        for (let m = 0; m < 10; m++) {
          const g = frameAt(t + ((next - t) * (m + 0.5)) / 10, o)
          diff.push({ p: [g.x, y + 0.12, g.z], s: [1.5, 0.25, 0.8], ry: g.rotY })
        }
      }
    })
    return { fan, diff, water, waterBack, air }
  }, [landedKey])

  const supplyRing = useMemo(() => ringPts(59, -3), [])
  const returnRing = useMemo(() => ringPts(56, -5), [])
  const plenums = useMemo(() => ROWS.map((r) => ringPts(r.o, r.yp)), [])

  return (
    <group>
      {/* thermal map: cool inside the bowl, hot out on the road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.5, 0]}>
        <planeGeometry args={[300, 300]} />
        <meshBasicMaterial map={g.heat} transparent depthWrite={false} userData={{ cool: true }} />
      </mesh>

      {/* 1-2 plant, ring mains and branches */}
      <Tube points={g.mainSupply} radius={1.1} color={C.supply} />
      <Tube points={g.mainReturn} radius={1.1} color={C.ret} />
      <Tube points={supplyRing} radius={0.9} color={C.supply} closed />
      <Tube points={returnRing} radius={0.9} color={C.ret} closed />
      <Beams segs={g.supplyBr} radius={0.5} emissive={C.supply} />
      <Beams segs={g.returnBr} radius={0.5} emissive={C.ret} />
      <Tube points={g.intake} radius={1.0} color={C.creek} />
      <Tube points={g.toRiver} radius={1.1} color={C.cond} />
      {/* the river is drawn next to the plant for the diagram; the real one is far away */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[PLANT.x, -0.6, 300]}>
        <planeGeometry args={[420, 62]} />
        <meshBasicMaterial color="#3f86d6" transparent opacity={0.75} userData={{ cool: true }} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[PLANT.x, -0.55, 268.5]}>
        <planeGeometry args={[420, 3]} />
        <meshBasicMaterial color="#b9a77a" userData={{ cool: true }} />
      </mesh>
      <mesh position={[PLANT.x - 18, -1, 270]}>
        <cylinderGeometry args={[2.2, 1.4, 3, 12]} />
        <meshBasicMaterial color={C.cond} userData={{ cool: true }} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[PLANT.x - 24, -0.25, 322]}>
        <planeGeometry args={[420, 36]} />
        <meshStandardMaterial color="#3a6ea5" roughness={0.2} metalness={0.3} userData={{ cool: true }} />
      </mesh>
      <group position={[PLANT.x, 0, PLANT.z]}>
        {[-24, -8, 8, 24].map((x) => (
          <mesh key={x} position={[x, 3.5, 0]}>
            <boxGeometry args={[11, 5, 7]} />
            <meshStandardMaterial color="#2f7bff" metalness={0.5} roughness={0.35} userData={{ cool: true }} />
          </mesh>
        ))}
        {[-20, 20].map((x) => (
          <mesh key={x} position={[x, 1.2, 14]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.4, 1.4, 5, 12]} />
            <meshStandardMaterial color="#20c997" userData={{ cool: true }} />
          </mesh>
        ))}
      </group>

      {/* 3 air handlers: casing plus cooling coil on top */}
      <Scatter items={g.ahus}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#aab7c0" metalness={0.6} roughness={0.4} userData={{ cool: true }} />
      </Scatter>
      <Scatter items={g.coils}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={C.supply} userData={{ cool: true }} />
      </Scatter>

      {/* 4 supply air: mains, plenums, diffusers */}
      <Beams segs={g.ducts} radius={0.38} emissive={C.air} />
      {plenums.map((pts, i) => (
        <Tube key={i} points={pts} radius={0.55} color={C.air} closed />
      ))}
      {/* under-seat displacement diffusers: slotted grille, and the soft cold plume that rises from each */}
      <Scatter items={g.diffusers}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial map={grille} userData={{ cool: true }} />
      </Scatter>
      <Scatter items={g.plumes}>
        <cylinderGeometry args={[0.75, 0.2, 1.7, 8, 1, true]} />
        <meshBasicMaterial color={C.air} transparent opacity={0.16} depthWrite={false} side={DoubleSide} userData={{ cool: true }} />
      </Scatter>

      {ringCool.fan.length > 0 && (
        <>
          <Scatter items={ringCool.fan}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#aab7c0" metalness={0.6} roughness={0.4} userData={{ cool: true }} />
          </Scatter>
          <Scatter items={ringCool.diff}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color="#e6fbff" userData={{ cool: true }} />
          </Scatter>
          <Beams segs={ringCool.water} radius={0.3} emissive={C.supply} />
          <Beams segs={ringCool.waterBack} radius={0.3} emissive={C.ret} />
          <Beams segs={ringCool.air} radius={0.3} emissive={C.air} />
        </>
      )}

      {/* pitch edge */}
      <Beams segs={g.pitchRing} radius={0.45} emissive={C.air} />
      <Beams segs={g.risers} radius={0.18} emissive={C.air} />
      <Beams segs={g.feeds} radius={0.4} emissive={C.air} />
      {/* pop-up jet nozzles: flush cover plate, swivel ball, outlet barrel with a vane ring */}
      <Scatter items={g.nozzles.map((n) => ({ ...n, p: [n.p[0], n.p[1] - 0.3, n.p[2]] as const }))}>
        <cylinderGeometry args={[1.1, 1.1, 0.25, 14]} />
        <meshStandardMaterial color="#59636d" metalness={0.7} roughness={0.4} userData={{ cool: true }} />
      </Scatter>
      <Scatter items={g.nozzles.map((n) => ({ ...n, p: [n.p[0], n.p[1] + 0.1, n.p[2]] as const }))}>
        <sphereGeometry args={[0.7, 10, 8]} />
        <meshStandardMaterial color="#e3e7ea" metalness={0.6} roughness={0.35} userData={{ cool: true }} />
      </Scatter>
      <Scatter items={g.nozzles.map((n) => ({ ...n, p: [n.p[0], n.p[1] + 0.9, n.p[2]] as const }))}>
        <cylinderGeometry args={[0.5, 0.65, 1.0, 10, 1, true]} />
        <meshStandardMaterial color="#e6fbff" emissive="#38d0ff" emissiveIntensity={0.7} side={DoubleSide} userData={{ cool: true }} />
      </Scatter>

      {/* cold layer over seats and pitch */}
      {[g.layerLow, g.layerUp].map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshBasicMaterial color={C.air} transparent opacity={0.09} depthWrite={false} side={DoubleSide} userData={{ cool: true }} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, PITCH_Y + 2.2, 0]}>
        <planeGeometry args={[105, 70]} />
        <meshBasicMaterial color={C.air} transparent opacity={0.06} depthWrite={false} side={DoubleSide} userData={{ cool: true }} />
      </mesh>

      {/* 6 radiant band and fans on the upper stand */}
      <mesh geometry={g.radiant}>
        <meshBasicMaterial color="#7fe8ff" transparent opacity={0.65} side={DoubleSide} userData={{ cool: true }} />
      </mesh>
      <Fans />

      <mesh position={[0, -10, 112]}>
        <boxGeometry args={[60, 9, 50]} />
        <meshStandardMaterial color="#2f6fd0" emissive="#1f4fa0" emissiveIntensity={0.4} transparent opacity={0.18} depthWrite={false} userData={{ cool: true }} />
      </mesh>

      {/* flows: water around the two rings, air along the mains and out of the diffusers, warm air up and out */}
      <Particles
        count={140}
        color="#9bc4ff"
        at={(i, time) => {
          const [x, z] = curvePoint(((i / 140 + time * 0.012) % 1) * Math.PI * 2, 59)
          return [x, -3, z]
        }}
      />
      <Particles
        count={140}
        color="#ffb28a"
        at={(i, time) => {
          const [x, z] = curvePoint((1 - ((i / 140 + time * 0.012) % 1)) * Math.PI * 2, 56)
          return [x, -5, z]
        }}
      />
      <Particles
        count={ROWS.length * N_AHU * 2}
        color="#bff3ff"
        at={(i, time) => {
          const s = g.ducts[i % g.ducts.length]
          const u = (time * 0.3 + i * 0.131) % 1
          return [s[0].x + (s[1].x - s[0].x) * u, s[0].y + (s[1].y - s[0].y) * u, s[0].z + (s[1].z - s[0].z) * u]
        }}
      />
      <Particles
        count={360}
        color="#d8f6ff"
        size={0.5}
        at={(i, time) => {
          const r = ROWS[i % ROWS.length]
          const [x, z] = curvePoint(angle((i * 13) % 160, 160), r.o)
          return [x, r.y + 0.4 + ((time * 0.22 + i * 0.37) % 1) * 3.2, z]
        }}
      />
      <Particles
        count={g.nozzles.length * 2}
        color="#d8f6ff"
        at={(i, time) => {
          const n = g.nozzles[i % g.nozzles.length]
          const s = (time * 0.18 + i * 0.37) % 1
          return [n.p[0] + n.dir[0] * s * 14, n.p[1] + 0.5 + Math.sin(s * Math.PI) * 2.2, n.p[2] + n.dir[1] * s * 14]
        }}
      />
      <Particles
        count={220}
        color={C.warm}
        size={0.8}
        at={(i, time) => {
          const t = ((i * 0.618034) % 1) * Math.PI * 2
          const o0 = 18 + ((i * 7) % 17)
          const u = (time * 0.1 + i * 0.173) % 1
          const [x0, z0] = curvePoint(t, o0)
          const [x1, z1] = curvePoint(t, 44)
          const y0 = upperYAt(o0) + 1.4
          return [x0 + (x1 - x0) * u, y0 + (30 - y0) * u + Math.sin(u * Math.PI) * 4, z0 + (z1 - z0) * u]
        }}
      />
      <Particles
        count={60}
        color={C.cond}
        size={0.9}
        at={(i, time) => {
          const u = (time * 0.05 + i / 60) % 1
          return [PLANT.x - 14 - 10 * u, -3, PLANT.z + 22 + (305 - PLANT.z - 22) * u]
        }}
      />

      <Label at={[PLANT.x, 33, PLANT.z]}>Central de frío: chillers a 5 °C</Label>
      <Label at={[PLANT.x + 52, 30, PLANT.z + 6]}>Tanques térmicos</Label>
      <Label at={[0, -3, 112]}>Cisterna 30.000 m³ (agua de arroyo)</Label>
      <Label at={[PLANT.x - 18, 6, 285]}>Río Magdalena (esquema: en la realidad queda a varios km)</Label>
      <Label at={[curvePoint(0, 59)[0], 3, 0]}>Anillo de agua helada (ida y retorno)</Label>
      <Label at={[curvePoint(0, 27)[0], 9, 0]}>Unidades manejadoras: enfrían y deshumidifican</Label>
      <Label at={[0, 6, curvePoint(Math.PI / 2, 3)[1]]}>Aire frío bajo los asientos</Label>
      <Label at={[0, -1, -38]}>Boquillas de cancha</Label>
      {ringCool.fan.length > 0 && <Label at={[curvePoint(0, 40)[0], deckY(40) + 6, 0]}>Fan-coil de cada módulo del anillo</Label>}
      <Label at={[curvePoint(Math.PI, 34.6)[0], 31, 0]}>Radiantes y ventiladores de alto volumen</Label>
      <Label at={[0, 34, curvePoint(Math.PI / 2, 46)[1]]}>Salida del aire caliente por la cubierta</Label>
    </group>
  )
}
