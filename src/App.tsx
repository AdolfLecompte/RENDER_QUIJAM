import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei'
import { XR, XROrigin, createXRStore } from '@react-three/xr'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Vector3, type Group, type InstancedMesh, type Mesh } from 'three'
import { Stadium } from './Stadium'
import { PieceScene } from './Pieces'
import { Hud, type Mode, type UI } from './Hud'
import { ALL_PARTS } from './partsDef'
import { TOD, type Tod } from './lighting'
import { HOME, POIS, poiCam, type Vec3 } from './pois'
import { TOUR } from './tour'
import { VrRig } from './Vr'
import { BAYS, SLOTS, bayAngles, frameAt } from './geometry'

// foveation and a slightly reduced framebuffer keep the headset frame rate up
const store = createXRStore({ foveation: 1, frameBufferScaling: 0.85 })

function Rig({ tod, fog }: { tod: Tod; fog: boolean }) {
  const t = TOD[tod]
  const gl = useThree((st) => st.gl)
  useEffect(() => {
    gl.toneMappingExposure = t.exposure
  }, [gl, t])
  return (
    <>
      <color attach="background" args={[t.fog]} />
      {fog && <fog attach="fog" args={[t.fog, 7, 17]} />}
      <hemisphereLight args={[t.hemiSky, t.hemiGround, t.hemiI]} />
      <directionalLight
        position={t.sunPos}
        color={t.sun}
        intensity={t.sunI}
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-normalBias={0.015}
      />
    </>
  )
}

type Fly = { pos: Vec3; look: Vec3; key: number }

// Smoothly moves the camera and the orbit target to a new pose.
function CameraRig({ fly }: { fly: Fly | null }) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as unknown as { target: Vector3; update: () => void } | null
  const anim = useRef<{ t: number; p0: Vector3; l0: Vector3; p1: Vector3; l1: Vector3 } | null>(null)
  useEffect(() => {
    if (!fly || !controls) return
    anim.current = { t: 0, p0: camera.position.clone(), l0: controls.target.clone(), p1: new Vector3(...fly.pos), l1: new Vector3(...fly.look) }
  }, [fly, camera, controls])
  useFrame((_, dt) => {
    const a = anim.current
    if (!a || !controls) return
    a.t = Math.min(1, a.t + dt / 1.05)
    const e = a.t * a.t * (3 - 2 * a.t)
    camera.position.lerpVectors(a.p0, a.p1, e)
    controls.target.lerpVectors(a.l0, a.l1, e)
    controls.update()
    if (a.t >= 1) anim.current = null
  })
  return null
}

// Shifts the picture left so the stadium is not covered by the card on the right.
function ViewShift({ shift }: { shift: boolean }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  useEffect(() => {
    const cam = camera as unknown as { setViewOffset: (a: number, b: number, c: number, d: number, e: number, f: number) => void; clearViewOffset: () => void }
    if (shift) cam.setViewOffset(size.width, size.height, size.width * 0.13, 0, size.width, size.height)
    else cam.clearViewOffset()
  }, [shift, camera, size])
  return null
}

// Writes the camera heading into a CSS variable that the HUD compass reads (north is the -z axis).
function CompassSync() {
  const camera = useThree((s) => s.camera)
  const v = useRef(new Vector3())
  useFrame(() => {
    camera.getWorldDirection(v.current)
    const az = (Math.atan2(v.current.x, -v.current.z) * 180) / Math.PI
    document.documentElement.style.setProperty('--az', `${az.toFixed(1)}deg`)
  })
  return null
}

