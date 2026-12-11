import { getDashboardStats } from '@/lib/estadisticas';
import { Activity, Clock, Users, Trophy, ChevronRight, ChevronLeft, Calendar, Car, FileText, GraduationCap, UserPlus, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import Link from 'next/link';
import AutoRefresh from '@/components/AutoRefresh';
import { requireSesion, sucursalesVisibles } from '@/lib/auth';
import { redirect } from 'next/navigation';
import db from '@/lib/db';

export default async function Home(props: { searchParams?: Promise<{ mes?: string }> }) {
  const params = props.searchParams ? await props.searchParams : {};
  const selectedMonth = params.mes || new Date().toISOString().slice(0, 7);
  const ses = await requireSesion();
  if (ses.rol !== 'administrador') redirect('/agenda');
  const sucs = sucursalesVisibles(ses);
  const stats = await getDashboardStats(selectedMonth, sucs);
  const abiertas = (db.prepare(`SELECT COUNT(*) c FROM ordenes_trabajo WHERE estado = 'en_proceso' AND sucursal_id IN (${sucs.map(() => '?').join(',')})`).get(...sucs) as { c: number }).c;
  const porEnviar = (db.prepare("SELECT COUNT(*) c FROM mensajes WHERE estado IN ('manual','error')").get() as { c: number }).c;

  // Funciones para calcular mes anterior y siguiente
  const [yearStr, monthStr] = stats.indicadorMes.mes.split('-');
  let year = parseInt(yearStr);
  let month = parseInt(monthStr);
  
  let prevMonth = month - 1;
  let prevYear = year;
  if (prevMonth === 0) { prevMonth = 12; prevYear--; }
  
  let nextMonth = month + 1;
  let nextYear = year;
  if (nextMonth === 13) { nextMonth = 1; nextYear++; }

  const formatMonth = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;
  const prevMonthStr = formatMonth(prevYear, prevMonth);
  const nextMonthStr = formatMonth(nextYear, nextMonth);

  const mesesEspanol = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const mesActualNombre = `${mesesEspanol[month - 1]} ${year}`;

  const maxCantidadHistorica = stats.evolucion.length > 0 ? Math.max(...stats.evolucion.map(e => e.cantidad)) : 10;

  // Variación porcentual mes vs mes anterior
  const calcVariacion = (actual: number, anterior: number) => {
    if (anterior === 0) return null;
    return Math.round(((actual - anterior) / anterior) * 100);
  };
  const varClientes = calcVariacion(stats.captacion.clientesNuevosMes, stats.captacion.clientesPrevMes);
  const varVehiculos = calcVariacion(stats.captacion.vehiculosNuevosMes, stats.captacion.vehiculosPrevMes);

  const renderVariacion = (v: number | null) => {
    if (v === null) return <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Sin datos prev.</span>;
    if (v > 0) return <span style={{ color: '#4ade80', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '2px' }}><TrendingUp size={13} /> +{v}% vs mes ant.</span>;
    if (v < 0) return <span style={{ color: '#ef4444', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '2px' }}><TrendingDown size={13} /> {v}% vs mes ant.</span>;
    return <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '2px' }}><Minus size={13} /> Sin cambio</span>;
  };

  // Para el gráfico histórico dual
  const maxCaptacion = stats.captacion.historico.length > 0
    ? Math.max(...stats.captacion.historico.flatMap(p => [p.clientes, p.vehiculos]), 1)
    : 10;

  const renderTimeBadge = (avg: number, std: number) => {
    if (avg === 0) return <span style={{ color: 'var(--text-muted)' }}>Sin datos</span>;
    if (avg <= std) return <span style={{ color: '#4ade80', fontWeight: 'bold' }}>{avg} min (Ideal)</span>;
    if (avg <= std * 1.3) return <span style={{ color: '#facc15', fontWeight: 'bold' }}>{avg} min (+{avg - std}m)</span>;
    return <span style={{ color: '#ef4444', fontWeight: 'bold' }}>{avg} min (+{avg - std}m)</span>;
  };

  const tipoColor = (k: string) => k === 'Camion' ? '#f97316' : (k === 'Camioneta' ? '#3b82f6' : 'var(--accent)');
  const maxTipo = Math.max(...Object.values(stats.vehiculosPorTipo), 1);
  const tec = stats.statsTiempos;

  return (
    <main className="main-container inicio">
      <AutoRefresh />

      {/* Fila 1: título, mes y accesos de estado */}
      <div className="inicio-top">
        <div className="inicio-titulo">
          <h1 className="page-title" style={{ margin: 0 }}>Panel Principal</h1>
          <p className="app-subtitle" style={{ margin: 0 }}>Rendimiento en tiempo real de Nozieres Lubricantes.</p>
        </div>
        <div className="inicio-mes">
          <Link href={`/?mes=${prevMonthStr}`} style={{ color: 'var(--text-muted)' }}><ChevronLeft size={18} /></Link>
          <span style={{ display: 'flex', alignItems: 'center', gap: '.4rem', fontWeight: 700, whiteSpace: 'nowrap' }}><Calendar size={16} color="var(--accent)" /> {mesActualNombre}</span>
          <Link href={`/?mes=${nextMonthStr}`} style={{ color: 'var(--text-muted)' }}><ChevronRight size={18} /></Link>
        </div>
        <Link href="/ordenes?estado=en_proceso" className="card inicio-mini"><span>En proceso ahora</span><b style={{ color: '#60a5fa' }}>{abiertas}</b></Link>
        <Link href="/agenda" className="card inicio-mini"><span>Agenda de hoy</span><b style={{ fontSize: '1rem' }}>Ver turnos →</b></Link>
        <Link href="/mensajes" className="card inicio-mini"><span>Mensajes por enviar</span><b style={{ color: porEnviar ? '#fbbf24' : '#4ade80' }}>{porEnviar}</b></Link>
      </div>

      {/* Fila 2: indicadores */}
      <div className="inicio-kpis">
        <div className="card inicio-kpi">
          <div className="k-cab"><Trophy size={16} color="var(--accent)" /> Técnico del mes</div>
          <div className="k-val" style={{ fontSize: '1.15rem' }}>{stats.topMecanico ? stats.topMecanico.tecnico_asignado : 'N/A'}</div>
          <div className="k-sub">{stats.topMecanico ? `${stats.topMecanico.cantidad} órdenes completadas` : 'Sin datos'}</div>
        </div>
        <div className="card inicio-kpi">
          <div className="k-cab"><Clock size={16} /> Tiempo real vs estándar</div>
          <div className="k-tiempos">
            <div><small>Auto</small>{renderTimeBadge(tec['Auto'].avg, 25)}</div>
            <div><small>Pick-Up</small>{renderTimeBadge(tec['Camioneta'].avg, 25)}</div>
            <div><small>Camión</small>{renderTimeBadge(tec['Camion'].avg, 90)}</div>
          </div>
        </div>
        <div className="card inicio-kpi">
          <div className="k-cab"><Activity size={16} color="#3b82f6" /> Service por día hábil</div>
          <div className="k-val">{stats.indicadorMes.promedioPorDia} <small style={{ color: 'var(--text-muted)', fontSize: '.8rem' }}>/ día</small></div>
          <div className="k-sub"><b>{stats.indicadorMes.totalServices}</b> services en <b>{stats.indicadorMes.diasHabiles}</b> días hábiles</div>
        </div>
        <div className="card inicio-kpi">
          <div className="k-cab"><GraduationCap size={16} color="#4ade80" /> Capacitaciones</div>
          {stats.capacitacionesProximas.length === 0 ? (
            <div className="k-sub">No hay pendientes.</div>
          ) : (
            (stats.capacitacionesProximas as any[]).slice(0, 2).map((cap: any) => (
              <div key={cap.id} className="k-cap"><span>{cap.titulo}</span><small>{new Date(cap.fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}</small></div>
            ))
          )}
        </div>
        <div className="card inicio-kpi">
          <div className="k-cab"><UserPlus size={16} color="#34d399" /> Clientes nuevos</div>
          <div className="k-val" style={{ color: '#34d399' }}>{stats.captacion.clientesNuevosMes}</div>
          <div className="k-sub">{renderVariacion(varClientes)}</div>
        </div>
        <div className="card inicio-kpi">
          <div className="k-cab"><Car size={16} color="#a78bfa" /> Vehículos 1ª visita</div>
          <div className="k-val" style={{ color: '#a78bfa' }}>{stats.captacion.vehiculosNuevosMes}</div>
          <div className="k-sub">{renderVariacion(varVehiculos)}</div>
        </div>
      </div>

      {/* Fila 3: gráficos (ocupan el alto que sobra) */}
      <div className="inicio-charts">
        <div className="card inicio-chart">
          <h3><Car size={15} color="var(--accent)" /> Vehículos atendidos</h3>
          <div className="c-tipos">
            {Object.entries(stats.vehiculosPorTipo).map(([key, value]) => (
              <div key={key}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.85rem', marginBottom: '.2rem' }}><span>{key}</span><b>{value}</b></div>
                <div style={{ width: '100%', background: 'rgba(255,255,255,.06)', borderRadius: 8, height: 8, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.round((value / maxTipo) * 100)}%`, background: tipoColor(key), height: '100%', borderRadius: 8 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card inicio-chart">
          <h3><Activity size={15} color="var(--accent)" /> Servicios por mes</h3>
          {stats.evolucion.length === 0 ? <p className="k-sub">Aún no hay histórico para graficar.</p> : (
            <div className="c-barras">
              {stats.evolucion.map((point, index) => {
                const h = (point.cantidad / maxCantidadHistorica) * 100;
                return (
                  <div key={index} className="c-col">
                    <span className="c-num" style={{ color: 'var(--accent)' }}>{point.cantidad}</span>
                    <div className="c-area"><div style={{ width: '60%', height: `${h}%`, minHeight: h > 0 ? 3 : 0, background: 'rgba(255,215,0,.7)', borderRadius: '4px 4px 0 0' }} /></div>
                    <span className="c-mes">{point.mesCorto}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card inicio-chart">
          <h3><UserPlus size={15} color="#34d399" /> Captación: clientes nuevos <span style={{ color: '#34d399' }}>■</span> y vehículos 1ª visita <span style={{ color: '#a78bfa' }}>■</span></h3>
          {stats.captacion.historico.length === 0 ? <p className="k-sub">Sin historial disponible.</p> : (
            <div className="c-barras">
              {stats.captacion.historico.map((point, index) => {
                const hc = Math.round((point.clientes / maxCaptacion) * 100);
                const hv = Math.round((point.vehiculos / maxCaptacion) * 100);
                return (
                  <div key={index} className="c-col">
                    <span className="c-num"><span style={{ color: '#34d399' }}>{point.clientes}</span>/<span style={{ color: '#a78bfa' }}>{point.vehiculos}</span></span>
                    <div className="c-area" style={{ gap: 2, justifyContent: 'center' }}>
                      <div style={{ width: '38%', height: `${hc}%`, minHeight: hc > 0 ? 3 : 0, background: '#34d399', opacity: .85, borderRadius: '3px 3px 0 0' }} />
                      <div style={{ width: '38%', height: `${hv}%`, minHeight: hv > 0 ? 3 : 0, background: '#a78bfa', opacity: .85, borderRadius: '3px 3px 0 0' }} />
                    </div>
                    <span className="c-mes">{point.mesCorto}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Fila 4: accesos rápidos */}
      <div className="inicio-links">
        <Link href="/ordenes/nueva" className="inicio-acceso" style={{ background: 'rgba(255,215,0,.1)', color: 'var(--accent)' }}><FileText size={20} /> Abrir nueva orden</Link>
        <Link href="/vehiculos/nuevo" className="inicio-acceso"><Car size={20} /> Registrar vehículo</Link>
        <Link href="/clientes/nuevo" className="inicio-acceso"><Users size={20} /> Alta de cliente</Link>
        <Link href="/capacitaciones" className="inicio-acceso"><GraduationCap size={20} /> Capacitación</Link>
      </div>
    </main>
  );
}
