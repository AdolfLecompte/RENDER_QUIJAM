import { curvePoint } from './geometry'
import { PLANT } from './Surroundings'

// Points of interest in stadium-local meters; the maquette is drawn at 1:50 and lifted 1 m, 3 m in front of the origin.
export type Poi = { id: string; name: string; note: string; local: [number, number, number]; dist: number; height: number }
export type Vec3 = [number, number, number]

const L = (t: number, o: number, y: number): Vec3 => {
  const [x, z] = curvePoint(t, o)
  return [x, y, z]
}

export const toWorld = (p: Vec3): Vec3 => [p[0] * 0.02, p[1] * 0.02 + 1, p[2] * 0.02 - 3]

export const POIS: Poi[] = [
  { id: 'cubierta', name: 'Cubierta abatible', note: '40 paneles · cilindros hidráulicos', local: L(Math.PI / 3, 46, 40), dist: 1.5, height: 0.5 },
  { id: 'anillo', name: 'Anillo desmontable', note: '~10.000 asientos · 40 módulos', local: L(Math.PI / 6, 41, 27), dist: 1.3, height: 0.45 },
  { id: 'fachada', name: 'Fachada', note: 'Lamas blancas y franja roja', local: L(Math.PI / 2 + 0.45, 40, 12), dist: 1.2, height: 0.3 },
  { id: 'cancha', name: 'Cancha', note: '105 × 70 m · 4 m bajo el nivel', local: [0, -4, 0], dist: 0.05, height: 2.3 },
  { id: 'entrada', name: 'Entrada principal', note: 'Torres hexagonales y rampa', local: L(Math.PI / 2, 76, 16), dist: 1.2, height: 0.5 },
  { id: 'frio', name: 'Central de frío', note: 'Chillers a 5 °C · tanques', local: [PLANT.x, 32, PLANT.z], dist: 1.6, height: 0.9 },
  { id: 'pantalla', name: 'Pantallas LED', note: '2 pantallas de 18 × 6,5 m', local: [107, 30, 0], dist: 1.2, height: 0.5 },
]

// Camera pose that looks at a POI from outside the stadium (or from above for the pitch).
export function poiCam(p: Poi): { pos: Vec3; look: Vec3 } {
  const look = toWorld(p.local)
  const len = Math.hypot(p.local[0], p.local[2]) || 1
  return { pos: [look[0] + (p.local[0] / len) * p.dist, look[1] + p.height, look[2] + (p.local[2] / len) * p.dist], look }
}

export const HOME = { pos: [2.4, 2.4, -0.2] as Vec3, look: [0, 0.5, -3] as Vec3 }
export const HIGH = { pos: [2.0, 3.6, 0.0] as Vec3, look: [0, 0.8, -3] as Vec3 }
