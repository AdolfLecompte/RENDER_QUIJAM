import type { CSSProperties, ReactNode } from 'react'
import { TOD, type Tod } from './lighting'
import { POIS } from './pois'
import { PIECES } from './pieces'
import { PIECE_PARTS } from './piecesParts'
import { TOUR } from './tour'
import { ImpactPanel } from './Impact'
import { ALL_PARTS, PART_LABELS, type PartKey } from './partsDef'

export type Mode = 'inicio' | 'recorrido' | 'demo' | 'partes' | 'piezas' | 'buscar' | 'impacto' | 'ajustes'

export type UI = {
  piece: string
  pe: number
  px: boolean
  parts: Record<PartKey, boolean>
  mode: Mode
  step: number
  query: string
  ring: boolean
  scrub: number | null
  playing: boolean
  rate: number
  until: number | null
  auto: boolean
  dir: 1 | -1
  layers: boolean
  explode: number | null
  cooling: boolean
  walk: boolean
  vrp: boolean // VR: show the selected piece on a floating table next to the maquette
  hex: boolean
  tod: Tod
  shadows: boolean
}

const RED = '#c8102e'
const NAVY = '#10295c'

const css = `
.hud{position:absolute;z-index:3;font:13px/1.35 system-ui,'Segoe UI',sans-serif;color:${NAVY};user-select:none}
.hud *{box-sizing:border-box}
.pill,.card{background:rgba(255,255,255,.93);backdrop-filter:blur(14px);box-shadow:0 8px 28px rgba(0,0,0,.2)}
.pill{border-radius:999px}
.card{border-radius:22px;padding:16px 18px;animation:rise .35s ease-out}
@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.bar i{transform-origin:left}
.hud h5{margin:0 0 4px;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:${RED};font-weight:700}
.hud h3{margin:0 0 6px;font-size:19px;line-height:1.15}
.hud p{margin:0 0 12px;color:#3a4a6b}
.hud button{font:inherit;color:inherit;border:0;cursor:pointer;background:transparent}
.btn{padding:9px 14px;border-radius:999px;background:#eef1f7;font-weight:600}
.btn:hover{background:#e1e6f0}
.btn.go{background:${RED};color:#fff}
.btn.go:hover{background:#10295c}
.dock{display:flex;align-items:center;gap:2px;padding:7px 10px}
.dock button{display:flex;flex-direction:column;align-items:center;gap:2px;width:62px;padding:7px 0 5px;border-radius:999px;font-size:11px;color:#4a5a7d}
.dock button svg{width:20px;height:20px}
.dock button:hover{background:#eef1f7}
.dock button.on{background:${RED};color:#fff;box-shadow:0 4px 14px rgba(200,16,46,.45)}
.dock .sep{width:1px;height:30px;background:#dfe4ef;margin:0 6px}
.badge{display:flex;align-items:center;gap:12px;padding:9px 18px 9px 9px}
.badge i{width:40px;height:40px;border-radius:50%;background:${RED};display:grid;place-items:center;color:#fff}
.badge b{display:block;font-size:15px}
.badge small{color:#5f6f93;letter-spacing:.08em;font-weight:600;font-size:10.5px}
.compass{width:60px;height:60px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:9px}
.compass .ring{position:absolute;inset:0;transform:rotate(calc(var(--az,0deg) * -1))}
.compass .ring span{position:absolute;left:50%;top:50%;width:14px;margin:-7px 0 0 -7px;text-align:center;color:#5f6f93}
.compass .ring span.n{color:#d33}
.compass .needle{width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-bottom:14px solid ${RED}}
.bar{height:5px;border-radius:3px;background:#e1e6f0;overflow:hidden;margin:6px 0 12px}
.bar i{display:block;height:100%;background:${RED}}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.seg{display:flex;gap:2px;background:#eef1f7;padding:3px;border-radius:999px}
.seg button{flex:1;padding:7px 10px;border-radius:999px;font-weight:600;color:#3a4a6b}
.seg button.on{background:${RED};color:#fff}
.chip{padding:7px 12px;border-radius:999px;background:#eef1f7;font-weight:600}
.chip.on{background:${RED};color:#fff}
.hud input[type=range]{width:100%;accent-color:${RED}}
.hud input[type=text]{width:100%;border:1px solid #d3d9e6;border-radius:999px;padding:9px 14px;font:inherit;outline:0}
.hud input[type=text]:focus{border-color:${RED}}
.item{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;padding:9px 12px;border-radius:14px}
.item:hover{background:#eef1f7}
.item small{color:#5f6f93}
.swatch{display:flex;align-items:center;gap:8px;margin:3px 0}
.swatch i{width:22px;height:6px;border-radius:3px}
.poi{display:flex;align-items:center;gap:8px;padding:6px 14px 6px 8px;border-radius:999px;background:#fff;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer;white-space:nowrap;border:0;font:12px system-ui,sans-serif;color:#10295c}
.poi:hover{transform:scale(1.06)}
.poi i{width:14px;height:14px;border-radius:50%;background:${RED};box-shadow:0 0 0 3px rgba(200,16,46,.28)}
.tag .num{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;background:#c8102e;color:#fff;font-size:10px;margin-right:6px}
.tag{padding:3px 9px;border-radius:999px;background:rgba(16,41,92,.9);color:#fff;font:11.5px system-ui,sans-serif;white-space:nowrap;pointer-events:none}
.poi small{display:block;color:${RED};font-weight:700;font-size:9.5px;letter-spacing:.06em;text-transform:uppercase}
.poi b{display:block;font-size:13px}
`

