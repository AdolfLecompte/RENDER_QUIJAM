export type PartKey = 'cubierta' | 'brazos' | 'fachada' | 'gradaAlta' | 'gradaBaja' | 'anillo' | 'torres' | 'cancha' | 'entorno'
export const PART_LABELS: Record<PartKey, string> = { cubierta: 'Cubierta', brazos: 'Brazos', fachada: 'Fachada', gradaAlta: 'Grada alta', gradaBaja: 'Grada baja', anillo: 'Anillo', torres: 'Torres', cancha: 'Cancha', entorno: 'Entorno' }
export const ALL_PARTS: Record<PartKey, boolean> = { cubierta: true, brazos: true, fachada: true, gradaAlta: true, gradaBaja: true, anillo: true, torres: true, cancha: true, entorno: true }
