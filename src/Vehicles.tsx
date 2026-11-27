import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Euler, ExtrudeGeometry, type InstancedMesh, Matrix4, Object3D, Quaternion, Shape, Vector3 } from 'three'

export type Pose = { x: number; z: number; rot: number; color: string }
export type Kind = 'car' | 'bus'

// Side-view outlines (x = length, y = height) extruded across the width, so cars get a hood, windscreen and boot.
function outline(pts: [number, number][]) {
  const sh = new Shape()
  sh.moveTo(...pts[0])
  pts.slice(1).forEach((p) => sh.lineTo(...p))
  sh.closePath()
  const g = new ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false })
  g.translate(0, 0, -0.5)
  g.rotateY(-Math.PI / 2)
  return g
}

// Per kind: body [width, height, length, base y], glass [width, height, length, base y, z shift], wheel [radius, width, x, z],
// light [x, y, z].
const SPEC = {
  car: { body: [1.8, 0.95, 4.4, 0.3], glass: [1.62, 0.6, 2.5, 0.96, -0.2], wheel: [0.34, 0.25, 0.88, 1.4], light: [0.62, 0.62, 2.2] },
  bus: { body: [2.5, 3.0, 18, 0.45], glass: [2.56, 1.0, 17.2, 1.85, 0], wheel: [0.5, 0.35, 1.25, 6.4], light: [0.95, 1.0, 9] },
} as const

const WHEEL_ROT = new Quaternion().setFromEuler(new Euler(0, 0, Math.PI / 2))

// Cars and buses built from instanced parts (body, glass, four wheels with hubs, head and tail lights), static or animated.
export function Vehicles({ kind, count, pose, animated = false }: { kind: Kind; count: number; pose: (i: number, time: number) => Pose; animated?: boolean }) {
  const body = useRef<InstancedMesh>(null)
  const glass = useRef<InstancedMesh>(null)
  const tires = useRef<InstancedMesh>(null)
  const hubs = useRef<InstancedMesh>(null)
  const joint = useRef<InstancedMesh>(null)
  const heads = useRef<InstancedMesh>(null)
  const tails = useRef<InstancedMesh>(null)
  const geo = useMemo(
    () => ({
      car: outline([[-0.5, 0], [0.5, 0], [0.5, 0.45], [0.43, 0.62], [0.12, 0.7], [-0.3, 0.7], [-0.46, 0.6], [-0.5, 0.4]]),
      carGlass: outline([[-0.34, 0], [-0.2, 1], [0.14, 1], [0.32, 0]]),
      bus: outline([[-0.5, 0], [0.5, 0], [0.5, 0.9], [0.46, 1], [-0.46, 1], [-0.5, 0.92]]),
      busGlass: outline([[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]),
    }),
    [],
  )
  const tmp = useMemo(() => ({ parent: new Object3D(), local: new Matrix4(), out: new Matrix4(), q: new Quaternion(), c: new Color() }), [])

  const place = (time: number, setColors: boolean) => {
    const { parent, local, out, q } = tmp
    for (let i = 0; i < count; i++) {
      const v = pose(i, time)
      const s = SPEC[kind]
      parent.position.set(v.x, 0, v.z)
      parent.rotation.set(0, v.rot, 0)
      parent.updateMatrix()
      const put = (m: InstancedMesh, idx: number, pos: Vector3, scale: Vector3, rot = q.identity()) => {
        local.compose(pos, rot, scale)
        out.multiplyMatrices(parent.matrix, local)
        m.setMatrixAt(idx, out)
      }
      put(body.current!, i, new Vector3(0, s.body[3], 0), new Vector3(s.body[0], s.body[1], s.body[2]))
      put(glass.current!, i, new Vector3(0, s.glass[3], s.glass[4]), new Vector3(s.glass[0], s.glass[1], s.glass[2]))
      if (kind === 'bus') put(joint.current!, i, new Vector3(0, 1.9, 0), new Vector3(2.58, 2.6, 1.0))
      let k = 0
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const pos = new Vector3(sx * s.wheel[2], s.wheel[0], sz * s.wheel[3])
          put(tires.current!, i * 4 + k, pos, new Vector3(s.wheel[0], s.wheel[1], s.wheel[0]), WHEEL_ROT)
          put(hubs.current!, i * 4 + k, pos, new Vector3(s.wheel[0] * 0.55, s.wheel[1] * 1.08, s.wheel[0] * 0.55), WHEEL_ROT)
          k++
        }
      for (const sx of [-1, 1]) {
        put(heads.current!, i * 2 + (sx > 0 ? 1 : 0), new Vector3(sx * s.light[0], s.light[1], s.light[2]), new Vector3(0.4, 0.16, 0.06))
        put(tails.current!, i * 2 + (sx > 0 ? 1 : 0), new Vector3(sx * s.light[0], s.light[1], -s.light[2]), new Vector3(0.4, 0.14, 0.06))
      }
      if (setColors) body.current!.setColorAt(i, tmp.c.set(v.color))
    }
    for (const m of [body, glass, tires, hubs, heads, tails]) m.current!.instanceMatrix.needsUpdate = true
    if (joint.current) joint.current.instanceMatrix.needsUpdate = true
    if (setColors && body.current!.instanceColor) body.current!.instanceColor.needsUpdate = true
  }

  useLayoutEffect(() => place(0, true))
  useFrame(({ clock }) => {
    if (animated) place(clock.elapsedTime, false)
  })

  return (
    <group>
      <instancedMesh ref={body} args={[kind === 'bus' ? geo.bus : geo.car, undefined, count]} frustumCulled={false}>
        <meshStandardMaterial metalness={0.6} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={glass} args={[kind === 'bus' ? geo.busGlass : geo.carGlass, undefined, count]} frustumCulled={false}>
        <meshStandardMaterial color="#17212c" metalness={0.85} roughness={0.1} />
      </instancedMesh>
      {kind === 'bus' && (
        <instancedMesh ref={joint} args={[undefined, undefined, count]} frustumCulled={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#0e1226" roughness={0.9} />
        </instancedMesh>
      )}
      <instancedMesh ref={tires} args={[undefined, undefined, count * 4]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 8]} />
        <meshStandardMaterial color="#121212" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={hubs} args={[undefined, undefined, count * 4]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshStandardMaterial color="#b8bec2" metalness={0.9} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, count * 2]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#fff6dc" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={tails} args={[undefined, undefined, count * 2]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#ff2a1a" toneMapped={false} />
      </instancedMesh>
    </group>
  )
}
