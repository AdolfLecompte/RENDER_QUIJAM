import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  Color,
  DoubleSide,
  AdditiveBlending,
  Float32BufferAttribute,
  type Group,
  MeshStandardMaterial,
  type InstancedMesh,
  type Material,
  type Mesh,
  Object3D,
  ExtrudeGeometry,
  Path,
  Shape,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BAYS, TIER_O, TIER_Y, bayAngles, curvePoint, deckY, frameAt, perimeter, rows, slotU, sweep, wall } from './geometry'
import { Beams, canvasTex, clamp, Scatter, Steel, UP, type Seg } from './parts'
import { Surroundings } from './Surroundings'
import type { Tod } from './lighting'
import type { PartKey } from './partsDef'
import { Cooling } from './Cooling'
import { Pitch } from './Pitch'

// Meters. Schematic of the 2026 Metropolitano; every height/depth except the 105x70 pitch and the
// 4 m lowered pitch is an estimate read off photos ("por validar").
const PITCH_Y = -4

export type StadiumOpts = {
  ring: boolean
  scrub: number | null
  layers: boolean
  explode: number | null
  cooling: boolean
  parts: Record<PartKey, boolean>
  hex: boolean
  tod: Tod
  onProgress?: (p: number) => void
}

const shade = (hex: string, k: number) => new Color(hex).multiplyScalar(k)
const smooth = (x: number) => x * x * (3 - 2 * x)

const vec = (t: number, o: number, y: number) => {
  const [x, z] = curvePoint(t, o)
  return new Vector3(x, y, z)
}

// Moves toward `target` (0..1) at 1/dur per second; drives mounting and dismounting of the ring.
function useEased(target: number, dur: number) {
  const [p, setP] = useState(target)
  const cur = useRef(target)
  useFrame((_, dt) => {
    if (cur.current === target) return
    const step = Math.min(dt, 0.1) / dur
    cur.current = clamp(cur.current + Math.sign(target - cur.current) * step, Math.min(cur.current, target), Math.max(cur.current, target))
    setP(cur.current)
  })
  return p
}

function useHexTexture() {
  return useMemo(() => {
    const r = 40
    const W = 3 * r
    const H = Math.round(Math.sqrt(3) * r)
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const g = c.getContext('2d')!
    g.fillStyle = '#8f7a6c'
    g.fillRect(0, 0, W, H)
    const hex = (cx: number, cy: number, fill: string) => {
      g.beginPath()
      for (let k = 0; k < 6; k++) g.lineTo(cx + (r - 3) * Math.cos((k * Math.PI) / 3), cy + (r - 3) * Math.sin((k * Math.PI) / 3))
      g.closePath()
      g.fillStyle = fill
      g.fill()
    }
    for (const dx of [-W, 0, W])
      for (const dy of [-H, 0, H]) {
        hex(dx, dy, '#dcc3b0')
        hex(dx + 1.5 * r, dy + H / 2, '#cfa994')
      }
    const t = new CanvasTexture(c)
    t.wrapS = t.wrapT = RepeatWrapping
    t.colorSpace = SRGBColorSpace
    return t
  }, [])
}

function useSeatTexture() {
  return useMemo(
    () =>
      canvasTex(64, (g, sz) => {
        g.fillStyle = '#4b4f55'
        g.fillRect(0, 0, sz, sz)
        g.fillStyle = '#ffffff'
        g.beginPath()
        g.roundRect(7, 9, sz - 14, sz - 20, 9)
        g.fill()
        g.fillStyle = '#c9c9c9'
        g.fillRect(7, sz - 20, sz - 14, 8)
      }),
    [],
  )
}

