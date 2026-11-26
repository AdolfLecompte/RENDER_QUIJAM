// Time-of-day presets: one warm/cool key light from a believable angle, a sky/ground fill instead of flat ambient,
// fog and sky gradient that share the horizon colour so distance fades into the sky.
export type Tod = 'dia' | 'atardecer' | 'noche'

export const TOD: Record<Tod, {
  label: string
  sun: string
  sunI: number
  sunPos: [number, number, number]
  hemiSky: string
  hemiGround: string
  hemiI: number
  env: number
  fog: string
  exposure: number
  sky: [string, string, string]
}> = {
  dia: { label: 'Día', sun: '#fff1dc', sunI: 2.8, sunPos: [6, 8, 4], hemiSky: '#bcd6f2', hemiGround: '#9a8f78', hemiI: 0.75, env: 0.55, fog: '#dde7ee', exposure: 0.95, sky: ['#5b9bdc', '#a8cdee', '#dde7ee'] },
  atardecer: { label: 'Atardecer', sun: '#ffa95e', sunI: 2.6, sunPos: [-8, 2.4, 5], hemiSky: '#c9a592', hemiGround: '#6a5646', hemiI: 0.55, env: 0.35, fog: '#efc8a4', exposure: 1.05, sky: ['#3b5c9a', '#e59f68', '#efc8a4'] },
  noche: { label: 'Noche', sun: '#9fb8ff', sunI: 0.45, sunPos: [3, 10, -4], hemiSky: '#22335a', hemiGround: '#0b0f18', hemiI: 0.6, env: 0.14, fog: '#0f1830', exposure: 1.2, sky: ['#040813', '#0e1a38', '#0f1830'] },
}