// ?stats=1 prints draw calls and triangles to the console after a few seconds
function Stats() {
  const gl = useThree((st) => st.gl)
  const scene = useThree((st) => st.scene)
  const last = useRef({ calls: 0, tris: 0 })
  useEffect(() => {
    if (!q.get('stats')) return
    gl.info.autoReset = false
    const id = window.setTimeout(() => {
      const rows: [number, string][] = []
      scene.traverse((o) => {
        const m = o as Mesh & { count?: number }
        if (!m.isMesh) return
        const g = m.geometry
        const t = (g.index ? g.index.count : g.attributes.position.count) / 3 * ((m as InstancedMesh).isInstancedMesh ? (m as InstancedMesh).count : 1)
        rows.push([t, `${g.type}${(m as InstancedMesh).isInstancedMesh ? ' x' + (m as InstancedMesh).count : ''} ${(m.material as { color?: { getHexString(): string } }).color?.getHexString() ?? ''}`])
      })
      rows.sort((a, b) => b[0] - a[0])
      console.log('TOPTRIS', JSON.stringify(rows.slice(0, 18)), 'meshes', rows.length)
      console.log('STATS', JSON.stringify({ ...last.current, geos: gl.info.memory.geometries, tex: gl.info.memory.textures }))
    }, 8000)
    return () => window.clearTimeout(id)
  }, [gl])
  useFrame(() => {
    if (!q.get('stats')) return
    if (gl.info.render.calls > 20) last.current = { calls: gl.info.render.calls, tris: gl.info.render.triangles }
    gl.info.reset()
  })
  return null
}

// Always mounted and only hidden: unmounting drei Html while React is committing throws removeChild errors that leave the view half-updated.
// While the ring is built, the camera rides along with the first crane so the lift, swing and landing are close and in view.
// Touching the orbit controls hands the camera back to the user until the next tour step.
function FollowCam({ on, p, orbit, step }: { on: boolean; p: number; orbit: boolean; step: number }) {
  const camera = useThree((st) => st.camera)
  const controls = useThree((st) => st.controls) as unknown as { target: Vector3; update: () => void } | null
  const ts = useMemo(() => bayAngles(BAYS), [])
  const since = useRef(0)
  const pos = useRef(new Vector3())
  const look = useRef(new Vector3())
  const freed = useRef(false)
  useEffect(() => {
    freed.current = false
  }, [step])
  useEffect(() => {
    if (!controls) return
    const c = controls as unknown as { addEventListener: (e: string, f: () => void) => void; removeEventListener: (e: string, f: () => void) => void }
    const grab = () => (freed.current = true)
    c.addEventListener('start', grab)
    return () => c.removeEventListener('start', grab)
  }, [controls])
  useFrame((_, dt) => {
    if (!on || !controls || freed.current) {
      since.current = 0
      return
    }
    since.current += dt
    if (since.current < 1.2) return // let the fly-in finish first
    if (orbit) {
      // slow turn around the target, keeping whatever distance the camera has
      const o = camera.position.clone().sub(controls.target).applyAxisAngle(new Vector3(0, 1, 0), dt * 0.22)
      camera.position.copy(controls.target).add(o)
      controls.update()
      return
    }
    const k = Math.min(SLOTS - 1, Math.floor(p * SLOTS))
    const mid = (i: number) => (ts[i] + (i < BAYS - 1 ? ts[i + 1] : ts[0] + Math.PI * 2)) / 2
    const f = frameAt(mid(k), 40)
    const nx = Math.sin(f.rotY)
    const nz = Math.cos(f.rotY)
    const toWorld = (x: number, y: number, z: number, out: Vector3) => out.set(x * 0.02, y * 0.02 + 1, z * 0.02 - 3)
    toWorld(f.x + nx * 50, 80, f.z + nz * 50, pos.current)
    toWorld(f.x, 22, f.z, look.current)
    const a = 1 - Math.exp(-dt * 2.2)
    camera.position.lerp(pos.current, a)
    controls.target.lerp(look.current, a)
    controls.update()
  })
  return null
}

function PoiLabels({ ids, onSelect }: { ids: string[]; onSelect: (id: string) => void }) {
  return (
    <>
      {POIS.map((p) => (
        <Html key={p.id} position={p.local} center zIndexRange={[2, 0]} style={{ display: ids.includes(p.id) ? 'block' : 'none' }}>
          <button className="poi" onClick={() => onSelect(p.id)}>
            <i />
            <span><small>{p.note}</small><b>{p.name}</b></span>
          </button>
        </Html>
      ))}
    </>
  )
}

