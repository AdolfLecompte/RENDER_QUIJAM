import { BufferGeometry, Color, Float32BufferAttribute } from 'three'

// Plan view of the bowl is a superellipse (rounded rectangle) so it hugs the 105x70 pitch like the real stadium.
export type Curve = { a: number; b: number; n: number }
export const BASE: Curve = { a: 72, b: 54, n: 2.0 }
export type Profile = ReadonlyArray<readonly [number, number]>

// Point on the curve pushed `o` meters outward from the pitch-side edge of the stands.
export function curvePoint(t: number, o = 0, c: Curve = BASE): [number, number] {
  const e = 2 / c.n
  const cs = Math.cos(t)
  const sn = Math.sin(t)
  return [Math.sign(cs) * Math.abs(cs) ** e * (c.a + o), Math.sign(sn) * Math.abs(sn) ** e * (c.b + o)]
}

// TODO(human): return `count` curve parameters t in [0, 2π), one per roof bay.
// The naive equal-angle version below bunches bays together near the ends of the long axis,
// so membranes there come out narrower than on the sides. Replace it with equal ARC-LENGTH
// spacing: sample curvePoint(t) finely, accumulate distance, then pick the t at each i/count of the total.
export function bayAngles(count: number): number[] {
  return Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2)
}

// Stepped seating profile: riser then tread, so segment index even = riser, odd = tread.
export function rows(o0: number, y0: number, count: number, tread: number, riser: number): [number, number][] {
  const pts: [number, number][] = [[o0, y0]]
  for (let k = 0; k < count; k++) {
    const [o, y] = pts[pts.length - 1]
    pts.push([o, y + riser], [o + tread, y + riser])
  }
  return pts
}

// Revolves a (offset, height) profile around the curve; non-indexed so every step shades flat.
export function sweep(profile: Profile, color?: (seg: number, col: number) => Color, samples = 200, uRepeat = 1, range?: [number, number]) {
  const [t0, t1] = range ?? [0, Math.PI * 2]
  const ts = Array.from({ length: range ? samples + 1 : samples }, (_, i) => t0 + (i / samples) * (t1 - t0))
  const grid = ts.map((t) =>
    profile.map(([o, y]) => {
      const [x, z] = curvePoint(t, o)
      return [x, y, z] as const
    }),
  )
  const pos: number[] = []
  const col: number[] = []
  const uv: number[] = []
  for (let i = 0; i < samples; i++) {
    const next = grid[range ? i + 1 : (i + 1) % samples]
    const u0 = (i / samples) * uRepeat
    const u1 = ((i + 1) / samples) * uRepeat
    for (let j = 0; j < profile.length - 1; j++) {
      const a = grid[i][j]
      const b = next[j]
      const c = next[j + 1]
      const d = grid[i][j + 1]
      pos.push(...a, ...b, ...c, ...a, ...c, ...d)
      uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1)
      if (color) {
        const k = color(j, i)
        for (let v = 0; v < 6; v++) col.push(k.r, k.g, k.b)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  if (color) g.setAttribute('color', new Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

export function perimeter(o: number, samples = 400) {
  let len = 0
  let prev = curvePoint(0, o)
  for (let i = 1; i <= samples; i++) {
    const p = curvePoint((i / samples) * Math.PI * 2, o)
    len += Math.hypot(p[0] - prev[0], p[1] - prev[1])
    prev = p
  }
  return len
}

// Position on the curve plus the Y rotation that turns a module's local +z to the outward normal.
export function frameAt(t: number, o: number) {
  const [x, z] = curvePoint(t, o)
  const [qx, qz] = curvePoint(t + 1e-3, o)
  const tx = qx - x
  const tz = qz - z
  return { x, z, rotY: Math.atan2(tz, -tx) }
}

// Straight stepped prism along local X; profile is (outward z, height). One module of the temporary tier.
export function prism(profile: Profile, width: number, color: (seg: number) => Color) {
  const pos: number[] = []
  const col: number[] = []
  const uv: number[] = []
  const h = width / 2
  const uMax = width / 0.5
  for (let j = 0; j < profile.length - 1; j++) {
    const [z0, y0] = profile[j]
    const [z1, y1] = profile[j + 1]
    pos.push(-h, y0, z0, h, y0, z0, h, y1, z1, -h, y0, z0, h, y1, z1, -h, y1, z1)
    uv.push(0, 0, uMax, 0, uMax, 1, 0, 0, uMax, 1, 0, 1)
    const k = color(j)
    for (let v = 0; v < 6; v++) col.push(k.r, k.g, k.b)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(col, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

// Vertical wall with UVs, used for the hexagon-panel facade.
export function wall(o: number, y0: number, y1: number, uRepeat: number, vRepeat: number, samples = 200) {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * Math.PI * 2
    const [x, z] = curvePoint(t, o)
    pos.push(x, y0, z, x, y1, z)
    uv.push((i / samples) * uRepeat, 0, (i / samples) * uRepeat, vRepeat)
    if (i < samples) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// Shared layout of the demountable ring: 40 bays, installed by two cranes working opposite halves in order.
export const BAYS = 40
export const SLOTS = BAYS / 2
export const TIER_O = 35.7
export const TIER_Y = 22.1
export const deckY = (o: number) => TIER_Y - 1 + ((o - TIER_O) / 0.85) * 0.65
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
// 0..1 progress of the slot that bay `bay` belongs to, for overall progress p.
export const slotU = (p: number, bay: number) => clamp01(p * SLOTS - (bay % SLOTS))