const Bowl = memo(function Bowl({ liftUpper, showLower, showUpper }: { liftUpper: number; showLower: boolean; showUpper: boolean }) {
  const seat = useSeatTexture()
  const geos = useMemo(() => {
    const concrete = new Color('#8d949a')
    // tiers carry an underside slab so a section cut shows the rake with a hollow concourse below it
    const lowerSeats = [[-0.2, PITCH_Y], [-0.2, -2], ...rows(0, -2, 14, 1.0, 0.7)] as [number, number][]
    const lower = [...lowerSeats, [14, 6.9], [-0.2, -3]] as [number, number][]
    const upperSeats = rows(17, 7.8, 22, 0.85, 0.65)
    const upper = [...upperSeats, [TIER_O, TIER_Y - 0.8], [17, 6.9]] as [number, number][]
    const step = 200 / BAYS
    return {
      lower: sweep(lower, (j, i) => {
        if (j >= lowerSeats.length - 1) return concrete
        if (i % step === 0) return shade('#1f5fbf', j % 2 ? 1 : 0.7)
        return shade(Math.floor(i / step) % 3 === 1 ? '#f2f2f2' : '#c0272d', j % 2 ? 1 : 0.7)
      }, 200, 800),
      walk: sweep([[14, 7.8], [17, 7.8]], () => new Color('#bfc4c8')),
      upper: sweep(upper, (j, i) => {
        if (j >= upperSeats.length - 1) return concrete
        if (i % step === 0) return shade('#1f5fbf', j % 2 ? 1 : 0.7)
        return shade(Math.floor(i / step) % 2 ? '#f2f2f2' : '#c0272d', j % 2 ? 1 : 0.7)
      }, 200, 1000),
      back: sweep([[TIER_O, TIER_Y], [36, 24], [40, 24]], () => concrete),
      led: sweep([[-0.3, PITCH_Y + 0.8], [-0.3, PITCH_Y + 1.8]]),
      ribbon: sweep([[35.4, 22.9], [35.4, 24.4]]),
    }
  }, [])
  return (
    <group>
      <group visible={showLower}>
      <mesh geometry={geos.lower}><meshStandardMaterial vertexColors map={seat} side={DoubleSide} roughness={0.8} userData={{ poche: true, keep: 0.3 }} /></mesh>
      <mesh geometry={geos.walk}><meshStandardMaterial vertexColors side={DoubleSide} /></mesh>
      </group>
      <group position={[0, liftUpper, 0]} visible={showUpper}>
        <mesh geometry={geos.ribbon}><meshStandardMaterial color="#2b78ff" emissive="#2b78ff" emissiveIntensity={1.3} side={DoubleSide} /></mesh>
      <mesh geometry={geos.upper}><meshStandardMaterial vertexColors map={seat} side={DoubleSide} roughness={0.8} userData={{ poche: true, keep: 0.3 }} /></mesh>
      <mesh geometry={geos.back}><meshStandardMaterial vertexColors side={DoubleSide} /></mesh>
      {[1, -1].map((side) => (
        <mesh key={side} position={[side * 107, 27.5, 0]}>
          <boxGeometry args={[0.6, 6.5, 18]} />
          <meshStandardMaterial color="#9fdcff" emissive="#4fb6ff" emissiveIntensity={1.4} />
        </mesh>
      ))}
      </group>
      <mesh geometry={geos.led}><meshStandardMaterial color="#35a7ff" emissive="#35a7ff" emissiveIntensity={1.2} side={DoubleSide} /></mesh>
    </group>
  )
})

// 2026 skin: white vertical louvers over a red skirt (photo), or the beige hexagon panels of the renders.
// 2026 skin: white vertical louvers over a red skirt (photo), or the beige hexagon panels of the renders.
const Facade = memo(function Facade({ hex, night }: { hex: boolean; night: boolean }) {
  const hexTex = useHexTexture()
  const louvers = useMemo(
    () =>
      canvasTex(128, (g, sz) => {
        g.fillStyle = '#f3f3f1'
        g.fillRect(0, 0, sz, sz)
        g.fillStyle = '#c9ccce'
        for (let x = 0; x < sz; x += 16) g.fillRect(x, 0, 2, sz)
        g.fillStyle = '#c8102e'
        g.fillRect(0, sz * 0.82, sz, sz * 0.18)
      }),
    [],
  )
  const geo = useMemo(() => wall(40, 0, 24, hex ? 190 : 120, hex ? 5 : 1), [hex])
  const [lx, lz, lr] = useMemo(() => {
    const f = frameAt(Math.PI / 2, 40.4)
    return [f.x, f.z, f.rotY] as const
  }, [])
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial map={hex ? hexTex : louvers} emissiveMap={hex ? hexTex : louvers} emissive={night ? '#ffe9c4' : '#000000'} emissiveIntensity={0.7} side={DoubleSide} metalness={hex ? 0.45 : 0.2} roughness={0.45} />
      </mesh>
      {!hex && (
        <mesh position={[lx, 3, lz]} rotation={[0, lr, 0]}>
          <boxGeometry args={[28, 4.6, 0.5]} />
          <meshStandardMaterial color="#0b0d10" emissive="#10151c" metalness={0.4} roughness={0.2} />
        </mesh>
      )}
    </group>
  )
})

const Levels = memo(function Levels() {
  const geos = useMemo(() => [8, 16].map((y) => sweep([[36, y], [47, y], [47, y + 0.7], [36, y + 0.7], [36, y]], () => new Color('#a9a79f'), 160)), [])
  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
})

const OFF = { hO: 46, hY: 36, iO: 24, iY: 30, bO: 49 }
const OPEN_ANGLE = (70 * Math.PI) / 180
// A petal opens only while its own bay is being worked: open, hold while the module swings in, then close.
const panelOpen = (u: number) => smooth(clamp((u - 0.3) / 0.15)) * (1 - smooth(clamp((u - 0.9) / 0.1)))

const mid = (a: Vector3, b: Vector3, k: number) => a.clone().lerp(b, k)

