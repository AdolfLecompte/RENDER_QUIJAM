import { useState, type ReactNode } from 'react'

// Editable scenario for budget, return, water and energy. Every default is a placeholder assumption of the team, not a project figure.
type Tab = 'dinero' | 'agua' | 'verde'

const fmt = (n: number, d = 0) => n.toLocaleString('es-CO', { maximumFractionDigits: d, minimumFractionDigits: d })

function Slider({ label, unit, value, min, max, step, onChange, hint }: { label: string; unit: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <label style={{ display: 'block', margin: '6px 0' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
        <span>{label}</span>
        <b>{fmt(value, step < 1 ? 1 : 0)} {unit}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <small style={{ color: '#6b7a9c' }}>{hint}</small>}
    </label>
  )
}

function Big({ label, value, note, tone = 'navy' }: { label: string; value: string; note?: string; tone?: 'navy' | 'red' }) {
  return (
    <div style={{ flex: 1, minWidth: 110, padding: '8px 10px', borderRadius: 14, background: '#f1f4fa' }}>
      <small style={{ color: '#5f6f93', fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', fontSize: 9.5 }}>{label}</small>
      <div style={{ fontSize: 20, fontWeight: 800, color: tone === 'red' ? '#c8102e' : '#10295c' }}>{value}</div>
      {note && <small style={{ color: '#6b7a9c' }}>{note}</small>}
    </div>
  )
}

function Money() {
  const [seats, setSeats] = useState(10000)
  const [perSeat, setPerSeat] = useState(6) // COP millions per ring seat, structure and installation
  const [cooling, setCooling] = useState(60) // COP billions
  const [roof, setRoof] = useState(80) // COP billions
  const [events, setEvents] = useState(14)
  const [ticket, setTicket] = useState(90) // COP thousands
  const [occ, setOcc] = useState(85)
  const [campaigns, setCampaigns] = useState(2)
  const [assembly, setAssembly] = useState(1500) // COP millions per assembly + dismantling campaign
  const [opex, setOpex] = useState(300) // COP millions per year, cooling energy and maintenance

  const capex = (seats * perSeat) / 1000 + cooling + roof // COP billions
  const revenue = (seats * (occ / 100) * ticket * 1000 * events) / 1e9 // COP billions per year, only the extra seats
  const cost = (campaigns * assembly + opex) / 1000
  const net = revenue - cost
  const payback = net > 0 ? capex / net : Infinity
  const years = Array.from({ length: 11 }, (_, i) => net * i - capex)
  const lo = Math.min(...years)
  const hi = Math.max(...years, 1)
  const pts = years.map((v, i) => `${(i / 10) * 280 + 10},${70 - ((v - lo) / (hi - lo)) * 60}`).join(' ')
  const zeroY = 70 - ((0 - lo) / (hi - lo)) * 60
  return (
    <>
      <div className="row" style={{ marginBottom: 8 }}>
        <Big label="Inversión" value={`$${fmt(capex, 0)} mil M`} note={`${fmt((capex * 1000) / seats, 1)} M COP por asiento nuevo`} />
        <Big label="Ingreso extra" value={`$${fmt(revenue, 1)} mil M/año`} note="solo los asientos del anillo" />
        <Big label="Retorno" value={Number.isFinite(payback) ? `${fmt(payback, 1)} años` : 'no se recupera'} tone="red" note={`neto $${fmt(net, 1)} mil M/año`} />
      </div>
      <svg viewBox="0 0 300 80" style={{ width: '100%', background: '#f7f9fc', borderRadius: 12 }}>
        <line x1="10" x2="290" y1={zeroY} y2={zeroY} stroke="#c3cad9" strokeDasharray="3 3" />
        <polyline points={pts} fill="none" stroke="#c8102e" strokeWidth="2.5" />
        <text x="12" y="10" fontSize="8" fill="#5f6f93">Saldo acumulado a 10 años</text>
      </svg>
      <Slider label="Asientos del anillo" unit="" value={seats} min={5000} max={15000} step={500} onChange={setSeats} />
      <Slider label="Costo por asiento del anillo" unit="M COP" value={perSeat} min={2} max={15} step={0.5} onChange={setPerSeat} />
      <Slider label="Sistema de frío" unit="mil M COP" value={cooling} min={10} max={200} step={5} onChange={setCooling} />
      <Slider label="Reforma de la cubierta" unit="mil M COP" value={roof} min={10} max={300} step={5} onChange={setRoof} />
      <Slider label="Eventos al año con el anillo" unit="" value={events} min={4} max={40} step={1} onChange={setEvents} />
      <Slider label="Boleta promedio" unit="mil COP" value={ticket} min={30} max={300} step={5} onChange={setTicket} />
      <Slider label="Ocupación del anillo" unit="%" value={occ} min={30} max={100} step={5} onChange={setOcc} />
      <Slider label="Montajes al año" unit="" value={campaigns} min={1} max={6} step={1} onChange={setCampaigns} hint="Un montaje y desmontaje por temporada, no por partido." />
      <Slider label="Costo de cada montaje y desmontaje" unit="M COP" value={assembly} min={300} max={6000} step={100} onChange={setAssembly} />
      <Slider label="Operación del frío al año" unit="M COP" value={opex} min={50} max={2000} step={50} onChange={setOpex} />
    </>
  )
}

function Water() {
  const [roof, setRoof] = useState(28000) // m2 of captured roof
  const [rain, setRain] = useState(800) // mm per year
  const [use, setUse] = useState(250) // m3 per event
  const [events, setEvents] = useState(14)
  const [flow, setFlow] = useState(2000) // m3/h through the condensers
  const [dt, setDt] = useState(6) // K
  const harvest = (roof * (rain / 1000) * 0.85) / 1 // m3/year at 85% runoff
  const demand = use * events
  const mw = ((flow / 3600) * 1000 * 4.18 * dt) / 1000
  return (
    <>
      <div className="row" style={{ marginBottom: 8 }}>
        <Big label="Lluvia captada" value={`${fmt(harvest)} m³/año`} note="con 85 % de escorrentía" />
        <Big label="Cubre" value={`${fmt(Math.min(100, (harvest / demand) * 100))} %`} tone="red" note={`de ${fmt(demand)} m³/año`} />
      </div>
      <ol style={{ margin: '0 0 8px', paddingLeft: 18, color: '#3a4a6b', fontSize: 12.5 }}>
        <li><b>De dónde sale:</b> la lluvia de la cubierta va a la cisterna; la red de agua tratada queda de respaldo.</li>
        <li><b>Qué pasa dentro:</b> el agua helada circula en un circuito cerrado; solo se repone lo que se pierde.</li>
        <li><b>A dónde va el calor:</b> el agua de condensación sale tibia hacia el río Magdalena. El río queda a varios km del estadio (no medí la distancia): una tubería tan larga puede salir demasiado cara, así que hay que validarla o usar la alternativa de abajo.</li>
      </ol>
      <div className="row" style={{ marginBottom: 6 }}>
        <Big label="Calor al río" value={`${fmt(mw, 1)} MW`} note={`${fmt(flow)} m³/h con +${dt} °C`} />
      </div>
      <p style={{ fontSize: 12, color: '#6b7a9c', margin: '0 0 6px' }}>
        Verter agua tibia necesita permiso de la autoridad ambiental, que fija el límite de temperatura. No verifiqué ese valor; si no se aprueba, la alternativa es enfriarla de noche y devolverla a la cisterna sin verter.
      </p>
      <Slider label="Techo que capta lluvia" unit="m²" value={roof} min={5000} max={50000} step={1000} onChange={setRoof} />
      <Slider label="Lluvia anual" unit="mm" value={rain} min={400} max={1500} step={50} onChange={setRain} hint="Verifica con el IDEAM; es un supuesto." />
      <Slider label="Agua repuesta por evento" unit="m³" value={use} min={50} max={1500} step={50} onChange={setUse} />
      <Slider label="Eventos al año" unit="" value={events} min={4} max={40} step={1} onChange={setEvents} />
      <Slider label="Caudal de condensación" unit="m³/h" value={flow} min={500} max={5000} step={100} onChange={setFlow} />
      <Slider label="Aumento de temperatura" unit="°C" value={dt} min={2} max={12} step={1} onChange={setDt} />
    </>
  )
}

function Green() {
  const [kwp, setKwp] = useState(2000)
  const [yieldK, setYieldK] = useState(1500) // kWh per kWp per year
  const [load, setLoad] = useState(10) // MW thermal at the peak of an event
  const [cop, setCop] = useState(5)
  const [hours, setHours] = useState(5)
  const [events, setEvents] = useState(14)
  const solar = (kwp * yieldK) / 1000 // MWh/year
  const use = (load / cop) * hours * events // MWh/year
  return (
    <>
      <div className="row" style={{ marginBottom: 8 }}>
        <Big label="Sol en la cubierta" value={`${fmt(solar)} MWh/año`} />
        <Big label="Frío consume" value={`${fmt(use)} MWh/año`} note={`${fmt(load / cop, 1)} MW eléctricos`} />
        <Big label="El sol cubre" value={`${fmt(Math.min(999, (solar / use) * 100))} %`} tone="red" />
      </div>
      <ul style={{ margin: '0 0 8px', paddingLeft: 18, color: '#3a4a6b', fontSize: 12.5 }}>
        <li>El frío va solo donde está la gente (bajo los asientos y en la cancha), no a todo el aire del estadio.</li>
        <li>El anillo es de acero y se desmonta: cada pieza se puede reusar o reciclar al terminar.</li>
        <li>La lluvia de la cubierta se aprovecha en lugar de comprar toda el agua.</li>
      </ul>
      <p style={{ fontSize: 12, color: '#6b7a9c', margin: '0 0 6px' }}>Los kW pico y el rendimiento son supuestos. Con un estudio solar real de Barranquilla se reemplazan.</p>
      <Slider label="Paneles solares" unit="kWp" value={kwp} min={0} max={6000} step={250} onChange={setKwp} />
      <Slider label="Rendimiento anual" unit="kWh/kWp" value={yieldK} min={1100} max={1800} step={50} onChange={setYieldK} />
      <Slider label="Carga de frío en el pico" unit="MW" value={load} min={2} max={30} step={1} onChange={setLoad} />
      <Slider label="Eficiencia del chiller (COP)" unit="" value={cop} min={3} max={7} step={0.5} onChange={setCop} />
      <Slider label="Horas de frío por evento" unit="h" value={hours} min={2} max={10} step={1} onChange={setHours} />
      <Slider label="Eventos al año" unit="" value={events} min={4} max={40} step={1} onChange={setEvents} />
    </>
  )
}

export function ImpactPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('dinero')
  const tabs: [Tab, string][] = [['dinero', 'Dinero'], ['agua', 'Agua'], ['verde', 'Energía y verde']]
  const body: Record<Tab, ReactNode> = { dinero: <Money />, agua: <Water />, verde: <Green /> }
  return (
    <div className="hud card" style={{ position: 'absolute', zIndex: 3, top: 90, right: 24, width: 400, maxHeight: 'calc(100vh - 190px)', overflowY: 'auto' }}>
      <button style={{ position: 'absolute', top: 12, right: 14, fontSize: 18, color: '#6b7a9c' }} onClick={onClose}>×</button>
      <h5>Impacto</h5>
      <h3>Presupuesto, agua y energía</h3>
      <p style={{ marginBottom: 8 }}>Escenario para mover. Todas las cifras de partida son supuestos por validar, no datos del proyecto.</p>
      <div className="seg" style={{ marginBottom: 10 }}>
        {tabs.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {body[tab]}
    </div>
  )
}
