import { useMemo, type ReactNode } from 'react'
import { Beams, Scatter, rng, type Item } from './parts'
import { GoalNet, GOAL_HW, useGoalParts } from './Pitch'
import { B, C, Part, Tag, useXray } from './pieceKit'

// Goal shown at full size on a turf slab with its anchor sockets, so the posts, net and rear frame can be pulled apart.
export function Arco(): ReactNode {
  const { tube, geos, net } = useGoalParts()
  const xr = useXray()
  const frame = tube.slice(0, 3)
  const rear = tube.slice(3)
  return (
    <group>
      <B p={[1.6, -0.15, 0]} s={[8, 0.3, 11]} c="#2f8a45" m={0} r={1} o={xr ? 0.3 : undefined} />
      <B p={[0, 0.005, 0]} s={[0.12, 0.01, 11]} c="#f4f6f4" m={0} />
      <B p={[5.5 / 2, 0.005, 0]} s={[5.5, 0.01, 0.12]} c="#f4f6f4" m={0} rot={[0, 0, 0]} />
      {[-9.16, 9.16].map((z) => <B key={z} p={[2.75, 0.005, z]} s={[5.5, 0.01, 0.12]} c="#f4f6f4" m={0} />)}
      <B p={[5.5, 0.005, 0]} s={[0.12, 0.01, 18.32]} c="#f4f6f4" m={0} />

      <Part d={[0, 0, 0]}>
        <Beams segs={frame} radius={0.06} color="#f4f6f8" />
        <Tag n={1} at={[0, 3.3, 0]}>Postes y travesaño redondos</Tag>
      </Part>
      <Part d={[1.4, 0, 0]}>
        <Beams segs={rear} radius={0.06} color="#f4f6f8" />
        <Tag n={3} at={[2.2, 2.9, 3.7]}>Marco trasero y soportes</Tag>
      </Part>
      <Part d={[3.0, 1.0, 0]}>
        <GoalNet geos={geos} net={net} />
        <Tag n={2} at={[1.5, 2.4, 0]}>Red de malla de 12 cm</Tag>
      </Part>
      <Part d={[0, -1.4, 0]}>
        {[-GOAL_HW, GOAL_HW].map((z) => (
          <group key={z}>
            <C p={[0, -0.3, z]} r={0.1} h={0.7} c="#59636d" m={0.6} />
            <C p={[0, -0.02, z]} r={0.15} h={0.06} c="#aeb8c2" m={0.8} />
          </group>
        ))}
        <Tag n={4} at={[0, -1.1, 0]}>Casquillos de anclaje en el piso</Tag>
      </Part>
      <Tag n={5} at={[3, 0.3, -9.9]}>Línea de meta y área pequeña</Tag>
    </group>
  )
}

// Cross-section of the hybrid pitch. Layer thickness is exaggerated about 4x so each one can be read.
export function Cesped(): ReactNode {
  const xr = useXray()
  const blades = useMemo<Item[]>(() => {
    const r = rng(3)
    const greens = ['#3a9d55', '#2f8c47', '#4aae63', '#2c7a41']
    return Array.from({ length: 700 }, () => ({ p: [(r() - 0.5) * 3.8, 0.62 + 0.05, (r() - 0.5) * 3.8] as const, s: [1, 0.7 + r() * 0.6, 1] as const, c: greens[Math.floor(r() * 4)] }))
  }, [])
  const fibers = useMemo<Item[]>(() => {
    const r = rng(8)
    return Array.from({ length: 220 }, () => ({ p: [(r() - 0.5) * 3.8, 0.55, (r() - 0.5) * 3.8] as const, s: [1, 1, 1] as const }))
  }, [])
  const o = xr ? 0.35 : undefined
  return (
    <group>
      <Part d={[0, 3.0, 0]}>
        <B p={[0, 0.5, 0]} s={[4, 0.24, 4]} c="#2f8a45" m={0} r={1} />
        <Scatter items={blades}>
          <boxGeometry args={[0.025, 0.2, 0.025]} />
          <meshStandardMaterial roughness={0.9} />
        </Scatter>
        <Scatter items={fibers}>
          <boxGeometry args={[0.012, 0.3, 0.012]} />
          <meshStandardMaterial color="#e9f5e4" roughness={0.6} />
        </Scatter>
        <Tag n={1} at={[-2.3, 1.1, 1.6]}>Césped Bermuda 419</Tag>
        <Tag n={2} at={[2.3, 1.1, 1.6]}>Fibras sintéticas cosidas (híbrido)</Tag>
      </Part>
      <Part d={[0, 1.7, 0]}>
        <B p={[0, 0.1, 0]} s={[4, 0.8, 4]} c="#d9c58b" m={0} r={1} o={o} />
        <Tag n={3} at={[-2.4, 0.2, 2.1]}>Arena del suelo de raíces</Tag>
      </Part>
      <Part d={[0, 0.9, 0]}>
        <B p={[0, -0.55, 0]} s={[4, 0.5, 4]} c="#9a9a96" m={0} r={1} o={o} />
        <C p={[0, -0.6, 0]} r={0.14} h={4.2} rot={[0, 0, Math.PI / 2]} c="#2b333b" m={0.2} seg={14} />
        {Array.from({ length: 10 }, (_, i) => <C key={i} p={[-1.8 + i * 0.4, -0.5, 0]} r={0.025} h={0.05} c="#f0f0f0" seg={6} />)}
        <Tag n={4} at={[-2.4, -0.55, 2.1]}>Grava de drenaje</Tag>
        <Tag n={5} at={[2.3, -0.6, 0]}>Tubo de drenaje perforado</Tag>
      </Part>
      <Part d={[0, 0.2, 0]}>
        <B p={[0, -0.84, 0]} s={[4, 0.04, 4]} c="#1b1d20" m={0} r={1} />
        <Tag n={6} at={[-2.4, -0.84, 2.1]}>Geotextil</Tag>
      </Part>
      <B p={[0, -1.4, 0]} s={[4, 1.1, 4]} c="#7a5c3e" m={0} r={1} o={o} />
      <Part d={[1.6, 0.4, 0]}>
        <C p={[1.5, -0.2, 1.5]} r={0.12} h={1.2} c="#2b333b" m={0.3} />
        <C p={[1.5, 0.45, 1.5]} r={0.18} h={0.1} c="#c8102e" m={0.3} />
        <Tag n={7} at={[1.5, 1.0, 1.5]}>Aspersor emergente</Tag>
      </Part>
      <Part d={[-1.4, 0.3, 0]}>
        <C p={[-1.5, -0.2, -1.4]} r={0.03} h={1.4} c="#d4a82c" seg={8} />
        <B p={[-1.5, 0.55, -1.4]} s={[0.2, 0.12, 0.2]} c="#10295c" />
        <Tag n={8} at={[-1.5, 1.0, -1.4]}>Sensor de humedad</Tag>
      </Part>
    </group>
  )
}