// Nothing telescopes: arms and edge ring are fixed; each panel swings about its own hinge, pushed by its tie rod.
function Roof({ p, tod, arms: showArms }: { p: number; tod: Tod; arms: boolean }) {
  const ts = useMemo(() => bayAngles(BAYS), [])
  const ribs = useMemo(() => {
    const t = canvasTex(64, (g, sz) => {
      g.fillStyle = 'rgba(255,255,255,0.5)'
      g.fillRect(0, 0, sz, sz)
      g.fillStyle = 'rgba(120,135,150,0.85)'
      g.fillRect(0, 0, 3, sz)
    })
    t.repeat.set(6, 1)
    return t
  }, [])
  const membrane = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(new Float32Array(BAYS * 6 * 3), 3))
    const uv: number[] = []
    for (let i = 0; i < BAYS; i++) uv.push(0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1)
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    return g
  }, [])
  const len = Math.hypot(OFF.iO - OFF.hO, OFF.iY - OFF.hY)
  const closed = Math.atan2(OFF.iY - OFF.hY, OFF.iO - OFF.hO) + Math.PI * 2
  const outer = ts.map((t) => vec(t, OFF.hO, OFF.hY))
  const inner: [Vector3, Vector3][] = []
  const arms: Seg[] = []
  const rods: Seg[] = []
  const barrels: Seg[] = []
  const rafters: Seg[] = []
  const girders: Seg[] = []
  const truss: Seg[] = []
  ts.forEach((t, i) => {
    const j = (i + 1) % BAYS
    const ang = closed + (OPEN_ANGLE - closed) * panelOpen(slotU(p, i))
    const iO = OFF.hO + len * Math.cos(ang)
    const iY = OFF.hY + len * Math.sin(ang)
    const iA = vec(t, iO, iY)
    const iB = vec(ts[j], iO, iY)
    inner.push([iA, iB])
    const base = vec(t, OFF.bO, 0)
    const back = vec(t, OFF.hO + 3, OFF.hY - 10)
    const apex = vec(t, OFF.hO + 3.5, OFF.hY + 12)
    arms.push([base, back], [back, apex], [vec(t, OFF.hO - 1.5, OFF.hY), apex])
    const pt = mid(outer[i], iA, 0.6)
    const knee = mid(apex, pt, 0.45)
    barrels.push([apex, knee])
    rods.push([knee, pt])
    rafters.push([outer[i], iA])
    girders.push([outer[i], outer[j]], [iA, iB])
    // deep lattice truss along the inner edge, as in the 2026 roof photos
    const down = new Vector3(0, -3.2, 0)
    const bA = iA.clone().add(down)
    const bB = iB.clone().add(down)
    const bm = mid(bA, bB, 0.5)
    truss.push([bA, bB], [iA, bA], [iA, bm], [bm, iB])
  })
  const lamps = outer.map((v) => ({ p: [v.x, v.y + 0.8, v.z] as const }))
  // floodlight banks hang from the inner edge of each panel, as on the catwalk of the real roof
  const banks = ts.map((t, i) => {
    const next = i < BAYS - 1 ? ts[i + 1] : ts[0] + Math.PI * 2
    const m = mid(inner[i][0], inner[i][1], 0.5)
    return { p: [m.x, m.y - 1.1, m.z] as const, s: [4.6, 1.3, 0.9] as const, ry: frameAt((t + next) / 2, 30).rotY }
  })
  const glow = banks.map((b) => ({ ...b, s: [b.s[0] * 2.6, b.s[1] * 3, b.s[2] * 3] as const }))
  const glowOp = tod === 'noche' ? 0.3 : tod === 'atardecer' ? 0.1 : 0
  useLayoutEffect(() => {
    const pos = membrane.getAttribute('position')
    let n = 0
    const put = (v: Vector3) => pos.setXYZ(n++, v.x, v.y, v.z)
    ts.forEach((_, i) => {
      const j = (i + 1) % BAYS
      put(outer[i]); put(outer[j]); put(inner[i][0])
      put(outer[j]); put(inner[i][1]); put(inner[i][0])
    })
    pos.needsUpdate = true
    membrane.computeVertexNormals()
  })
  return (
    <group>
      <mesh geometry={membrane} frustumCulled={false}>
        <meshStandardMaterial map={ribs} color="white" transparent side={DoubleSide} roughness={0.6} />
      </mesh>
      {showArms && (
        <>
          <Beams segs={arms} radius={0.8} color="#e6e2d8" matte />
          <Beams segs={barrels} radius={0.55} color="#3a4650" />
          <Beams segs={rods} radius={0.25} color="#dfe5e8" />
        </>
      )}
      <Beams segs={truss} radius={0.16} color="#d5dadd" />
      <Beams segs={rafters} radius={0.4} color="#e4e8ea" />
      <Beams segs={girders} radius={0.85} color="#cfd5d8" />
      <Scatter items={lamps}>
        <boxGeometry args={[1.4, 0.5, 1.4]} />
        <meshBasicMaterial color="#fff2c0" />
      </Scatter>
      <Scatter items={banks}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#fffbee" toneMapped={false} />
      </Scatter>
      {glowOp > 0 && (
        <Scatter items={glow}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#ffe9b8" transparent opacity={glowOp} blending={AdditiveBlending} depthWrite={false} userData={{ keep: 0 }} />
        </Scatter>
      )}
    </group>
  )
}