const I = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)
const ICONS = {
  inicio: I('M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'),
  recorrido: I('M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h4'),
  demo: I('M8 5v14l11-7z'),
  partes: I('M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5'),
  piezas: I('M12 2l9 5v10l-9 5-9-5V7zM12 12l9-5M12 12v10M12 12L3 7'),
  buscar: I('M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM21 21l-5.2-5.2'),
  impacto: I('M4 20V10M10 20V4M16 20v-7M22 20H2'),
  ajustes: I('M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4'),
}
const LABELS: Record<Mode, string> = { inicio: 'Inicio', recorrido: 'Recorrido', demo: 'Demo', partes: 'Partes', piezas: 'Piezas', buscar: 'Buscar', impacto: 'Impacto', ajustes: 'Ajustes' }
const LEGEND: [string, string][] = [['#2f7bff', 'Agua helada (ida)'], ['#ff7a3d', 'Agua de retorno'], ['#20c997', 'Agua de condensación'], ['#38d0ff', 'Aire frío'], ['#ff9a3d', 'Aire caliente']]

function Seg<T extends string>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map(([v, label]) => (
        <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  )
}

function Card({ style, children }: { style?: CSSProperties; children: ReactNode }) {
  return <div className="hud card" style={style}>{children}</div>
}

function phaseText(p: number) {
  if (p <= 0.001) return 'Sin anillo'
  if (p >= 0.999) return 'Anillo montado'
  const k = Math.min(19, Math.floor(p * 20))
  const u = p * 20 - k
  const step = u < 0.05 ? 'recogen el módulo; el andamio sube con el marco' : u < 0.35 ? 'izan el módulo' : u < 0.6 ? 'lo giran sobre el panel abierto' : u < 0.88 ? 'lo bajan sobre su marco' : 'atornillan, cierran el panel y recogen el andamio'
  return `Tramos ${k + 1} y ${k + 21} de 40: ${step}`
}

type Props = {
  ui: UI
  patch: (p: Partial<UI>) => void
  progress: number
  onVR: () => void
  onMode: (m: Mode) => void
  onStep: (i: number) => void
  onPoi: (id: string) => void
}

