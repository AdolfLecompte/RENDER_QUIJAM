import type { UI } from './Hud'
import { ALL_PARTS } from './partsDef'
import type { Vec3 } from './pois'

export type Cam = { pos: Vec3; look: Vec3 }
// follow: the camera rides along with the first crane while the ring is assembled, then flies to `end` once it is complete.
export type Step = { title: string; text: string; cam: Cam; secs: number; bullets?: string[]; follow?: boolean; end?: Cam; patch: Partial<UI> }

const base: Partial<UI> = { layers: false, explode: null, cooling: false, parts: ALL_PARTS, playing: false, rate: 1 / 16, until: null }

// Camera poses framed so the whole stadium stays in view even with the card on the right.
const WIDE: Cam = { pos: [3.6, 3.0, 1.0], look: [0, 0.7, -3] }
const DONE: Cam = { pos: [3.4, 2.4, 0.8], look: [0, 1.0, -3] }
const build = { ...base, ring: true, scrub: 0, playing: true, dir: 1 as const }

export const TOUR: Step[] = [
  { title: 'El estadio hoy', secs: 8, text: 'Cuenco de 1986 renovado en 2026: campo 4 m más abajo, fachada nueva y brazos de concreto que sostienen la cubierta.', cam: WIDE, patch: { ...base, ring: false, scrub: 0 } },
  { title: 'Una cubierta que se abre', secs: 10, follow: true, text: 'Se reforma con paneles que giran sobre un anillo de acero, empujados por cilindros hidráulicos. Solo se abre el tramo en trabajo y con buen tiempo; ahí entra la primera grúa.', cam: { pos: [4.0, 3.0, 0.0], look: [1.6, 1.3, -2.6] }, patch: { ...build, rate: 0.012, until: 0.12 } },
  { title: 'El anillo se arma', secs: 22, follow: true, end: DONE, text: 'Una grúa por mitad sube cada módulo, lo gira sobre el panel abierto y lo baja sobre su marco; el andamio retráctil sube con el marco y se recoge. Estimado: de 1 a 2 meses en obra.', cam: { pos: [2.7, 2.5, -0.6], look: [0, 1.0, -3] }, patch: build },
  { title: 'Abierto por capas', secs: 9, text: 'Con el anillo ya armado, cubierta, anillo, grada alta y fachada se separan para ver el cuenco y sus sistemas por dentro.', cam: { pos: [3.4, 4.2, 1.2], look: [0, 1.8, -3] }, patch: { ...base, ring: true, scrub: 1, layers: true } },
  { title: 'Refrigeración', secs: 18, text: 'El anillo se arma de nuevo y cada módulo trae su fan-coil con acoples rápidos. Agua helada desde la central, 12 unidades bajo las gradas, aire frío bajo los asientos y salida del caliente por la cubierta. Esquema por validar.', cam: { pos: [3.4, 3.4, 0.8], look: [-0.2, 0.7, -2.6] }, patch: { ...build, cooling: true, rate: 1 / 14 } },
  {
    title: 'En resumen',
    secs: 0,
    text: 'Esto es lo nuevo que le proponemos al Metropolitano:',
    bullets: ['Cubierta reformada con paneles abatibles', 'Anillo desmontable de unos 10.000 asientos, montado tramo a tramo', 'Andamios retráctiles y dos grúas', 'Frío solo donde está la gente, con agua de lluvia y calor al río'],
    cam: { pos: [4.4, 3.8, 1.8], look: [0, 0.8, -3] },
    patch: { ...base, ring: true, scrub: 1 },
  },
]