// One straight cylinder as geometry so a whole steel module can be merged into a single mesh.
function member(a: [number, number, number], b: [number, number, number], r: number) {
  const A = new Vector3(...a)
  const B = new Vector3(...b)
  const dir = B.clone().sub(A)
  const d = new Object3D()
  d.position.copy(A).add(B).multiplyScalar(0.5)
  d.quaternion.setFromUnitVectors(UP, dir.clone().normalize())
  d.updateMatrix()
  const g = new CylinderGeometry(r, r, dir.length(), 6)
  g.applyMatrix4(d.matrix)
  return g
}

// Where a module is, relative to its final place, during its slot: lifted from the yard (36 m out, at ground level),
// swung in over the open petal, then lowered onto its frame.
export function tierOffset(u: number) {
  if (u < 0.05) return { dr: 36, dy: -22 }
  if (u < 0.35) return { dr: 36, dy: -22 + 62 * smooth((u - 0.05) / 0.3) }
  if (u < 0.6) return { dr: 36 * (1 - smooth((u - 0.35) / 0.25)), dy: 40 }
  if (u < 0.88) return { dr: 0, dy: 40 * (1 - smooth((u - 0.6) / 0.28)) }
  return { dr: 0, dy: 0 }
}

// The demountable ring: a continuous curved tier in 40 bays. Each bay's steel frame grows from its permanent pads,
// then a crane lowers the tier module onto it.
function RingModules({ p }: { p: number }) {
  const seat = useSeatTexture()
  const tiers = useRef<(Mesh | null)[]>([])
  const frame = useRef<InstancedMesh>(null)
  const { ts, tierGeos, frameGeo, mat } = useMemo(() => {
    const ts = bayAngles(BAYS)
    const seats = rows(TIER_O, TIER_Y, 11, 0.85, 0.65)
    const end = seats[seats.length - 1]
    const profile = [...seats, [end[0], end[1] - 1], [TIER_O, TIER_Y - 1], [TIER_O, TIER_Y]] as [number, number][]
    const tierGeos = ts.map((t0, i) =>
      sweep(profile, (j) => (j >= seats.length - 1 ? new Color('#6b7378') : shade('#e0752d', j % 2 ? 1 : 0.7)), 3, 1000 / BAYS, [t0, i < BAYS - 1 ? ts[i + 1] : ts[0] + Math.PI * 2]),
    )
    const W = (perimeter(TIER_O) / BAYS) * 0.98
    const rel = (o: number) => o - TIER_O
    const h = W / 2
    const parts: CylinderGeometry[] = []
    for (const x of [-h, h])
      for (const o of [41.5, 44.8]) parts.push(member([x, 0, rel(o)], [x, deckY(o), rel(o)], 0.45))
    parts.push(
      member([-h, 0, rel(44.8)], [h, deckY(44.8), rel(44.8)], 0.15),
      member([h, 0, rel(44.8)], [-h, deckY(44.8), rel(44.8)], 0.15),
      member([-h, 0, rel(41.5)], [-h, deckY(44.8), rel(44.8)], 0.15),
      member([-h, 0, rel(44.8)], [-h, deckY(41.5), rel(41.5)], 0.15),
    )
    for (const [o, y] of [[41.5, deckY(41.5)], [44.8, deckY(44.8) - 0.3], [44.8, 15], [44.8, 7]] as const)
      parts.push(member([-h, y, rel(o)], [h, y, rel(o)], 0.25))
    const mat = new MeshStandardMaterial({ vertexColors: true, map: seat, side: DoubleSide, roughness: 0.6 })
    mat.userData.keep = 0.3
    return { ts, tierGeos, frameGeo: mergeGeometries(parts), mat }
  }, [seat])

  useLayoutEffect(() => {
    const d = new Object3D()
    ts.forEach((t, i) => {
      const u = slotU(p, i)
      const next = i < BAYS - 1 ? ts[i + 1] : ts[0] + Math.PI * 2
      const { x, z, rotY } = frameAt((t + next) / 2, TIER_O)
      const off = tierOffset(u)
      const mesh = tiers.current[i]
      if (mesh) {
        mesh.visible = u > 0
        mesh.position.set(Math.sin(rotY) * off.dr, off.dy, Math.cos(rotY) * off.dr)
      }
      d.position.set(x, 0, z)
      d.rotation.set(0, rotY, 0)
      d.scale.set(1, Math.max(0.0001, u > 0 ? smooth(clamp(u / 0.25)) : 0), 1)
      d.updateMatrix()
      frame.current!.setMatrixAt(i, d.matrix)
    })
    frame.current!.instanceMatrix.needsUpdate = true
  }, [p, ts])

  return (
    <group>
      {tierGeos.map((g, i) => (
        <mesh key={i} ref={(m) => { tiers.current[i] = m }} geometry={g} material={mat} />
      ))}
      <instancedMesh ref={frame} args={[frameGeo, undefined, BAYS]} frustumCulled={false}>
        <Steel color="#9aa3a8" roughness={0.4} />
      </instancedMesh>
    </group>
  )
}