const q = new URLSearchParams(location.search)
const startPoi = POIS.find((p) => p.id === q.get('poi'))
const START = startPoi ? poiCam(startPoi) : q.get('cam') ? { pos: q.get('cam')!.split(',').map(Number) as Vec3, look: q.get('look') ? (q.get('look')!.split(',').map(Number) as Vec3) : HOME.look } : HOME

const initial: UI = {
  piece: q.get('piece') ?? 'uma',
  pe: Number(q.get('pe') ?? 0),
  px: q.get('px') === '1',
  parts: Object.fromEntries(Object.keys(ALL_PARTS).map((k) => [k, !(q.get('off') ?? '').split(',').includes(k)])) as typeof ALL_PARTS,
  mode: (q.get('mode') as Mode) ?? 'inicio',
  step: Number(q.get('step') ?? 0),
  query: '',
  ring: q.get('ring') !== '0',
  scrub: q.get('p') ? Number(q.get('p')) : null,
  playing: false,
  rate: 1 / 16,
  until: null,
  auto: false,
  dir: 1,
  layers: q.get('layers') === '1',
  explode: q.get('explode') ? Number(q.get('explode')) : null,
  cooling: q.get('cool') === '1',
  walk: false,
  vrp: false,
  hex: q.get('hex') === '1',
  tod: (q.get('tod') as Tod) ?? 'dia',
  shadows: q.get('shadows') !== '0',
}