export function Hud({ ui, patch, progress, onVR, onMode, onStep, onPoi }: Props) {
  const p = ui.scrub ?? progress
  const matches = POIS.filter((x) => (x.name + ' ' + x.note).toLowerCase().includes(ui.query.toLowerCase()))
  const step = TOUR[ui.step]
  const last = ui.step === TOUR.length - 1
  const anchor = { bottom: 104, right: 24, width: 340 }
  return (
    <>
      <style>{css}</style>

      <div className="hud pill badge" style={{ top: 18, left: 18 }}>
        <i>{I('M3 12c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5zM7 12c0-1.2 2.2-2 5-2s5 .8 5 2-2.2 2-5 2-5-.8-5-2z')}</i>
        <span>
          <b>Estadio Metropolitano</b>
          <small>EJE FRESCO 2034 · BARRANQUILLA</small>
        </span>
      </div>

      <div className="hud pill compass" style={{ top: 18, right: 18 }}>
        <div className="ring">
          {([['n', 'N', 0], ['e', 'E', 90], ['s', 'S', 180], ['o', 'O', 270]] as const).map(([k, l, a]) => (
            <span key={k} className={k} style={{ transform: `rotate(${a}deg) translateY(-22px) rotate(${-a}deg)` }}>{l}</span>
          ))}
        </div>
        <div className="needle" />
      </div>

      {ui.cooling && (
        <Card style={{ position: 'absolute', zIndex: 3, top: 90, right: 18, width: 300, maxHeight: ui.mode === 'recorrido' ? 'calc(100vh - 520px)' : 'calc(100vh - 260px)', overflowY: 'auto', padding: 14 }}>
          <h5>Cómo enfría el sistema</h5>
          <ol style={{ margin: '0 0 10px', paddingLeft: 18, color: '#3d4c42' }}>
            <li>La central de frío enfría agua a 5 °C.</li>
            <li>Un anillo subterráneo la reparte a 12 unidades bajo las tribunas.</li>
            <li>Ahí el aire se enfría y se deshumidifica.</li>
            <li>Sale por rejillas bajo los asientos y por boquillas en la cancha.</li>
            <li>El aire caliente sale por el borde de la cubierta.</li>
            <li>Tribuna alta: paneles radiantes y ventiladores. Sin nebulización.</li>
            <li>El calor de los chillers va al río Magdalena.</li>
            <li>Cada módulo del anillo trae su fan-coil con acoples rápidos.</li>
          </ol>
          {LEGEND.map(([c, t]) => (
            <div key={t} className="swatch"><i style={{ background: c }} />{t}</div>
          ))}
          <div style={{ color: '#7a8a7f', marginTop: 6 }}>Esquema por validar, no ingeniería.</div>
        </Card>
      )}

      {ui.mode === 'recorrido' && (
        <Card key={ui.step} style={{ position: 'absolute', zIndex: 3, ...anchor }}>
          <button style={{ position: 'absolute', top: 12, right: 14, fontSize: 18, color: '#6b7a9c' }} onClick={() => onMode('inicio')}>×</button>
          <h5>{last ? 'Recorrido · resumen' : `Recorrido · paso ${ui.step + 1} de ${TOUR.length - 1}`}</h5>
          <h3>{step.title}</h3>
          <p>{step.text}</p>
          {step.bullets && (
            <ul style={{ margin: '0 0 12px', paddingLeft: 18, color: '#33425f' }}>
              {step.bullets.map((b) => <li key={b} style={{ marginBottom: 3 }}>{b}</li>)}
            </ul>
          )}
          {!last && ui.auto && <div className="bar"><i key={ui.step} style={{ width: '100%', animation: `fill ${step.secs}s linear` }} /></div>}
          <div className="row">
            {ui.step > 0 && <button className="btn" onClick={() => onStep(ui.step - 1)}>Anterior</button>}
            {!last && <button className={`btn ${ui.auto ? 'go' : ''}`} onClick={() => patch({ auto: !ui.auto })}>{ui.auto ? 'Pausar' : 'Reproducir'}</button>}
            {!last ? (
              <button className="btn" onClick={() => onStep(ui.step + 1)}>Siguiente</button>
            ) : (
              <>
                <button className="btn" onClick={() => onStep(0)}>Repetir</button>
                <button className="btn go" onClick={() => onMode('inicio')}>Explorar</button>
              </>
            )}
          </div>
        </Card>
      )}

      {ui.mode === 'demo' && (
        <Card style={{ position: 'absolute', zIndex: 3, ...anchor }}>
          <button style={{ position: 'absolute', top: 12, right: 14, fontSize: 18, color: '#7a8a7f' }} onClick={() => onMode('inicio')}>×</button>
          <h5>Demostración · montaje del anillo</h5>
          <h3>{phaseText(p)}</h3>
          <div className="bar"><i style={{ width: `${Math.round(p * 100)}%` }} /></div>
          <input type="range" min={0} max={1} step={0.002} value={p} onChange={(e) => patch({ scrub: Number(e.target.value), playing: false, until: null })} />
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn" onClick={() => patch({ dir: -1, playing: true, rate: 1 / 16, until: null })}>Desmontar</button>
            <button className="btn go" onClick={() => patch({ dir: 1, playing: true, rate: 1 / 16, until: null })}>Montar</button>
            <button className="btn" onClick={() => patch({ playing: false })}>Pausa</button>
          </div>
        </Card>
      )}

      {ui.mode === 'partes' && (
        <Card style={{ position: 'absolute', zIndex: 3, ...anchor }}>
          <button style={{ position: 'absolute', top: 12, right: 14, fontSize: 18, color: '#6b7a9c' }} onClick={() => onMode('inicio')}>×</button>
          <h5>Partes del estadio</h5>
          <h3>Apagar, prender y abrir por capas</h3>
          <p>Toca una parte para quitarla o ponerla.</p>
          <div className="row" style={{ marginBottom: 10 }}>
            {(Object.keys(PART_LABELS) as PartKey[]).map((k) => (
              <button key={k} className={`chip ${ui.parts[k] ? 'on' : ''}`} onClick={() => patch({ parts: { ...ui.parts, [k]: !ui.parts[k] } })}>{PART_LABELS[k]}</button>
            ))}
          </div>
          <div className="row" style={{ marginBottom: 10 }}>
            <button className="btn" onClick={() => patch({ parts: ALL_PARTS })}>Prender todo</button>
            <button className="btn" onClick={() => patch({ parts: Object.fromEntries((Object.keys(ALL_PARTS) as PartKey[]).map((k) => [k, false])) as Record<PartKey, boolean> })}>Apagar todo</button>
            <button className={`chip ${ui.cooling ? 'on' : ''}`} onClick={() => patch({ cooling: !ui.cooling })}>Refrigeración</button>
          </div>
          <div className="row" style={{ marginBottom: 6 }}>
            <button className={`btn ${ui.layers ? 'go' : ''}`} onClick={() => patch({ layers: !ui.layers, explode: null })}>{ui.layers ? 'Cerrar capas' : 'Abrir por capas'}</button>
          </div>
          <input type="range" min={0} max={1} step={0.005} value={ui.explode ?? (ui.layers ? 1 : 0)} onChange={(e) => patch({ explode: Number(e.target.value) })} />
        </Card>
      )}

      {ui.mode === 'piezas' && (
        <>
          <Card style={{ position: 'absolute', zIndex: 3, top: 90, left: 18, width: 290, maxHeight: 'calc(100vh - 220px)', overflowY: 'auto', padding: 10 }}>
            {(['Refrigeración', 'Montaje y estructura', 'Cancha'] as const).map((g) => (
              <div key={g} style={{ marginBottom: 6 }}>
                <h5 style={{ padding: '6px 10px 2px' }}>{g}</h5>
                {PIECES.filter((x) => x.group === g).map((x) => (
                  <button key={x.id} className="item" style={ui.piece === x.id ? { background: '#fde8ec', fontWeight: 700 } : undefined} onClick={() => patch({ piece: x.id })}>
                    <span>{x.name}</span>
                  </button>
                ))}
              </div>
            ))}
          </Card>
          {(() => {
            const pc = PIECES.find((x) => x.id === ui.piece) ?? PIECES[0]
            return (
              <Card style={{ position: 'absolute', zIndex: 3, ...anchor, maxHeight: 'calc(100vh - 130px)', overflowY: 'auto' }}>
                <h5>{pc.group}</h5>
                <h3>{pc.name}</h3>
                <p>{pc.blurb}</p>
                <div className="row" style={{ marginBottom: 6 }}>
                  <span style={{ color: '#5f6f93', fontWeight: 600 }}>Despiece</span>
                  <button className={`chip ${ui.px ? 'on' : ''}`} style={{ marginLeft: 'auto' }} onClick={() => patch({ px: !ui.px })}>Carcasa transparente</button>
                </div>
                <input type="range" min={0} max={1} step={0.01} value={ui.pe} onChange={(e) => patch({ pe: Number(e.target.value) })} />
                <div style={{ margin: '8px 0 10px' }}>
                  {(PIECE_PARTS[pc.id] ?? []).map((name, i) => (
                    <div key={name} className="row" style={{ gap: 8, padding: '2px 0', flexWrap: 'nowrap' }}>
                      <b style={{ display: 'inline-grid', placeItems: 'center', minWidth: 18, height: 18, borderRadius: '50%', background: '#c8102e', color: '#fff', fontSize: 10.5 }}>{i + 1}</b>
                      <span>{name}</span>
                    </div>
                  ))}
                </div>
                {pc.specs.map(([k, v]) => (
                  <div key={k} className="row" style={{ justifyContent: 'space-between', borderTop: '1px solid #e1e6f0', padding: '5px 0' }}>
                    <span style={{ color: '#5f6f93' }}>{k}</span><b style={{ textAlign: 'right' }}>{v}</b>
                  </div>
                ))}
                <div style={{ color: '#6b7a9c', marginTop: 8 }}>Medidas típicas del tipo de equipo, no un diseño.</div>
              </Card>
            )
          })()}
        </>
      )}

      {ui.mode === 'buscar' && (
        <Card style={{ position: 'absolute', zIndex: 3, bottom: 104, left: '50%', marginLeft: -190, width: 380, padding: 12 }}>
          <input type="text" autoFocus placeholder="Buscar un punto del estadio…" value={ui.query} onChange={(e) => patch({ query: e.target.value })} />
          <div style={{ marginTop: 8, maxHeight: 260, overflowY: 'auto' }}>
            {matches.map((x) => (
              <button key={x.id} className="item" onClick={() => onPoi(x.id)}>
                <b>{x.name}</b><small>{x.note}</small>
              </button>
            ))}
            {matches.length === 0 && <div style={{ padding: 10, color: '#7a8a7f' }}>Sin resultados</div>}
          </div>
        </Card>
      )}

      {ui.mode === 'impacto' && <ImpactPanel onClose={() => onMode('inicio')} />}

      {ui.mode === 'ajustes' && (
        <Card style={{ position: 'absolute', zIndex: 3, bottom: 104, left: '50%', marginLeft: -170, width: 340 }}>
          <h5>Hora del día</h5>
          <Seg options={(Object.keys(TOD) as Tod[]).map((k) => [k, TOD[k].label] as [Tod, string])} value={ui.tod} onChange={(tod) => patch({ tod })} />
          <div style={{ height: 12 }} />
          <h5>Opciones</h5>
          <div className="row">
            <button className={`chip ${ui.shadows ? 'on' : ''}`} onClick={() => patch({ shadows: !ui.shadows })}>Sombras</button>
            <button className={`chip ${ui.hex ? 'on' : ''}`} onClick={() => patch({ hex: !ui.hex })}>Fachada hexagonal</button>
          </div>
          <div style={{ height: 12 }} />
          <button className="btn go" style={{ width: '100%' }} onClick={onVR}>Entrar en VR</button>
        </Card>
      )}

      <div className="hud pill dock" style={{ bottom: 22, left: '50%', transform: 'translateX(-50%)' }}>
        {(['inicio', 'recorrido', 'demo', 'partes', 'piezas', 'buscar', 'impacto'] as Mode[]).map((m) => (
          <button key={m} className={ui.mode === m ? 'on' : ''} onClick={() => onMode(m)}>
            {ICONS[m]}
            {LABELS[m]}
          </button>
        ))}
        <span className="sep" />
        <button className={ui.mode === 'ajustes' ? 'on' : ''} onClick={() => onMode('ajustes')}>
          {ICONS.ajustes}
          {LABELS.ajustes}
        </button>
      </div>
    </>
  )
}