// Permanent foundation dice and anchor plates under every frame column: the "plug" the demountable ring clips into.
const Pads = memo(function Pads() {
  const items = useMemo(() => {
    const ts = bayAngles(BAYS)
    const pads: { p: readonly [number, number, number]; s: readonly [number, number, number]; ry: number }[] = []
    for (const t of ts)
      for (const o of [41.5, 44.8]) {
        const f = frameAt(t, o)
        pads.push({ p: [f.x, 0.25, f.z], s: [2.6, 0.7, 2.6], ry: f.rotY })
      }
    return pads
  }, [])
  return (
    <Scatter items={items}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#8d8f90" roughness={0.95} />
    </Scatter>
  )
})

// Two crawler cranes, one per half of the ring, each working its bays in order: pick a module from the yard,
// swing it in over the open petal, set it on the frame, then crawl to the next bay.
const CRANE_YEL = '#e2b007'

// Crawler crane body at stadium scale: tracks with shoes and rollers, deck, cab, engine, counterweight stack, A-frame.
const CraneBody = memo(function CraneBody() {
  const tex = useMemo(
    () =>
      canvasTex(64, (g, sz) => {
        g.fillStyle = '#2b2d30'
        g.fillRect(0, 0, sz, sz)
        g.fillStyle = '#4a4e53'
        for (let i = 0; i < 8; i++) g.fillRect(0, i * 8, sz, 3)
      }),
    [],
  )
  tex.repeat.set(1, 3)
  const mat = (c: string, m = 0.3, r = 0.6) => <meshStandardMaterial color={c} metalness={m} roughness={r} />
  return (
    <group>
      {[-3.4, 3.4].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1, 0]}><boxGeometry args={[2.2, 2, 11]} /><meshStandardMaterial map={tex} roughness={0.8} /></mesh>
          {[-5.2, 5.2].map((z) => <mesh key={z} position={[0, 1, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1, 1, 2.3, 14]} />{mat('#3a3d41', 0.5)}</mesh>)}
          {[-3.4, -1.7, 0, 1.7, 3.4].map((z) => <mesh key={z} position={[x > 0 ? 1.15 : -1.15, 0.6, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.5, 0.5, 0.3, 10]} />{mat('#59636d', 0.6)}</mesh>)}
        </group>
      ))}
      <mesh position={[0, 2.2, 0]}><boxGeometry args={[6, 1.2, 6.5]} />{mat('#2b2d30', 0.3, 0.8)}</mesh>
      <mesh position={[0, 3.0, 0]}><torusGeometry args={[2.8, 0.2, 8, 24]} />{mat('#59636d', 0.7, 0.4)}</mesh>
      <mesh position={[0, 3.35, 0.4]}><boxGeometry args={[6.6, 0.4, 9]} />{mat(CRANE_YEL)}</mesh>
      <mesh position={[0.6, 4.8, 0.2]}><boxGeometry args={[3.6, 2.6, 4.6]} />{mat(CRANE_YEL)}</mesh>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[-1.25, 4.1 + i * 0.22, 0.2]}><boxGeometry args={[0.06, 0.08, 4.4]} />{mat('#1c1f22', 0.1, 0.9)}</mesh>)}
      <mesh position={[-1.4, 6.8, 1.4]}><cylinderGeometry args={[0.22, 0.22, 2, 8]} />{mat('#2b2d30', 0.5)}</mesh>
      <mesh position={[2.0, 5.1, -2.3]}><boxGeometry args={[2.4, 2.8, 2.4]} />{mat(CRANE_YEL)}</mesh>
      <mesh position={[2.0, 5.4, -3.52]}><boxGeometry args={[2.0, 1.4, 0.05]} /><meshStandardMaterial color="#9ccbe6" metalness={0.9} roughness={0.08} /></mesh>
      <mesh position={[3.23, 5.4, -2.3]}><boxGeometry args={[0.05, 1.4, 1.9]} /><meshStandardMaterial color="#9ccbe6" metalness={0.9} roughness={0.08} /></mesh>
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, 4.0 + i * 0.75, 5.4]}><boxGeometry args={[5.4, 0.7, 3.2]} />{mat('#454b52', 0.2, 0.85)}</mesh>)}
      {[[-1.5, 0.2], [1.5, 0.2], [-1.5, 2.4], [1.5, 2.4]].map(([x, z], i) => (
        <mesh key={i} position={[x * 0.9, 9.2, z + 0.8]} rotation={[0.3, 0, x > 0 ? -0.08 : 0.08]}><boxGeometry args={[0.35, 11, 0.35]} />{mat(CRANE_YEL)}</mesh>
      ))}
    </group>
  )
})