export default function App() {
  const [ui, setUi] = useState<UI>(initial)
  const [progress, setProgress] = useState(initial.ring ? 1 : 0)
  const [fly, setFly] = useState<Fly | null>(null)
  const patch = (p: Partial<UI>) => setUi((u) => ({ ...u, ...p }))
  const stadium = ui.mode !== 'piezas'
  useEffect(() => {
    // test hook: ?cool=1&cooloff=ms leaves the cooling view later, to check the stadium comes back opaque
    const ms = Number(q.get('cooloff'))
    if (!ms) return
    const id = window.setTimeout(() => patch({ cooling: false }), ms)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const originRef = useRef<Group>(null)
  // shadows are too costly on the headset; the canvas remounts on that change, so enter VR right after
  // vrMode keeps the Canvas key fixed: remounting it (shadows, time of day) would kill the running XR session
  const [vrMode, setVrMode] = useState(false)
  useEffect(() => store.onSessionEnd(() => setVrMode(false)), [])
  const enterVR = () => {
    setVrMode(true)
    window.setTimeout(() => store.enterVR(), 300)
  }

  const flyTo = (pos: Vec3, look: Vec3) => setFly({ pos, look, key: Date.now() })
  const goPoi = (id: string) => {
    const poi = POIS.find((x) => x.id === id)
    if (!poi) return
    const c = poiCam(poi)
    flyTo(c.pos, c.look)
  }
  const goStep = (i: number) => {
    const s = TOUR[i]
    patch({ ...s.patch, mode: 'recorrido', step: i })
    flyTo(s.cam.pos, s.cam.look)
  }
  const onMode = (m: Mode) => {
    if (m === 'recorrido' && ui.mode !== 'recorrido') return goStep(0)
    if (m === 'demo' && ui.mode !== 'demo') {
      patch({ mode: m, scrub: progress, playing: false, ring: true })
      return flyTo(HOME.pos, HOME.look)
    }
    if (m === 'inicio') {
      patch({ mode: m, layers: false, explode: null, cooling: false, playing: false, scrub: null, ring: true, query: '' })
      return flyTo(HOME.pos, HOME.look)
    }
    patch({ mode: ui.mode === m ? 'inicio' : m })
  }

  // demo playback: advance the assembly progress by hand so it can run either way and pause
  const rafRef = useRef(0)
  useEffect(() => {
    if (!ui.playing) return
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setUi((u) => {
        if (!u.playing) return u
        const target = u.until ?? (u.dir > 0 ? 1 : 0)
        const raw = (u.scrub ?? 0) + u.dir * dt * u.rate
        const next = u.dir > 0 ? Math.min(target, raw) : Math.max(target, raw)
        return { ...u, scrub: next, playing: next !== target }
      })
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [ui.playing])

  // guided tour autoplay: move on after each step's time, and stop on the summary
  useEffect(() => {
    if (ui.mode !== 'recorrido' || !ui.auto) return
    const step = TOUR[ui.step]
    if (step.secs === 0) return patch({ auto: false })
    const id = window.setTimeout(() => goStep(ui.step + 1), step.secs * 1000)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.mode, ui.auto, ui.step])

  const endFly = useRef(false)
  useEffect(() => {
    const st = ui.mode === 'recorrido' ? TOUR[ui.step] : undefined
    if (!st?.follow || !st.end) return
    if (progress >= 0.995 && !endFly.current) {
      endFly.current = true
      flyTo(st.end.pos, st.end.look)
    }
    if (progress < 0.5) endFly.current = false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, ui.mode, ui.step])

  if (q.get('debug')) Object.assign(window, { __ui: ui, __p: progress })

  const poiIds =
    ui.mode === 'recorrido' ? [] : ui.mode === 'demo' || ui.cooling ? [] : POIS.map((p) => p.id)

  return (
    <>
      <Hud ui={ui} patch={patch} progress={progress} onVR={enterVR} onMode={onMode} onStep={goStep} onPoi={goPoi} />
      <Canvas
        key={vrMode ? 'vr' : `${stadium}${ui.shadows}${ui.tod}`}
        shadows={ui.shadows && !vrMode}
        dpr={[1, 1.5]}
        camera={{ position: stadium ? START.pos : [3.0, 2.1, 3.7], fov: 55 }}
      >
        <Rig tod={ui.tod} fog={stadium && !ui.walk} />
        <XR store={store}>
          <XROrigin ref={originRef} position={[0, 0, 3]} />
          <VrRig ui={ui} patch={patch} originRef={originRef} onStep={goStep} onMode={onMode} onExit={() => store.getState().session?.end()} />
          {/* local sky studio so metal has something to reflect (no HDRI download) */}
          <Environment resolution={256} frames={1} environmentIntensity={TOD[ui.tod].env}>
            <Lightformer form="rect" intensity={2.5} position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[30, 30, 1]} />
            <Lightformer form="rect" intensity={1.5} position={[-8, 3, 4]} rotation-y={Math.PI / 2} scale={[20, 8, 1]} />
            <Lightformer form="rect" intensity={1.2} position={[8, 3, -4]} rotation-y={-Math.PI / 2} scale={[20, 8, 1]} />
            <Lightformer form="rect" intensity={0.8} position={[0, 2, -9]} scale={[30, 6, 1]} />
          </Environment>
          {stadium ? (
            // 1:50 tabletop maquette so it fits in a room; the module view stays 1:1
            <group scale={ui.walk ? 1 : 0.02} position={ui.walk ? [0, 0, 0] : [0, 1, -3]}>
              <Stadium
                ring={ui.ring} scrub={ui.scrub} layers={ui.layers} explode={ui.explode} cooling={ui.cooling}
                parts={ui.parts} hex={ui.hex} tod={ui.tod} onProgress={setProgress}
              />
              <PoiLabels ids={poiIds} onSelect={goPoi} />
            </group>
          ) : (
            <PieceScene id={ui.piece} explode={ui.pe} xray={ui.px} />
          )}
          {stadium && ui.vrp && !ui.walk && (
            <group position={[0, 0.85, 0.9]} scale={0.14}>
              <PieceScene id={ui.piece} explode={ui.pe} xray={ui.px} />
            </group>
          )}
          <OrbitControls makeDefault target={stadium ? START.look : [0, 1.2, 0]} autoRotate={!stadium} autoRotateSpeed={1.1} />
          <CameraRig fly={fly} />
          <FollowCam on={!vrMode && ui.mode === 'recorrido' && ((!!TOUR[ui.step]?.follow && progress < 0.995) || !!TOUR[ui.step]?.orbit)} p={progress} orbit={!!TOUR[ui.step]?.orbit} step={ui.step} />
          <CompassSync />
          <Stats />
          <ViewShift shift={ui.mode === 'recorrido' || ui.mode === 'demo' || ui.mode === 'partes'} />
        </XR>
      </Canvas>
    </>
  )
}
