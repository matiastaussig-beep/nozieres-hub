import { notFound } from 'next/navigation';
import { datosCertificado, ultimoService } from '@/lib/portal';
import { entrarPortalAction } from '@/lib/portal-acceso';
import { fechaCorta } from '@/lib/tiempo';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Certificado de historial · Nozieres', robots: { index: false, follow: false } };

/** Certificado público del historial de mantenimiento de un dominio. No muestra datos del titular. */
export default async function Certificado({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ e?: string }> }) {
    const { token } = await params;
    const sp = await searchParams;
    const d = datosCertificado(token);
    if (!d) notFound();
    const v = d.vehiculo;
    const u = ultimoService(v.id);
    const entrar = entrarPortalAction.bind(null, token);
    return (
        <main style={{ maxWidth: 720, margin: '0 auto', padding: '1.2rem', color: '#e5e7eb' }}>
            <header style={{ textAlign: 'center', marginBottom: '1.2rem' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png" alt="Nozieres" style={{ height: 44, margin: '0 auto 8px' }} />
                <h1 style={{ fontSize: '1.3rem', fontWeight: 700 }}>Certificado de historial de mantenimiento</h1>
                <div style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: 2, margin: '.4rem 0' }}>{v.patente}</div>
                <div style={{ color: '#9ca3af' }}>{[v.marca, v.modelo, v.anio].filter(Boolean).join(' ')}</div>
            </header>
            {u && (
                <section className="card" style={{ marginBottom: '1rem', borderColor: '#fbbf2455' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                        <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Último service</h2>
                        <span style={{ color: '#9ca3af', fontSize: '.85rem' }}>{fechaCorta(u.fecha)}{u.km ? ` · ${u.km.toLocaleString('es-AR')} km` : ''}{u.sucursal ? ` · ${u.sucursal}` : ''}</span>
                    </div>
                    {u.aceites.map(a => <div key={a.lugar} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '.3rem 0', borderTop: '1px solid #ffffff14', fontSize: '.9rem' }}><span style={{ color: '#9ca3af' }}>{a.lugar}</span><span>{a.detalle}</span></div>)}
                    {u.filtros.length > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '.3rem 0', borderTop: '1px solid #ffffff14', fontSize: '.9rem' }}><span style={{ color: '#9ca3af' }}>Filtros</span><span style={{ textAlign: 'right' }}>{u.filtros.join(' · ')}</span></div>}
                    {u.otros.length > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '.3rem 0', borderTop: '1px solid #ffffff14', fontSize: '.9rem' }}><span style={{ color: '#9ca3af' }}>Otros</span><span style={{ textAlign: 'right' }}>{u.otros.join(' · ')}</span></div>}
                    {(u.proximo_km || u.proximo_fecha) && <div style={{ background: '#fbbf2415', border: '1px solid #fbbf2455', borderRadius: 8, padding: '.55rem .75rem', marginTop: '.6rem', fontWeight: 600 }}>Próximo service: {u.proximo_km ? `${u.proximo_km.toLocaleString('es-AR')} km` : ''}{u.proximo_km && u.proximo_fecha ? ' o antes del ' : ''}{u.proximo_fecha ? fechaCorta(u.proximo_fecha) : ''}</div>}
                </section>
            )}
            <section id="portal" className="card" style={{ marginBottom: '1rem', textAlign: 'center' }}>
                <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>¿Sos el titular?</h2>
                <p style={{ fontSize: '.85rem', color: '#9ca3af', margin: '.3rem 0 .7rem' }}>Entrá a tu portal para ver tus puntos y todos tus vehículos. Ingresá los <b>últimos 4 dígitos de tu teléfono</b>.</p>
                <form action={entrar} style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                    <input name="digitos" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required placeholder="0000" aria-label="Últimos 4 dígitos del teléfono" style={{ width: 110, textAlign: 'center', fontSize: '1.2rem', letterSpacing: 4, padding: '.5rem', borderRadius: 8, border: '1px solid #ffffff33', background: '#00000040', color: '#fff' }} />
                    <button type="submit" className="btn-primary">Entrar a mi portal</button>
                </form>
                {sp.e === '1' && <p style={{ color: '#f87171', fontSize: '.85rem', marginTop: '.6rem' }}>Los dígitos no coinciden. Probá de nuevo o consultá en el taller.</p>}
                {sp.e === 'espera' && <p style={{ color: '#fbbf24', fontSize: '.85rem', marginTop: '.6rem' }}>Demasiados intentos. Esperá unos minutos o consultá en el taller.</p>}
            </section>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '1.2rem 0 .5rem' }}>Historial completo</h2>
            <p style={{ fontSize: '.85rem', color: '#9ca3af', marginBottom: '1rem' }}>Servicios registrados por Nozieres Lubricantes para este dominio. {d.historial.length} {d.historial.length === 1 ? 'registro' : 'registros'}.</p>
            {d.historial.map(h => (
                <div key={h.id} className="card" style={{ marginBottom: '.6rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{fechaCorta(h.fecha)}</b><span style={{ color: '#9ca3af', fontSize: '.85rem' }}>{h.km ? `${h.km.toLocaleString('es-AR')} km` : ''} · {h.sucursal}</span></div>
                    <div style={{ fontSize: '.88rem', color: '#d1d5db' }}>{h.servicios.length ? h.servicios.join(' · ') : 'Service realizado'}</div>
                </div>
            ))}
            {!d.historial.length && <p>Este dominio todavía no tiene servicios registrados.</p>}
        </main>
    );
}