function Cranes({ p }: { p: number }) {
  const lattice = useMemo(() => {
    const t = canvasTex(64, (g, sz) => {
      g.strokeStyle = '#fff'
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(sz, sz / 2)
      g.lineTo(0, sz)
      g.moveTo(0, 0)
      g.lineTo(0, 0)
      g.stroke()
      g.fillStyle = '#fff'
      g.fillRect(0, 0, 6, sz)
      g.fillRect(sz - 6, 0, 6, sz)
    })
    t.repeat.set(1, 14)
    return t
  }, [])
  const groups = useRef<(Group | null)[]>([])
  const booms = useRef<(Mesh | null)[]>([])
  const cables = useRef<(Mesh | null)[]>([])
  const ts = useMemo(() => bayAngles(BAYS), [])
  useLayoutEffect(() => {
    const pivot = new Vector3(0, 5.5, 0)
    const idle = new Vector3(0, 48, -14)
    const midAngle = (i: number) => (ts[i] + (i < BAYS - 1 ? ts[i + 1] : ts[0] + Math.PI * 2)) / 2
    for (let c = 0; c < 2; c++) {
      const g = groups.current[c]
      const boom = booms.current[c]
      const cable = cables.current[c]
      if (!g || !boom || !cable) continue
      const k = Math.min(SLOTS_N - 1, Math.floor(p * SLOTS_N))
      const u = clamp(p * SLOTS_N - k)
      const bay = c * SLOTS_N + k
      const next = c * SLOTS_N + Math.min(SLOTS_N - 1, k + 1)
      const ang = midAngle(bay) + (midAngle(next) - midAngle(bay)) * smooth(clamp((u - 0.9) / 0.1))
      const f = frameAt(ang, 66)
      g.position.set(f.x, 0, f.z)
      g.rotation.y = f.rotY
      g.visible = p > 0.001 && p < 0.999
      const off = tierOffset(u)
      const w = smooth(clamp(u / 0.08)) * (1 - smooth(clamp((u - 0.92) / 0.08)))
      const hook = new Vector3(0, 22 + off.dy + 13, TIER_O + 6 + off.dr - 66)
      const tip = idle.clone().lerp(hook, w)
      const dir = tip.clone().sub(pivot)
      boom.position.copy(pivot).add(tip).multiplyScalar(0.5)
      boom.quaternion.setFromUnitVectors(UP, dir.clone().normalize())
      boom.scale.set(1, dir.length(), 1)
      cable.position.set(0, tip.y - 4.5, tip.z)
      cable.scale.set(1, w > 0.05 ? 9 : 0.001, 1)
    }
  }, [p, ts])
  return (
    <group>
      {[0, 1].map((c) => (
        <group key={c} ref={(g) => { groups.current[c] = g }} visible={false}>
          <CraneBody />
          <mesh ref={(m) => { booms.current[c] = m }}>
            <cylinderGeometry args={[0.45, 0.8, 1, 4]} />
            <meshStandardMaterial color="#e2b007" map={lattice} alphaTest={0.5} side={DoubleSide} metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh ref={(m) => { cables.current[c] = m }}>
            <cylinderGeometry args={[0.1, 0.1, 1, 4]} />
            <meshStandardMaterial color="#222" />
          </mesh>
        </group>
      ))}
    </group>
  )
}
const SLOTS_N = BAYS / 2

