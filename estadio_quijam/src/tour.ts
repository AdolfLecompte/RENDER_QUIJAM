import type { UI } from './Hud'
import { ALL_PARTS } from './partsDef'

export type Step = { title: string; text: string; poi?: string; view?: 'home' | 'high'; patch: Partial<UI> }

const base: Partial<UI> = { layers: false, explode: null, cooling: false, parts: ALL_PARTS, playing: false }

export const TOUR: Step[] = [
  { title: 'El estadio hoy', text: 'Cuenco de 1986 renovado en 2026: campo 4 m más abajo, fachada nueva y brazos de concreto que sostienen la cubierta.', view: 'home', patch: { ...base, ring: false, scrub: 0 } },
  { title: 'Una cubierta que se abre', text: 'Se reforma con paneles que giran sobre un anillo de acero, empujados por cilindros hidráulicos. Solo se abre el tramo en trabajo y con buen tiempo.', poi: 'cubierta', patch: { ...base, scrub: 0.122 } },
  { title: 'Dos grúas, 40 módulos', text: 'Una grúa por mitad: sube el módulo, lo gira sobre el panel abierto y lo baja sobre su marco. Estimado: de 1 a 2 meses en obra.', poi: 'anillo', patch: { ...base, scrub: 0.3 } },
  { title: 'El anillo completo', text: 'Una grada continua sobre columnas propias y dados fijos. Al terminar el evento sale módulo por módulo.', poi: 'anillo', patch: { ...base, ring: true, scrub: 1 } },
  { title: 'Abierto por capas', text: 'Cubierta, anillo, grada alta y fachada se separan para ver el cuenco y sus sistemas por dentro.', view: 'high', patch: { ...base, ring: true, scrub: 1, layers: true } },
  { title: 'Refrigeración', text: 'Agua helada desde la central, 12 unidades bajo las gradas, aire frío bajo los asientos y salida del caliente por la cubierta. Esquema por validar.', view: 'home', patch: { ...base, ring: true, scrub: 1, cooling: true } },
]
