import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei'
import { XR, XROrigin, createXRStore } from '@react-three/xr'
import { useEffect, useRef, useState } from 'react'
import { Vector3 } from 'three'
import { Stadium } from './Stadium'
import { PieceScene } from './Pieces'
import { Hud, type Mode, type UI } from './Hud'
import { ALL_PARTS } from './partsDef'
import { TOD, type Tod } from './lighting'
import { HIGH, HOME, POIS, poiCam, type Vec3 } from './pois'
import { TOUR } from './tour'

const store = createXRStore()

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
        shadow-mapSize={[2048, 2048]}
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
    a.t = Math.min(1, a.t + dt / 1.6)
    const e = a.t * a.t * (3 - 2 * a.t)
    camera.position.lerpVectors(a.p0, a.p1, e)
    controls.target.lerpVectors(a.l0, a.l1, e)
    controls.update()
    if (a.t >= 1) anim.current = null
  })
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

function PoiLabels({ ids, onSelect }: { ids: string[]; onSelect: (id: string) => void }) {
  return (
    <>
      {POIS.filter((p) => ids.includes(p.id)).map((p) => (
        <Html key={p.id} position={p.local} center zIndexRange={[2, 0]}>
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
const START = startPoi ? poiCam(startPoi) : q.get('cam') ? { pos: q.get('cam')!.split(',').map(Number) as Vec3, look: HOME.look } : HOME

const initial: UI = {
  piece: q.get('piece') ?? 'uma',
  parts: Object.fromEntries(Object.keys(ALL_PARTS).map((k) => [k, !(q.get('off') ?? '').split(',').includes(k)])) as typeof ALL_PARTS,
  mode: (q.get('mode') as Mode) ?? 'inicio',
  step: Number(q.get('step') ?? 0),
  query: '',
  ring: q.get('ring') !== '0',
  scrub: q.get('p') ? Number(q.get('p')) : null,
  playing: false,
  dir: 1,
  layers: q.get('layers') === '1',
  explode: q.get('explode') ? Number(q.get('explode')) : null,
  cooling: q.get('cool') === '1',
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
    if (s.poi) goPoi(s.poi)
    else {
      const v = s.view === 'high' ? HIGH : HOME
      flyTo(v.pos, v.look)
    }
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
        const next = Math.min(1, Math.max(0, (u.scrub ?? 0) + (u.dir * dt) / 16))
        return { ...u, scrub: next, playing: next > 0 && next < 1 }
      })
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [ui.playing])

  const poiIds =
    ui.mode === 'recorrido' ? (TOUR[ui.step].poi ? [TOUR[ui.step].poi!] : []) : ui.mode === 'demo' || ui.cooling ? [] : POIS.map((p) => p.id)

  return (
    <>
      <Hud ui={ui} patch={patch} progress={progress} onVR={() => store.enterVR()} onMode={onMode} onStep={goStep} onPoi={goPoi} />
      <Canvas
        key={`${stadium}${ui.shadows}${ui.tod}`}
        shadows={ui.shadows}
        camera={{ position: stadium ? START.pos : [3.0, 2.1, 3.7], fov: 55 }}
      >
        <Rig tod={ui.tod} fog={stadium} />
        <XR store={store}>
          <XROrigin position={[0, 0, 3]} />
          {/* local sky studio so metal has something to reflect (no HDRI download) */}
          <Environment resolution={256} frames={1} environmentIntensity={TOD[ui.tod].env}>
            <Lightformer form="rect" intensity={2.5} position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[30, 30, 1]} />
            <Lightformer form="rect" intensity={1.5} position={[-8, 3, 4]} rotation-y={Math.PI / 2} scale={[20, 8, 1]} />
            <Lightformer form="rect" intensity={1.2} position={[8, 3, -4]} rotation-y={-Math.PI / 2} scale={[20, 8, 1]} />
            <Lightformer form="rect" intensity={0.8} position={[0, 2, -9]} scale={[30, 6, 1]} />
          </Environment>
          {stadium ? (
            // 1:50 tabletop maquette so it fits in a room; the module view stays 1:1
            <group scale={0.02} position={[0, 1, -3]}>
              <Stadium
                ring={ui.ring} scrub={ui.scrub} layers={ui.layers} explode={ui.explode} cooling={ui.cooling}
                parts={ui.parts} hex={ui.hex} tod={ui.tod} onProgress={setProgress}
              />
              <PoiLabels ids={poiIds} onSelect={goPoi} />
            </group>
          ) : (
            <PieceScene id={ui.piece} />
          )}
          <OrbitControls makeDefault target={stadium ? START.look : [0, 1.2, 0]} autoRotate={!stadium} autoRotateSpeed={1.1} />
          <CameraRig fly={fly} />
          <CompassSync />
        </XR>
      </Canvas>
    </>
  )
}