// Retractable access towers, one per crane: the mast climbs with the frame, retracts once the module is set, and rolls
// (already retracted) to the next bay. Nothing is assembled or taken apart bay by bay.
function Scaffolds({ p }: { p: number }) {
  const N = 5
  const groups = useRef<(Group | null)[]>([])
  const masts = useRef<(Mesh | null)[][]>([[], []])
  const decks = useRef<(Group | null)[]>([])
  const ties = useRef<(Mesh | null)[]>([])
  const ts = useMemo(() => bayAngles(BAYS), [])
  useLayoutEffect(() => {
    const midAngle = (i: number) => (ts[i] + (i < BAYS - 1 ? ts[i + 1] : ts[0] + Math.PI * 2)) / 2
    for (let c = 0; c < 2; c++) {
      const g = groups.current[c]
      const deck = decks.current[c]
      const tie = ties.current[c]
      if (!g || !deck || !tie) continue
      const k = Math.min(SLOTS_N - 1, Math.floor(p * SLOTS_N))
      const u = clamp(p * SLOTS_N - k)
      const bay = c * SLOTS_N + k
      const next = c * SLOTS_N + Math.min(SLOTS_N - 1, k + 1)
      const ang = midAngle(bay) + (midAngle(next) - midAngle(bay)) * smooth(clamp((u - 0.9) / 0.1))
      const f = frameAt(ang, 50)
      g.position.set(f.x, 0, f.z)
      g.rotation.y = f.rotY
      g.visible = p > 0.001 && p < 0.999
      const grow = smooth(clamp(u / 0.25))
      const retract = smooth(clamp((u - 0.88) / 0.1))
      const H = 4 + (deckY(44.8) - 4) * grow * (1 - retract)
      const sh = H / N
      masts.current[c].forEach((m, i) => {
        if (!m) return
        m.position.y = (i + 0.5) * sh + 1
        m.scale.y = sh + 0.5
      })
      deck.position.y = H + 1
      tie.position.y = H - 0.2
      tie.visible = grow > 0.05 && retract < 0.5
    }
  }, [p, ts])
  return (
    <group>
      {[0, 1].map((c) => (
        <group key={c} ref={(g) => { groups.current[c] = g }} visible={false}>
          <mesh position={[0, 0.6, 0]}><boxGeometry args={[3.4, 1.2, 3.4]} /><meshStandardMaterial color="#c8102e" metalness={0.3} roughness={0.5} /></mesh>
          {[-2, 2].map((x) => <mesh key={x} position={[x, 0.4, 0]}><boxGeometry args={[1, 0.8, 4.4]} /><meshStandardMaterial color="#2b2d30" roughness={0.9} /></mesh>)}
          {Array.from({ length: N }, (_, i) => (
            <mesh key={i} ref={(m) => { masts.current[c][i] = m }}>
              <boxGeometry args={[1.5 - i * 0.2, 1, 1.5 - i * 0.2]} />
              <meshStandardMaterial color={i % 2 ? '#aab4c4' : '#c9d1dc'} metalness={0.7} roughness={0.35} />
            </mesh>
          ))}
          <mesh ref={(m) => { ties.current[c] = m }} position={[0, 10, -2.6]}><boxGeometry args={[0.16, 0.16, 5.2]} /><meshStandardMaterial color="#e2b007" metalness={0.5} /></mesh>
          <group ref={(d) => { decks.current[c] = d }}>
            <mesh><boxGeometry args={[4, 0.14, 3]} /><meshStandardMaterial color="#c8102e" metalness={0.3} /></mesh>
            <mesh position={[0, 0.55, 1.5]}><boxGeometry args={[4, 1.1, 0.08]} /><meshStandardMaterial color="#e9eef2" transparent opacity={0.8} /></mesh>
            <mesh position={[0, 0.55, -1.5]}><boxGeometry args={[4, 1.1, 0.08]} /><meshStandardMaterial color="#e9eef2" transparent opacity={0.8} /></mesh>
          </group>
        </group>
      ))}
    </group>
  )
}


// Hexagonal ring terrace: hexagon outline with an open courtyard, as on the access towers in the photos.
function hexRing(R: number, wall: number, h: number) {
  const pts = (r: number) => Array.from({ length: 6 }, (_, k) => [Math.cos((k * Math.PI) / 3) * r, Math.sin((k * Math.PI) / 3) * r] as const)
  const sh = new Shape()
  pts(R).forEach(([x, y], k) => (k ? sh.lineTo(x, y) : sh.moveTo(x, y)))
  sh.closePath()
  const hole = new Path()
  pts(R - wall).forEach(([x, y], k) => (k ? hole.lineTo(x, y) : hole.moveTo(x, y)))
  hole.closePath()
  sh.holes.push(hole)
  const g = new ExtrudeGeometry(sh, { depth: h, bevelEnabled: false })
  g.rotateX(-Math.PI / 2)
  return g
}

function HexTower({ levels, R }: { levels: number; R: number }) {
  const geos = useMemo(
    () => Array.from({ length: levels }, (_, f) => ({ y: f * 3.7, slab: hexRing(R - f * 0.9, 3.4, 0.7), rail: hexRing(R - f * 0.9, 0.35, 1.1), band: hexRing(R - f * 0.9 - 0.3, 0.7, 2.6) })),
    [levels, R],
  )
  return (
    <group>
      {geos.map((g, f) => (
        <group key={f} position={[0, g.y, 0]}>
          <mesh geometry={g.band} position={[0, -2.6, 0]}><meshStandardMaterial color="#9b978e" roughness={0.95} /></mesh>
          <mesh geometry={g.slab}><meshStandardMaterial color="#c4c0b6" roughness={0.9} /></mesh>
          <mesh geometry={g.rail} position={[0, 0.7, 0]}><meshStandardMaterial color="#efece4" roughness={0.8} /></mesh>
        </group>
      ))}
    </group>
  )
}

