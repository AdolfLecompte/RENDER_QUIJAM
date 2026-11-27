import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { CanvasTexture, Color, type InstancedMesh, Object3D, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three'

export const UP = new Vector3(0, 1, 0)
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

export type Seg = readonly [Vector3, Vector3]

// Galvanized steel; needs the Environment in App to reflect anything.
export function Steel({ color = '#c9d0d4', roughness = 0.32, keep }: { color?: string; roughness?: number; keep?: number }) {
  return <meshStandardMaterial color={color} metalness={0.92} roughness={roughness} userData={{ keep }} />
}

// One draw call for any number of straight steel members.
export function Beams({ segs, radius, color, emissive, matte }: { segs: Seg[]; radius: number; color?: string; emissive?: string; matte?: boolean }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current!
    const d = new Object3D()
    segs.forEach(([a, b], i) => {
      const dir = b.clone().sub(a)
      d.position.copy(a).add(b).multiplyScalar(0.5)
      d.quaternion.setFromUnitVectors(UP, dir.clone().normalize())
      d.scale.set(matte ? radius * 1.8 : radius, dir.length(), matte ? radius * 1.8 : radius)
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }, [segs, radius])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, segs.length]} frustumCulled={false}>
      {matte ? <cylinderGeometry args={[1, 0.35, 1, 4]} /> : <cylinderGeometry args={[1, 1, 1, 6]} />}
      {emissive ? <meshBasicMaterial color={emissive} userData={{ cool: true }} /> : matte ? <meshStandardMaterial color={color} roughness={0.85} /> : <Steel color={color} />}
    </instancedMesh>
  )
}

export type Item = { p: readonly [number, number, number]; s?: readonly [number, number, number]; ry?: number; c?: string }

// Instanced copies of whatever geometry/material is passed as children.
export function Scatter({ items, children }: { items: Item[]; children: ReactNode }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current!
    const d = new Object3D()
    items.forEach((it, i) => {
      d.position.set(...it.p)
      d.rotation.set(0, it.ry ?? 0, 0)
      d.scale.set(...(it.s ?? [1, 1, 1]))
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
      if (it.c) m.setColorAt(i, new Color(it.c))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [items])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} frustumCulled={false}>
      {children}
    </instancedMesh>
  )
}

// Seeded so trees and cars land in the same place on every load.
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Tileable procedural texture; `meters` is how much ground one tile covers (plates use meter UVs).
export function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, size: number) => void, meters?: number) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d')!, size)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  if (meters) t.repeat.set(1 / meters, 1 / meters)
  return t
}

export function speckle(g: CanvasRenderingContext2D, size: number, base: string, count: number, tones: string[]) {
  g.fillStyle = base
  g.fillRect(0, 0, size, size)
  const r = rng(3)
  for (let i = 0; i < count; i++) {
    g.fillStyle = tones[Math.floor(r() * tones.length)]
    g.fillRect(r() * size, r() * size, 1 + r() * 2, 1 + r() * 2)
  }
}