// Corner access towers plus the large double-hexagon entrance with a crossing walkway and a ramp up to the bowl.
const Towers = memo(function Towers() {
  const corners = useMemo(() => [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].map((t) => curvePoint(t, 72)), [])
  const f = useMemo(() => frameAt(Math.PI / 2, 76), [])
  const concrete = <meshStandardMaterial color="#b9b5ac" roughness={0.92} />
  return (
    <group>
      {corners.map(([x, z], i) => (
        <group key={i} position={[x, 3, z]} rotation={[0, i, 0]}>
          <HexTower levels={4} R={8.5} />
        </group>
      ))}
      <group position={[f.x, 3, f.z]} rotation={[0, f.rotY, 0]}>
        {[-17, 17].map((x) => (
          <group key={x} position={[x, 0, 0]}><HexTower levels={4} R={10} /></group>
        ))}
        {[Math.PI / 4, -Math.PI / 4].map((r) => (
          <mesh key={r} position={[0, 8.2, 0]} rotation={[0, r, 0]}><boxGeometry args={[36, 1.4, 3.4]} />{concrete}</mesh>
        ))}
        <mesh position={[0, 9.4, -20]} rotation={[0.13, 0, 0]}><boxGeometry args={[5.2, 1.3, 40]} />{concrete}</mesh>
        {[-2.4, 2.4].map((x) => (
          <mesh key={x} position={[x, 10.4, -20]} rotation={[0.13, 0, 0]}><boxGeometry args={[0.3, 1.1, 40]} /><meshStandardMaterial color="#efece4" /></mesh>
        ))}
      </group>
    </group>
  )
})

// Section cuts and X-ray both work by editing the materials that already exist under the group.
// Kept outside userData: R3F replaces userData whenever a component re-renders with a new literal, which used to wipe the saved state
// and made the ghosted look permanent after leaving the cooling view.
const ORIG = new WeakMap<Material, { transparent: boolean; opacity: number; depthWrite: boolean }>()

function useViewEffects(group: RefObject<Group | null>, cooling: boolean) {
  useEffect(() => {
    group.current!.traverse((o) => {
      const mat = (o as Mesh).material as Material | Material[] | undefined
      if (!mat) return
      for (const m of Array.isArray(mat) ? mat : [mat]) {
        if (m.userData.sky) continue
        if (!ORIG.has(m)) ORIG.set(m, { transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite })
        const orig = ORIG.get(m)!
        const ghost = cooling && !m.userData.cool
        m.transparent = ghost || orig.transparent
        m.opacity = ghost ? (typeof m.userData.keep === 'number' ? m.userData.keep : 0.1) : orig.opacity
        m.depthWrite = ghost ? false : orig.depthWrite
        m.needsUpdate = true
      }
    })
  }, [group, cooling])
}

export function Stadium({ ring, scrub, layers, explode, cooling, hex, tod, parts, onProgress }: StadiumOpts) {
  const eased = useEased(ring ? 1 : 0, 16)
  const p = scrub ?? eased
  useEffect(() => onProgress?.(p), [p, onProgress])
  const group = useRef<Group>(null)
  useViewEffects(group, cooling)
  // opening by layers: each layer lifts on its own schedule, top first, so the inside is revealed from the roof down
  const eased2 = useEased(layers ? 1 : 0, 2.2)
  const e = explode ?? eased2
  const lift = (start: number, max: number) => max * smooth(clamp((e - start) / (1 - start)))

  useEffect(() => {
    group.current!.traverse((o) => {
      const m = o as Mesh
      if (!m.isMesh) return
      const mat = Array.isArray(m.material) ? m.material[0] : m.material
      m.receiveShadow = !mat.userData.sky
      m.castShadow = !mat.userData.sky && !mat.userData.cool
    })
  }, [])

  return (
    <group ref={group}>
      <Surroundings focus={cooling || !parts.entorno} tod={tod} />
      <group visible={parts.cancha}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, PITCH_Y - 0.05, 0]}>
        <planeGeometry args={[152, 110]} />
        <meshStandardMaterial color="#2c7a41" />
      </mesh>
      <group position={[0, PITCH_Y, 0]}>
        <Pitch night={tod === 'noche'} />
      </group>
      </group>
      <Bowl liftUpper={lift(0.25, 45)} showLower={parts.gradaBaja} showUpper={parts.gradaAlta} />
      <group position={[0, lift(0.35, 24), 0]}>
        <Levels />
        <group visible={parts.fachada}><Facade hex={hex} night={tod === 'noche'} /></group>
      </group>
      {tod === 'noche' &&
        Array.from({ length: 8 }, (_, i) => vec((i / 8) * Math.PI * 2, 22, 28)).map((v, i) => (
          <pointLight key={i} position={[v.x, v.y, v.z]} intensity={8} distance={4} decay={1.4} color="#fff3d6" />
        ))}
      <group visible={parts.anillo}>
        <Pads />
        <group position={[0, lift(0.1, 80), 0]}><RingModules p={p} /></group>
        <Cranes p={p} />
        <Scaffolds p={p} />
      </group>
      <group position={[0, lift(0, 130), 0]} visible={parts.cubierta}><Roof p={p} tod={tod} arms={parts.brazos} /></group>
      <group visible={parts.torres}><Towers /></group>
      {cooling && (
        <>
          <Cooling p={p} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.35, 0]} receiveShadow>
            <planeGeometry args={[760, 760]} />
            <shadowMaterial opacity={0.3} userData={{ cool: true }} />
          </mesh>
        </>
      )}
    </group>
  )
}
